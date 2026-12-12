import {
  expansionEquipment,
  expansionModuleNames,
  isExpansionRoomKind,
} from '../content/expansionEquipment.ts';
import {
  stationFor,
} from '../content/home.ts';
import {
  type BlueprintPlacement,
  compactRoomCount,
  compactRoomLimit,
  isCorridorKind,
  type PlacedBlueprint,
  planConstruction,
  replaceGeometry,
  suggestedPlacement,
} from './constructionLayout.ts';
import type {
  Inventory,
  MaterialId,
} from './inventory.ts';
import type {
  Destination,
  Journey,
} from './journey.ts';
import type {
  Ship,
} from './ship.ts';

export const buildCatalog = {
  workshop: 'Workshop module',
  storage: 'Storage module',
  hullRoom: 'Hull room',
  ...expansionModuleNames,
  'corridor-straight': 'Straight corridor',
  'corridor-corner': 'Corner corridor',
  'corridor-tee': 'T-junction corridor',
  'corridor-cross': 'Cross corridor',
} as const;
export type BuildKind = keyof typeof buildCatalog;
export const buildDuration = 10;

export function buildSeconds(kind: BuildKind, compact: boolean): number {
  if (!compact) return buildDuration;
  return isCorridorKind(kind) ? 1 / 30 : 180;
}

export function buildQuantity(kind: BuildKind): number {
  return kind === 'hullRoom' ? 3 : 1;
}

export function buildMaterial(kind: BuildKind): MaterialId {
  if (kind === 'hullRoom') return 'metalPlate';
  return kind === 'robotBay' || kind === 'probeBay' ? 'metalRod' : 'ironBar';
}

export type BuildOrder = {
  readonly id: string;
  readonly kind: BuildKind;
  readonly reserved: boolean;
  readonly placement?: BlueprintPlacement;
  readonly stage?: 'carrying' | 'building';
  readonly progress?: number;
  readonly paused?: boolean;
};
type SavedOrder = Omit<BuildOrder, 'reserved'>;
type BuildSnapshot = {
  orders: SavedOrder[];
  nextId: number;
  completed?: PlacedBlueprint[];
  inspection?: string;
};

function validateSnapshot(saved: BuildSnapshot, compact: boolean): void {
  if (
    !saved ||
    !Array.isArray(saved.orders) ||
    (saved.completed !== undefined && !Array.isArray(saved.completed)) ||
    !Number.isSafeInteger(saved.nextId) ||
    saved.nextId < 1
  ) {
    throw new Error('Invalid construction snapshot');
  }
  const ids = new Set<string>();
  const expansionKinds = new Set<BuildKind>();
  for (const order of [...saved.orders, ...(saved.completed ?? [])]) {
    if (!order || typeof order.id !== 'string') throw new Error('Invalid saved blueprint');
    const number = Number(order.id.slice(6));
    if (
      order.id !== `build-${number}` ||
      !Number.isSafeInteger(number) ||
      number < 1 ||
      number >= saved.nextId ||
      ids.has(order.id) ||
      !Object.hasOwn(buildCatalog, order.kind)
    ) {
      throw new Error('Invalid saved blueprint');
    }
    if (isExpansionRoomKind(order.kind)) {
      if (expansionKinds.has(order.kind)) throw new Error('Duplicate saved expansion module');
      expansionKinds.add(order.kind);
    }
    ids.add(order.id);
  }
  if (saved.orders.filter((order) => order.placement !== undefined).length > 1)
    throw new Error('Multiple saved construction sites');
  for (const order of saved.orders) {
    if (
      (order.paused !== undefined && typeof order.paused !== 'boolean') ||
      (order.paused && order.stage === 'carrying')
    )
      throw new Error('Invalid construction pause state');
    if (order.placement !== undefined && !order.placement)
      throw new Error('Invalid saved construction site');
    if (order.stage === undefined) {
      if (order.progress !== undefined && order.progress !== 0)
        throw new Error('Invalid saved construction progress');
      continue;
    }
    if (
      !order.placement ||
      !['carrying', 'building'].includes(order.stage) ||
      !Number.isFinite(order.progress) ||
      (order.progress ?? -1) < 0 ||
      (order.progress ?? 0) >= buildSeconds(order.kind, compact) ||
      (order.stage === 'carrying' && order.progress !== 0)
    ) {
      throw new Error('Invalid saved construction progress');
    }
  }
  if (
    saved.inspection !== undefined &&
    !saved.completed?.some((entry) => 'module-' + entry.id === saved.inspection)
  ) {
    throw new Error('Invalid inspection');
  }
}

export class BuildQueue {
  private readonly inventory: Inventory;
  private readonly base: Ship | undefined;
  private readonly world: Ship | undefined;
  private orders: BuildOrder[] = [];
  private completed: PlacedBlueprint[] = [];
  private inspection: string | null = null;
  private nextId = 1;
  private changeCount = 0;

  constructor(inventory: Inventory, world?: Ship) {
    this.inventory = inventory;
    this.world = world;
    this.base = world ? { ...world } : undefined;
  }

  get rows(): readonly BuildOrder[] {
    return this.orders;
  }
  get revision(): number {
    return this.changeCount;
  }
  get carried(): boolean {
    return this.carriedMaterial !== null;
  }
  get carriedMaterial(): MaterialId | null {
    const order = this.orders.find((entry) => entry.stage === 'carrying');
    return order ? buildMaterial(order.kind) : null;
  }
  get active(): boolean {
    return (
      this.inspection !== null ||
      this.orders.some((order) => order.stage !== undefined && !order.paused)
    );
  }
  get blueprints(): readonly PlacedBlueprint[] {
    return this.orders.flatMap((order) =>
      order.placement ? [{ ...order.placement, id: order.id, kind: order.kind }] : []);
  }

  canAdd(kind: BuildKind): boolean {
    if (!Object.hasOwn(buildCatalog, kind) || (kind === 'hullRoom' && !this.world?.starterDeck))
      return false;
    if (this.world?.starterDeck && !isCorridorKind(kind)) {
      const awaiting = this.orders.filter((entry) => !isCorridorKind(entry.kind)).length;
      if (compactRoomCount(this.world) + awaiting >= compactRoomLimit) return false;
    }
    if (!isExpansionRoomKind(kind)) return true;
    return (
      this.world?.starterDeck === true &&
      !this.orders.some((order) => order.kind === kind) &&
      !this.completed.some((entry) => entry.kind === kind)
    );
  }

  add(kind: BuildKind): void {
    if (!this.canAdd(kind)) throw new Error('Unavailable blueprint');
    this.orders.push({ id: `build-${this.nextId++}`, kind, reserved: false });
    this.allocate();
    this.changeCount++;
  }

  suggested(id: string): BlueprintPlacement | null {
    const order = this.orders.find((entry) => entry.id === id);
    const world = this.world;
    return order && world ? suggestedPlacement(world, order.kind, id) : null;
  }

  canPlace(id: string, placement: BlueprintPlacement): boolean {
    const order = this.orders.find((entry) => entry.id === id);
    if (!order || order.stage || !this.world) return false;
    const plan = planConstruction(this.world, { ...placement, id, kind: order.kind });
    if (!plan) return false;
    // Only one pending physical site at a time. Other orders can still reserve material.
    return !this.orders.some((entry) => entry.id !== id && entry.placement);
  }

  place(id: string, placement: BlueprintPlacement): boolean {
    if (!this.canPlace(id, placement)) return false;
    this.orders = this.orders.map((order) =>
      order.id === id ? { ...order, placement: { ...placement } } : order);
    this.changeCount++;
    return true;
  }

  move(id: string, index: number): void {
    const from = this.orders.findIndex((order) => order.id === id);
    if (
      from < 0 ||
      this.orders[from]?.stage !== undefined ||
      !Number.isSafeInteger(index) ||
      index < 0 ||
      index >= this.orders.length ||
      from === index
    )
      return;
    const [order] = this.orders.splice(from, 1);
    if (!order) return;
    this.orders.splice(index, 0, order);
    this.allocate();
    this.changeCount++;
  }

  setPaused(id: string, paused: boolean): boolean {
    const order = this.orders.find((entry) => entry.id === id);
    if (!order || order.stage === 'carrying' || !!order.paused === paused) return false;
    this.replace(order, { ...order, paused });
    return true;
  }

  cancel(id: string): boolean {
    const index = this.orders.findIndex((order) => order.id === id);
    if (index < 0 || this.orders[index]?.stage) return false;
    this.inventory.release('construction:' + id);
    this.orders.splice(index, 1);
    this.allocate();
    this.changeCount++;
    return true;
  }

  allocate(): void {
    const eligible = this.orders.filter((order) => !order.stage);
    const availability = new Map<MaterialId, number>();
    for (const order of eligible) {
      const material = buildMaterial(order.kind);
      const capacity = availability.get(material) ?? this.inventory.view(material).available;
      availability.set(material, capacity + (order.reserved ? buildQuantity(order.kind) : 0));
    }
    const current = eligible.every((order) => {
      const material = buildMaterial(order.kind);
      const capacity = availability.get(material) ?? 0;
      const quantity = buildQuantity(order.kind);
      if (capacity >= quantity) availability.set(material, capacity - quantity);
      return order.reserved === capacity >= quantity;
    });
    if (current) return;
    for (const order of eligible) this.inventory.release('construction:' + order.id);
    this.orders = this.orders.map((order) =>
      order.stage
        ? order
        : {
          ...order,
          reserved: this.inventory.reserve(
            'construction:' + order.id,
            buildMaterial(order.kind),
            buildQuantity(order.kind),
          ),
        });
    this.changeCount++;
  }

  destination(travel: Journey): Destination | null {
    if (this.inspection && this.world) {
      const room = this.world.rooms.find((entry) => entry.id === this.inspection);
      if (room) {
        const equipment = expansionEquipment(room);
        const goal: Destination = {
          id: 'inspect:' + room.id,
          tiles: equipment?.station.tiles ?? [
            { x: room.x + Math.floor(room.width / 2), y: room.y + Math.floor(room.height / 2) },
          ],
          facing: 'south',
        };
        if (travel.canReach(goal)) return goal;
      }
    }
    const order =
      this.orders.find((entry) => entry.stage && !entry.paused) ??
      this.orders.find((entry) => entry.placement && entry.reserved && !entry.paused);
    if (!order?.placement || !this.world) return null;
    const plan = planConstruction(this.world, {
      ...order.placement,
      id: order.id,
      kind: order.kind,
    });
    if (!plan) return null;
    const buildPoint: Destination = {
      id: order.id + ':site',
      tiles: [plan.approach],
      facing: 'north',
    };
    if (!travel.canReach(buildPoint)) return null;
    if (order.stage) return buildPoint;
    const coffin = stationFor('coffin', this.world);
    return coffin && travel.canReach(coffin) ? { ...coffin, id: order.id + ':collect' } : null;
  }

  work(travel: Journey, seconds: number, canInstall: (ship: Ship) => boolean = () => true): void {
    if (
      this.inspection &&
      travel.state === 'arrived' &&
      travel.active?.id === 'inspect:' + this.inspection
    ) {
      const target = this.destination(travel);
      if (
        target?.id === travel.active.id &&
        target.tiles.some((point) => point.x === travel.position.x && point.y === travel.position.y)
      ) {
        this.inspection = null;
        this.changeCount++;
        travel.cancel();
        return;
      }
    }
    const order = this.orders.find((entry) => travel.active?.id.startsWith(entry.id + ':'));
    if (!order?.placement || order.paused || !this.world || travel.state !== 'arrived') return;
    const destination = this.destination(travel);
    if (
      !destination ||
      destination.id !== travel.active?.id ||
      !destination.tiles.some(
        (point) => point.x === travel.position.x && point.y === travel.position.y,
      )
    )
      return;
    if (!order.stage) {
      if (
        !this.inventory.withdraw(
          'construction:' + order.id,
          buildMaterial(order.kind),
          buildQuantity(order.kind),
        )
      )
        return;
      this.replace(order, { ...order, reserved: false, stage: 'carrying', progress: 0 });
      return;
    }
    if (order.stage === 'carrying') {
      this.replace(order, { ...order, stage: 'building' });
      return;
    }
    const duration = buildSeconds(order.kind, this.world.starterDeck === true);
    const progress = Math.min(duration, (order.progress ?? 0) + seconds);
    if (progress < duration - 1e-8) {
      this.orders = this.orders.map((entry) =>
        entry.id === order.id ? { ...order, progress } : entry);
      if (Math.floor(progress * 10) !== Math.floor((order.progress ?? 0) * 10)) this.changeCount++;
      return;
    }
    const blueprint = { ...order.placement, id: order.id, kind: order.kind };
    const plan = planConstruction(this.world, blueprint);
    if (!plan || !canInstall(plan.ship)) return;
    replaceGeometry(this.world, plan.ship);
    this.completed.push(blueprint);
    this.inspection = plan.room.id;
    this.orders = this.orders.filter((entry) => entry.id !== order.id);
    this.changeCount++;
    this.allocate();
  }

  private replace(order: BuildOrder, next: BuildOrder): void {
    this.orders = this.orders.map((entry) => (entry.id === order.id ? next : entry));
    this.changeCount++;
  }

  snapshot(): BuildSnapshot {
    return {
      orders: this.orders.map(({ id, kind, placement, stage, progress, paused }) => ({
        id,
        kind,
        ...(placement !== undefined ? { placement: { ...placement } } : {}),
        ...(stage !== undefined ? { stage } : {}),
        ...(progress !== undefined ? { progress } : {}),
        ...(paused !== undefined ? { paused } : {}),
      })),
      nextId: this.nextId,
      ...(this.completed.length
        ? { completed: this.completed.map((entry) => ({ ...entry })) }
        : {}),
      ...(this.inspection ? { inspection: this.inspection } : {}),
    };
  }

  restoreGeometry(saved: BuildSnapshot): void {
    validateSnapshot(saved, this.world?.starterDeck === true);
    if (!this.world || !this.base) return;
    let geometry = this.base;
    for (const blueprint of saved.completed ?? []) {
      if (!Object.hasOwn(buildCatalog, blueprint.kind))
        throw new Error('Invalid completed blueprint');
      const plan = planConstruction(geometry, blueprint);
      if (!plan) throw new Error('Invalid completed room geometry');
      geometry = plan.ship;
    }
    replaceGeometry(this.world, geometry);
  }

  restore(saved: BuildSnapshot): void {
    validateSnapshot(saved, this.world?.starterDeck === true);
    if (
      !this.world?.starterDeck &&
      saved.orders.some((order) => order.kind === 'hullRoom' || isExpansionRoomKind(order.kind))
    )
      throw new Error('Saved expansion requires the compact deck');
    if (
      this.world?.starterDeck &&
      compactRoomCount(this.world) +
        saved.orders.filter((order) => !isCorridorKind(order.kind)).length >
        compactRoomLimit
    )
      throw new Error('Compact room limit exceeded');
    for (const order of saved.orders) {
      if (
        order.placement &&
        (!this.world ||
          !planConstruction(this.world, { ...order.placement, id: order.id, kind: order.kind }))
      ) {
        throw new Error('Invalid saved construction site');
      }
    }
    for (const order of this.orders) this.inventory.release('construction:' + order.id);
    this.orders = saved.orders.map((order) => ({
      ...order,
      ...(order.placement ? { placement: { ...order.placement } } : {}),
      reserved: false,
    }));
    this.completed = (saved.completed ?? []).map((entry) => ({ ...entry }));
    this.inspection = saved.inspection ?? null;
    this.nextId = saved.nextId;
    this.allocate();
    this.changeCount++;
  }
}
