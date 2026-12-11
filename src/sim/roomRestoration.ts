import {
  modularRoomIds,
  roomNames,
  starterRooms,
  stationFor,
} from '../content/home.ts';
import type {
  Inventory,
} from './inventory.ts';
import type {
  Destination,
  Journey,
} from './journey.ts';
import {
  contains,
  type Ship,
} from './ship.ts';

// Initial restoration slice. Other room systems are deliberately not given fake unlocks.
const recipes = {
  storage: { scrap: 0, seconds: 10 },
  smelter: { scrap: 3, seconds: 15 },
} as const;
type RestorableRoom = keyof typeof recipes;
type RestorationOrder = {
  roomId: RestorableRoom;
  progress: number;
  collected: boolean;
};
type RestorationSnapshot = {
  locked: string[];
  orders: RestorationOrder[];
  recoveredScrap: boolean;
};

function supported(id: string): id is RestorableRoom {
  return Object.hasOwn(recipes, id);
}

export class RoomRestoration {
  private orders: RestorationOrder[] = [];
  private recoveredScrap = false;
  private readonly ship: Ship;
  private readonly inventory: Inventory;

  constructor(ship: Ship, inventory: Inventory) {
    this.ship = ship;
    this.inventory = inventory;
  }

  get rows() {
    return this.orders.map((order) => ({
      id: order.roomId,
      label: 'Restore ' + (roomNames[order.roomId] ?? order.roomId),
      progress: order.progress / recipes[order.roomId].seconds,
      status: order.collected ? 'Restoring' : 'Awaiting materials',
    }));
  }

  get active(): boolean { return this.orders.length > 0; }

  readout(roomId: string) {
    const locked = this.ship.lockedRooms?.has(roomId) ?? false;
    const recipe = supported(roomId) ? recipes[roomId] : undefined;
    const order = this.orders.find((entry) => entry.roomId === roomId);
    return {
      roomId,
      name: roomNames[roomId] ?? roomId,
      locked,
      supported: !!recipe,
      queued: !!order,
      collected: order?.collected ?? false,
      required: recipe?.scrap ?? 0,
      available: this.inventory.view('scrap').available,
      seconds: recipe?.seconds ?? 0,
      progress: order && recipe ? order.progress / recipe.seconds : locked ? 0 : 1,
      canOrder: locked && !!recipe && !order && this.inventory.view('scrap').available >= recipe.scrap,
      canRecoverScrap: this.ship.layoutId === 'home-v4' && roomId === 'storage' && !locked && !this.recoveredScrap,
    };
  }

  request(roomId: string): boolean {
    if (!supported(roomId) || !this.readout(roomId).canOrder) return false;
    const recipe = recipes[roomId];
    if (recipe.scrap && !this.inventory.reserve('restore:' + roomId, 'scrap', recipe.scrap)) return false;
    this.orders.push({ roomId, progress: 0, collected: recipe.scrap === 0 });
    return true;
  }

  cancel(roomId: string): boolean {
    const order = this.orders.find((entry) => entry.roomId === roomId);
    if (!order || (order.collected && recipes[order.roomId].scrap > 0)) return false;
    this.inventory.release('restore:' + roomId);
    this.orders = this.orders.filter((entry) => entry !== order);
    return true;
  }

  // Cargo cleanup exposes scrap already aboard, with no mining or resource prerequisite.
  recoverScrap(): boolean {
    if (!this.readout('storage').canRecoverScrap) return false;
    this.inventory.deposit('scrap', 5);
    this.recoveredScrap = true;
    return true;
  }

  destination(travel: Journey): Destination | null {
    for (const order of this.orders) {
      if (!order.collected) {
        const stock = stationFor('coffin', this.ship);
        if (stock && travel.canReach(stock)) return { ...stock, id: 'restore:' + order.roomId + ':collect' };
        continue;
      }
      const spine = this.ship.rooms.find((room) => room.id === 'main-corridor');
      const hatch = this.ship.doors.find((door) => door.roomIds.includes(order.roomId));
      const tile = hatch?.tiles[0];
      if (!spine || !tile) continue;
      const approach = { x: tile.x, y: tile.y < spine.y ? spine.y : spine.y + spine.height - 1 };
      if (!contains(spine, approach)) continue;
      const goal = { id: 'restore:' + order.roomId + ':work', tiles: [approach], facing: tile.y < spine.y ? 'north' : 'south' } as const;
      if (travel.canReach(goal)) return goal;
    }
    return null;
  }

  work(travel: Journey, seconds: number): boolean {
    const target = this.destination(travel);
    if (!target || travel.active?.id !== target.id || travel.state !== 'arrived' || travel.yielded ||
      !target.tiles.some((point) => point.x === travel.position.x && point.y === travel.position.y)) return false;
    const order = this.orders.find((entry) => target.id.startsWith('restore:' + entry.roomId + ':'));
    if (!order) return false;
    const recipe = recipes[order.roomId];
    if (!order.collected) {
      if (this.inventory.withdraw('restore:' + order.roomId, 'scrap', recipe.scrap)) order.collected = true;
      travel.cancel();
      return true;
    }
    order.progress = Math.min(recipe.seconds, order.progress + seconds);
    if (order.progress >= recipe.seconds - 1e-8) {
      this.ship.lockedRooms?.delete(order.roomId);
      const hatch = this.ship.doors.find((door) => door.roomIds.includes(order.roomId));
      if (hatch) hatch.open = true;
      this.orders = this.orders.filter((entry) => entry !== order);
      travel.cancel();
      return true;
    }
    return false;
  }

  get cargo(): 'scrap' | null {
    return this.orders.some((order) => order.collected && recipes[order.roomId].scrap > 0 && order.progress === 0) ? 'scrap' : null;
  }

  snapshot(): RestorationSnapshot {
    return { locked: [...(this.ship.lockedRooms ?? [])], orders: this.orders.map((entry) => ({ ...entry })), recoveredScrap: this.recoveredScrap };
  }

  restoreLocks(saved: RestorationSnapshot): void {
    if (!this.ship.lockedRooms || !Array.isArray(saved.locked) || new Set(saved.locked).size !== saved.locked.length ||
      saved.locked.some((id) => !(modularRoomIds as readonly string[]).includes(id) || (starterRooms as readonly string[]).includes(id))) throw new Error('Invalid room locks');
    this.ship.lockedRooms.clear();
    for (const id of saved.locked) this.ship.lockedRooms.add(id);
  }

  restore(saved: RestorationSnapshot): void {
    if (!Array.isArray(saved.orders) || typeof saved.recoveredScrap !== 'boolean') throw new Error('Invalid restoration save');
    const seen = new Set<string>();
    for (const order of saved.orders) {
      if (!supported(order.roomId) || seen.has(order.roomId) || !this.ship.lockedRooms?.has(order.roomId) ||
        typeof order.collected !== 'boolean' || !Number.isFinite(order.progress) || order.progress < 0 || order.progress >= recipes[order.roomId].seconds ||
        (!order.collected && (order.progress !== 0 || recipes[order.roomId].scrap === 0))) throw new Error('Invalid restoration order');
      seen.add(order.roomId);
      if (!order.collected && !this.inventory.reserve('restore:' + order.roomId, 'scrap', recipes[order.roomId].scrap)) throw new Error('Invalid restoration reservation');
    }
    if (saved.recoveredScrap && this.ship.lockedRooms?.has('storage')) throw new Error('Scrap recovered before storage restoration');
    this.orders = saved.orders.map((entry) => ({ ...entry }));
    this.recoveredScrap = saved.recoveredScrap;
  }
}
