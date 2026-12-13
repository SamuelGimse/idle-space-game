import {
  expansionEquipment,
  expansionModuleNames,
  isExpansionRoomKind,
} from '../content/expansionEquipment.ts';
import {
  stationFor,
} from '../content/home.ts';
import {
  isIndustryRoomKind,
} from '../content/industryRooms.ts';
import type {
  MaterialAmount,
} from '../content/materials.ts';
import {
  recipeFor,
  recipeInputs,
} from '../content/recipes.ts';
import {
  type BlueprintPlacement,
  compactRoomCount,
  compactRoomLimit,
  type ConstructionPlan,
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
export const roomRecipeIds = {
  'industry-cargo-hold': 'R05',
  'industry-workshop': 'R16',
  'industry-dispatch-hub': 'R59',
} as const;

export function buildSeconds(kind: BuildKind, compact: boolean): number {
  if (!compact) return buildDuration;
  if (Object.hasOwn(roomRecipeIds, kind))
    return recipeFor(roomRecipeIds[kind as keyof typeof roomRecipeIds]).durationSeconds;
  return isCorridorKind(kind) ? 1 / 30 : 180;
}

export function buildInputs(kind: BuildKind): readonly MaterialAmount[] {
  if (Object.hasOwn(roomRecipeIds, kind))
    return recipeInputs(recipeFor(roomRecipeIds[kind as keyof typeof roomRecipeIds]));
  if (isIndustryRoomKind(kind))
    return [
      { material: 'ironBar', quantity: 2 },
      { material: 'copperBar', quantity: 1 },
    ];
  return [{ material: buildMaterial(kind), quantity: buildQuantity(kind) }];
}

export function buildQuantity(kind: BuildKind): number {
  if (Object.hasOwn(roomRecipeIds, kind)) return buildInputs(kind)[0]?.quantity ?? 1;
  if (isIndustryRoomKind(kind)) return 2;
  if (kind === 'droneDock') return 2;
  return kind === 'hullRoom' || kind === 'alienResearchLab' ? 3 : 1;
}

export function buildMaterial(kind: BuildKind): MaterialId {
  if (Object.hasOwn(roomRecipeIds, kind)) return buildInputs(kind)[0]?.material ?? 'ironBar';
  // The basic package pays for the hatch mechanism and one drone using current craft outputs.
  if (kind === 'droneDock') return 'mechanicalPart';
  if (kind === 'hullRoom' || kind === 'alienResearchLab') return 'metalPlate';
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
  readonly finish?: BuildFinish;
};
export type BuildFinish = 'inspect' | 'repeat' | 'modules' | 'onsite';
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
    ids.add(order.id);
  }
  if (saved.orders.filter((order) => order.stage === 'carrying').length > 1)
    throw new Error('Multiple saved construction loads');
  for (const order of saved.orders) {
    if (
      order.finish !== undefined &&
      (!compact ||
        !['inspect', 'repeat', 'modules', 'onsite'].includes(order.finish) ||
        !order.stage)
    )
      throw new Error('Invalid construction finish method');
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
  private readonly prefers: ((kind: BuildKind) => boolean) | undefined;
  private readonly finishMethod: ((kind: BuildKind) => BuildFinish) | undefined;
  private orders: BuildOrder[] = [];
  private completed: PlacedBlueprint[] = [];
  private inspection: string | null = null;
  private nextId = 1;
  private changeCount = 0;

  constructor(
    inventory: Inventory,
    world?: Ship,
    prefers?: (kind: BuildKind) => boolean,
    finishMethod?: (kind: BuildKind) => BuildFinish,
    private readonly capacity: () => number = () => compactRoomLimit,
  ) {
    this.inventory = inventory;
    this.finishMethod = finishMethod;
    this.prefers = prefers;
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

  get sections() {
    return this.completed.map(({ id, kind }) => ({ id, label: buildCatalog[kind] }));
  }

  sectionPlacement(id: string): BlueprintPlacement | undefined {
    const section = this.completed.find((entry) => entry.id === id);
    if (!section) return undefined;
    const { x, y, rotation, mirrored, lane } = section;
    return { x, y, rotation, mirrored, ...(lane === undefined ? {} : { lane }) };
  }

  relocationPreview(id: string, placement: BlueprintPlacement): ConstructionPlan | null {
    const section = this.completed.find((entry) => entry.id === id);
    if (!section || !this.base || !this.world) return null;
    let ship = this.base;
    let relocated: ConstructionPlan | null = null;
    for (const blueprint of this.completed) {
      const plan = planConstruction(
        ship,
        blueprint.id === id ? { ...section, ...placement } : blueprint,
      );
      if (!plan) return null;
      if (blueprint.id === id) relocated = plan;
      ship = plan.ship;
    }
    // Check against current access, which may differ from the initial locked-room set.
    if (this.world.lockedRooms) ship = { ...ship, lockedRooms: this.world.lockedRooms };
    const previous = new Map(this.world.doors.map((door) => [door.id, door]));
    ship = {
      ...ship,
      doors: ship.doors.map((door) => ({
        ...door,
        open: previous.get(door.id)?.open ?? door.open,
      })),
    };
    const pending = this.blueprints;
    if (
      !relocated ||
      pending.some((blueprint, index) => !this.fitsSites(ship, blueprint, pending.slice(index + 1)))
    )
      return null;
    const door = ship.doors.find((entry) => entry.id === relocated?.door.id);
    return door ? { ...relocated, ship, door } : null;
  }

  relocate(
    id: string,
    placement: BlueprintPlacement,
    allowed: (plan: ConstructionPlan) => boolean,
  ): boolean {
    const plan = this.relocationPreview(id, placement);
    if (!plan || !this.world || !allowed(plan)) return false;
    replaceGeometry(this.world, plan.ship);
    this.completed = this.completed.map((entry) =>
      entry.id === id ? { ...entry, ...placement } : entry);
    this.changeCount++;
    return true;
  }

  canAdd(kind: BuildKind): boolean {
    if (!Object.hasOwn(buildCatalog, kind) || (kind === 'hullRoom' && !this.world?.starterDeck))
      return false;
    if (this.world?.starterDeck && !isCorridorKind(kind)) {
      const awaiting = this.orders.filter((entry) => !isCorridorKind(entry.kind)).length;
      if (compactRoomCount(this.world) + awaiting >= this.capacity()) return false;
    }
    if (!isExpansionRoomKind(kind)) return true;
    return this.world?.starterDeck === true;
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
    if (!order || order.stage || !world) return null;
    return (
      order.placement ??
      suggestedPlacement(world, order.kind, id, (placement) => this.canPlace(id, placement))
    );
  }

  canPlace(id: string, placement: BlueprintPlacement): boolean {
    const order = this.orders.find((entry) => entry.id === id);
    const world = this.world;
    return (
      !!order &&
      !order.stage &&
      !!world &&
      this.fitsSites(world, { ...placement, id, kind: order.kind }, this.blueprints)
    );
  }

  private fitsSites(
    world: Ship,
    blueprint: PlacedBlueprint,
    others: readonly PlacedBlueprint[],
  ): boolean {
    const plan = planConstruction(world, blueprint);
    return (
      !!plan &&
      others.every(
        (other) =>
          other.id === blueprint.id || this.independentSites(world, blueprint, plan, other),
      )
    );
  }

  private independentSites(
    world: Ship,
    blueprint: PlacedBlueprint,
    plan: ConstructionPlan,
    other: PlacedBlueprint,
  ): boolean {
    const otherPlan = planConstruction(world, other);
    // Either site may finish first, regardless of queue changes or a pause.
    return (
      !!otherPlan &&
      !!planConstruction(plan.ship, other) &&
      !!planConstruction(otherPlan.ship, blueprint)
    );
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
    const previous = this.orders.map((order) => order.reserved);
    for (const order of this.orders)
      if (!order.stage) this.inventory.release('construction:' + order.id);
    this.orders = this.orders.map((order) =>
      order.stage
        ? order
        : {
          ...order,
          reserved: this.inventory.reserveMany(
            'construction:' + order.id,
            buildInputs(order.kind),
          ),
        });
    if (this.orders.some((order, index) => order.reserved !== previous[index])) this.changeCount++;
  }

  destination(travel: Journey): Destination | null {
    const load = this.orders.find((entry) => entry.stage === 'carrying');
    if (load) return this.siteDestination(load, travel);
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
    for (const order of this.orders) {
      if (order.stage !== 'building' || order.paused) continue;
      const site = this.siteDestination(order, travel);
      if (site) return site;
    }
    if (!this.world) return null;
    const coffin = stationFor('coffin', this.world);
    if (!coffin || !travel.canReach(coffin)) return null;
    const available = (entry: BuildOrder) =>
      entry.reserved && !entry.paused && this.siteDestination(entry, travel);
    const preferred = this.orders.find((entry) => this.prefers?.(entry.kind) && available(entry));
    const order = preferred ?? this.orders.find(available);
    return order ? { ...coffin, id: order.id + ':collect' } : null;
  }

  private siteDestination(order: BuildOrder, travel: Journey): Destination | null {
    if (!order.placement || !this.world) return null;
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
    return travel.canReach(buildPoint) ? buildPoint : null;
  }

  work(
    travel: Journey,
    seconds: number,
    canInstall: (ship: Ship) => boolean = () => true,
    onBuild?: (work: number) => void,
  ): void {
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
      if (!this.inventory.withdrawMany('construction:' + order.id, buildInputs(order.kind))) return;
      const finish = this.finishMethod?.(order.kind) ?? 'inspect';
      this.replace(order, {
        ...order,
        reserved: false,
        stage: 'carrying',
        progress: 0,
        ...(finish !== 'inspect' ? { finish } : {}),
      });
      return;
    }
    if (order.stage === 'carrying') {
      this.replace(order, { ...order, stage: 'building' });
      return;
    }
    const duration = buildSeconds(order.kind, this.world.starterDeck === true);
    const before = order.progress ?? 0;
    const progress = Math.min(duration, before + seconds);
    if (progress < duration - 1e-8) {
      this.orders = this.orders.map((entry) =>
        entry.id === order.id ? { ...order, progress } : entry);
      if (Math.floor(progress * 10) !== Math.floor(before * 10)) this.changeCount++;
      onBuild?.(progress - before);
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
    const finish = order.finish ?? 'inspect';
    const chain = this.orders.some(
      (next) =>
        next.reserved &&
        !next.paused &&
        (finish === 'repeat'
          ? next.kind === order.kind
          : finish === 'modules' && isExpansionRoomKind(next.kind)) &&
        !!this.siteDestination(next, travel),
    );
    if (finish === 'onsite' || chain) this.inspection = null;
    onBuild?.(duration - before);
  }

  private replace(order: BuildOrder, next: BuildOrder): void {
    this.orders = this.orders.map((entry) => (entry.id === order.id ? next : entry));
    this.changeCount++;
  }

  snapshot(): BuildSnapshot {
    return {
      orders: this.orders.map(({ id, kind, placement, stage, progress, paused, finish }) => ({
        id,
        kind,
        ...(placement !== undefined ? { placement: { ...placement } } : {}),
        ...(stage !== undefined ? { stage } : {}),
        ...(progress !== undefined ? { progress } : {}),
        ...(paused !== undefined ? { paused } : {}),
        ...(finish !== undefined ? { finish } : {}),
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
        this.capacity()
    )
      throw new Error('Compact room limit exceeded');
    const placed = saved.orders.flatMap(({ id, kind, placement }) =>
      placement ? [{ ...placement, id, kind }] : []);
    for (const [index, blueprint] of placed.entries()) {
      if (!this.world || !this.fitsSites(this.world, blueprint, placed.slice(index + 1)))
        throw new Error('Invalid saved construction site');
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
