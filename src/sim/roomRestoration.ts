import {
  modularRoomIds,
  roomNames,
  starterRooms,
  stationFor,
} from '../content/home.ts';
import {
  humanoidRepairMaterials,
  isRestorationId,
  type RestorationId,
  restorationOrderRecipe,
  restorationRecipe,
  restorationRecipes,
  starterEquipmentStation,
} from '../content/restorationCatalog.ts';
import {
  starterDeckLocks,
} from '../content/starterDeck.ts';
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
  materialCost,
} from './materialCost.ts';
import {
  isOrderPriority,
  movePriorityOrder,
  prioritizedOrders,
  priorityOf,
} from './orderPriority.ts';
import {
  contains,
  type Door,
  isWalkable,
  type Room,
  type Ship,
  tileKey,
} from './ship.ts';

type RoomRestorationId = Exclude<RestorationId, 'pip' | 'humanoid'>;

type RestorationOrder = {
  roomId: RestorationId;
  progress: number;
  collected: boolean;
  paused?: boolean;
  priority?: OrderPriority;
  pipRepair?: 'cargo' | 'carried' | 'workshop';
  humanoidRepair?: 'advanced';
  salvageRecipe?: true;
  part?: number;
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
  humanoidCommissioned?: boolean;
  accessRoom?: RoomRestorationId;
};

function orderKey(id: RestorationId): string {
  return 'restore:' + id;
}

export class RoomRestoration {
  private orders: RestorationOrder[] = [];
  private recoveredScrap = false;
  private pipCommissioned: boolean;
  private humanoidCommissioned = false;
  private enteredRoom: RoomRestorationId | null = null;
  private readonly ship: Ship;
  private readonly inventory: Inventory;

  constructor(ship: Ship, inventory: Inventory) {
    this.ship = ship;
    this.inventory = inventory;
    this.pipCommissioned =
      !ship.starterDeck && (ship.layoutId !== 'home-v4' || !ship.lockedRooms?.has('robotBay'));
  }

  get robotInstalled(): boolean {
    return (
      this.pipCommissioned &&
      (this.ship.starterDeck === true || !this.ship.lockedRooms?.has('robotBay'))
    );
  }

  get pipRepair() {
    if (!this.starterDeck || this.robotInstalled) return null;
    return this.orders.find((order) => order.roomId === 'pip')?.pipRepair ?? 'cargo';
  }

  get humanoidInstalled(): boolean {
    return this.starterDeck && this.humanoidCommissioned;
  }

  get pipRepairPosition() {
    if (this.pipRepair === 'workshop') {
      const bench = this.equipmentStation('pip', true)?.tiles[0];
      return bench ? { x: bench.x, y: bench.y + 1 } : undefined;
    }
    return stationFor('robotDock', this.ship)?.tiles[0];
  }

  get rows() {
    return prioritizedOrders(this.orders).map((order) => ({
      id: order.roomId,
      priority: priorityOf(order),
      label:
        (order.roomId === 'pip' ? (order.pipRepair ? 'Repair ' : 'Commission ') : 'Restore ') +
        restorationRecipes[order.roomId].name,
      progress: order.progress / restorationOrderRecipe(order, this.starterDeck).seconds,
      status: order.paused
        ? 'Paused by player'
        : !order.collected
          ? 'Awaiting collection'
          : order.pipRepair === 'carried'
            ? 'Carrying Pip to Workshop'
            : this.carriedOrder === order
              ? 'Carrying materials'
              : order.pipRepair === 'workshop'
                ? 'Welding Pip'
                : 'Restoring',
      canCancel: this.canCancelOrder(order),
    }));
  }

  get active(): boolean {
    return this.orders.some((order) => !order.paused);
  }

  private pending(id: RestorationId): boolean {
    if (id === 'humanoid') return this.starterDeck && !this.humanoidInstalled;
    return id === 'pip' ? !this.robotInstalled : (this.ship.lockedRooms?.has(id) ?? false);
  }

  private get starterDeck(): boolean {
    return this.ship.starterDeck === true;
  }

  private equipmentStation(id: RestorationId, workshopRepair = false) {
    if (id === 'pip') return stationFor(workshopRepair ? 'makerBench' : 'robotDock', this.ship);
    if (!this.starterDeck) return undefined;
    const stationId = starterEquipmentStation(id);
    return stationId ? stationFor(stationId, this.ship) : undefined;
  }

  private materials(roomId: RestorationId, order?: RestorationOrder) {
    if (roomId === 'humanoid' && (!order || order.humanoidRepair === 'advanced'))
      return humanoidRepairMaterials;
    const recipe = order
      ? restorationOrderRecipe(order, this.starterDeck)
      : restorationRecipe(roomId, this.starterDeck);
    return recipe ? [{ material: recipe.material, quantity: recipe.quantity }] : [];
  }

  private partIndex(order: RestorationOrder): number {
    return order.humanoidRepair === 'advanced' ? (order.part ?? 0) : 0;
  }

  private reservation(order: RestorationOrder, index: number): string {
    return orderKey(order.roomId) + (order.humanoidRepair === 'advanced' ? ':part:' + index : '');
  }

  private reserveMaterials(order: RestorationOrder): boolean {
    const parts = this.materials(order.roomId, order);
    const start = this.partIndex(order) + Number(order.collected);
    const held: string[] = [];
    for (let index = start; index < parts.length; index++) {
      const part = parts[index];
      if (!part?.quantity) continue;
      const id = this.reservation(order, index);
      if (!this.inventory.reserve(id, part.material, part.quantity)) {
        for (const key of held) this.inventory.release(key);
        return false;
      }
      held.push(id);
    }
    return true;
  }

  readout(roomId: string) {
    const locked = isRestorationId(roomId) ? this.pending(roomId) : false;
    const order = this.orders.find((entry) => entry.roomId === roomId);
    const recipe = order
      ? restorationOrderRecipe(order, this.starterDeck)
      : restorationRecipe(roomId, this.starterDeck);
    const material = recipe?.material ?? 'scrap';
    const available = this.inventory.view(material).available;
    const prerequisites = (recipe?.prerequisites ?? [])
      .filter((id) => this.ship.lockedRooms?.has(id))
      .map((id) => roomNames[id] ?? id);
    const required = recipe?.quantity ?? 0;
    const parts = isRestorationId(roomId) ? this.materials(roomId, order) : [];
    return {
      roomId,
      name: recipe?.name ?? roomNames[roomId] ?? roomId,
      locked,
      supported: !!recipe,
      queued: !!order,
      collected: order?.collected ?? false,
      required,
      cost: materialCost(this.inventory, material, required, !!order),
      costs: parts.map((part) =>
        materialCost(this.inventory, part.material, part.quantity, !!order)),
      deliveredParts: order ? this.partIndex(order) + Number(order.progress > 0) : 0,
      partCount: parts.length,
      paused: order?.paused ?? false,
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
        (!this.starterDeck || roomId !== 'collection') &&
        locked &&
        !!recipe &&
        !order &&
        prerequisites.length === 0 &&
        parts.every((part) => this.inventory.view(part.material).available >= part.quantity),
      canRecoverScrap:
        this.ship.layoutId === 'home-v4' && roomId === 'storage' && !locked && !this.recoveredScrap,
    };
  }

  request(roomId: string): boolean {
    if (!isRestorationId(roomId) || !this.readout(roomId).canOrder) return false;
    const pipRepair = this.starterDeck && roomId === 'pip' ? 'cargo' : undefined;
    const entry: RestorationOrder = {
      roomId,
      progress: 0,
      collected: false,
      ...(this.starterDeck ? { salvageRecipe: true as const } : {}),
      ...(pipRepair ? { pipRepair } : {}),
      ...(roomId === 'humanoid' ? { humanoidRepair: 'advanced', part: 0 } : {}),
    };
    const recipe = restorationOrderRecipe(entry, this.starterDeck);
    if (recipe.quantity && !this.reserveMaterials(entry)) return false;
    this.orders.push({ ...entry, collected: recipe.quantity === 0 });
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

  private canCancelOrder(order: RestorationOrder): boolean {
    if (order.humanoidRepair === 'advanced' && this.partIndex(order) > 0) return false;
    if (this.starterDeck && order.progress > 0) return false;
    return !order.collected || restorationOrderRecipe(order, this.starterDeck).quantity === 0;
  }

  cancel(roomId: string): boolean {
    const order = this.orders.find((entry) => entry.roomId === roomId);
    if (!order || !this.canCancelOrder(order)) return false;
    for (const [index] of this.materials(order.roomId, order).entries())
      this.inventory.release(this.reservation(order, index));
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

  get accessRoom(): RoomRestorationId | null {
    return this.enteredRoom;
  }

  private roomEntry(roomId: RoomRestorationId) {
    const room = this.ship.rooms.find((entry) => entry.id === roomId);
    const spine = this.ship.rooms.find((entry) => entry.id === 'main-corridor');
    const door = this.ship.doors.find(
      (entry) => entry.roomIds.includes(roomId) && entry.roomIds.includes('main-corridor'),
    );
    const tile = door?.tiles[0];
    if (!room || !spine || !door || !tile) return null;
    const north = tile.y < spine.y;
    const approach = { x: tile.x, y: tile.y + (north ? 1 : -1) };
    if (!contains(spine, approach)) return null;
    return { room, door, tile, approach, north };
  }

  canOpenSavedDoor(door: Door): boolean {
    return this.enteredRoom !== null && this.roomEntry(this.enteredRoom)?.door.id === door.id;
  }

  validateRestorationDoor(): void {
    if (this.enteredRoom && !this.roomEntry(this.enteredRoom)?.door.open) {
      throw new Error('Restoration access requires an open hatch');
    }
  }

  validateRestorationTravel(travel: Journey): void {
    const roomId = this.enteredRoom;
    if (!roomId) return;
    const entry = this.roomEntry(roomId);
    if (!entry) throw new Error('Missing restoration hatch');
    const assigned =
      travel.active?.id === orderKey(roomId) + ':weld' &&
      this.orders.some((order) => order.roomId === roomId && order.collected);
    const atEntry = travel.reservedTiles.some(
      (point) => tileKey(point) === tileKey(entry.approach),
    );
    if (!assigned && !atEntry && !this.usingHatch(travel, entry.room, entry.door)) {
      throw new Error('Restoration access has no assigned worker');
    }
  }

  private usingHatch(travel: Journey, room: Room, door: Door): boolean {
    return travel.reservedTiles.some(
      (point) =>
        contains(room, point) || door.tiles.some((tile) => tileKey(tile) === tileKey(point)),
    );
  }

  updateDoorAccess(travel: Journey): void {
    const roomId = this.enteredRoom;
    if (!roomId) return;
    const entry = this.roomEntry(roomId);
    if (!entry) return;
    const order = this.orders.find((candidate) => candidate.roomId === roomId);
    if (travel.active?.id === orderKey(roomId) + ':weld' && order && !order.paused) return;
    if (this.usingHatch(travel, entry.room, entry.door)) return;
    entry.door.open = false;
    this.enteredRoom = null;
    travel.refresh();
  }

  welding(travel: Journey): { progress: number } | null {
    if (
      travel.active?.id === 'restore:humanoid:work' &&
      travel.state === 'arrived' &&
      !travel.yielded
    ) {
      const order = this.orders.find(
        (entry) =>
          entry.roomId === 'humanoid' &&
          entry.collected &&
          !entry.paused &&
          this.partIndex(entry) === this.materials(entry.roomId, entry).length - 1,
      );
      const station = this.equipmentStation('humanoid');
      if (order && station?.tiles.some((point) => tileKey(point) === tileKey(travel.position)))
        return { progress: order.progress / restorationRecipes.humanoid.seconds };
    }
    if (travel.active?.id === 'restore:pip:work' && travel.state === 'arrived' && !travel.yielded) {
      const order = this.orders.find(
        (entry) => entry.roomId === 'pip' && entry.pipRepair === 'workshop',
      );
      const workshop = this.equipmentStation('pip', true);
      if (
        order &&
        !order.paused &&
        workshop?.tiles.some((point) => tileKey(point) === tileKey(travel.position))
      )
        return {
          progress: order.progress / restorationOrderRecipe(order, this.starterDeck).seconds,
        };
    }
    const roomId = this.enteredRoom;
    if (
      !roomId ||
      travel.active?.id !== orderKey(roomId) + ':weld' ||
      travel.state !== 'arrived' ||
      travel.yielded
    )
      return null;
    const order = this.orders.find((candidate) => candidate.roomId === roomId);
    if (!order || order.paused || !order.collected) return null;
    const entry = this.roomEntry(roomId);
    const goal = entry && this.workSite(roomId, entry);
    if (!goal?.tiles.some((point) => tileKey(point) === tileKey(travel.position))) return null;
    return { progress: order.progress / restorationRecipes[roomId].seconds };
  }

  private workSite(
    roomId: RoomRestorationId,
    entry: NonNullable<ReturnType<RoomRestoration['roomEntry']>>,
  ): Destination | null {
    const { tile, north, room } = entry;
    for (const depth of this.starterDeck ? [3, 2, 1] : [3, 2]) {
      const site = { x: tile.x, y: tile.y + (north ? -depth : depth) };
      if (contains(room, site) && isWalkable(this.ship, site, roomId)) {
        return { id: orderKey(roomId) + ':weld', tiles: [site], facing: north ? 'north' : 'south' };
      }
    }
    return null;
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
      const pickupPip = order.pipRepair === 'cargo';
      const equipment = this.equipmentStation(order.roomId, !!order.pipRepair && !pickupPip);
      if (equipment || order.roomId === 'pip' || order.roomId === 'humanoid') {
        if (equipment && travel.canReach(equipment)) {
          return { ...equipment, id: orderKey(order.roomId) + (pickupPip ? ':pickup' : ':work') };
        }
        continue;
      }
      const entry = this.roomEntry(order.roomId);
      if (!entry) continue;
      const goal: Destination | null =
        this.enteredRoom === order.roomId && entry.door.open
          ? this.workSite(order.roomId, entry)
          : {
            id: orderKey(order.roomId) + ':door',
            tiles: [entry.approach],
            facing: entry.north ? 'north' : 'south',
          };
      if (goal && travel.canReach(goal)) return goal;
    }
    return null;
  }

  work(
    travel: Journey,
    seconds: number,
    onWeld?: (room: RestorationId, work: number) => void,
  ): boolean {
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
    const recipe = restorationOrderRecipe(order, this.starterDeck);
    if (!order.collected) {
      const index = this.partIndex(order);
      const part = this.materials(order.roomId, order)[index];
      if (
        !part ||
        !this.inventory.withdraw(this.reservation(order, index), part.material, part.quantity)
      ) {
        return false;
      }
      order.collected = true;
      travel.cancel();
      return true;
    }
    if (
      order.humanoidRepair === 'advanced' &&
      this.partIndex(order) < humanoidRepairMaterials.length - 1
    ) {
      order.part = this.partIndex(order) + 1;
      order.collected = false;
      travel.cancel();
      return true;
    }
    if (order.roomId !== 'pip' && order.roomId !== 'humanoid' && target.id.endsWith(':door')) {
      const entry = this.roomEntry(order.roomId);
      if (!entry) return false;
      this.updateDoorAccess(travel);
      if (this.enteredRoom) return false;
      this.enteredRoom = order.roomId;
      entry.door.open = true;
      const site = this.destination(travel);
      if (site?.id === orderKey(order.roomId) + ':weld') {
        travel.go(site);
        return true;
      }
      entry.door.open = false;
      this.enteredRoom = null;
      return false;
    }
    if (order.pipRepair === 'cargo') {
      order.pipRepair = 'carried';
      travel.cancel();
      return true;
    }
    if (order.pipRepair === 'carried') order.pipRepair = 'workshop';
    const before = order.progress;
    const progress = Math.min(recipe.seconds, before + seconds);
    const complete = progress >= recipe.seconds - 1e-8;
    order.progress = complete ? recipe.seconds : progress;
    onWeld?.(order.roomId, order.progress - before);
    if (!complete) return false;
    if (order.roomId === 'pip') {
      this.pipCommissioned = true;
    } else if (order.roomId === 'humanoid') {
      this.humanoidCommissioned = true;
    } else {
      this.ship.lockedRooms?.delete(order.roomId);
      if (this.starterDeck && order.roomId === 'storage') {
        this.ship.lockedRooms?.delete('collection');
      }
      if (this.enteredRoom === order.roomId) this.enteredRoom = null;
    }
    this.orders = this.orders.filter((entry) => entry !== order);
    travel.cancel();
    return true;
  }

  get cargo(): MaterialId | null {
    const order = this.carriedOrder;
    return order
      ? (this.materials(order.roomId, order)[this.partIndex(order)]?.material ?? null)
      : null;
  }

  snapshot(): RestorationSnapshot {
    return {
      locked: [...(this.ship.lockedRooms ?? [])],
      orders: this.orders.map((entry) => ({ ...entry })),
      recoveredScrap: this.recoveredScrap,
      pipCommissioned: this.pipCommissioned,
      ...(this.humanoidCommissioned ? { humanoidCommissioned: true } : {}),
      ...(this.enteredRoom ? { accessRoom: this.enteredRoom } : {}),
    };
  }

  restoreLocks(saved: RestorationSnapshot): void {
    if (
      !this.ship.lockedRooms ||
      !Array.isArray(saved.locked) ||
      new Set(saved.locked).size !== saved.locked.length ||
      saved.locked.some((id) =>
        this.starterDeck
          ? !starterDeckLocks.includes(id)
          : !(modularRoomIds as readonly string[]).includes(id) ||
            (starterRooms as readonly string[]).includes(id)) ||
      (this.starterDeck &&
        saved.locked.includes('storage') !== saved.locked.includes('collection')) ||
      (saved.accessRoom !== undefined &&
        (!saved.locked.includes(saved.accessRoom) || !this.roomEntry(saved.accessRoom)))
    ) {
      throw new Error('Invalid room locks');
    }
    this.ship.lockedRooms.clear();
    for (const id of saved.locked) this.ship.lockedRooms.add(id);
    this.enteredRoom = saved.accessRoom ?? null;
  }

  restore(saved: RestorationSnapshot): void {
    if (
      !Array.isArray(saved.orders) ||
      typeof saved.recoveredScrap !== 'boolean' ||
      (saved.humanoidCommissioned !== undefined &&
        (saved.humanoidCommissioned !== true || !this.starterDeck)) ||
      (saved.pipCommissioned !== undefined && typeof saved.pipCommissioned !== 'boolean')
    ) {
      throw new Error('Invalid restoration save');
    }
    this.pipCommissioned =
      saved.pipCommissioned ?? (!this.starterDeck && !this.ship.lockedRooms?.has('robotBay'));
    this.humanoidCommissioned = saved.humanoidCommissioned === true;
    if (
      this.humanoidCommissioned &&
      restorationRecipes.humanoid.prerequisites.some((id) => this.ship.lockedRooms?.has(id))
    )
      throw new Error('Humanoid commissioned before workshop restoration');
    if (
      this.pipCommissioned &&
      this.ship.lockedRooms?.has(this.starterDeck ? 'storage' : 'robotBay')
    ) {
      throw new Error('Robot commissioned before bay restoration');
    }
    const seen = new Set<string>();
    for (const order of saved.orders) {
      if (!isRestorationId(order.roomId)) throw new Error('Invalid restoration order');
      const recipe = restorationOrderRecipe(order, this.starterDeck);
      if (
        (order.salvageRecipe !== undefined &&
          (order.salvageRecipe !== true || !this.starterDeck)) ||
        (order.humanoidRepair !== undefined &&
          (!this.starterDeck ||
            order.roomId !== 'humanoid' ||
            order.humanoidRepair !== 'advanced' ||
            !Number.isSafeInteger(order.part) ||
            (order.part ?? -1) < 0 ||
            (order.part ?? 3) >= humanoidRepairMaterials.length ||
            ((order.part ?? 0) < humanoidRepairMaterials.length - 1 && order.progress !== 0))) ||
        (order.part !== undefined && order.humanoidRepair !== 'advanced') ||
        (order.pipRepair !== undefined &&
          (!this.starterDeck ||
            order.roomId !== 'pip' ||
            !['cargo', 'carried', 'workshop'].includes(order.pipRepair) ||
            (order.pipRepair !== 'cargo' && !order.collected) ||
            (order.pipRepair !== 'workshop' && order.progress !== 0))) ||
        seen.has(order.roomId) ||
        (this.starterDeck && order.roomId === 'collection') ||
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
        order.progress >= recipe.seconds ||
        (!order.collected && (order.progress !== 0 || recipe.quantity === 0))
      ) {
        throw new Error('Invalid restoration order');
      }
      if (recipe.prerequisites.some((id) => this.ship.lockedRooms?.has(id))) {
        throw new Error('Invalid restoration prerequisites');
      }
      seen.add(order.roomId);
      if (
        (!order.collected || order.humanoidRepair === 'advanced') &&
        !this.reserveMaterials(order)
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
