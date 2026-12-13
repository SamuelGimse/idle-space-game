import {
  evaDistance,
  evaPosition,
  type EvaRoute,
  evaRouteLength,
  type EvaSpace,
  evaTravelClear,
  planEvaRoute,
  validEvaRoute,
} from './evaRoute.ts';
import type {
  MaterialId,
} from './inventory.ts';
import type {
  FloorTile,
} from './ship.ts';
import type {
  SpaceTargetId,
  Universe,
} from './universe.ts';

const phases = ['outbound', 'mining', 'returning', 'docked'] as const;
type Phase = (typeof phases)[number];
type Mission = {
  targetId: SpaceTargetId;
  phase: Phase;
  route: EvaRoute;
  distance: number;
  progress: number;
  carrying: boolean;
  surveyed?: true;
};

export type MiningDroneSave = {
  readonly version: 1;
  readonly completed: number;
  readonly mission: Readonly<Mission> | null;
};

type FlightSettings = {
  readonly speed: number;
  readonly range: number;
  readonly clearance: number;
  readonly miningSeconds: number;
  readonly targetKind?: 'asteroid' | 'wreck' | 'both';
  readonly survey?: boolean;
};

type Dock = {
  readonly position: () => FloorTile | null;
  readonly space: () => EvaSpace;
  readonly canReceive: (ore: MaterialId) => boolean;
  /** Return true only when the cargo was accepted into the same checkpoint. */
  readonly receive: (ore: MaterialId) => boolean;
  readonly survey?: (id: SpaceTargetId) => boolean;
};

const workGap = 2;
const tolerance = 1e-7;

export class MiningDrone {
  private mission: Mission | null = null;
  private completed = 0;
  private readonly universe: Universe;
  private readonly owner: string;
  private readonly dock: Dock;
  private readonly settings: FlightSettings;

  constructor(universe: Universe, owner: string, dock: Dock, settings: FlightSettings) {
    const { speed, range, clearance, miningSeconds } = settings;
    if (
      [speed, range, clearance, miningSeconds].some(
        (value) => !Number.isFinite(value) || value <= 0,
      )
    )
      throw new Error('Invalid drone flight settings');
    this.universe = universe;
    this.owner = owner;
    this.dock = dock;
    this.settings = { ...settings };
  }

  get active(): boolean {
    return this.mission !== null;
  }

  get holdsShip(): boolean {
    return this.active;
  }

  get readout() {
    const mission = this.mission;
    return {
      active: !!mission,
      targetId: mission?.targetId ?? null,
      phase: mission?.phase ?? 'idle',
      carrying: mission?.carrying ?? false,
      completed: this.completed,
      position:
        mission && mission.phase !== 'docked' ? evaPosition(mission.route, mission.distance) : null,
    };
  }

  request(targetId: SpaceTargetId): boolean {
    if (this.mission || this.completed >= Number.MAX_SAFE_INTEGER) return false;
    const target = this.universe.target(targetId);
    const origin = this.dock.position();
    if (
      !target ||
      !this.accepts(target.kind) ||
      !origin ||
      (!this.settings.survey && this.universe.available(targetId) < 1) ||
      !this.universe.isKnown(targetId) ||
      (!this.settings.survey &&
        !this.dock.canReceive(
          target.kind === 'wreck' ? 'scrap' : (target.mineral ?? target.ore ?? 'ironOre'),
        ))
    )
      return false;
    const distance = evaDistance(origin, target.position);
    const standOff = target.radius + this.settings.clearance + workGap;
    if (distance <= standOff || distance - standOff > this.settings.range) return false;
    const point = {
      x: target.position.x + ((origin.x - target.position.x) * standOff) / distance,
      y: target.position.y + ((origin.y - target.position.y) * standOff) / distance,
    };
    const route = planEvaRoute(this.dock.space(), origin, point, this.settings.clearance);
    if (
      !route ||
      evaRouteLength(route) > this.settings.range ||
      (!this.settings.survey &&
        !this.universe.reserveExtraction(
          this.owner,
          targetId,
          target.kind === 'wreck' ? 'wreck' : 'asteroid',
        ))
    )
      return false;
    this.mission = {
      targetId,
      phase: 'outbound',
      route,
      distance: 0,
      progress: 0,
      carrying: false,
    };
    return true;
  }

  private accepts(kind: string): boolean {
    return this.settings.survey
      ? true
      : this.settings.targetKind === 'both'
        ? kind === 'asteroid' || kind === 'wreck'
        : kind === (this.settings.targetKind ?? 'asteroid');
  }

  recall(): boolean {
    if (this.mission?.phase !== 'outbound' && this.mission?.phase !== 'mining') return false;
    this.universe.releaseExtraction(this.owner);
    this.mission.phase = 'returning';
    this.mission.progress = 0;
    return true;
  }

  tick(seconds: number): void {
    const mission = this.mission;
    if (!mission || !Number.isFinite(seconds) || seconds <= 0) return;
    switch (mission.phase) {
      case 'outbound':
      case 'returning': {
        const outbound = mission.phase === 'outbound';
        const length = evaRouteLength(mission.route);
        const movement = this.settings.speed * seconds;
        const next = outbound
          ? Math.min(length, mission.distance + movement)
          : Math.max(0, mission.distance - movement);
        if (
          !evaTravelClear(
            this.dock.space(),
            mission.route,
            mission.distance,
            next,
            this.settings.clearance,
          )
        ) {
          if (outbound) this.recall();
          return;
        }
        mission.distance = next;
        if (outbound && next === length) mission.phase = 'mining';
        if (!outbound && next === 0) {
          if (mission.carrying || mission.surveyed) mission.phase = 'docked';
          else this.mission = null;
        }
        return;
      }
      case 'mining':
        mission.progress += seconds;
        if (mission.progress >= this.settings.miningSeconds - tolerance) {
          if (this.settings.survey) mission.surveyed = true;
          mission.carrying = !this.settings.survey && this.universe.takeExtraction(this.owner);
          if (!mission.carrying) this.universe.releaseExtraction(this.owner);
          mission.phase = 'returning';
          mission.progress = 0;
        }
        return;
      case 'docked':
        if (
          this.settings.survey
            ? this.dock.survey?.(mission.targetId)
            : this.universe.deliverExtraction(
              this.owner,
              (ore) => this.dock.canReceive(ore) && this.dock.receive(ore),
            )
        ) {
          this.completed++;
          this.mission = null;
        }
    }
  }

  snapshot(): MiningDroneSave {
    return { version: 1, completed: this.completed, mission: structuredClone(this.mission) };
  }

  restore(save: MiningDroneSave): void {
    const claim = this.universe.extractionClaim(this.owner);
    if (!save || save.version !== 1 || !Number.isSafeInteger(save.completed) || save.completed < 0)
      throw new Error('Invalid mining drone save');
    const mission = save.mission;
    if (
      mission === null
        ? !!claim
        : save.completed >= Number.MAX_SAFE_INTEGER || !this.validMission(mission, claim)
    )
      throw new Error('Invalid mining drone mission');
    this.completed = save.completed;
    this.mission = structuredClone(mission);
  }

  private validMission(
    mission: Readonly<Mission>,
    claim: ReturnType<Universe['extractionClaim']>,
  ): boolean {
    if (!mission || !phases.includes(mission.phase) || !validEvaRoute(mission.route)) return false;
    const target = this.universe.target(mission.targetId);
    const origin = this.dock.position();
    const start = mission.route[0];
    const end = mission.route.at(-1);
    const length = evaRouteLength(mission.route);
    const outbound = mission.phase === 'outbound' || mission.phase === 'mining';
    if (
      !target ||
      !this.accepts(target.kind) ||
      !this.universe.isKnown(mission.targetId) ||
      !start ||
      !end ||
      !origin ||
      evaDistance(start, origin) > tolerance ||
      Math.abs(
        evaDistance(end, target.position) - target.radius - this.settings.clearance - workGap,
      ) > tolerance ||
      length > this.settings.range ||
      !Number.isFinite(mission.distance) ||
      mission.distance < 0 ||
      mission.distance > length ||
      !Number.isFinite(mission.progress) ||
      mission.progress < 0 ||
      mission.progress >= this.settings.miningSeconds ||
      (mission.phase !== 'mining' && mission.progress !== 0) ||
      typeof mission.carrying !== 'boolean' ||
      mission.carrying !== (claim?.cargo ?? false) ||
      (claim && claim.targetId !== mission.targetId)
    )
      return false;
    if (this.settings.survey)
      return (
        !claim &&
        !mission.carrying &&
        (mission.surveyed === undefined || mission.surveyed === true) &&
        (!outbound || !mission.surveyed) &&
        (mission.phase !== 'docked' || (mission.distance === 0 && mission.surveyed === true))
      );
    if (outbound && (!claim || claim.cargo)) return false;
    switch (mission.phase) {
      case 'outbound':
        return mission.distance < length;
      case 'mining':
        return mission.distance === length;
      case 'returning':
        return !claim || claim.cargo;
      case 'docked':
        return mission.distance === 0 && claim?.cargo === true;
    }
  }
}
