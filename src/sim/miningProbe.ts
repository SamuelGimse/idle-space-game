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
  SpaceTarget,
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
  orbitalSeconds?: number;
  exitOrbit?: true;
  science?: { collected: boolean };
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

type ProbeResearch = {
  site(id: SpaceTargetId): { position?: FloorTile } | undefined;
  deliver(id: SpaceTargetId): boolean;
};

const cycleSeconds = 2;
const hatchSeconds = 1;
const sampleSeconds = 3;
const orbitalDuration = 120;
const orbitalTravelSeconds = 15;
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

function isOutside(phase: Phase): boolean {
  return phase === 'outbound' || phase === 'sampling' || phase === 'returning';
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
  private visualRoute: { time: number; points: readonly FloorTile[] | null } | null = null;
  private readonly ship: Ship;
  private readonly level: () => number;
  private readonly systems: ShipSystems;
  private readonly travel: Journey;
  private readonly actors: ActorGroup;
  private readonly otherActors: readonly Journey[];
  private readonly stock: Stock;
  private readonly research: ProbeResearch | undefined;

  constructor(
    ship: Ship,
    systems: ShipSystems,
    travel: Journey,
    actors: ActorGroup,
    otherActors: readonly Journey[],
    stock: Stock,
    level: () => number = () => 1,
    research?: ProbeResearch,
  ) {
    this.ship = ship;
    this.level = level;
    this.systems = systems;
    this.travel = travel;
    this.actors = actors;
    this.otherActors = otherActors;
    this.stock = stock;
    this.research = research;
  }

  get active(): boolean {
    return this.mission !== null;
  }

  get holdsShip(): boolean {
    return !!this.mission && this.mission.orbitalSeconds === undefined;
  }

  blocksDoor(id: string): boolean {
    return !!this.mission && this.bay(this.mission.bayId)?.door.id === id;
  }

  private space() {
    const shipPosition = this.systems.position;
    return {
      ship: this.ship,
      shipPosition,
      heading: this.systems.heading,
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
    return {
      room,
      door,
      setup: goal('cradle', point, station.facing),
      clear: goal('clear', clear, station.facing),
      guide: this.systems.worldPoint({
        x: guide.x - anchor.x + sourceTileSize / 2,
        y: guide.y - anchor.y + sourceTileSize / 2,
      }),
      range: (advanced ? 960 : 600) + (this.level() - 1) * 12 + equipmentTier(this.level()) * 30,
      capacity: (advanced ? 3 : 1) + equipmentTier(this.level()),
    };
  }

  private routeToPlanet(bay: ProbeBay, target: SpaceTarget, space = this.space()) {
    const distance = evaDistance(bay.guide, target.position);
    if (distance <= target.radius + margin) return null;
    const factor = (target.radius + margin) / distance;
    const sample = {
      x: target.position.x + (bay.guide.x - target.position.x) * factor,
      y: target.position.y + (bay.guide.y - target.position.y) * factor,
    };
    return planEvaRoute(space, bay.guide, sample, probeClearance);
  }

  private plan(id: SpaceTargetId, site?: FloorTile) {
    const universe = this.systems.universe;
    const target = universe.target(id);
    if (!site && (!target || target.kind !== 'planet' || !universe.isKnown(id))) return null;
    const space = this.space();
    for (const id of ['advancedProbeCradle', 'probeCradle'] as const) {
      const bay = this.bay(id);
      if (!bay?.door.open || !this.travel.canReach(bay.setup)) continue;
      const route = site
        ? planEvaRoute(space, bay.guide, site, probeClearance)
        : target && this.routeToPlanet(bay, target, space);
      if (route && evaRouteLength(route) <= bay.range * 2) return { id, bay, route };
    }
    return null;
  }

  private launchRequirement(id: SpaceTargetId, site?: FloorTile): string | null {
    if (this.active || this.systems.evaLocked) return 'Finish the current probe or EVA mission';
    if (this.ship.lockedRooms?.has('probeBay')) return 'Restore the Mining Probe Bay first';
    const range = this.bay('advancedProbeCradle')?.range ?? this.bay('probeCradle')?.range;
    if (!range) return 'Restore a probe cradle first';
    if (!this.systems.availablePower) return 'The launch cradle needs power';
    if (site) {
      if (!this.systems.canHoldForEva()) return 'Park the ship to launch the survey probe';
      if (evaDistance(this.systems.position, site) > range) return 'Move closer to the survey site';
    } else {
      if (this.systems.orbitTarget !== id) return 'Enter orbit around this planet first';
      const target = this.systems.universe.target(id);
      if (target?.kind !== 'planet' || !this.systems.universe.isKnown(id))
        return 'Select a known planet';
      if (this.systems.gapTo(id) > range) return 'Move closer to the planet';
    }
    return null;
  }

  requirement(id: SpaceTargetId): string | null {
    const reason = this.launchRequirement(id);
    if (reason) return reason;
    if (!this.systems.universe.remaining(id)) return 'No ore remains at the target';
    return this.stock.canReceive(1) ? null : 'Storage unavailable';
  }

  surveyRequirement(id: SpaceTargetId): string | null {
    const site = this.research?.site(id);
    if (!site) return 'Scan the site before sending a survey probe';
    return this.launchRequirement(id, site.position);
  }

  private begin(id: SpaceTargetId, prepare: () => void, survey: boolean): boolean {
    if (!this.ship.starterDeck || (survey ? this.surveyRequirement(id) : this.requirement(id)))
      return false;
    const site = survey ? this.research?.site(id)?.position : undefined;
    const plan = this.plan(id, site);
    if (!plan || (site && !this.systems.lockEva())) return false;
    this.visualRoute = null;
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
      sourceStock: survey ? 0 : this.systems.universe.remaining(id),
      ...(site ? {} : { orbitalSeconds: 0 }),
      ...(survey ? { science: { collected: false } } : {}),
    };
    this.travel.go(plan.bay.setup);
    return true;
  }

  request(id: SpaceTargetId, prepare: () => void): boolean {
    return this.begin(id, prepare, false);
  }

  requestSurvey(id: SpaceTargetId, prepare: () => void): boolean {
    return this.begin(id, prepare, true);
  }

  recall(): void {
    if (this.mission) this.mission.recall = true;
  }

  requestOrbitExit(): boolean {
    if (!this.mission || this.mission.orbitalSeconds === undefined) return false;
    this.mission.exitOrbit = true;
    this.recall();
    return true;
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
    const exitOrbit = this.mission?.exitOrbit;
    if (this.holdsShip) this.systems.unlockEva();
    this.mission = null;
    this.visualRoute = null;
    this.travel.cancel();
    if (exitOrbit) this.systems.brake();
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

  private collect(mission: Mission, bay: ProbeBay): void {
    if (mission.science) {
      mission.science.collected = true;
      return;
    }
    while (
      mission.cargo < bay.capacity &&
      this.stock.canReceive(mission.cargo + 1) &&
      this.systems.universe.consume(mission.targetId)
    )
      mission.cargo++;
  }

  private advanceOrbitalFlight(
    mission: Mission,
    bay: ProbeBay,
    seconds: number,
    abort: boolean,
  ): void {
    let elapsed = mission.orbitalSeconds ?? 0;
    const returnStart = orbitalDuration - orbitalTravelSeconds;
    if (abort && mission.phase !== 'returning') {
      // Recall reverses the outbound leg and starts the homeward leg from the probe's current point.
      elapsed = mission.phase === 'outbound' ? orbitalDuration - elapsed : returnStart;
      MiningProbe.phase(mission, 'returning');
    }
    elapsed = Math.min(orbitalDuration, elapsed + seconds);
    mission.orbitalSeconds = elapsed;
    if (elapsed >= orbitalDuration - epsilon) {
      if (!abort) this.collect(mission, bay);
      MiningProbe.phase(mission, 'raising');
    } else if (elapsed >= returnStart - epsilon) {
      MiningProbe.phase(mission, 'returning');
    } else if (elapsed >= orbitalTravelSeconds - epsilon) {
      MiningProbe.phase(mission, 'sampling');
    }
  }

  tick(seconds: number): void {
    const mission = this.mission;
    if (
      !mission ||
      !Number.isFinite(seconds) ||
      seconds <= 0 ||
      (this.holdsShip && !this.systems.evaLocked)
    )
      return;
    const bay = this.bay(mission.bayId);
    if (!bay) return;
    const orbital = mission.orbitalSeconds !== undefined;
    if (orbital && (this.systems.orbitTarget !== mission.targetId || !this.systems.availablePower))
      mission.recall = true;
    const abort = mission.recall || !this.systems.availablePower;
    if (orbital && isOutside(mission.phase)) {
      this.advanceOrbitalFlight(mission, bay, seconds, abort);
      return;
    }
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
        const surveyPoint = mission.science
          ? this.research?.site(mission.targetId)?.position
          : undefined;
        const atSite =
          !!point &&
          (surveyPoint
            ? sameTile(point, surveyPoint)
            : !!target &&
              Math.abs(evaDistance(point, target.position) - target.radius - margin) < margin / 2);
        if (!abort && atSite && this.time(mission, seconds)) {
          this.collect(mission, bay);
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
        if (mission.science) {
          if (mission.science.collected && this.research?.deliver(mission.targetId))
            this.completed++;
          this.finish();
        } else if (!mission.cargo) this.finish();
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
      flight:
        job?.orbitalSeconds !== undefined && isOutside(job.phase)
          ? {
            elapsed: job.orbitalSeconds,
            duration: orbitalDuration,
            remaining: Math.ceil(orbitalDuration - job.orbitalSeconds),
          }
          : null,
      level: this.level(),
      targetId: job?.targetId ?? null,
      bayId: job?.bayId ?? null,
      status:
        job?.science && job.phase === 'sampling'
          ? 'Recording survey readings'
          : job
            ? phaseLabels[job.phase]
            : 'Docked',
      surveying: !!job?.science,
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
    if (!job || !isOutside(job.phase)) return null;
    if (job.orbitalSeconds === undefined) return evaTether(job.route, job.distance).at(-1) ?? null;
    // The probe keeps pace with the ship while sampling. Its route follows the moving recovery bay.
    const time = this.systems.universe.time;
    if (!this.visualRoute || time - this.visualRoute.time >= 0.2) {
      const bay = this.bay(job.bayId);
      const target = this.systems.target(job.targetId);
      this.visualRoute = { time, points: bay && target ? this.routeToPlanet(bay, target) : null };
    }
    const route = this.visualRoute.points;
    if (!route) return null;
    const progress = Math.min(
      1,
      job.orbitalSeconds / orbitalTravelSeconds,
      (orbitalDuration - job.orbitalSeconds) / orbitalTravelSeconds,
    );
    return evaTether(route, evaRouteLength(route) * progress).at(-1) ?? null;
  }

  snapshot(): MiningProbeSave {
    return { version: 1, completed: this.completed, mission: structuredClone(this.mission) };
  }

  restore(save?: MiningProbeSave): void {
    this.visualRoute = null;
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
      const orbital = job.orbitalSeconds !== undefined;
      const site = job.science ? this.research?.site(job.targetId) : undefined;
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
        (orbital
          ? !job.recall && this.systems.orbitTarget !== job.targetId
          : !this.systems.stopped) ||
        this.ship.lockedRooms?.has('probeBay') ||
        (job.science !== undefined
          ? !job.science ||
            !site ||
            typeof job.science.collected !== 'boolean' ||
            orbital === !!site.position ||
            (!orbital && !sameTile(job.route?.at(-1), site.position)) ||
            (job.science.collected &&
              !['returning', 'raising', 'repressurizing'].includes(job.phase))
          : !target || target.kind !== 'planet' || !this.systems.universe.isKnown(job.targetId)) ||
        !Object.hasOwn(phaseLabels, job.phase) ||
        !validEvaRoute(job.route) ||
        (!orbital && !sameTile(job.route[0], bay.guide)) ||
        evaRouteLength(job.route) > bay.range * 2 ||
        !Number.isFinite(job.distance) ||
        job.distance < 0 ||
        job.distance > evaRouteLength(job.route) + epsilon ||
        ((!isOutside(job.phase) || orbital) && job.distance !== 0) ||
        (orbital &&
          (!Number.isFinite(job.orbitalSeconds) ||
            (job.orbitalSeconds ?? 0) < 0 ||
            (job.orbitalSeconds ?? 0) > orbitalDuration)) ||
        (job.exitOrbit !== undefined && (!orbital || job.exitOrbit !== true || !job.recall)) ||
        !Number.isFinite(job.progress) ||
        job.progress < 0 ||
        job.progress > duration ||
        typeof job.recall !== 'boolean' ||
        !Number.isSafeInteger(job.cargo) ||
        job.cargo < 0 ||
        job.cargo > bay.capacity ||
        !Number.isSafeInteger(job.sourceStock) ||
        (job.science
          ? job.sourceStock !== 0 || job.cargo !== 0
          : job.sourceStock < 1 ||
            this.systems.universe.remaining(job.targetId) !== job.sourceStock - job.cargo) ||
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
      if (!orbital && !this.systems.lockEva())
        throw new Error('Cannot lock flight for the saved probe mission');
    }
    this.mission = structuredClone(job);
    this.completed = save.completed;
  }
}
