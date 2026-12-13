import {
  fluidMaterials,
  type MaterialId,
} from '../content/materials.ts';
import {
  recipeInputs,
} from '../content/recipes.ts';
import type {
  Machine,
} from './industry.ts';
import type {
  Inventory,
} from './inventory.ts';
import {
  type FluidDraw,
  type ProductionOrder,
  type ProductionOrders,
  productionRecipe,
} from './production.ts';

export const tankCapacity = 40;

/** Tank quantities are compartments of the shared ledger, never a second stockpile. */
export class TankStorage {
  private readonly machines: () => readonly Machine[];
  private readonly inventory: Inventory;
  private readonly production: ProductionOrders;
  constructor(
    machines: () => readonly Machine[],
    inventory: Inventory,
    production: ProductionOrders,
  ) {
    this.machines = machines;
    this.inventory = inventory;
    this.production = production;
  }

  private tanks(material: MaterialId): readonly Machine[] {
    return this.machines().filter(
      (unit) => unit.kind === 'Fluid Tank' && unit.installed && unit.fluid === material,
    );
  }

  connected(machine: Machine, material: MaterialId): readonly Machine[] {
    const machines = this.machines();
    return this.tanks(material).filter(
      (tank) =>
        tank.enabled &&
        tank.health > 0 &&
        machine.links.includes(tank.id) &&
        machines.some(
          (pipe) =>
            pipe.installed &&
            pipe.kind === 'Pipe' &&
            pipe.enabled &&
            pipe.health > 0 &&
            pipe.links[0] === machine.id &&
            pipe.links[1] === tank.id,
        ),
    );
  }

  reserved(id: string, exceptOrder?: string): number {
    return this.production.pending.reduce(
      (total, order) =>
        total +
        (order.id !== exceptOrder &&
        (order.status === 'reserved' || order.status === 'carrying-ore')
          ? (order.fluidInputs ?? [])
            .filter((draw) => draw.tankId === id)
            .reduce((sum, draw) => sum + draw.quantity, 0)
          : 0),
      0,
    );
  }

  readout(id: string) {
    const tank = this.machines().find(
      (machine) => machine.id === id && machine.kind === 'Fluid Tank',
    );
    const quantity = tank?.tankQuantity ?? 0;
    const reserved = this.reserved(id);
    return { quantity, reserved, available: quantity - reserved, capacity: tankCapacity };
  }

  unallocated(material: MaterialId): number {
    return (
      this.inventory.view(material).total -
      this.tanks(material).reduce((total, tank) => total + (tank.tankQuantity ?? 0), 0)
    );
  }

  fill(id: string): boolean {
    const tank = this.machines().find(
      (machine) => machine.id === id && machine.kind === 'Fluid Tank' && machine.installed,
    );
    if (!tank?.fluid || !tank.enabled || tank.health <= 0) return false;
    const amount = Math.min(
      tankCapacity - (tank.tankQuantity ?? 0),
      this.unallocated(tank.fluid),
      this.inventory.view(tank.fluid).available,
    );
    if (amount <= 0) return false;
    tank.tankQuantity = (tank.tankQuantity ?? 0) + amount;
    this.production.refreshReservations();
    return true;
  }

  plan(order: ProductionOrder, restoring = false): readonly FluidDraw[] | null {
    const inputs = recipeInputs(productionRecipe(order)).filter((input) =>
      fluidMaterials.includes(input.material));
    if (!inputs.length) return [];
    const machine = this.machines().find((unit) => unit.id === order.stationId);
    if (!machine) return null;
    const draws: FluidDraw[] = [];
    for (const input of inputs) {
      let remaining = input.quantity;
      for (const tank of restoring
        ? this.tanks(input.material)
        : this.connected(machine, input.material)) {
        const quantity = Math.min(
          remaining,
          Math.max(0, (tank.tankQuantity ?? 0) - this.reserved(tank.id, order.id)),
        );
        if (quantity > 0) draws.push({ tankId: tank.id, material: input.material, quantity });
        remaining -= quantity;
      }
      if (remaining > 0) return null;
    }
    return draws;
  }

  feedAvailable(order: ProductionOrder): boolean {
    const inputs = recipeInputs(productionRecipe(order)).filter((input) =>
      fluidMaterials.includes(input.material));
    if (!inputs.length) return true;
    const machine = this.machines().find((unit) => unit.id === order.stationId);
    if (!machine) return false;
    if (order.status === 'smelting')
      return inputs.every((input) => this.connected(machine, input.material).length > 0);
    const draws = order.fluidInputs ?? this.plan(order);
    return (
      !!draws &&
      inputs.every(
        (input) =>
          draws
            .filter((draw) => draw.material === input.material)
            .reduce((sum, draw) => sum + draw.quantity, 0) === input.quantity,
      ) &&
      draws.every((draw) =>
        this.connected(machine, draw.material).some(
          (tank) =>
            tank.id === draw.tankId &&
            (tank.tankQuantity ?? 0) - this.reserved(tank.id, order.id) >= draw.quantity,
        ))
    );
  }

  consumeOrder(order: ProductionOrder): void {
    const draws = order.fluidInputs ?? this.plan(order);
    if (!draws || !this.feedAvailable(order)) throw new Error('Reserved tank input unavailable');
    for (const draw of draws) {
      const tank = this.machines().find((unit) => unit.id === draw.tankId);
      if (!tank) throw new Error('Reserved tank missing');
      tank.tankQuantity = (tank.tankQuantity ?? 0) - draw.quantity;
    }
  }

  room(machine: Machine, material: MaterialId): number {
    return this.connected(machine, material).reduce(
      (total, tank) => total + tankCapacity - (tank.tankQuantity ?? 0),
      0,
    );
  }

  deposit(machine: Machine, material: MaterialId, quantity: number): boolean {
    if (this.room(machine, material) < quantity) return false;
    let remaining = quantity;
    for (const tank of this.connected(machine, material)) {
      const amount = Math.min(remaining, tankCapacity - (tank.tankQuantity ?? 0));
      tank.tankQuantity = (tank.tankQuantity ?? 0) + amount;
      remaining -= amount;
    }
    return true;
  }

  consume(
    machine: Machine,
    material: MaterialId,
    quantity: number,
    reservation: string,
    commit: () => boolean = () => true,
  ): boolean {
    const tanks = this.connected(machine, material);
    if (
      tanks.reduce(
        (sum, tank) => sum + Math.max(0, (tank.tankQuantity ?? 0) - this.reserved(tank.id)),
        0,
      ) < quantity ||
      !this.inventory.reserve(reservation, material, quantity)
    )
      return false;
    if (!commit()) {
      this.inventory.release(reservation);
      return false;
    }
    if (!this.inventory.withdraw(reservation, material, quantity))
      throw new Error('Reserved tank stock missing');
    let remaining = quantity;
    for (const tank of tanks) {
      const amount = Math.min(
        remaining,
        Math.max(0, (tank.tankQuantity ?? 0) - this.reserved(tank.id)),
      );
      tank.tankQuantity = (tank.tankQuantity ?? 0) - amount;
      remaining -= amount;
    }
    return true;
  }

  reconcile(): void {
    for (const material of fluidMaterials) {
      const legacy = this.tanks(material).filter((tank) => tank.tankQuantity === undefined);
      for (const tank of legacy) tank.tankQuantity = 0;
      let remaining = this.unallocated(material);
      if (remaining < 0) throw new Error('Tank quantities exceed shared inventory');
      for (const tank of legacy) {
        tank.tankQuantity = Math.min(tankCapacity, remaining);
        remaining -= tank.tankQuantity;
      }
    }
    this.production.restoreFluidReservations();
    for (const order of this.production.pending) {
      if (order.status !== 'reserved' && order.status !== 'carrying-ore') continue;
      const inputs = recipeInputs(productionRecipe(order)).filter((input) =>
        fluidMaterials.includes(input.material));
      const draws = order.fluidInputs ?? [];
      if (
        inputs.some(
          (input) =>
            draws
              .filter((draw) => draw.material === input.material)
              .reduce((sum, draw) => sum + draw.quantity, 0) !== input.quantity,
        ) ||
        draws.some(
          (draw) =>
            !inputs.some((input) => input.material === draw.material) ||
            !this.tanks(draw.material).some((tank) => tank.id === draw.tankId),
        )
      )
        throw new Error('Invalid saved tank reservation');
    }
    if (
      this.machines().some(
        (tank) => tank.kind === 'Fluid Tank' && this.reserved(tank.id) > (tank.tankQuantity ?? 0),
      )
    )
      throw new Error('Tank reservations exceed tank contents');
  }
}
