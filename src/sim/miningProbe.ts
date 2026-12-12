import {
  equipmentSpeed,
  equipmentTier,
} from '../content/equipmentProgression.ts';
import {
  stationFor,
} from '../content/home.ts';
import type {
  ActorGroup,
} from './actorGroup.ts';
import {
  evaDistance,
  evaRouteLength,
  evaTether,
  evaTravelClear,
  planEvaRoute,
  validEvaRoute,
} from './evaRoute.ts';
import type {
  ShipSystems,
} from './flight.ts';
import type {
  Destination,
  Journey,
} from './journey.ts';
import {
  contains,
  type Door,
  type FloorTile,
  isWalkable,
  type Room,
  type Ship,
  tileKey,
} from './ship.ts';
import {
  shipAnchorFor,
  sourceTileSize,
  tilePosition,
} from './shipGeometry.ts';
import type {
  SpaceTargetId,
} from './universe.ts';

const phaseLabels = {
  setup: 'Walking to probe cradle',
  clear: 'Clearing the chamber',
  depressurizing: 'Depressurizing chamber',
  lowering: 'Lowering through floor hatch',
  outbound: 'Outbound flight',
  sampling: 'Sampling near planet',
  returning: 'Return flight',
  raising: 'Recovering through floor hatch',
  repressurizing: 'Repressurizing chamber',
  pickup: 'Picking up probe cargo',
  delivery: 'Delivering to the Storage Coffin',
} as const;
type Phase = keyof typeof phaseLabels;
type BayId = 'probeCradle' | 'advancedProbeCradle';
type Mission = {
  phase: Phase;
  bayId: BayId;
  targetId: SpaceTargetId;
  route: readonly FloorTile[];
  distance: number;
  progress: number;
  recall: boolean;
  cargo: number;
  sourceStock: number;
};

type ProbeBay = {
  readonly room: Room;
  readonly door: Door;
  readonly setup: Destination;
  readonly clear: Destination;
  readonly guide: FloorTile;
  readonly capacity: number;
  readonly range: number;
};

export type MiningProbeSave = {
  readonly version: 1;
  readonly completed: number;
  readonly mission: Mission | null;
};

type Stock = {
  canReceive(quantity: number): boolean;
  deposit(quantity: number): void;
};

const cycleSeconds = 2;
const hatchSeconds = 1;
const sampleSeconds = 3;
const speed = 140;
const probeClearance = 4;
const margin = 36;
const radius = 1800;
const epsilon = 1e-7;

function goal(id: string, tile: FloorTile, facing: Destination['facing']): Destination {
  return { id: 'probe:' + id, tiles: [tile], facing };
}

function sameTile(first: FloorTile | undefined, second: FloorTile | undefined): boolean {
  return !!first && !!second && tileKey(first) === tileKey(second);
}

function isSealed(phase: Phase): boolean {
  return !['setup', 'clear', 'pickup', 'delivery'].includes(phase);
}

function phaseDuration(phase: Phase): number {
  if (phase === 'depressurizing' || phase === 'repressurizing') return cycleSeconds;
  if (phase === 'lowering' || phase === 'raising') return hatchSeconds;
  if (phase === 'sampling') return sampleSeconds;
  return 0;
}

/** An unmanned compact-deck probe. The operator stays on the ship during the sortie. */
export class MiningProbe {
  private mission: Mission | null = null;
  private completed = 0;
  private readonly ship: Ship;
  private readonly level: () => number;
  private readonly systems: ShipSystems;
  private readonly travel: Journey;
  private readonly actors: ActorGroup;
  private readonly otherActors: readonly Journey[];
  private readonly stock: Stock;

  constructor(
    ship: Ship,
    systems: ShipSystems,
    travel: Journey,
    actors: ActorGroup,
    otherActors: readonly Journey[],
    stock: Stock,
    level: () => number = () => 1,
  ) {
    this.ship = ship;
    this.level = level;
    this.systems = systems;
    this.travel = travel;
    this.actors = actors;
    this.otherActors = otherActors;
    this.stock = stock;
  }

  get active(): boolean {
    return this.mission !== null;
  }

  blocksDoor(id: string): boolean {
    return !!this.mission && this.bay(this.mission.bayId)?.door.id === id;
  }

  private space() {
    const shipPosition = this.systems.position;
    return {
      ship: this.ship,
      shipPosition,
      targets: this.systems.universe.around(shipPosition, radius),
    };
  }

  private bay(id: BayId): ProbeBay | null {
    const station = stationFor(id, this.ship);
    const point = station?.tiles[0];
    if (!station || !point) return null;
    const advanced = id === 'advancedProbeCradle';
    const room = this.ship.rooms.find(
      (entry) =>
        (advanced ? entry.moduleKind === 'probeBay' : entry.id === 'airlock') &&
        contains(entry, point),
    );
    const door = this.ship.doors.find(
      (entry) => room && !entry.passage && entry.roomIds.includes(room.id),
    );
    const tile = door?.tiles[0];
    if (!room || !door || !tile || this.ship.lockedRooms?.has(room.id)) return null;
    const x = tile.x < room.x ? -1 : tile.x >= room.x + room.width ? 1 : 0;
    const y = tile.y < room.y ? -1 : tile.y >= room.y + room.height ? 1 : 0;
    if (Math.abs(x) + Math.abs(y) !== 1) return null;
    const clear = { x: tile.x + x, y: tile.y + y };
    if (!isWalkable(this.ship, clear)) return null;
    const guideTile = {
      x: x < 0 ? room.x + room.width + 1 : x > 0 ? room.x - 2 : room.x + room.width / 2,
      y: y < 0 ? room.y + room.height + 1 : y > 0 ? room.y - 2 : room.y + room.height / 2,
    };
    const guide = tilePosition(guideTile);
    const anchor = shipAnchorFor(this.ship);
    const origin = this.systems.position;
    return {
      room,
      door,
      setup: goal('cradle', point, station.facing),
      clear: goal('clear', clear, station.facing),
      guide: {
        x: origin.x + guide.x - anchor.x + sourceTileSize / 2,
        y: origin.y + guide.y - anchor.y + sourceTileSize / 2,
      },
      range: (advanced ? 960 : 600) + (this.level() - 1) * 12 + equipmentTier(this.level()) * 30,
      capacity: (advanced ? 3 : 1) + equipmentTier(this.level()),
    };
  }

  private plan(targetId: SpaceTargetId) {
    const universe = this.systems.universe;
    const target = universe.target(targetId);
    if (!target || target.kind !== 'planet' || !universe.isKnown(targetId)) return null;
    const space = this.space();
    for (const id of ['advancedProbeCradle', 'probeCradle'] as const) {
      const bay = this.bay(id);
      if (!bay?.door.open || !this.travel.canReach(bay.setup)) continue;
      const distance = evaDistance(bay.guide, target.position);
      if (distance <= target.radius + margin || distance - target.radius > bay.range) continue;
      const factor = (target.radius + margin) / distance;
      const sample = {
        x: target.position.x + (bay.guide.x - target.position.x) * factor,
        y: target.position.y + (bay.guide.y - target.position.y) * factor,
      };
      const route = planEvaRoute(space, bay.guide, sample, probeClearance);
      if (route && evaRouteLength(route) <= bay.range * 2) return { id, bay, route };
    }
    return null;
  }

  requirement(id: SpaceTargetId): string | null {
    if (this.active || this.systems.evaLocked) return 'Finish the current probe or EVA mission';
    if (this.ship.lockedRooms?.has('probeBay')) return 'Restore the Mining Probe Bay first';
    if (!this.systems.stopped || this.systems.manualRequested) return 'Stop the ship first';
    if (!this.systems.availablePower) return 'The launch cradle needs power';
    if (!this.systems.universe.remaining(id)) return 'No ore remains at the target';
    if (!this.stock.canReceive(1)) return 'Storage unavailable';
    // Route planning is done on the action. The readout is refreshed each simulation step.
    const target = this.systems.universe.target(id);
    if (target?.kind !== 'planet' || !this.systems.universe.isKnown(id))
      return 'Select a known planet';
    if (
      this.systems.gapTo(id) >
      (this.bay('advancedProbeCradle')?.range ?? this.bay('probeCradle')?.range ?? 600)
    )
      return 'Move closer to the planet';
    return null;
  }

  request(id: SpaceTargetId, prepare: () => void): boolean {
    if (!this.ship.starterDeck || this.requirement(id)) return false;
    const plan = this.plan(id);
    if (!plan || !this.systems.lockEva()) return false;
    prepare();
    this.mission = {
      phase: 'setup',
      bayId: plan.id,
      targetId: id,
      route: plan.route,
      distance: 0,
      progress: 0,
      recall: false,
      cargo: 0,
      sourceStock: this.systems.universe.remaining(id),
    };
    this.travel.go(plan.bay.setup);
    return true;
  }

  recall(): void {
    if (this.mission) this.mission.recall = true;
  }

  private arrived(destination: Destination): boolean {
    return (
      this.travel.active?.id === destination.id &&
      this.travel.state === 'arrived' &&
      !this.travel.yielded &&
      sameTile(this.travel.position, destination.tiles[0])
    );
  }

  private static phase(mission: Mission, phase: Phase, progress = 0): void {
    mission.phase = phase;
    mission.progress = progress;
  }

  private deliverGoal(): Destination | null {
    const coffin = stationFor('coffin', this.ship);
    const point = coffin?.tiles[0];
    return coffin && point ? goal('deliver', point, coffin.facing) : null;
  }

  private finish(): void {
    this.mission = null;
    this.travel.cancel();
    this.systems.unlockEva();
  }

  private chamberClear(room: Room): boolean {
    return [this.travel, ...this.otherActors].every(
      (actor) => !actor.reservedTiles.some((tile) => contains(room, tile)),
    );
  }

  private time(mission: Mission, seconds: number): boolean {
    const duration = phaseDuration(mission.phase);
    mission.progress = Math.min(duration, mission.progress + seconds);
    return mission.progress >= duration;
  }

  private fly(mission: Mission, seconds: number, outward: boolean): void {
    const distance = evaRouteLength(mission.route);
    const movement = speed * equipmentSpeed(this.level()) * seconds;
    const next = outward
      ? Math.min(distance, mission.distance + movement)
      : Math.max(0, mission.distance - movement);
    if (evaTravelClear(this.space(), mission.route, mission.distance, next, probeClearance)) {
      mission.distance = next;
      if (outward && next >= distance) MiningProbe.phase(mission, 'sampling');
      if (!outward && next === 0) MiningProbe.phase(mission, 'raising');
    } else if (outward) {
      MiningProbe.phase(mission, 'returning');
    }
  }

  tick(seconds: number): void {
    const mission = this.mission;
    if (!mission || !Number.isFinite(seconds) || seconds <= 0 || !this.systems.evaLocked) return;
    const bay = this.bay(mission.bayId);
    if (!bay) return;
    const abort = mission.recall || !this.systems.availablePower;
    switch (mission.phase) {
      case 'setup':
        if (abort) this.finish();
        else if (this.arrived(bay.setup)) {
          MiningProbe.phase(mission, 'clear');
          this.travel.go(bay.clear);
        }
        break;
      case 'clear':
        if (abort) this.finish();
        else if (
          this.arrived(bay.clear) &&
          this.chamberClear(bay.room) &&
          bay.door.open &&
          this.actors.toggleDoor(bay.door)
        ) {
          MiningProbe.phase(mission, 'depressurizing');
        }
        break;
      case 'depressurizing':
        if (abort) MiningProbe.phase(mission, 'repressurizing', cycleSeconds - mission.progress);
        else if (this.time(mission, seconds)) MiningProbe.phase(mission, 'lowering');
        break;
      case 'lowering':
        if (abort) MiningProbe.phase(mission, 'repressurizing');
        else if (this.time(mission, seconds)) MiningProbe.phase(mission, 'outbound');
        break;
      case 'outbound':
        if (abort) MiningProbe.phase(mission, 'returning');
        else this.fly(mission, seconds, true);
        break;
      case 'sampling': {
        const point = mission.route.at(-1);
        const target = this.systems.universe.target(mission.targetId);
        const atSite =
          !!point &&
          !!target &&
          Math.abs(evaDistance(point, target.position) - target.radius - margin) < margin / 2;
        if (!abort && atSite && this.time(mission, seconds)) {
          while (
            mission.cargo < bay.capacity &&
            this.stock.canReceive(mission.cargo + 1) &&
            this.systems.universe.consume(mission.targetId)
          )
            mission.cargo++;
        } else if (!abort && atSite) break;
        MiningProbe.phase(mission, 'returning');
        break;
      }
      case 'returning':
        this.fly(mission, seconds, false);
        break;
      case 'raising':
        if (this.time(mission, seconds)) MiningProbe.phase(mission, 'repressurizing');
        break;
      case 'repressurizing':
        if (!this.time(mission, seconds) || (!bay.door.open && !this.actors.toggleDoor(bay.door)))
          break;
        if (!mission.cargo) this.finish();
        else {
          MiningProbe.phase(mission, 'pickup');
          this.travel.go(bay.setup);
        }
        break;
      case 'pickup': {
        const destination = this.deliverGoal();
        if (destination && this.arrived(bay.setup)) {
          MiningProbe.phase(mission, 'delivery');
          this.travel.go(destination);
        }
        break;
      }
      case 'delivery': {
        const destination = this.deliverGoal();
        if (destination && this.arrived(destination) && this.stock.canReceive(mission.cargo)) {
          this.stock.deposit(mission.cargo);
          this.completed++;
          this.finish();
        }
        break;
      }
    }
  }

  get readout() {
    const job = this.mission;
    return {
      active: !!job,
      level: this.level(),
      targetId: job?.targetId ?? null,
      bayId: job?.bayId ?? null,
      status: job ? phaseLabels[job.phase] : 'Docked',
      pressure:
        !job || !isSealed(job.phase)
          ? 1
          : job.phase === 'depressurizing'
            ? 1 - job.progress / cycleSeconds
            : job.phase === 'repressurizing'
              ? job.progress / cycleSeconds
              : 0,
      floorOpen: job?.phase === 'lowering' || job?.phase === 'raising',
      cargo: job?.cargo ?? 0,
      completed: this.completed,
    };
  }

  get position(): FloorTile | null {
    const job = this.mission;
    if (!job || !['outbound', 'sampling', 'returning'].includes(job.phase)) return null;
    return evaTether(job.route, job.distance).at(-1) ?? null;
  }

  snapshot(): MiningProbeSave {
    return { version: 1, completed: this.completed, mission: structuredClone(this.mission) };
  }

  restore(save?: MiningProbeSave): void {
    if (!save) {
      this.mission = null;
      this.completed = 0;
      return;
    }
    const job = save.mission;
    if (save.version !== 1 || !Number.isSafeInteger(save.completed) || save.completed < 0)
      throw new Error('Invalid mining probe checkpoint');
    if (job !== null) {
      const bay = this.bay(job.bayId);
      const target = this.systems.universe.target(job.targetId);
      const duration = phaseDuration(job.phase);
      const destination =
        job.phase === 'delivery'
          ? this.deliverGoal()
          : job.phase === 'setup' || job.phase === 'pickup'
            ? bay?.setup
            : bay?.clear;
      const sealed = isSealed(job.phase);
      if (
        (job.bayId !== 'probeCradle' && job.bayId !== 'advancedProbeCradle') ||
        !bay ||
        this.systems.evaLocked ||
        !this.systems.stopped ||
        this.ship.lockedRooms?.has('probeBay') ||
        !target ||
        target.kind !== 'planet' ||
        !this.systems.universe.isKnown(job.targetId) ||
        !Object.hasOwn(phaseLabels, job.phase) ||
        !validEvaRoute(job.route) ||
        !sameTile(job.route[0], bay.guide) ||
        evaRouteLength(job.route) > bay.range * 2 ||
        !Number.isFinite(job.distance) ||
        job.distance < 0 ||
        job.distance > evaRouteLength(job.route) + epsilon ||
        (!['outbound', 'sampling', 'returning'].includes(job.phase) && job.distance !== 0) ||
        !Number.isFinite(job.progress) ||
        job.progress < 0 ||
        job.progress > duration ||
        typeof job.recall !== 'boolean' ||
        !Number.isSafeInteger(job.cargo) ||
        job.cargo < 0 ||
        job.cargo > bay.capacity ||
        !Number.isSafeInteger(job.sourceStock) ||
        job.sourceStock < 1 ||
        this.systems.universe.remaining(job.targetId) !== job.sourceStock - job.cargo ||
        (job.cargo > 0 &&
          !['returning', 'raising', 'repressurizing', 'pickup', 'delivery'].includes(job.phase)) ||
        (job.cargo === 0 && ['pickup', 'delivery'].includes(job.phase)) ||
        bay.door.open === sealed ||
        !destination ||
        this.travel.active?.id !== destination.id ||
        this.travel.active.tiles.length !== 1 ||
        !sameTile(this.travel.active.tiles[0], destination.tiles[0]) ||
        (sealed && (!this.arrived(bay.clear) || !this.chamberClear(bay.room)))
      )
        throw new Error('Invalid mining probe mission');
      if (!this.systems.lockEva())
        throw new Error('Cannot lock flight for the saved probe mission');
    }
    this.mission = structuredClone(job);
    this.completed = save.completed;
  }
}
