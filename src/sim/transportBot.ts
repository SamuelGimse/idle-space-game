import {
  stationFor,
  stationsFor,
} from '../content/home.ts';
import {
  type Destination,
  Journey,
} from './journey.ts';
import {
  type ProductionOrders,
  transportLabel,
  type TransportTask,
} from './production.ts';
import {
  type FloorTile,
  isWalkable,
  tileKey,
} from './ship.ts';
import type {
  GameState,
} from './world.ts';

const batteryCapacity = 120;
export const robotBatteryEnduranceMultiplier = 5;
const lowBattery = 40;
const rechargeWatts = 2;
const rechargeDestination = 'pip-recharge';
const chargers = new Set(['robotDock', 'robotDockTwo', 'bayRobotDock']);

const dock: Destination = { id: 'pip-dock', tiles: [{ x: 12, y: 6 }], facing: 'south' };
const patrol: readonly Destination[] = [
  { id: 'pip-look', tiles: [{ x: 13, y: 6 }], facing: 'east' },
  { id: 'pip-inspect', tiles: [{ x: 18, y: 6 }], facing: 'south' },
  { id: 'pip-explore', tiles: [{ x: 25, y: 10 }], facing: 'west' },
  { id: 'pip-look', tiles: [{ x: 20, y: 10 }], facing: 'north' },
  dock,
];

export type PipPose =
  'idle' | 'idle_look' | 'move' | 'carry' | 'wait' | 'inspect' | 'curious' | 'pickup' | 'dropoff';

function isExternalDestination(id: string | undefined): boolean {
  return (
    !!id &&
    (id.startsWith('mining:') || id.startsWith('build-') || id.startsWith('inspect:module-build-'))
  );
}

type ExternalTransport = {
  destination: Destination | null;
  holding: boolean;
  arrive: () => boolean;
};

/** One transport worker with interruptible, nonproductive idle activities. */
export class TransportBot {
  readonly travel: Journey;
  private readonly production: ProductionOrders;
  private readonly world: GameState;
  private assigned = false;
  private task: TransportTask | null = null;
  private idleSeconds = 0;
  private patrolIndex = 0;
  private retrySeconds = 0;
  private batteryCharge: number | null;
  private suppliedWatts = 0;
  private readonly externalCargo: () => boolean;
  private readonly workerId: string;
  private readonly workerName: string;

  constructor(
    world: GameState,
    production: ProductionOrders,
    externalCargo = () => false,
    workerId = 'primary',
    workerName = 'Pip',
  ) {
    this.externalCargo = externalCargo;
    this.workerId = workerId;
    this.workerName = workerName;
    this.world = world;
    this.production = production;
    this.batteryCharge = world.starterDeck ? batteryCapacity : null;
    const spine = world.starterDeck
      ? world.rooms.find((room) => room.id === 'main-corridor')
      : undefined;
    const position = spine
      ? { x: spine.x + 2, y: spine.y + 1 }
      : world.layoutId === 'home-v4'
        ? { x: 10, y: 12 }
        : { x: 12, y: 6 };
    this.travel = new Journey(world, {
      id: this.workerId === 'primary' ? 'pip' : this.workerId,
      name: this.workerName,
      speed: 2.5,
      position,
    });
    this.travel.go({ ...dock, tiles: [position] });
  }

  commission(workshopPosition?: FloorTile): void {
    const station = stationFor(workshopPosition ? 'makerBench' : 'robotDock', this.world);
    const position = workshopPosition ?? station?.tiles[0];
    if (!station || !position || !isWalkable(this.world, position)) {
      throw new Error('Robot dock unavailable');
    }
    this.travel.restore({
      position,
      order: null,
      stepEnd: null,
      progress: 0,
      facing: station?.facing ?? 'south',
      leg: 1,
    });
    this.idleSeconds = 0;
    this.patrolIndex = 0;
    this.retrySeconds = 0;
    if (this.batteryCharge !== null) this.batteryCharge = batteryCapacity;
    this.suppliedWatts = 0;
  }

  get currentTask(): TransportTask | null {
    return this.task;
  }

  get enabled(): boolean {
    return this.assigned;
  }

  chargeThreshold: () => number = () => lowBattery;
  deferCharging: () => boolean = () => false;
  get chargeRatio(): number {
    return this.batteryCharge === null ? 1 : this.batteryCharge / batteryCapacity;
  }
  private get needsCharge(): boolean {
    return (
      this.batteryCharge !== null &&
      (this.batteryCharge <= this.chargeThreshold() ||
        this.travel.active?.id === rechargeDestination)
    );
  }

  get canTakeLoad(): boolean {
    return !this.needsCharge;
  }

  private get atCharger(): boolean {
    if (this.travel.active?.id !== rechargeDestination || this.travel.state !== 'arrived')
      return false;
    const position = this.travel.position;
    return stationsFor(this.world).some(
      (station) =>
        (chargers.has(station.id) ||
          this.world.fixtures.find((fixture) => fixture.id === station.id)?.machine?.name ===
            'Charger') &&
        station.tiles.some((tile) => tile.x === position.x && tile.y === position.y),
    );
  }

  get charging(): boolean {
    return this.atCharger && this.suppliedWatts > 0;
  }

  get pose(): PipPose {
    if (
      this.externalCargo() ||
      (this.assigned && this.production.carriedMaterialFor(this.workerId))
    )
      return 'carry';
    if (this.travel.waitingForTraffic || this.travel.state === 'blocked') return 'wait';
    if (this.travel.state === 'walking') return 'move';
    if (this.travel.active?.id === 'pip-inspect') return 'inspect';
    if (this.travel.active?.id === 'pip-explore') return 'curious';
    if (this.travel.active?.id === 'pip-look') return 'idle_look';
    return 'idle';
  }

  get status(): string {
    const activity = this.activity;
    if (this.batteryCharge === null) return activity;
    const percent = Math.round((this.batteryCharge * 100) / batteryCapacity);
    return activity + ' · Battery ' + percent + '%';
  }

  private get activity(): string {
    if (this.travel.waitingForTraffic || this.travel.state === 'blocked')
      return 'Waiting for a clear path';
    if (this.externalCargo()) {
      return this.travel.active?.id.startsWith('mining:')
        ? 'Delivering collected ore'
        : 'Delivering cargo';
    }
    if (this.travel.active?.id === 'mining:ore-pickup')
      return 'Collecting ore from magnetic intake';
    if (this.task) return transportLabel(this.task);
    if (this.travel.active?.id.startsWith('build-')) return 'Working on construction';
    if (this.assigned && this.production.carriedMaterialFor(this.workerId))
      return 'Holding cargo · waiting for route';
    if (this.needsCharge) {
      if (this.atCharger) return this.suppliedWatts > 0 ? 'Charging' : 'Waiting for charger power';
      return this.travel.active?.id === rechargeDestination
        ? 'Returning to charger'
        : 'Waiting for a reachable charger';
    }
    if (this.travel.state === 'walking') return 'Exploring the ship';
    if (this.pose === 'inspect') return 'Inspecting the hull';
    if (this.pose === 'curious' || this.pose === 'idle_look') return 'Looking around';
    return this.assigned ? 'Ready for transport' : 'Off transport duty';
  }

  setEnabled(enabled: boolean): void {
    if (enabled === this.assigned) return;
    if (this.production.carriedMaterialFor(this.workerId) || this.externalCargo())
      throw new Error('Finish the carried load before changing worker');
    this.assigned = enabled;
    this.task = null;
    this.production.releaseTransport(this.workerId);
    this.idleSeconds = 0;
    if (this.travel.active?.id !== rechargeDestination) this.travel.cancel();
  }

  refresh(): void {
    if (this.task && !this.production.isCurrent(this.task)) {
      this.task = null;
      this.production.releaseTransport(this.workerId);
      this.travel.cancel();
    }
  }

  private choosePatrol(): void {
    const spine = this.world.starterDeck
      ? this.world.rooms.find((room) => room.id === 'main-corridor')
      : undefined;
    for (let attempt = 0; attempt < patrol.length; attempt++) {
      const route = spine
        ? ([
          { id: 'pip-look', tiles: [{ x: spine.x + 3, y: spine.y }], facing: 'east' },
          {
            id: 'pip-inspect',
            tiles: [{ x: spine.x + Math.floor(spine.width / 2), y: spine.y + 1 }],
            facing: 'south',
          },
          {
            id: 'pip-dock',
            tiles: stationFor('robotDock', this.world)?.tiles ?? [],
            facing: 'east',
          },
          {
            id: 'pip-dock',
            tiles: stationFor('robotDockTwo', this.world)?.tiles ?? [],
            facing: 'east',
          },
        ] as const)
        : this.world.layoutId === 'home-v4'
          ? ([
            { id: 'pip-look', tiles: [{ x: 16, y: 12 }], facing: 'east' },
            { id: 'pip-inspect', tiles: [{ x: 35, y: 13 }], facing: 'south' },
            { id: 'pip-explore', tiles: [{ x: 56, y: 12 }], facing: 'west' },
            {
              id: 'pip-dock',
              tiles: stationFor('robotDock', this.world)?.tiles ?? [{ x: 10, y: 12 }],
              facing: 'south',
            },
          ] as const)
          : patrol;
      const destination = route[this.patrolIndex % route.length];
      this.patrolIndex++;
      if (
        !destination ||
        !destination.tiles.every((tile) => isWalkable(this.world, tile)) ||
        !this.travel.canReach(destination)
      )
        continue;
      if (
        destination.tiles.some(
          (tile) => tile.x === this.travel.position.x && tile.y === this.travel.position.y,
        )
      )
        continue;
      this.travel.go(destination);
      return;
    }
  }

  chargerPenalty: (tile: FloorTile) => number = () => 0;
  efficiency: () => number = () => 1;
  private move(delta: number): void {
    const before = this.travel.feet;
    this.travel.tick(delta);
    if (this.batteryCharge === null) return;
    const after = this.travel.feet;
    const distance = Math.abs(after.x - before.x) + Math.abs(after.y - before.y);
    this.batteryCharge = Math.max(
      0,
      this.batteryCharge - (distance * this.efficiency()) / robotBatteryEnduranceMultiplier,
    );
  }

  private returnToCharger(delta: number): void {
    if (
      this.travel.active?.id === rechargeDestination &&
      (this.travel.state === 'walking' || this.atCharger)
    ) {
      this.move(delta);
      return;
    }
    this.retrySeconds = Math.max(0, this.retrySeconds - delta);
    if (this.retrySeconds > 0) return;
    this.retrySeconds = 1;
    let shortest = Infinity;
    let destination: Destination | null = null;
    for (const station of stationsFor(this.world)) {
      if (!(
        chargers.has(station.id) ||
        this.world.fixtures.find((fixture) => fixture.id === station.id)?.machine?.name ===
          'Charger'
      ))
        continue;
      const route = this.travel.findRoute(new Set(station.tiles.map(tileKey)));
      const cost = route
        ? route.length + this.chargerPenalty(route.at(-1) ?? this.travel.position)
        : Infinity;
      if (!route || cost >= shortest) continue;
      shortest = cost;
      destination = { id: rechargeDestination, tiles: station.tiles, facing: station.facing };
    }
    if (!destination) return;
    this.travel.go(destination);
    this.move(delta);
  }

  receiveCharge(delta: number, availableWatts: number): number {
    const charge = this.batteryCharge;
    this.suppliedWatts = 0;
    if (
      charge === null ||
      !this.atCharger ||
      !Number.isFinite(delta) ||
      delta <= 0 ||
      !Number.isFinite(availableWatts) ||
      availableWatts <= 0
    ) {
      return 0;
    }
    const supplied = Math.min(availableWatts, rechargeWatts, (batteryCapacity - charge) / delta);
    this.suppliedWatts = supplied;
    this.batteryCharge = Math.min(batteryCapacity, charge + supplied * delta);
    if (this.batteryCharge >= batteryCapacity - 1e-9) {
      this.batteryCharge = batteryCapacity;
      this.retrySeconds = 0;
      this.travel.cancel();
    }
    return supplied;
  }

  tick(delta: number, external?: ExternalTransport): void {
    if (!Number.isFinite(delta) || delta <= 0) return;
    this.refresh();
    const holding = this.assigned && !!this.production.carriedMaterialFor(this.workerId);
    // Finish existing custody on reserve drive. Low charge stops new pickups and patrols.
    if (this.needsCharge && !holding && !external?.holding) {
      if (this.deferCharging() && !this.atCharger) {
        this.travel.cancel();
        return;
      }
      this.task = null;
      this.production.releaseTransport(this.workerId);
      if (this.travel.active?.id !== rechargeDestination) this.travel.cancel();
      this.returnToCharger(delta);
      return;
    }
    if (external && (external.holding || external.destination)) {
      if (this.task || (this.assigned && this.production.carriedMaterialFor(this.workerId)))
        throw new Error('Pip cannot carry two transport loads');
      const destination = external.destination;
      if (destination && this.travel.active?.id !== destination.id) this.travel.go(destination);
      if (!destination && isExternalDestination(this.travel.active?.id)) this.travel.cancel();
      this.move(delta);
      if (destination && this.travel.state === 'arrived' && external.arrive()) this.travel.cancel();
      return;
    }
    if (isExternalDestination(this.travel.active?.id)) this.travel.cancel();
    if (this.task && this.travel.state === 'blocked') {
      this.task = null;
      this.production.releaseTransport(this.workerId);
      this.travel.cancel();
    }
    if (this.assigned && !this.task) {
      const next = this.production.nextTransport((id) => {
        const station = stationFor(id, this.world);
        return !!station && this.travel.canReach(station);
      }, this.workerId);
      const target = next ? stationFor(next.stationId, this.world) : undefined;
      if (next && target && this.production.claimTransport(next)) {
        this.task = next;
        this.idleSeconds = 0;
        this.retrySeconds = 0;
        this.travel.go(target);
      }
    }
    // A carried load never becomes an idle activity, even with a closed door.
    if (!this.task && !holding && !this.travel.yielded) {
      if (this.travel.state === 'walking' && this.travel.waitingForTraffic) {
        this.retrySeconds += delta;
        if (this.retrySeconds >= 4) {
          this.travel.cancel();
          this.idleSeconds = 0;
          this.retrySeconds = 0;
        }
      } else if (this.travel.state !== 'walking') {
        this.idleSeconds += delta;
        if (this.idleSeconds >= 6 + (this.patrolIndex % 4) * 2) {
          this.idleSeconds = 0;
          this.choosePatrol();
        }
      } else {
        this.retrySeconds = 0;
      }
    }
    this.move(delta);
    if (
      this.task &&
      this.travel.state === 'arrived' &&
      this.travel.active?.id === this.task.stationId
    ) {
      this.production.arrive(this.task);
      this.task = null;
      this.production.releaseTransport(this.workerId);
      this.travel.cancel();
    }
  }

  snapshot() {
    return {
      enabled: this.assigned,
      task: this.task,
      travel: this.travel.snapshot(),
      idleSeconds: this.idleSeconds,
      patrolIndex: this.patrolIndex,
      retrySeconds: this.retrySeconds,
      ...(this.batteryCharge === null ? {} : { batteryCharge: this.batteryCharge }),
    };
  }

  restore(saved: ReturnType<TransportBot['snapshot']>): void {
    if (typeof saved.enabled !== 'boolean' || (saved.task && !saved.enabled))
      throw new Error('Invalid saved Pip task');
    const idleSeconds = saved.idleSeconds ?? 0;
    const patrolIndex = saved.patrolIndex ?? 0;
    const retrySeconds = saved.retrySeconds ?? 0;
    if (
      ![idleSeconds, retrySeconds, patrolIndex].every(
        (value) => Number.isFinite(value) && value >= 0,
      ) ||
      !Number.isSafeInteger(patrolIndex)
    )
      throw new Error('Invalid Pip idle state');
    const charge = saved.batteryCharge;
    if (
      charge !== undefined &&
      (!this.world.starterDeck ||
        !Number.isFinite(charge) ||
        charge < 0 ||
        charge > batteryCapacity)
    )
      throw new Error('Invalid saved Pip battery');
    if (this.world.starterDeck) this.batteryCharge = charge ?? batteryCapacity;
    this.suppliedWatts = 0;
    this.assigned = saved.enabled;
    if (saved.task && (saved.task.workerId ?? 'primary') !== this.workerId)
      throw new Error('Wrong robot transport owner');
    if (saved.task && !this.production.restoreTransport(saved.task))
      throw new Error('Conflicting saved robot pickup');
    this.task = saved.task;
    this.idleSeconds = idleSeconds;
    this.patrolIndex = patrolIndex;
    this.retrySeconds = retrySeconds;
    this.travel.restore(saved.travel);
  }
}
