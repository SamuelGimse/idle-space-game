import {
  type Station,
  stationFor,
} from '../content/home.ts';
import {
  workDefinition,
} from '../content/workCatalog.ts';
import type {
  DomesticMeals,
} from './domesticMeals.ts';
import type {
  EllieGame,
} from './elliePlay.ts';
import type {
  EllieRoutine,
} from './ellieRoutine.ts';
import {
  computer,
  computerCapacity,
  terminalAvailable,
} from './equipment.ts';
import {
  type FamilyEventId,
  FamilyRoutine,
} from './family.ts';
import type {
  Destination,
  Journey,
} from './journey.ts';
import {
  priorityRank,
} from './orderPriority.ts';
import {
  isMachineAutomaticOrder,
  type ProductionOrders,
  type TransportTask,
} from './production.ts';

export type CrewPhase = 'sleep' | 'work' | FamilyEventId;
export type OrderPriority = 'high' | 'normal' | 'low';
export type CrewOrder = {
  readonly id: number;
  readonly stationId: Station['id'];
  readonly priority: OrderPriority;
  readonly progressSeconds: number;
  readonly paused?: boolean;
};

type Job = {
  readonly source: 'manual' | 'maintenance' | 'harvest' | 'computer' | 'leisure';
  order: CrewOrder;
};

const dayMinutes = 24 * 60;
const autonomousStationIds = ['reactor', 'garden', 'furnace', 'tools', 'desk'] as const;
const maintenanceCooldownMinutes = 90;
const leisureStations = ['coffee', 'television', 'armchair', 'bookshelf', 'diningChair'] as const;
const priorities: Record<OrderPriority, number> = { high: 0, normal: 1, low: 2 };
const freeTime: readonly (EllieGame | 'garden' | 'television')[] = [
  'garden',
  'football',
  'draw',
  'sing',
  'dance',
  'television',
  'run-circle',
  'paper-plane',
  'jump-bunk',
  'fly',
  'bubbles',
  'teddy-tea',
  'hopscotch',
];

function normalizeMinute(minute: number): number {
  return ((minute % dayMinutes) + dayMinutes) % dayMinutes;
}

export function crewPhase(minute: number): CrewPhase {
  const time = normalizeMinute(Math.floor(minute));
  if (time < 7 * 60) return 'sleep';
  if (time >= 12 * 60 + 30 && time < 13 * 60) return 'play-break';
  if (time >= 17 * 60 + 30 && time < 18 * 60) return 'help-ellie';
  if (time >= 18 * 60 && time < 18 * 60 + 15) return 'ellie-bedtime';
  return 'work';
}

export function elliePhase(minute: number): 'sleep' | 'play' | 'with-dad' {
  const time = normalizeMinute(Math.floor(minute));
  if (time < 7 * 60 || time >= 18 * 60) return 'sleep';
  if (time >= 12 * 60 + 30 && time < 13 * 60) return 'with-dad';
  if (time >= 17 * 60 + 30) return 'with-dad';
  return 'play';
}

export const queueCapacity = computerCapacity;

export class CrewDirector {
  private readonly travel: Journey;
  private readonly child: EllieRoutine | undefined;
  private readonly otherOrders: () => number;
  private readonly family = new FamilyRoutine();
  private orders: CrewOrder[] = [];
  private readonly pausedBackground = new Map<string, Job>();
  private nextId = 1;
  private computerLevel = 1;
  private minuteOfDay = 7 * 60;
  private activeJob: Job | null = null;
  private activeTransport: TransportTask | null = null;
  private readonly production: ProductionOrders | undefined;
  private readonly handlesTransport: () => boolean;
  private readonly externalDestination: () => Destination | null;
  private readonly externalWork: (dt: number) => void;
  private readonly productionPowered: () => boolean;
  private readonly prioritizeExternal: () => boolean;
  private readonly canHarvest: () => boolean;
  private readonly furnaceEfficiency: () => number;
  private readonly gardenGrowth: () => number;
  private readonly piloting: () => boolean;
  private readonly harvest: (stationId: Station['id']) => boolean;
  additionalGardens: () => readonly Station['id'][] = () => [];
  additionalLeisure: () => readonly Station['id'][] = () => [];
  additionalChildActivities: () => readonly Station['id'][] = () => [];
  private readonly meals: DomesticMeals | null;
  private readonly mayEat: () => boolean;
  private readonly authorizeComputerUpgrade: () => boolean;
  private readonly exclusiveWork: () => boolean;
  private lastPhase: CrewPhase = 'work';
  private autoIndex = 0;
  private leisureIndex = 0;
  private completedOrders = 0;
  private computerRequested = false;
  private computerOpen = false;
  private elapsed = 0;
  private gardenReady = true;
  private nextGardenReadyAt = 0;
  private autoHarvest = false;
  private gatheredHerbs = 0;
  private readonly lastMaintenance = new Map<string, number>();
  private retryAfter = 0;
  private nextChildChoice = 0;
  private childChoice = 0;

  constructor(
    travel: Journey,
    child?: EllieRoutine,
    otherOrders = () => 0,
    production?: ProductionOrders,
    handlesTransport = () => true,
    externalDestination: () => Destination | null = () => null,
    externalWork: (dt: number) => void = () => {},
    productionPowered: () => boolean = () => true,
    prioritizeExternal: () => boolean = () => false,
    canHarvest: () => boolean = () => true,
    harvest: (stationId: Station['id']) => boolean = () => true,
    meals: DomesticMeals | null = null,
    mayEat: () => boolean = () => true,
    authorizeComputerUpgrade: () => boolean = () => travel.ship.layoutId !== 'home-v4',
    exclusiveWork: () => boolean = () => false,
    furnaceEfficiency: () => number = () => 1,
    gardenGrowth: () => number = () => 120,
    piloting: () => boolean = () => false,
  ) {
    this.travel = travel;
    this.child = child;
    this.otherOrders = otherOrders;
    this.production = production;
    this.handlesTransport = handlesTransport;
    this.externalDestination = externalDestination;
    this.externalWork = externalWork;
    this.productionPowered = productionPowered;
    this.prioritizeExternal = prioritizeExternal;
    this.canHarvest = canHarvest;
    this.furnaceEfficiency = furnaceEfficiency;
    this.gardenGrowth = gardenGrowth;
    this.piloting = piloting;
    this.harvest = harvest;
    this.meals = meals;
    this.mayEat = mayEat;
    this.authorizeComputerUpgrade = authorizeComputerUpgrade;
    this.exclusiveWork = exclusiveWork;
  }

  snapshot() {
    return {
      orders: this.orders,
      pausedBackground: [...this.pausedBackground.entries()],
      lastMaintenance: [...this.lastMaintenance.entries()],
      family: this.family.snapshot(),
      nextId: this.nextId,
      computerLevel: this.computerLevel,
      minuteOfDay: this.minuteOfDay,
      activeJob: this.activeJob,
      activeTransport: this.activeTransport,
      lastPhase: this.lastPhase,
      autoIndex: this.autoIndex,
      leisureIndex: this.leisureIndex,
      completedOrders: this.completedOrders,
      computerRequested: this.computerRequested,
      elapsed: this.elapsed,
      gardenReady: this.gardenReady,
      nextGardenReadyAt: this.nextGardenReadyAt,
      autoHarvest: this.autoHarvest,
      gatheredHerbs: this.gatheredHerbs,
      retryAfter: this.retryAfter,
      nextChildChoice: this.nextChildChoice,
      childChoice: this.childChoice,
    };
  }

  restore(saved: ReturnType<CrewDirector['snapshot']>): void {
    const scalars = [
      saved.nextId,
      saved.computerLevel,
      saved.minuteOfDay,
      saved.autoIndex,
      saved.completedOrders,
      saved.elapsed,
      saved.nextGardenReadyAt,
      saved.gatheredHerbs,
      saved.retryAfter,
      saved.nextChildChoice,
      saved.childChoice,
    ];
    if (
      !scalars.every((value) => Number.isFinite(value) && value >= 0) ||
      !Number.isSafeInteger(saved.nextId) ||
      saved.nextId < 1 ||
      !Number.isSafeInteger(saved.computerLevel) ||
      saved.computerLevel < 1 ||
      saved.computerLevel > computer.maxLevel ||
      saved.minuteOfDay >= dayMinutes ||
      !['sleep', 'work', 'play-break', 'help-ellie', 'ellie-bedtime'].includes(saved.lastPhase)
    ) {
      throw new Error('Invalid saved crew schedule');
    }
    const roomFixtureAvailable = ({ stationId }: CrewOrder) =>
      !this.travel.ship.starterDeck || (stationId !== 'bath' && stationId !== 'toilet');
    const activeJob =
      saved.activeJob && roomFixtureAvailable(saved.activeJob.order) ? saved.activeJob : null;
    const orders = saved.orders.filter(roomFixtureAvailable);
    const pausedBackground = saved.pausedBackground.filter(([, job]) =>
      roomFixtureAvailable(job.order));
    const jobs = [
      ...orders,
      ...(activeJob ? [activeJob.order] : []),
      ...pausedBackground.map(([, job]) => job.order),
    ];
    for (const job of jobs) {
      if (
        !stationFor(job.stationId, this.travel.ship) ||
        !terminalAvailable(this.travel.ship, job.stationId) ||
        !Object.hasOwn(priorities, job.priority) ||
        !Number.isSafeInteger(job.id) ||
        job.id < 0 ||
        (job.paused !== undefined && typeof job.paused !== 'boolean') ||
        !Number.isFinite(job.progressSeconds) ||
        job.progressSeconds < 0 ||
        job.progressSeconds > workDefinition(job.stationId).duration
      ) {
        throw new Error('Invalid saved work order');
      }
    }
    const manualOrders = [...orders, ...(activeJob?.source === 'manual' ? [activeJob.order] : [])];
    const manualIds = new Set<number>();
    for (const order of manualOrders) {
      if (order.id < 1 || order.id >= saved.nextId || manualIds.has(order.id)) {
        throw new Error('Invalid saved work order counter or duplicate ID');
      }
      manualIds.add(order.id);
    }
    if (pausedBackground.some(([, job]) => job.source === 'manual')) {
      throw new Error('Invalid saved paused manual work order');
    }
    if (activeJob?.order.paused) throw new Error('Invalid paused active work order');
    if (saved.activeTransport && !this.production?.restoreTransport(saved.activeTransport))
      throw new Error('Conflicting saved transport');
    this.orders = orders.map((order) => ({ ...order }));
    this.pausedBackground.clear();
    for (const [key, job] of pausedBackground) this.pausedBackground.set(key, job);
    this.lastMaintenance.clear();
    for (const [key, time] of saved.lastMaintenance) this.lastMaintenance.set(key, time);
    this.family.restore(saved.family);
    this.computerOpen = false;
    this.nextId = saved.nextId;
    this.computerLevel = saved.computerLevel;
    this.minuteOfDay = saved.minuteOfDay;
    this.activeJob = activeJob;
    this.activeTransport = saved.activeTransport;
    this.lastPhase = saved.lastPhase;
    this.autoIndex = saved.autoIndex;
    const leisureIndex = saved.leisureIndex ?? 0;
    if (!Number.isSafeInteger(leisureIndex) || leisureIndex < 0)
      throw new Error('Invalid saved leisure state');
    this.leisureIndex = leisureIndex;
    this.completedOrders = saved.completedOrders;
    this.computerRequested = saved.computerRequested;
    this.elapsed = saved.elapsed;
    this.gardenReady = saved.gardenReady;
    this.nextGardenReadyAt = saved.nextGardenReadyAt;
    this.autoHarvest = saved.autoHarvest;
    this.gatheredHerbs = saved.gatheredHerbs;
    this.retryAfter = saved.retryAfter;
    this.nextChildChoice = saved.nextChildChoice;
    this.childChoice = saved.childChoice;
  }

  get minute(): number {
    return Math.floor(this.minuteOfDay + 1e-8) % dayMinutes;
  }

  get elapsedMinutes(): number {
    return this.elapsed;
  }

  get phase(): CrewPhase {
    if (this.piloting() || this.directedFurnaceWork()) return 'work';
    const phase = crewPhase(this.minute);
    if (phase === 'sleep' && this.travel.ship.starterDeck && this.hasNightWork()) return 'work';
    // Finish a real bedtime event even if walking took longer than its nominal window.
    if (phase === 'work' && this.family.active === 'ellie-bedtime' && !this.family.complete) {
      return 'ellie-bedtime';
    }
    return phase;
  }

  private directedFurnaceWork(): CrewOrder | undefined {
    if (!this.travel.ship.starterDeck) return undefined;
    const isInspection = (order: CrewOrder) =>
      order.stationId === 'furnace' &&
      order.priority === 'high' &&
      this.orderStatus(order) === 'Queued';
    const active = this.activeOrder;
    return active && isInspection(active) ? active : this.orders.find(isInspection);
  }

  private hasNightWork(): boolean {
    const job = this.activeJob;
    if (
      job &&
      (job.source === 'manual' || job.source === 'harvest') &&
      this.orderStatus(job.order) === 'Queued'
    )
      return true;
    if (this.availableManual() >= 0 || this.externalDestination()) return true;
    if (this.autoHarvest && this.gardenReady && this.canHarvest()) {
      const garden = stationFor('garden', this.travel.ship);
      if (garden && this.travel.canReach(garden)) return true;
    }
    const transport = this.handlesTransport()
      ? this.production?.nextTransport((id) => {
        const station = stationFor(id, this.travel.ship);
        return !!station && this.travel.canReach(station);
      })
      : null;
    return (
      !!transport &&
      (!isMachineAutomaticOrder(transport.orderId) || !!this.production?.carriedMaterial)
    );
  }

  get childPhase(): ReturnType<typeof elliePhase> {
    return elliePhase(this.minute);
  }

  get familyComplete(): boolean {
    return this.family.complete;
  }

  get childSleeping(): boolean {
    return (
      this.childPhase === 'sleep' &&
      this.child?.goal === 'bunk' &&
      this.child.arrived &&
      (this.phase !== 'ellie-bedtime' || this.family.complete)
    );
  }

  get clock(): string {
    const hour = Math.floor(this.minute / 60);
    const minute = this.minute % 60;
    return String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0');
  }

  get capacity(): number {
    return computerCapacity(this.computerLevel);
  }

  get level(): number {
    return this.computerLevel;
  }

  get queue(): readonly CrewOrder[] {
    return this.orders;
  }

  get transport(): TransportTask | null {
    return this.activeTransport;
  }

  get current(): string | null {
    return this.travel.active?.id ?? null;
  }

  get finished(): number {
    return this.completedOrders;
  }

  get herbCount(): number {
    return this.gatheredHerbs;
  }

  get plantsReady(): boolean {
    return this.gardenReady;
  }

  get harvestAutomatically(): boolean {
    return this.autoHarvest;
  }

  get activeOrder(): CrewOrder | null {
    return this.activeJob?.source === 'manual' ? this.activeJob.order : null;
  }

  get activeOrderId(): number | null {
    return this.activeOrder?.id ?? null;
  }

  get progress(): number {
    const job = this.activeJob;
    return job ? job.order.progressSeconds / workDefinition(job.order.stationId).duration : 0;
  }

  orderStatus(order: CrewOrder): string {
    if (order.paused) return 'Paused by player';
    if (!terminalAvailable(this.travel.ship, order.stationId)) return 'Terminal offline';
    const definition = workDefinition(order.stationId);
    if (definition.requirement === 'garden-ready') {
      if (!this.gardenReady) return 'Waiting for growth';
      if (!this.canHarvest()) return 'Waiting for food storage or cargo delivery';
    }
    if (definition.requirement === 'child-awake') {
      if (this.childPhase === 'sleep') return 'Waiting for Ellie to wake';
      if (this.child && !this.child.canReach('ellie')) return 'Path blocked';
    }
    const destination = stationFor(order.stationId, this.travel.ship);
    return destination && this.travel.canReach(destination) ? 'Queued' : 'Path blocked';
  }

  toggleAutoHarvest(): boolean {
    this.autoHarvest = !this.autoHarvest;
    this.retryAfter = 0;
    if (!this.autoHarvest && this.activeJob?.source === 'harvest') this.skipCurrent();
    return this.autoHarvest;
  }

  skipCurrent(): void {
    if (this.exclusiveWork()) return;
    if (this.meals?.active && this.child) {
      this.meals.cancel(this.travel, this.child, this.elapsed);
      return;
    }
    if (this.phase !== 'work' || this.activeTransport) return;
    if (this.activeJob?.source === 'maintenance') {
      this.lastMaintenance.set(this.activeJob.order.stationId, this.elapsed);
    }
    this.activeJob = null;
    this.travel.cancel();
    this.retryAfter = 0;
  }

  setClock(minute: number): void {
    if (this.exclusiveWork()) return;
    if (!Number.isFinite(minute)) throw new Error('Invalid time');
    // Debug clock changes only the schedule. Growth and cooldowns use elapsed time.
    if (this.child) this.meals?.cancel(this.travel, this.child, this.elapsed);
    this.minuteOfDay = normalizeMinute(minute);
    this.family.clear();
    this.suspendJob();
    this.lastPhase = 'work';
    this.retryAfter = 0;
    this.applySchedule();
    this.updateChild();
  }

  setComputerOpen(open: boolean): void {
    this.computerOpen = open && terminalAvailable(this.travel.ship, 'desk');
  }

  visitComputerWhenAvailable(): void {
    if (!terminalAvailable(this.travel.ship, 'desk')) return;
    this.computerRequested = true;
    this.retryAfter = 0;
    if (this.phase === 'work' && this.activeJob?.source === 'leisure') this.suspendJob();
  }

  upgradeComputer(): number {
    if (
      !terminalAvailable(this.travel.ship, 'desk') ||
      !terminalAvailable(this.travel.ship, 'constructionPc') ||
      this.computerLevel >= computer.maxLevel ||
      !this.authorizeComputerUpgrade()
    )
      return this.capacity;
    this.computerLevel++;
    return this.capacity;
  }

  enqueue(stationId: Station['id'], priority: OrderPriority = 'normal'): boolean {
    if (this.nextId >= Number.MAX_SAFE_INTEGER) return false;
    if (!terminalAvailable(this.travel.ship, stationId)) return false;
    const station = stationFor(stationId, this.travel.ship);
    if (
      !station ||
      this.travel.ship.rooms.some(
        (room) =>
          this.travel.ship.lockedRooms?.has(room.id) &&
          station.tiles.some(
            (point) =>
              point.x >= room.x &&
              point.x < room.x + room.width &&
              point.y >= room.y &&
              point.y < room.y + room.height,
          ),
      )
    )
      return false;
    if (!Object.hasOwn(priorities, priority)) return false;
    if (
      this.orders.length + Number(this.activeOrder !== null) + this.otherOrders() >=
      this.capacity
    )
      return false;
    this.orders = [...this.orders, { id: this.nextId++, stationId, priority, progressSeconds: 0 }];
    this.retryAfter = 0;
    return true;
  }

  prioritizeFurnaceInspection(): boolean {
    const active = this.activeOrder;
    if (active?.stationId === 'furnace') {
      if (this.activeJob) this.activeJob.order = { ...active, priority: 'high' };
      return true;
    }
    const existing = this.orders.find((order) => order.stationId === 'furnace');
    if (!existing) return this.enqueue('furnace', 'high');
    this.orders = [
      { ...existing, paused: false, priority: 'high' },
      ...this.orders.filter((order) => order.id !== existing.id),
    ];
    this.retryAfter = 0;
    return true;
  }

  setPriority(id: number, priority: OrderPriority): void {
    if (!Object.hasOwn(priorities, priority)) return;
    this.orders = this.orders.map((order) => (order.id === id ? { ...order, priority } : order));
    this.retryAfter = 0;
  }

  setPaused(id: number, paused: boolean): boolean {
    if (this.activeOrder?.id === id) {
      if (!paused || this.phase !== 'work' || this.activeTransport) return false;
      this.suspendJob();
    }
    const order = this.orders.find((entry) => entry.id === id);
    if (!order || !!order.paused === paused) return false;
    this.orders = this.orders.map((entry) => (entry.id === id ? { ...entry, paused } : entry));
    this.retryAfter = 0;
    return true;
  }

  cancel(id: number): void {
    if (this.activeOrder?.id === id) this.skipCurrent();
    this.orders = this.orders.filter((order) => order.id !== id);
  }

  moveOrder(id: number, displacement: number): void {
    const index = this.orders.findIndex((order) => order.id === id);
    const target = index + displacement;
    if (
      !Number.isSafeInteger(displacement) ||
      index < 0 ||
      target < 0 ||
      target >= this.orders.length
    )
      return;
    const next = [...this.orders];
    const [order] = next.splice(index, 1);
    if (!order) return;
    next.splice(target, 0, order);
    this.orders = next;
  }

  refreshProduction(): void {
    if (
      this.activeTransport &&
      (!this.handlesTransport() || !this.production?.isCurrent(this.activeTransport))
    ) {
      this.suspendJob();
    }
    this.retryAfter = 0;
  }

  refreshRoutes(): void {
    this.travel.refresh();
    this.child?.travel.refresh();
    this.retryAfter = 0;
  }

  tick(seconds: number): void {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    let remaining = seconds;
    while (remaining > 1e-9) {
      const delta = Math.min(remaining, 1 / 30);
      this.advance(delta);
      remaining -= delta;
    }
  }

  get canStartExclusiveWork(): boolean {
    return (
      this.phase === 'work' &&
      !this.family.active &&
      !this.meals?.active &&
      !this.activeTransport &&
      this.activeJob?.order.stationId !== 'ellie' &&
      !this.exclusiveWork()
    );
  }

  suspendForExclusiveWork(): void {
    if (this.child) this.meals?.cancel(this.travel, this.child, this.elapsed);
    this.family.clear();
    this.suspendJob();
    this.retryAfter = 0;
  }

  private advance(delta: number): void {
    this.production?.tick(delta, this.productionPowered(), this.furnaceEfficiency());
    this.elapsed += delta;
    this.minuteOfDay = normalizeMinute(this.minuteOfDay + delta);
    if (this.elapsed >= this.nextGardenReadyAt) this.gardenReady = true;
    if (this.exclusiveWork()) {
      this.updateChild();
      this.travel.tick(delta);
      this.child?.tick(delta);
      return;
    }
    this.applySchedule();
    this.updateChild();
    const arrivedBefore = this.travel.state === 'arrived';
    this.travel.tick(delta);
    this.child?.tick(delta);
    if (this.meals?.active && this.child) {
      if (arrivedBefore) this.meals.advance(delta, this.elapsed, this.travel, this.child);
      return;
    }
    if (this.phase !== 'work') {
      if (arrivedBefore) this.family.tick(delta, this.travel, this.child);
      return;
    }
    if (this.activeTransport) {
      const task = this.activeTransport;
      if (this.travel.state === 'arrived' && this.travel.active?.id === task.stationId) {
        this.production?.arrive(task);
        this.suspendJob();
        this.retryAfter = 0;
      }
      return;
    }
    if (!this.activeJob) {
      if (arrivedBefore && this.travel.state === 'arrived') this.externalWork(delta);
      return;
    }
    if (!arrivedBefore || this.travel.state !== 'arrived') return;
    const definition = workDefinition(this.activeJob.order.stationId);
    if (definition.effect === 'family' && this.child && !this.child.arrived) return;
    const productive =
      definition.effect !== 'family' &&
      ['manual', 'maintenance', 'harvest'].includes(this.activeJob.source);
    const multiplier = productive ? (this.meals?.multiplier('callum', this.elapsed) ?? 1) : 1;
    this.activeJob.order = {
      ...this.activeJob.order,
      progressSeconds: Math.min(
        definition.duration,
        this.activeJob.order.progressSeconds + delta * multiplier,
      ),
    };
    if (this.activeJob.order.progressSeconds >= definition.duration - 1e-8) this.finishJob();
  }

  private finishJob(): void {
    const job = this.activeJob;
    if (!job) return;
    if (
      workDefinition(job.order.stationId).effect === 'harvest' &&
      (job.order.stationId !== 'garden' || this.gardenReady) &&
      (job.source === 'manual' || job.source === 'harvest') &&
      this.harvest(job.order.stationId)
    ) {
      this.gatheredHerbs++;
      if (job.order.stationId === 'garden') {
        this.gardenReady = false;
        this.nextGardenReadyAt = this.elapsed + this.gardenGrowth();
      }
    }
    if (job.source === 'maintenance') this.lastMaintenance.set(job.order.stationId, this.elapsed);
    if (job.source === 'manual') this.completedOrders++;
    this.activeJob = null;
    this.travel.cancel();
    this.retryAfter = 0;
  }

  private suspendJob(): void {
    if (this.activeTransport) this.production?.releaseTransport();
    this.activeTransport = null;
    if (this.activeJob) {
      const { source, order } = this.activeJob;
      if (source === 'manual') this.orders = [order, ...this.orders];
      else if (source === 'computer') this.computerRequested = true;
      else if (source !== 'leisure')
        this.pausedBackground.set(source + ':' + order.stationId, this.activeJob);
    }
    this.activeJob = null;
    this.travel.cancel();
  }

  private availableManual(): number {
    const directed = this.directedFurnaceWork();
    if (directed) {
      const index = this.orders.indexOf(directed);
      if (index >= 0) return index;
    }
    let bestIndex = -1;
    let bestPriority = Infinity;
    for (const [index, order] of this.orders.entries()) {
      const priority = priorities[order.priority];
      if (priority < bestPriority && this.orderStatus(order) === 'Queued') {
        bestIndex = index;
        bestPriority = priority;
      }
    }
    return bestIndex;
  }

  private applySchedule(): void {
    const phase = this.phase;
    const directed = this.directedFurnaceWork();
    if (this.meals?.active && this.child) {
      if (
        !directed &&
        phase === 'work' &&
        this.childPhase === 'play' &&
        this.mayEat() &&
        !this.prioritizeExternal() &&
        this.meals.canContinue(this.minute, this.elapsed, this.travel, this.child)
      ) {
        this.meals.resume(this.travel, this.child);
        return;
      }
      this.meals.cancel(this.travel, this.child, this.elapsed);
    }
    if (phase !== this.lastPhase) {
      this.suspendJob();
      this.family.clear();
      this.lastPhase = phase;
      this.retryAfter = 0;
    }
    if (phase !== 'work') {
      if (phase === 'sleep') {
        const bed = stationFor('bed', this.travel.ship);
        if (bed && this.travel.active?.id !== bed.id) this.travel.go(bed);
      } else if (this.family.active !== phase) {
        this.family.begin(phase, this.travel, this.child);
      }
      return;
    }
    // Blocked orders keep their identity and progress. They never monopolise the worker.
    if (
      this.activeJob &&
      (this.travel.state === 'blocked' ||
        (this.activeJob.order.stationId === 'ellie' &&
          (this.childPhase === 'sleep' || (this.child && !this.child.canReach('ellie')))))
    )
      this.suspendJob();
    if (
      this.activeTransport &&
      (!this.production?.isCurrent(this.activeTransport) || this.travel.state === 'blocked')
    )
      this.suspendJob();
    if (this.prioritizeExternal()) {
      const target = this.externalDestination();
      if (target) {
        if (this.activeJob || this.activeTransport || this.travel.active?.id !== target.id) {
          this.suspendJob();
          this.travel.go(target);
        }
        return;
      }
    }
    if (
      !directed &&
      this.meals &&
      this.child &&
      this.childPhase === 'play' &&
      !this.activeTransport &&
      !this.prioritizeExternal() &&
      this.mayEat() &&
      (!this.activeJob || workDefinition(this.activeJob.order.stationId).effect !== 'family')
    ) {
      const offer = this.meals.offer(this.minute, this.elapsed, this.travel, this.child);
      if (offer) {
        this.suspendJob();
        this.meals.begin(offer, this.travel, this.child);
        return;
      }
    }
    if (this.activeTransport) return;
    if (this.activeJob?.source === 'manual') {
      if (!directed || this.activeJob.order.id === directed.id) return;
      this.suspendJob();
    }
    const manualIndex = this.availableManual();
    const manual = this.orders[manualIndex];
    const transport = this.handlesTransport()
      ? this.production?.nextTransport((id) => {
        const station = stationFor(id, this.travel.ship);
        return !!station && this.travel.canReach(station);
      })
      : undefined;
    const transportPriority = transport
      ? (this.production?.transportPriority(transport) ?? 'normal')
      : 'normal';
    if (
      transport &&
      (!manual ||
        this.production?.carriedMaterial ||
        priorityRank(transportPriority) < priorityRank(manual.priority) ||
        (transportPriority === manual.priority && manual.priority !== 'high'))
    ) {
      this.suspendJob();
      const destination = stationFor(transport.stationId, this.travel.ship);
      if (!destination) throw new Error('Missing production station');
      if (!this.production?.claimTransport(transport)) return;
      this.activeTransport = transport;
      this.travel.go(destination);
      return;
    }
    if (manualIndex >= 0) {
      this.suspendJob();
      const selected = this.orders[manualIndex];
      if (selected) {
        this.orders = this.orders.filter((order) => order.id !== selected.id);
        this.startJob({ source: 'manual', order: selected });
      }
      return;
    }
    const external = this.externalDestination();
    if (external) {
      if (this.travel.active?.id !== external.id || this.activeJob) {
        this.suspendJob();
        this.travel.go(external);
      }
      return;
    }
    if (this.activeJob || this.elapsed < this.retryAfter) return;
    if (
      this.autoHarvest &&
      this.gardenReady &&
      this.canHarvest() &&
      this.startBackground('harvest', 'garden')
    )
      return;
    if (this.autoHarvest && this.canHarvest())
      for (const id of this.additionalGardens()) if (this.startBackground('harvest', id)) return;
    if (this.computerRequested && this.startBackground('computer', 'desk')) {
      this.computerRequested = false;
      return;
    }
    for (let i = 0; i < autonomousStationIds.length; i++) {
      const stationId = autonomousStationIds[this.autoIndex % autonomousStationIds.length];
      this.autoIndex++;
      if (!stationId) continue;
      const last = this.lastMaintenance.get(stationId);
      if (last !== undefined && this.elapsed - last < maintenanceCooldownMinutes) continue;
      if (this.startBackground('maintenance', stationId)) return;
    }
    const leisure = [...this.additionalLeisure(), ...leisureStations];
    for (let i = 0; i < leisure.length; i++) {
      const stationId = leisure[this.leisureIndex++ % leisure.length];
      if (stationId && this.startBackground('leisure', stationId)) return;
    }
    this.retryAfter = this.elapsed + 1;
  }

  private startBackground(source: Job['source'], stationId: Station['id']): boolean {
    if (!terminalAvailable(this.travel.ship, stationId)) return false;
    const destination = stationFor(stationId, this.travel.ship);
    if (!destination || !this.travel.canReach(destination)) return false;
    const key = source + ':' + stationId;
    const job = this.pausedBackground.get(key) ?? {
      source,
      order: { id: 0, stationId, priority: 'low', progressSeconds: 0 },
    };
    this.pausedBackground.delete(key);
    this.startJob(job);
    return true;
  }

  private startJob(job: Job): void {
    const target = stationFor(job.order.stationId, this.travel.ship);
    if (!target) throw new Error('Missing work station');
    this.activeJob = job;
    this.travel.go(target);
  }

  private updateChild(): void {
    if (!this.child) return;
    if (this.meals?.active) {
      this.child.stopPlay();
      return;
    }
    if (this.family.active) return;
    if (this.childPhase === 'sleep') {
      this.child.setActivity('bunk');
      return;
    }
    if (this.current === 'ellie' && this.activeJob) {
      this.child.setActivity('ellie');
      return;
    }
    if (this.child.watchingWildlife || this.child.watchingKeepsake) return;
    if (this.computerOpen || this.current === 'desk') {
      this.child.setActivity('desk');
      return;
    }
    const next = freeTime[this.childChoice % freeTime.length] ?? 'garden';
    if (this.child.isPlaying) {
      this.nextChildChoice = Math.max(this.nextChildChoice, this.elapsed + 8);
      // A meal or a family visit can interrupt the walk to a game. Offer it again.
      if (this.child.play?.id === next) this.childChoice++;
      return;
    }
    if (
      this.child.goal === 'bunk' ||
      this.child.goal === 'desk' ||
      this.child.goal === 'wash' ||
      ((this.child.arrived || this.child.travel.state === 'blocked') &&
        this.elapsed >= this.nextChildChoice)
    ) {
      this.nextChildChoice =
        this.elapsed + 18 * (this.meals?.multiplier('ellie', this.elapsed) ?? 1);
      const homes = this.additionalChildActivities();
      if (homes.length && this.childChoice % 3 === 2) {
        const home = homes[Math.floor(this.childChoice / 3) % homes.length];
        this.childChoice++;
        if (home && this.child.visitHome(home)) return;
      }
      if (next === 'garden' || next === 'television') {
        this.childChoice++;
        this.child.setActivity(next);
      } else if (!this.child.startPlay(next)) {
        this.childChoice++;
        this.child.setActivity('garden');
      }
    }
  }
}
