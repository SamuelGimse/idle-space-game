import {
  modularRoomIds,
  roomNames,
  starterRooms,
  stationFor,
} from '../content/home.ts';
import {
  isRestorationId,
  type RestorationId,
  restorationRecipe,
  restorationRecipes,
} from '../content/restorationCatalog.ts';
import type {
  OrderPriority,
} from './crewDirector.ts';
import type {
  Inventory,
  MaterialId,
} from './inventory.ts';
import {
  materialNames,
} from './inventoryGrid.ts';
import type {
  Destination,
  Journey,
} from './journey.ts';
import {
  isOrderPriority,
  movePriorityOrder,
  prioritizedOrders,
  priorityOf,
} from './orderPriority.ts';
import {
  contains,
  type Ship,
} from './ship.ts';

type RestorationOrder = {
  roomId: RestorationId;
  progress: number;
  collected: boolean;
  paused?: boolean;
  priority?: OrderPriority;
};

export function restorationCarrying(order: RestorationOrder): boolean {
  return order.collected && restorationRecipes[order.roomId].quantity > 0 && order.progress === 0;
}

function canReorderRestoration(order: RestorationOrder): boolean {
  return !restorationCarrying(order);
}

type RestorationSnapshot = {
  locked: string[];
  orders: RestorationOrder[];
  recoveredScrap: boolean;
  pipCommissioned?: boolean;
};

function orderKey(id: RestorationId): string {
  return 'restore:' + id;
}

export class RoomRestoration {
  private orders: RestorationOrder[] = [];
  private recoveredScrap = false;
  private pipCommissioned: boolean;
  private readonly ship: Ship;
  private readonly inventory: Inventory;

  constructor(ship: Ship, inventory: Inventory) {
    this.ship = ship;
    this.inventory = inventory;
    this.pipCommissioned = ship.layoutId !== 'home-v4' || !ship.lockedRooms?.has('robotBay');
  }

  get robotInstalled(): boolean {
    return this.pipCommissioned && !this.ship.lockedRooms?.has('robotBay');
  }

  get rows() {
    return prioritizedOrders(this.orders).map((order) => ({
      id: order.roomId,
      priority: priorityOf(order),
      label:
        (order.roomId === 'pip' ? 'Commission ' : 'Restore ') +
        restorationRecipes[order.roomId].name,
      progress: order.progress / restorationRecipes[order.roomId].seconds,
      status: order.paused
        ? 'Paused by player'
        : !order.collected
          ? 'Awaiting collection'
          : this.carriedOrder === order
            ? 'Carrying materials'
            : 'Restoring',
      canCancel: !order.collected || restorationRecipes[order.roomId].quantity === 0,
    }));
  }

  get active(): boolean {
    return this.orders.some((order) => !order.paused);
  }

  private pending(id: RestorationId): boolean {
    return id === 'pip' ? !this.robotInstalled : (this.ship.lockedRooms?.has(id) ?? false);
  }

  readout(roomId: string) {
    const locked =
      roomId === 'pip' ? !this.robotInstalled : (this.ship.lockedRooms?.has(roomId) ?? false);
    const recipe = restorationRecipe(roomId);
    const order = this.orders.find((entry) => entry.roomId === roomId);
    const material = recipe?.material ?? 'scrap';
    const available = this.inventory.view(material).available;
    const prerequisites = (recipe?.prerequisites ?? [])
      .filter((id) => this.ship.lockedRooms?.has(id))
      .map((id) => roomNames[id] ?? id);
    const required = recipe?.quantity ?? 0;
    return {
      roomId,
      name: recipe?.name ?? roomNames[roomId] ?? roomId,
      locked,
      supported: !!recipe,
      queued: !!order,
      collected: order?.collected ?? false,
      required,
      material: materialNames[material],
      available,
      prerequisites,
      service: recipe?.service ?? '',
      requirements: required
        ? `${required} ${materialNames[material]} required · ${available} available`
        : 'No materials required',
      seconds: recipe?.seconds ?? 0,
      progress: order && recipe ? order.progress / recipe.seconds : locked ? 0 : 1,
      canOrder:
        this.ship.layoutId === 'home-v4' &&
        locked &&
        !!recipe &&
        !order &&
        prerequisites.length === 0 &&
        available >= required,
      canRecoverScrap:
        this.ship.layoutId === 'home-v4' && roomId === 'storage' && !locked && !this.recoveredScrap,
    };
  }

  request(roomId: string): boolean {
    if (!isRestorationId(roomId) || !this.readout(roomId).canOrder) return false;
    const recipe = restorationRecipes[roomId];
    if (
      recipe.quantity &&
      !this.inventory.reserve(orderKey(roomId), recipe.material, recipe.quantity)
    ) {
      return false;
    }
    this.orders.push({ roomId, progress: 0, collected: recipe.quantity === 0 });
    return true;
  }

  setPaused(roomId: string, paused: boolean): boolean {
    const order = this.orders.find((entry) => entry.roomId === roomId);
    if (!order || this.carriedOrder === order || !!order.paused === paused) return false;
    order.paused = paused;
    return true;
  }

  setPriority(roomId: string, priority: OrderPriority): boolean {
    const order = this.orders.find((entry) => entry.roomId === roomId);
    if (
      !order ||
      !canReorderRestoration(order) ||
      !isOrderPriority(priority) ||
      priorityOf(order) === priority
    )
      return false;
    order.priority = priority;
    return true;
  }

  moveOrder(roomId: string, displacement: number): boolean {
    const order = this.orders.find((entry) => entry.roomId === roomId);
    if (!order || !canReorderRestoration(order)) return false;
    const next = movePriorityOrder(this.orders, order, canReorderRestoration, displacement);
    if (!next) return false;
    this.orders = next;
    return true;
  }

  cancel(roomId: string): boolean {
    const order = this.orders.find((entry) => entry.roomId === roomId);
    if (!order || (order.collected && restorationRecipes[order.roomId].quantity > 0)) {
      return false;
    }
    this.inventory.release(orderKey(order.roomId));
    this.orders = this.orders.filter((entry) => entry !== order);
    return true;
  }

  recoverScrap(): boolean {
    if (!this.readout('storage').canRecoverScrap) return false;
    this.inventory.deposit('scrap', 5);
    this.recoveredScrap = true;
    return true;
  }

  private get carriedOrder(): RestorationOrder | undefined {
    return this.orders.find(restorationCarrying);
  }

  destination(travel: Journey): Destination | null {
    const carrying = this.carriedOrder;
    for (const order of carrying ? [carrying] : prioritizedOrders(this.orders)) {
      if (order.paused) continue;
      if (!order.collected) {
        const stock = stationFor('coffin', this.ship);
        if (stock && travel.canReach(stock)) {
          return { ...stock, id: orderKey(order.roomId) + ':collect' };
        }
        continue;
      }
      if (order.roomId === 'pip') {
        const dock = stationFor('robotDock', this.ship);
        if (dock && travel.canReach(dock)) {
          return { ...dock, id: orderKey(order.roomId) + ':work' };
        }
        continue;
      }
      const spine = this.ship.rooms.find((room) => room.id === 'main-corridor');
      const hatch = this.ship.doors.find((door) => door.roomIds.includes(order.roomId));
      const tile = hatch?.tiles[0];
      if (!spine || !tile) continue;
      const approach = {
        x: tile.x,
        y: tile.y < spine.y ? spine.y : spine.y + spine.height - 1,
      };
      if (!contains(spine, approach)) continue;
      const goal: Destination = {
        id: orderKey(order.roomId) + ':work',
        tiles: [approach],
        facing: tile.y < spine.y ? 'north' : 'south',
      };
      if (travel.canReach(goal)) return goal;
    }
    return null;
  }

  work(travel: Journey, seconds: number): boolean {
    if (!Number.isFinite(seconds) || seconds <= 0) return false;
    const target = this.destination(travel);
    if (
      !target ||
      travel.active?.id !== target.id ||
      travel.state !== 'arrived' ||
      travel.yielded ||
      !target.tiles.some((point) => point.x === travel.position.x && point.y === travel.position.y)
    ) {
      return false;
    }
    const order = this.orders.find((entry) => target.id.startsWith(orderKey(entry.roomId) + ':'));
    if (!order) return false;
    const recipe = restorationRecipes[order.roomId];
    if (!order.collected) {
      if (!this.inventory.withdraw(orderKey(order.roomId), recipe.material, recipe.quantity)) {
        return false;
      }
      order.collected = true;
      travel.cancel();
      return true;
    }
    order.progress = Math.min(recipe.seconds, order.progress + seconds);
    if (order.progress < recipe.seconds - 1e-8) return false;
    if (order.roomId === 'pip') {
      this.pipCommissioned = true;
    } else {
      this.ship.lockedRooms?.delete(order.roomId);
      const hatch = this.ship.doors.find((door) => door.roomIds.includes(order.roomId));
      if (hatch) hatch.open = true;
    }
    this.orders = this.orders.filter((entry) => entry !== order);
    travel.cancel();
    return true;
  }

  get cargo(): MaterialId | null {
    const order = this.carriedOrder;
    return order ? restorationRecipes[order.roomId].material : null;
  }

  snapshot(): RestorationSnapshot {
    return {
      locked: [...(this.ship.lockedRooms ?? [])],
      orders: this.orders.map((entry) => ({ ...entry })),
      recoveredScrap: this.recoveredScrap,
      pipCommissioned: this.pipCommissioned,
    };
  }

  restoreLocks(saved: RestorationSnapshot): void {
    if (
      !this.ship.lockedRooms ||
      !Array.isArray(saved.locked) ||
      new Set(saved.locked).size !== saved.locked.length ||
      saved.locked.some(
        (id) =>
          !(modularRoomIds as readonly string[]).includes(id) ||
          (starterRooms as readonly string[]).includes(id),
      )
    ) {
      throw new Error('Invalid room locks');
    }
    this.ship.lockedRooms.clear();
    for (const id of saved.locked) this.ship.lockedRooms.add(id);
  }

  restore(saved: RestorationSnapshot): void {
    if (
      !Array.isArray(saved.orders) ||
      typeof saved.recoveredScrap !== 'boolean' ||
      (saved.pipCommissioned !== undefined && typeof saved.pipCommissioned !== 'boolean')
    ) {
      throw new Error('Invalid restoration save');
    }
    this.pipCommissioned = saved.pipCommissioned ?? !this.ship.lockedRooms?.has('robotBay');
    if (this.pipCommissioned && this.ship.lockedRooms?.has('robotBay')) {
      throw new Error('Robot commissioned before bay restoration');
    }
    const seen = new Set<string>();
    for (const order of saved.orders) {
      if (
        !isRestorationId(order.roomId) ||
        seen.has(order.roomId) ||
        !this.pending(order.roomId) ||
        typeof order.collected !== 'boolean' ||
        (order.paused !== undefined && typeof order.paused !== 'boolean') ||
        (order.priority !== undefined && !isOrderPriority(order.priority)) ||
        (order.paused &&
          order.collected &&
          order.progress === 0 &&
          restorationRecipes[order.roomId].quantity > 0) ||
        !Number.isFinite(order.progress) ||
        order.progress < 0 ||
        order.progress >= restorationRecipes[order.roomId].seconds ||
        (!order.collected &&
          (order.progress !== 0 || restorationRecipes[order.roomId].quantity === 0))
      ) {
        throw new Error('Invalid restoration order');
      }
      const recipe = restorationRecipes[order.roomId];
      if (recipe.prerequisites.some((id) => this.ship.lockedRooms?.has(id))) {
        throw new Error('Invalid restoration prerequisites');
      }
      seen.add(order.roomId);
      if (
        !order.collected &&
        !this.inventory.reserve(orderKey(order.roomId), recipe.material, recipe.quantity)
      ) {
        throw new Error('Invalid restoration reservation');
      }
    }
    const carriedOrders = saved.orders.filter(
      (order) =>
        order.collected && order.progress === 0 && restorationRecipes[order.roomId].quantity > 0,
    );
    if (carriedOrders.length > 1) {
      throw new Error('Multiple carried restoration loads');
    }
    if (saved.recoveredScrap && this.ship.lockedRooms?.has('storage')) {
      throw new Error('Scrap recovered before storage restoration');
    }
    this.orders = saved.orders.map((entry) => ({ ...entry }));
    this.recoveredScrap = saved.recoveredScrap;
  }
}
