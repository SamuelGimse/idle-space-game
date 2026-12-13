import {
  evaDistance,
  evaPosition,
  type EvaRoute,
  evaRouteLength,
  type EvaSpace,
  evaTether,
  evaTravelClear,
  validEvaPoint,
  validEvaRoute,
} from './evaRoute.ts';
import type {
  FloorTile,
} from './ship.ts';
import {
  type FaunaSampleWork,
  validFaunaSample,
} from './spaceFauna.ts';

const phases = ['outbound', 'work', 'inbound', 'returned'] as const;

export type EvaWork =
  | { readonly kind: 'salvage'; readonly targetId: string; readonly unitId: string }
  | { readonly kind: 'survey'; readonly targetId: string }
  | FaunaSampleWork
  | { readonly kind: 'repair'; readonly targetId: string; readonly damageVersion: number };

export type EvaExcursionPlan = {
  readonly orderId: string;
  readonly work: EvaWork;
  readonly route: EvaRoute;
  readonly shipPosition: FloorTile;
  readonly clearance: number;
  readonly speed: number;
  readonly workSeconds: number;
  readonly drifting?: true;
};

export type EvaExcursion = {
  readonly version: 1;
  readonly plan: EvaExcursionPlan;
  readonly phase: (typeof phases)[number];
  readonly distance: number;
  readonly progress: number;
  readonly recalled: boolean;
  readonly driftSpeed?: number;
};

export type EvaEnvironment = EvaSpace & {
  readonly driveLocked: boolean;
  readonly driveStopped: boolean;
  readonly suitedAndTethered: boolean;
  /** Existing source owner must confirm reservation, work anchor and availability. */
  readonly workAvailable: boolean;
  readonly workPowered: boolean;
};

function positive(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

function validWork(work: EvaWork): boolean {
  return (
    typeof work?.targetId === 'string' &&
    !!work.targetId &&
    (work.kind === 'survey' ||
      (work.kind === 'sample' && validFaunaSample(work)) ||
      (work.kind === 'salvage' && typeof work.unitId === 'string' && !!work.unitId) ||
      (work.kind === 'repair' &&
        Number.isSafeInteger(work.damageVersion) &&
        work.damageVersion >= 0))
  );
}

function validPlan(plan: EvaExcursionPlan): boolean {
  return (
    typeof plan?.orderId === 'string' &&
    !!plan.orderId &&
    validWork(plan.work) &&
    validEvaRoute(plan.route) &&
    validEvaPoint(plan.shipPosition) &&
    positive(plan.clearance) &&
    positive(plan.speed) &&
    positive(plan.workSeconds) &&
    (plan.drifting === undefined || plan.drifting === true)
  );
}

export function validEvaExcursion(state: EvaExcursion): boolean {
  if (
    state?.version !== 1 ||
    !validPlan(state.plan) ||
    !phases.includes(state.phase) ||
    typeof state.recalled !== 'boolean' ||
    !Number.isFinite(state.distance) ||
    !Number.isFinite(state.progress) ||
    (state.plan.drifting
      ? state.driftSpeed === undefined ||
        !Number.isFinite(state.driftSpeed) ||
        Math.abs(state.driftSpeed) > state.plan.speed + 1e-8
      : state.driftSpeed !== undefined) ||
    state.distance < 0 ||
    state.distance > evaRouteLength(state.plan.route) ||
    state.progress < 0 ||
    state.progress > state.plan.workSeconds
  )
    return false;
  const complete = state.progress === state.plan.workSeconds;
  if (state.phase === 'outbound')
    return (
      state.progress === 0 && !state.recalled && state.distance < evaRouteLength(state.plan.route)
    );
  if (state.phase === 'work')
    return !complete && !state.recalled && state.distance === evaRouteLength(state.plan.route);
  if (!complete && !state.recalled) return false;
  return state.phase === 'returned' ? state.distance === 0 : state.distance > 0;
}

function shipSafe(plan: EvaExcursionPlan, environment: EvaEnvironment): boolean {
  return (
    environment.driveLocked &&
    environment.driveStopped &&
    environment.suitedAndTethered &&
    validEvaPoint(environment.shipPosition) &&
    evaDistance(plan.shipPosition, environment.shipPosition) === 0
  );
}

function workReady(plan: EvaExcursionPlan, environment: EvaEnvironment): boolean {
  if (!environment.workAvailable) return false;
  if (plan.work.kind !== 'salvage') return true;
  const target = environment.targets.find(
    (entry) => entry.id === plan.work.targetId && entry.kind === 'wreck',
  );
  const goal = plan.route.at(-1);
  if (!target || !goal || !validEvaPoint(target.position) || !positive(target.radius)) return false;
  // The route planner positions work anchors one pixel beyond the clearance
  // envelope. If the wreck moves away, recall rather than work remotely.
  const gap = evaDistance(goal, target.position) - target.radius;
  return gap > plan.clearance && gap <= plan.clearance + 1 + 1e-8;
}

/** Starts at an already verified exterior guide, after the airlock crossing. */
export function startEvaExcursion(
  plan: EvaExcursionPlan,
  environment: EvaEnvironment,
  exteriorPosition: FloorTile,
): EvaExcursion | null {
  const guide = plan.route?.[0];
  if (
    !guide ||
    !validEvaPoint(exteriorPosition) ||
    evaDistance(guide, exteriorPosition) !== 0 ||
    !validPlan(plan) ||
    !shipSafe(plan, environment) ||
    !workReady(plan, environment) ||
    !evaTravelClear(environment, plan.route, 0, evaRouteLength(plan.route), plan.clearance)
  )
    return null;
  return {
    version: 1,
    plan: structuredClone(plan),
    phase: 'outbound',
    distance: 0,
    progress: 0,
    recalled: false,
    ...(plan.drifting ? { driftSpeed: 0 } : {}),
  };
}

export function recallEvaExcursion(state: EvaExcursion): EvaExcursion {
  if (!validEvaExcursion(state) || state.phase === 'returned' || state.phase === 'inbound')
    return state;
  return {
    ...state,
    recalled: true,
    phase: state.distance === 0 ? 'returned' : 'inbound',
    ...(state.distance === 0 && state.plan.drifting ? { driftSpeed: 0 } : {}),
  };
}

/** Fixed-step model: returns safely even without work power; no stock/repair effect here. */
export function tickEvaExcursion(
  state: EvaExcursion,
  seconds: number,
  environment: EvaEnvironment,
): EvaExcursion {
  if (
    !validEvaExcursion(state) ||
    !positive(seconds) ||
    state.phase === 'returned' ||
    !shipSafe(state.plan, environment)
  )
    return state;
  const { plan } = state;
  const length = evaRouteLength(plan.route);
  const current =
    state.phase !== 'inbound' && !workReady(plan, environment) ? recallEvaExcursion(state) : state;
  if (current.phase === 'returned') return current;
  if (current.phase === 'work') {
    if (
      !environment.workPowered ||
      !evaTravelClear(environment, plan.route, 0, length, plan.clearance)
    )
      return current;
    const progress = Math.min(plan.workSeconds, current.progress + seconds);
    return { ...current, progress, phase: progress === plan.workSeconds ? 'inbound' : 'work' };
  }
  const outbound = current.phase === 'outbound';
  const sign = outbound ? 1 : -1;
  const before = current.driftSpeed ?? sign * plan.speed;
  const remaining = outbound ? length - current.distance : current.distance;
  const acceleration = 40;
  const target = sign * Math.min(plan.speed, Math.sqrt(2 * acceleration * remaining));
  const after = plan.drifting
    ? before + Math.max(-acceleration * seconds, Math.min(acceleration * seconds, target - before))
    : before;
  const distance = Math.min(
    length,
    Math.max(0, current.distance + ((before + after) / 2) * seconds),
  );
  if (
    !evaTravelClear(environment, plan.route, current.distance, distance, plan.clearance) ||
    !evaTravelClear(environment, plan.route, 0, distance, plan.clearance)
  ) {
    const stopped = plan.drifting ? { ...current, driftSpeed: 0 } : current;
    return outbound ? recallEvaExcursion(stopped) : stopped;
  }
  const phase = outbound
    ? distance === length
      ? 'work'
      : 'outbound'
    : distance === 0
      ? 'returned'
      : 'inbound';
  return {
    ...current,
    distance,
    phase,
    ...(plan.drifting ? { driftSpeed: distance !== 0 && distance !== length ? after : 0 } : {}),
  };
}

export function evaExcursionReadout(state: EvaExcursion) {
  const complete = state.progress === state.plan.workSeconds;
  return {
    position: evaPosition(state.plan.route, state.distance),
    tether: evaTether(state.plan.route, state.distance),
    cableLength: state.distance,
    progress: state.progress / state.plan.workSeconds,
    holdingCargo: complete && state.plan.work.kind === 'salvage',
    workComplete: complete,
    // The outside leg is finished, but the airlock still owns the lock
    // until the real actor is safely back in the pressurized interior.
    atReturnGuide: state.phase === 'returned',
  };
}

/** Pending receipt only. Future session owner must confirm physical unloading and commit once. */
export function evaPendingReceipt(state: EvaExcursion) {
  if (
    !validEvaExcursion(state) ||
    state.phase !== 'returned' ||
    state.progress !== state.plan.workSeconds
  )
    return null;
  return { orderId: state.plan.orderId, work: structuredClone(state.plan.work) };
}

/** Validate before adopting a detached save. Never performs a transfer or movement. */
export function restoreEvaExcursion(saved: EvaExcursion): EvaExcursion | null {
  if (!validEvaExcursion(saved)) return null;
  return structuredClone(saved);
}
