import {
  stationFor,
} from '../content/home.ts';
import type {
  ActorGroup,
} from './actorGroup.ts';
import {
  crossEvaAirlock,
  emptyEvaAirlock,
  enterEvaAirlock,
  evaAirlockReadout,
  type EvaAirlockState,
  recallEvaAirlock,
  tickEvaAirlock,
  validEvaAirlock,
} from './evaAirlock.ts';
import {
  type EvaAirlockCandidate,
  evaAirlockCandidate,
} from './evaAirlockGeometry.ts';
import {
  type EvaEnvironment,
  type EvaExcursion,
  type EvaExcursionPlan,
  evaExcursionReadout,
  evaPendingReceipt,
  type EvaWork,
  recallEvaExcursion,
  startEvaExcursion,
  tickEvaExcursion,
  validEvaExcursion,
} from './evaExcursion.ts';
import {
  evaDistance,
  evaRouteLength,
  type EvaSpace,
  evaTravelClear,
  planEvaRoute,
  planWreckEvaRoute,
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
  type FloorTile,
  isWalkable,
  type Ship,
} from './ship.ts';
import {
  legacyBowCannonRepairPoint,
  rotateShipPoint,
  shipAnchorFor,
  solarPositionFor,
  sourceTileSize,
  tilePosition,
} from './shipGeometry.ts';
import type {
  FaunaSampleWork,
} from './spaceFauna.ts';

// Test-mode values only. No new resources, recipes or approved balance.
const clearance = 3;
const speed = 30;
const workSeconds = 8;
const cycleSeconds = 3;
const suitSeconds = 2;
const surveyRadius = 2400;
/** Provisional hull-to-wreck operating range; the actual tether route must also be clear. */
export const evaSalvageRange = 240;
const phases = [
  'suit',
  'chamber',
  'cycle',
  'outside',
  'reentry',
  'pressure',
  'leave',
  'unload',
] as const;
type Phase = (typeof phases)[number];

type Mission = {
  phase: Phase;
  plan: EvaExcursionPlan;
  shipRelative?: true;
  hatch: EvaAirlockCandidate;
  exit: FloorTile;
  airlock: EvaAirlockState;
  suitProgress: number;
  crossing: number;
  excursion: EvaExcursion | null;
  recall: boolean;
};

export type EvaMissionSave = {
  readonly version: 1;
  readonly nextId: number;
  readonly faultVersion: number;
  readonly solarDamaged: boolean;
  readonly completed: number;
  readonly mission: Mission | null;
  readonly pending?: EvaWork;
};

export type EvaCargo = 'coffin' | 'ore' | 'sample' | null;

export type EvaVisuals = {
  readonly position: FloorTile | null;
  readonly tether: readonly FloorTile[];
  readonly wall: FloorTile;
  readonly outerOpen: boolean;
  readonly suited: boolean;
  readonly holdingCargo: boolean;
  readonly cargo: EvaCargo;
  readonly outside: boolean;
  readonly pressure: number;
  readonly working: boolean;
  readonly sampling?: true;
  readonly workPoint: FloorTile | null;
};

type WorkOwner = {
  available(work: EvaWork): boolean;
  deliver(work: EvaWork): boolean;
  /** Repair anchor relative to the ship before applying its heading. */
  repairPoint?(targetId: string): FloorTile | undefined;
  salvageCargo?(targetId: string): 'coffin' | 'ore';
  surveySite?(targetId: string): { position: FloorTile; seconds: number } | undefined;
  sampleSite?(
    work: FaunaSampleWork,
  ): { position: FloorTile; contact: FloorTile; seconds: number } | undefined;
};

function same(first: FloorTile, second: FloorTile): boolean {
  return first.x === second.x && first.y === second.y;
}

function destination(id: string, point: FloorTile): Destination {
  return { id: 'eva:' + id, tiles: [{ ...point }], facing: 'south' };
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** One exclusive Callum order, using the real interior Journey and external route. */
export class EvaMission {
  private mission: Mission | null = null;
  private pending: EvaWork | null = null;
  private failure: string | null = null;
  private nextId = 1;
  private faultVersion = 0;
  private completed = 0;
  private solarDamaged = false;

  private readonly ship: Ship;
  private readonly systems: ShipSystems;
  private readonly travel: Journey;
  private readonly actors: ActorGroup;
  private readonly otherActors: readonly Journey[];
  private readonly owner: WorkOwner;

  constructor(
    ship: Ship,
    systems: ShipSystems,
    travel: Journey,
    actors: ActorGroup,
    otherActors: readonly Journey[],
    owner: WorkOwner,
  ) {
    this.ship = ship;
    this.systems = systems;
    this.travel = travel;
    this.actors = actors;
    this.otherActors = otherActors;
    this.owner = owner;
  }

  get active(): boolean {
    return this.mission !== null || this.pending !== null;
  }

  get sampling(): FaunaSampleWork | undefined {
    const work = this.mission?.plan.work;
    return work?.kind === 'sample' ? work : undefined;
  }

  get airlockRoomId(): string | null {
    return this.mission ? (this.mission.hatch.roomId ?? 'airlock') : null;
  }
  get ready(): boolean {
    return (
      this.ship.layoutId === 'home-v4' &&
      (!this.ship.lockedRooms?.has('airlock') ||
        this.ship.fixtures.some(
          (fixture) =>
            fixture.machine?.name === 'Airlock Chamber' &&
            fixture.machine.installed &&
            fixture.machine.enabled !== false &&
            fixture.machine.health > 0,
        ))
    );
  }

  private space(shipRelative = false): EvaSpace {
    const shipPosition = this.systems.position;
    const targets = this.systems.universe.around(shipPosition, surveyRadius);
    return {
      ship: this.ship,
      shipPosition: shipRelative ? { x: 0, y: 0 } : shipPosition,
      heading: this.systems.heading,
      targets: shipRelative
        ? targets.map((target) => ({
          ...target,
          position: {
            x: target.position.x - shipPosition.x,
            y: target.position.y - shipPosition.y,
          },
        }))
        : targets,
    };
  }

  private environment(mission: Mission): EvaEnvironment {
    const work = mission.plan.work;
    return {
      ...this.space(mission.shipRelative),
      driveLocked: this.systems.evaLocked,
      // The repair route is stationary in the ship's reference frame.
      driveStopped: this.systems.canHoldForEva(mission.shipRelative),
      suitedAndTethered: true,
      workAvailable: this.available(work),
      workPowered: work.kind === 'repair' || this.systems.generation > 0,
    };
  }

  private available(work: EvaWork): boolean {
    if (work.kind === 'repair' && work.targetId === 'solar')
      return this.solarDamaged && work.damageVersion === this.faultVersion;
    return this.owner.available(work);
  }

  private contactSite(
    work: EvaWork | undefined,
  ): { position: FloorTile; seconds: number; contact?: FloorTile } | undefined {
    if (work?.kind === 'survey') return this.owner.surveySite?.(work.targetId);
    if (work?.kind === 'sample') return this.owner.sampleSite?.(work);
    return undefined;
  }

  private framePoint(point: FloorTile, origin: FloorTile): FloorTile {
    const offset = rotateShipPoint(point, this.systems.heading);
    return { x: origin.x + offset.x, y: origin.y + offset.y };
  }

  private chamberPoint(tile: FloorTile, origin: FloorTile): FloorTile {
    const point = tilePosition(tile);
    const anchor = shipAnchorFor(this.ship);
    return this.framePoint(
      {
        x: point.x - anchor.x + sourceTileSize / 2,
        y: point.y - anchor.y + sourceTileSize / 2,
      },
      origin,
    );
  }

  private exitTile(hatch: EvaAirlockCandidate): FloorTile | null {
    const door = this.ship.doors.find((entry) => entry.id === hatch.innerDoorId);
    const tile = door?.tiles[0];
    const roomId = hatch.roomId ?? 'airlock';
    const corridor = this.ship.rooms.find(
      (room) => room.id !== roomId && door?.roomIds.includes(room.id),
    );
    if (!tile || !corridor) return null;
    return (
      [
        { x: tile.x, y: tile.y - 1 },
        { x: tile.x - 1, y: tile.y },
        { x: tile.x + 1, y: tile.y },
        { x: tile.x, y: tile.y + 1 },
      ].find((point) => contains(corridor, point) && isWalkable(this.ship, point)) ?? null
    );
  }

  private repairPoint(targetId: string, origin: FloorTile): FloorTile | undefined {
    if (targetId !== 'solar') {
      const point = this.owner.repairPoint?.(targetId);
      return point && this.framePoint(point, origin);
    }
    const anchor = shipAnchorFor(this.ship);
    const solar = solarPositionFor(this.ship);
    return this.framePoint(
      {
        x: solar.x + 82 - anchor.x,
        y: solar.y + 62 + clearance + 2 - anchor.y,
      },
      origin,
    );
  }

  private begin(work: EvaWork, prepare: () => void): boolean {
    const shipRelative = work.kind === 'repair' && this.systems.orbitTarget !== null;
    if (this.active || !this.ready || !this.available(work)) return false;
    if (this.systems.canHoldForEva(shipRelative)) return this.startMission(work, prepare);
    // Check interior access before reserving the drive. The exterior route
    // is planned only after braking, using the actual stopped position.
    const candidate = evaAirlockCandidate(this.space(shipRelative), clearance);
    const hatch = candidate && this.ship.doors.find((door) => door.id === candidate.innerDoorId);
    if (!candidate || !hatch?.open || !this.travel.canReach(destination('suit', candidate.locker)))
      return false;
    if (!this.systems.reserveEvaBraking()) return false;
    prepare();
    this.pending = work;
    this.failure = null;
    return true;
  }

  private startMission(work: EvaWork, prepare: () => void): boolean {
    const shipRelative = work.kind === 'repair' && this.systems.orbitTarget !== null;
    if (!this.ready || !this.systems.canHoldForEva(shipRelative) || !this.available(work))
      return false;
    const space = this.space(shipRelative);
    const site = this.contactSite(work);
    const point =
      work.kind === 'repair' ? this.repairPoint(work.targetId, space.shipPosition) : site?.position;
    const hatch = evaAirlockCandidate(
      space,
      clearance,
      point ?? this.systems.target(work.targetId)?.position,
    );
    if (!hatch) return false;
    const exit = this.exitTile(hatch);
    const door = this.ship.doors.find((entry) => entry.id === hatch.innerDoorId);
    if (!exit || !door?.open || !this.travel.canReach(destination('suit', hatch.locker)))
      return false;
    const rangeOrigin = hatch.roomId ? hatch.guide : space.shipPosition;
    const route =
      work.kind === 'salvage'
        ? planWreckEvaRoute(space, hatch.guide, work.targetId, clearance)
        : point && planEvaRoute(space, hatch.guide, point, clearance);
    if (
      !route ||
      route.some(
        (point) =>
          Math.abs(point.x - rangeOrigin.x) > surveyRadius - 350 ||
          Math.abs(point.y - rangeOrigin.y) > surveyRadius - 350,
      ) ||
      !this.systems.lockEva(shipRelative)
    )
      return false;
    prepare();
    this.failure = null;
    this.mission = {
      phase: 'suit',
      ...(shipRelative ? { shipRelative: true } : {}),
      plan: {
        orderId: 'eva:' + this.nextId++,
        work,
        route,
        shipPosition: space.shipPosition,
        clearance,
        speed,
        workSeconds: site?.seconds ?? workSeconds,
        ...(this.ship.starterDeck ? { drifting: true } : {}),
      },
      hatch,
      exit,
      airlock: emptyEvaAirlock(),
      suitProgress: 0,
      crossing: 0,
      excursion: null,
      recall: false,
    };
    this.travel.go(destination('suit', hatch.locker));
    return true;
  }

  requestSalvage(targetId: string, prepare: () => void): boolean {
    const universe = this.systems.universe;
    if (
      !universe.isKnown(targetId) ||
      universe.target(targetId)?.kind !== 'wreck' ||
      universe.remaining(targetId) <= 0
    )
      return false;
    const unitId = targetId + ':' + universe.remaining(targetId);
    return this.begin({ kind: 'salvage', targetId, unitId }, prepare);
  }

  // Explicit test fixture, not a new random failure or survival system.
  testSolarFault(): boolean {
    if (this.active || !this.ready || this.solarDamaged || !this.systems.stopped) return false;
    this.solarDamaged = true;
    this.faultVersion++;
    this.systems.setEvaSolarDamage(true);
    return true;
  }

  requestRepair(prepare: () => void, targetId = 'solar'): boolean {
    return this.begin(
      { kind: 'repair', targetId, damageVersion: targetId === 'solar' ? this.faultVersion : 0 },
      prepare,
    );
  }

  requestSurvey(targetId: string, prepare: () => void): boolean {
    return (
      this.ship.starterDeck === true &&
      this.systems.canHoldForEva() &&
      this.begin({ kind: 'survey', targetId }, prepare)
    );
  }

  requestSample(work: FaunaSampleWork, prepare: () => void): boolean {
    return (
      this.ship.starterDeck === true && this.systems.canHoldForEva() && this.begin(work, prepare)
    );
  }

  recall(): void {
    if (this.pending) {
      this.finish();
      return;
    }
    if (this.mission) this.mission.recall = true;
  }

  blocksDoor(id: string): boolean {
    return (
      this.mission?.hatch.innerDoorId === id ||
      (!!this.pending &&
        this.ship.doors.some(
          (door) =>
            door.id === id &&
            (door.roomIds.includes('airlock') ||
              this.ship.fixtures.some(
                (fixture) =>
                  fixture.machine?.name === 'Airlock Chamber' &&
                  fixture.machine.installed &&
                  this.ship.rooms.some(
                    (room) =>
                      door.roomIds.includes(room.id) &&
                      room.moduleKind === 'industry-airlock' &&
                      contains(room, fixture),
                  ),
              )),
        ))
    );
  }

  private arrived(id: string, point: FloorTile): boolean {
    return (
      this.travel.active?.id === 'eva:' + id &&
      this.travel.state === 'arrived' &&
      !this.travel.yielded &&
      same(this.travel.position, point)
    );
  }

  private chamberEmpty(): boolean {
    const room = this.ship.rooms.find(
      (entry) => entry.id === (this.mission?.hatch.roomId ?? 'airlock'),
    );
    return (
      !!room &&
      this.otherActors.every((actor) => !actor.reservedTiles.some((point) => contains(room, point)))
    );
  }

  private setInner(mission: Mission, open: boolean): boolean {
    const door = this.ship.doors.find((entry) => entry.id === mission.hatch.innerDoorId);
    return !!door && (door.open === open || this.actors.toggleDoor(door));
  }

  private crossingClear(mission: Mission): boolean {
    const start = this.chamberPoint(mission.hatch.chamber, mission.plan.shipPosition);
    const end = mission.hatch.guide;
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = dx ** 2 + dy ** 2;
    if (length === 0) return false;
    const space = this.space(mission.shipRelative);
    // The one authorized opening is through the selected wall tile. The
    // normal hull remains solid for flight and for every external route.
    return space.targets.every((target) => {
      const projection =
        ((target.position.x - start.x) * dx + (target.position.y - start.y) * dy) / length;
      const ratio = Math.max(0, Math.min(1, projection));
      const closest = { x: start.x + dx * ratio, y: start.y + dy * ratio };
      return evaDistance(closest, target.position) > target.radius + clearance;
    });
  }

  private cross(mission: Mission, dt: number, outward: boolean): void {
    if (!this.crossingClear(mission)) return;
    const length = evaDistance(
      this.chamberPoint(mission.hatch.chamber, mission.plan.shipPosition),
      mission.hatch.guide,
    );
    const change = (dt * speed) / length;
    mission.crossing = Math.max(0, Math.min(1, mission.crossing + (outward ? change : -change)));
  }

  private finish(): void {
    this.mission = null;
    this.pending = null;
    this.travel.cancel();
    this.systems.unlockEva();
  }

  tick(dt: number): void {
    if (!Number.isFinite(dt) || dt <= 0 || !this.systems.evaLocked) return;
    if (this.pending) {
      if (!this.systems.canHoldForEva()) return;
      const work = this.pending;
      this.pending = null;
      if (!this.startMission(work, () => {})) {
        this.failure =
          'EVA cancelled: target out of range or no clear Airlock route after braking.';
        this.finish();
      }
      return;
    }
    const mission = this.mission;
    if (!mission) return;
    const work = mission.plan.work;
    switch (mission.phase) {
      case 'suit':
        if (mission.recall) {
          this.finish();
          return;
        }
        if (this.arrived('suit', mission.hatch.locker)) {
          mission.suitProgress = Math.min(suitSeconds, mission.suitProgress + dt);
          if (mission.suitProgress === suitSeconds) {
            mission.phase = 'chamber';
            this.travel.go(destination('chamber', mission.hatch.chamber));
          }
        }
        return;
      case 'chamber':
        if (mission.recall) {
          this.finish();
          return;
        }
        if (
          this.arrived('chamber', mission.hatch.chamber) &&
          this.chamberEmpty() &&
          this.crossingClear(mission) &&
          this.setInner(mission, false)
        ) {
          mission.airlock = enterEvaAirlock(mission.airlock, {
            airlockReady: this.ready,
            callumAvailable: true,
            driveStopped: this.systems.canHoldForEva(mission.shipRelative),
            suitSealed: mission.suitProgress === suitSeconds,
            tetherAttached: true,
            enteredChamber: true,
            innerDoorClear: true,
            outerDoorClear: true,
          });
          mission.phase = 'cycle';
        }
        return;
      case 'cycle':
        if (mission.recall || !this.available(work)) {
          this.cross(mission, dt, false);
          if (mission.crossing === 0) {
            mission.airlock = recallEvaAirlock(mission.airlock, true);
            mission.phase = 'pressure';
          }
          return;
        }
        mission.airlock = tickEvaAirlock(
          mission.airlock,
          dt,
          cycleSeconds,
          this.systems.generation > 0 || work.kind === 'repair',
          false,
          this.crossingClear(mission),
        );
        if (mission.airlock.phase !== 'exit-open') return;
        this.cross(mission, dt, true);
        if (mission.crossing !== 1) return;
        mission.excursion = startEvaExcursion(
          mission.plan,
          this.environment(mission),
          mission.hatch.guide,
        );
        if (!mission.excursion) {
          mission.recall = true;
          return;
        }
        mission.airlock = crossEvaAirlock(mission.airlock, 'exit', true, true, true, true);
        mission.phase = 'outside';
        return;
      case 'outside':
        if (!mission.excursion) throw new Error('Missing EVA excursion');
        if (mission.recall) mission.excursion = recallEvaExcursion(mission.excursion);
        mission.excursion = tickEvaExcursion(mission.excursion, dt, this.environment(mission));
        if (mission.excursion.phase === 'returned') mission.phase = 'reentry';
        return;
      case 'reentry':
        this.cross(mission, dt, false);
        if (mission.crossing !== 0) return;
        mission.airlock = crossEvaAirlock(mission.airlock, 'return', true, true, true, true);
        mission.airlock = recallEvaAirlock(mission.airlock, true);
        mission.phase = 'pressure';
        return;
      case 'pressure':
        mission.airlock = tickEvaAirlock(mission.airlock, dt, cycleSeconds, false, true, true);
        if (mission.airlock.phase !== 'inner-open' || !this.setInner(mission, true)) return;
        mission.phase = 'leave';
        this.travel.go(destination('exit', mission.exit));
        return;
      case 'leave':
        if (!this.arrived('exit', mission.exit)) return;
        mission.airlock = crossEvaAirlock(mission.airlock, 'leave', true, true, true, true);
        if (!mission.excursion || !evaPendingReceipt(mission.excursion)) {
          this.finish();
          return;
        }
        if (work.kind !== 'salvage') {
          if (!this.available(work)) {
            if (work.kind !== 'repair') this.finish();
            return;
          }
          if (work.kind === 'repair' && work.targetId === 'solar') {
            this.solarDamaged = false;
            this.systems.setEvaSolarDamage(false);
          } else if (!this.owner.deliver(work)) {
            if (work.kind !== 'repair') this.finish();
            return;
          }
          this.completed++;
          this.finish();
          return;
        }
        mission.phase = 'unload';
        return;
      case 'unload': {
        const station = stationFor('coffin', this.ship);
        const point = station?.tiles[0];
        if (!point) return;
        if (this.travel.active?.id !== 'eva:unload') this.travel.go(destination('unload', point));
        if (this.arrived('unload', point) && this.owner.deliver(work)) {
          this.completed++;
          this.finish();
        }
        return;
      }
    }
  }

  get readout() {
    const mission = this.mission;
    const excursion = mission?.excursion;
    const lock = mission ? evaAirlockReadout(mission.airlock) : null;
    const exterior = excursion && evaExcursionReadout(excursion);
    return {
      active: this.active,
      ready: this.ready,
      failure: this.failure,
      phase:
        mission?.phase === 'outside'
          ? (excursion?.phase ?? 'outside')
          : (mission?.phase ?? (this.pending ? 'braking' : 'idle')),
      targetId: mission?.plan.work.targetId ?? this.pending?.targetId ?? null,
      kind: mission?.plan.work.kind ?? this.pending?.kind ?? null,
      pressure: lock?.pressure ?? 1,
      innerOpen: lock?.innerOpen ?? true,
      outerOpen: lock?.outerOpen ?? false,
      holdingCargo:
        !!exterior &&
        (exterior.holdingCargo || (this.sampling !== undefined && exterior.workComplete)),
      progress: exterior?.progress ?? 0,
      cableLength: exterior?.cableLength ?? 0,
      completed: this.completed,
      solarDamaged: this.solarDamaged,
      recalling: mission?.recall ?? false,
    };
  }

  get visuals(): EvaVisuals | null {
    const mission = this.mission;
    if (!mission) return null;
    const lock = evaAirlockReadout(mission.airlock);
    const excursion = mission.excursion ? evaExcursionReadout(mission.excursion) : null;
    const origin = mission.plan.shipPosition;
    const anchor = this.chamberPoint(mission.hatch.chamber, origin);
    const shipPosition = mission.shipRelative ? this.systems.position : null;
    const toWorld = (point: FloorTile): FloorTile =>
      shipPosition ? { x: point.x + shipPosition.x, y: point.y + shipPosition.y } : point;
    const crossing = {
      x: anchor.x + (mission.hatch.guide.x - anchor.x) * mission.crossing,
      y: anchor.y + (mission.hatch.guide.y - anchor.y) * mission.crossing,
    };
    const outside =
      mission.phase === 'outside' || mission.phase === 'reentry' || mission.crossing > 0;
    const work = mission.plan.work;
    const site = this.contactSite(work);
    const repair = work.kind === 'repair' ? this.repairPoint(work.targetId, origin) : undefined;
    const toolOffset = rotateShipPoint(
      work.targetId === 'solar' ? { x: 0, y: -clearance - 2 } : { x: -8, y: 0 },
      this.systems.heading,
    );
    const workPoint =
      work.kind === 'repair'
        ? repair
          ? { x: repair.x + toolOffset.x, y: repair.y + toolOffset.y }
          : null
        : work.kind === 'sample' || work.kind === 'survey'
          ? (site?.contact ?? site?.position ?? null)
          : (this.systems.target(work.targetId)?.position ?? null);
    const working =
      mission.excursion?.phase === 'work' &&
      this.available(work) &&
      (work.kind === 'repair' || this.systems.generation > 0) &&
      evaTravelClear(
        this.space(mission.shipRelative),
        mission.plan.route,
        0,
        evaRouteLength(mission.plan.route),
        clearance,
      );
    const cargo =
      work.kind === 'sample' && excursion?.workComplete
        ? 'sample'
        : excursion?.holdingCargo
          ? (this.owner.salvageCargo?.(work.targetId) ??
            (work.targetId === 'wreck' ? 'coffin' : 'ore'))
          : null;
    return {
      position: outside
        ? toWorld(mission.phase === 'outside' ? (excursion?.position ?? crossing) : crossing)
        : null,
      tether: outside
        ? [
          anchor,
          ...(mission.phase === 'outside' ? (excursion?.tether ?? [crossing]) : [crossing]),
        ].map(toWorld)
        : [],
      wall: mission.hatch.outerWall,
      outerOpen: lock.outerOpen,
      suited: lock.suited || mission.phase === 'chamber',
      holdingCargo: cargo !== null,
      cargo,
      outside,
      pressure: lock.pressure,
      working,
      ...(work.kind === 'sample' ? { sampling: true as const } : {}),
      workPoint: workPoint && toWorld(workPoint),
    };
  }

  snapshot(): EvaMissionSave {
    return clone({
      version: 1,
      nextId: this.nextId,
      faultVersion: this.faultVersion,
      solarDamaged: this.solarDamaged,
      completed: this.completed,
      mission: this.mission,
      ...(this.pending ? { pending: this.pending } : {}),
    });
  }

  /** Validate on the detached CrewSession before adopting the live checkpoint. */
  restore(saved: EvaMissionSave): void {
    if (
      saved?.version !== 1 ||
      !Number.isSafeInteger(saved.nextId) ||
      saved.nextId < 1 ||
      !Number.isSafeInteger(saved.faultVersion) ||
      saved.faultVersion < 0 ||
      !Number.isSafeInteger(saved.completed) ||
      saved.completed < 0 ||
      saved.completed >= saved.nextId ||
      typeof saved.solarDamaged !== 'boolean' ||
      (saved.solarDamaged && saved.faultVersion === 0)
    )
      throw new Error('Invalid EVA save');
    const mission = saved.mission;
    const pending = saved.pending;
    if (pending !== undefined) {
      const universe = this.systems.universe;
      if (
        mission ||
        !pending ||
        !this.ready ||
        (pending.kind === 'salvage'
          ? !universe.isKnown(pending.targetId) ||
            universe.target(pending.targetId)?.kind !== 'wreck' ||
            universe.remaining(pending.targetId) <= 0 ||
            pending.unitId !== pending.targetId + ':' + universe.remaining(pending.targetId)
          : pending.kind !== 'repair' ||
            (pending.targetId === 'solar'
              ? !saved.solarDamaged || pending.damageVersion !== saved.faultVersion
              : !this.owner.available(pending))) ||
        !this.systems.restoreEvaBraking()
      )
        throw new Error('Invalid pending EVA mission');
    }
    let recallLegacyRepair = false;
    if (mission) {
      const { plan, hatch, phase, excursion, airlock } = mission;
      const space = { ...this.space(mission.shipRelative), targets: [] };
      const canonical = evaAirlockCandidate(
        space,
        clearance,
        hatch?.roomId ? hatch.guide : undefined,
      );
      const door = this.ship.doors.find((entry) => entry.id === hatch?.innerDoorId);
      const work = plan?.work;
      const contactSite = this.contactSite(work);
      const expectedExit = canonical ? this.exitTile(canonical) : null;
      if (
        !canonical ||
        !expectedExit ||
        !door ||
        !phases.includes(phase) ||
        !validEvaRoute(plan?.route) ||
        plan.orderId !== 'eva:' + (saved.nextId - 1) ||
        plan.clearance !== clearance ||
        plan.speed !== speed ||
        plan.workSeconds !== (contactSite?.seconds ?? workSeconds) ||
        (plan.drifting !== undefined && (plan.drifting !== true || !this.ship.starterDeck)) ||
        (mission.shipRelative !== undefined &&
          (mission.shipRelative !== true || work?.kind !== 'repair')) ||
        !same(plan.shipPosition, space.shipPosition) ||
        !plan.route[0] ||
        !same(plan.route[0], canonical.guide) ||
        JSON.stringify(hatch) !== JSON.stringify(canonical) ||
        !same(mission.exit, expectedExit) ||
        !evaTravelClear(space, plan.route, 0, evaRouteLength(plan.route), clearance) ||
        !validEvaAirlock(airlock) ||
        !Number.isFinite(mission.crossing) ||
        mission.crossing < 0 ||
        mission.crossing > 1 ||
        !Number.isFinite(mission.suitProgress) ||
        mission.suitProgress < 0 ||
        mission.suitProgress > suitSeconds ||
        typeof mission.recall !== 'boolean' ||
        !this.systems.canHoldForEva(mission.shipRelative) ||
        !work ||
        (work.kind === 'salvage'
          ? !this.owner.available(work) ||
            work.unitId !== work.targetId + ':' + this.systems.universe.remaining(work.targetId)
          : work.kind === 'survey' || work.kind === 'sample'
            ? !contactSite || !this.owner.available(work)
            : work.kind !== 'repair' ||
              (work.targetId === 'solar'
                ? !saved.solarDamaged || work.damageVersion !== saved.faultVersion
                : !this.owner.available(work))) ||
        (excursion !== null &&
          (!validEvaExcursion(excursion) ||
            JSON.stringify(excursion.plan) !== JSON.stringify(plan)))
      )
        throw new Error('Invalid active EVA mission');
      const expectedPhase = {
        suit: ['ready'],
        chamber: ['ready'],
        cycle: ['depressurizing', 'exit-open'],
        outside: ['outside'],
        reentry: ['outside'],
        pressure: ['repressurizing', 'inner-open'],
        leave: ['inner-open'],
        unload: ['complete'],
      }[phase];
      const outsidePhase = phase === 'outside' || phase === 'reentry';
      const sealed = ['cycle', 'outside', 'reentry', 'pressure'].includes(phase);
      if (
        !expectedPhase.includes(airlock.phase) ||
        (outsidePhase && !excursion) ||
        (phase === 'reentry' && excursion?.phase !== 'returned') ||
        (phase === 'unload' &&
          (!excursion || !evaPendingReceipt(excursion) || work.kind !== 'salvage')) ||
        (['suit', 'chamber', 'cycle'].includes(phase) && excursion !== null) ||
        (phase !== 'suit' && mission.suitProgress !== suitSeconds) ||
        (phase !== 'cycle' &&
          phase !== 'outside' &&
          phase !== 'reentry' &&
          mission.crossing !== 0) ||
        (phase === 'outside' && mission.crossing !== 1) ||
        (sealed &&
          (!this.arrived('chamber', canonical.chamber) || door.open || !this.chamberEmpty())) ||
        (!sealed && !door.open) ||
        !this.systems.lockEva(mission.shipRelative)
      )
        throw new Error('Invalid EVA phase or actor ownership');
      const goal = plan.route.at(-1);
      const target = this.systems.target(work.targetId);
      const repair =
        work.kind === 'repair' ? this.repairPoint(work.targetId, space.shipPosition) : undefined;
      if (!goal) throw new Error('Invalid EVA work anchor');
      if (work.kind === 'repair' && repair && !same(goal, repair)) {
        const legacy = legacyBowCannonRepairPoint(this.ship, work.targetId);
        recallLegacyRepair = !!legacy && same(goal, this.framePoint(legacy, space.shipPosition));
      }
      if (
        (work.kind === 'salvage' &&
          (!target ||
            target.kind !== 'wreck' ||
            Math.abs(evaDistance(goal, target.position) - target.radius - clearance - 1) > 1e-7)) ||
        (work.kind === 'repair' && (!repair || (!same(goal, repair) && !recallLegacyRepair))) ||
        ((work.kind === 'survey' || work.kind === 'sample') &&
          (!contactSite || !same(goal, contactSite.position)))
      )
        throw new Error('Invalid EVA work anchor');
    } else if (!pending) this.systems.unlockEva();
    this.nextId = saved.nextId;
    this.faultVersion = saved.faultVersion;
    this.solarDamaged = saved.solarDamaged;
    this.completed = saved.completed;
    this.mission = clone(mission);
    this.pending = pending ? clone(pending) : null;
    this.failure = null;
    if (recallLegacyRepair) this.recall();
    this.systems.setEvaSolarDamage(this.solarDamaged);
  }
}
