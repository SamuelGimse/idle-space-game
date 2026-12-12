import {
  describe,
  expect,
  test,
} from 'vitest';

import {
  createHome,
  createModularHome,
} from '../src/content/home.ts';
import {
  crossEvaAirlock,
  emptyEvaAirlock,
  enterEvaAirlock,
  evaAirlockReadout,
  recallEvaAirlock,
  tickEvaAirlock,
  validEvaAirlock,
} from '../src/sim/evaAirlock.ts';
import {
  evaAirlockCandidate,
} from '../src/sim/evaAirlockGeometry.ts';
import {
  type EvaEnvironment,
  type EvaExcursion,
  type EvaExcursionPlan,
  evaExcursionReadout,
  evaPendingReceipt,
  recallEvaExcursion,
  restoreEvaExcursion,
  startEvaExcursion,
  tickEvaExcursion,
} from '../src/sim/evaExcursion.ts';
import {
  evaDistance,
  evaPosition,
  evaRouteLength,
  evaTether,
  evaTravelClear,
  planEvaRoute,
  planWreckEvaRoute,
} from '../src/sim/evaRoute.ts';
import {
  planFlight,
} from '../src/sim/exploration.ts';
import {
  collisionParts,
} from '../src/sim/shipGeometry.ts';
import {
  spaceTargets,
} from '../src/sim/universe.ts';

const clearance = 3;
const entry = {
  airlockReady: true,
  callumAvailable: true,
  driveStopped: true,
  suitSealed: true,
  tetherAttached: true,
  enteredChamber: true,
  innerDoorClear: true,
  outerDoorClear: true,
};

function fixture() {
  const ship = createModularHome(false);
  const position = planFlight({ x: 0, y: 0 }, 'wreck', collisionParts(ship)).at(-1);
  if (!position) throw new Error('Missing real Svale approach');
  const environment: EvaEnvironment = {
    ship,
    shipPosition: position,
    targets: spaceTargets,
    driveLocked: true,
    driveStopped: true,
    suitedAndTethered: true,
    workAvailable: true,
    workPowered: true,
  };
  const hatch = evaAirlockCandidate(environment, clearance);
  if (!hatch) throw new Error('Missing safe exterior guide');
  const route = planWreckEvaRoute(environment, hatch.guide, 'wreck', clearance);
  if (!route) throw new Error('Missing real EVA route');
  const plan: EvaExcursionPlan = {
    orderId: 'eva:1',
    work: { kind: 'salvage', targetId: 'wreck', unitId: 'wreck:coffin' },
    route,
    shipPosition: position,
    clearance,
    speed: 30,
    workSeconds: 2,
  };
  const state = startEvaExcursion(plan, environment, hatch.guide);
  if (!state) throw new Error('Cannot begin valid excursion');
  return { environment, hatch, plan, state };
}

function advanceTo(
  start: EvaExcursion,
  phase: EvaExcursion['phase'],
  environment: EvaEnvironment,
): EvaExcursion {
  let state = start;
  for (let step = 0; step < 20_000 && state.phase !== phase; step++)
    state = tickEvaExcursion(state, 1 / 30, environment);
  expect(state.phase).toBe(phase);
  return state;
}

describe('detached EVA core', () => {
  test('uses the actual restored Airlock, not an expansion port', () => {
    const { hatch, environment } = fixture();
    expect(hatch.innerDoorId).toContain('airlock');
    expect(hatch.interiorRoute.at(-1)).toEqual(hatch.chamber);
    expect(hatch.outerWall).toEqual({ x: 28, y: 22 });
    expect(hatch.locker).toEqual({ x: 27, y: 18 });
    expect(environment.ship.walls).toContainEqual(hatch.outerWall);
    expect(
      evaAirlockCandidate({ ...environment, ship: createModularHome() }, clearance),
    ).toBeNull();
    expect(evaAirlockCandidate({ ...environment, ship: createHome() }, clearance)).toBeNull();
  });

  test('plans a deterministic route against actual hull and known wreck geometry', () => {
    const { environment, hatch, plan } = fixture();
    const length = evaRouteLength(plan.route);
    expect(length).toBeGreaterThan(0);
    expect(plan.route[0]).toEqual(hatch.guide);
    expect(evaTravelClear(environment, plan.route, 0, length, clearance)).toBe(true);
    expect(planWreckEvaRoute(environment, hatch.guide, 'wreck', clearance)).toEqual(plan.route);
    expect(
      planWreckEvaRoute(
        { ...environment, targets: [...environment.targets].reverse() },
        hatch.guide,
        'wreck',
        clearance,
      ),
    ).toEqual(plan.route);
    expect(planWreckEvaRoute(environment, hatch.guide, 'asteroid', clearance)).toBeNull();
  });

  test('rejects an endpoint inside the hull or a nonfinite input', () => {
    const { environment, hatch } = fixture();
    expect(planEvaRoute(environment, hatch.guide, environment.shipPosition, clearance)).toBeNull();
    expect(planEvaRoute(environment, { x: NaN, y: 0 }, hatch.guide, clearance)).toBeNull();
    expect(planWreckEvaRoute(environment, hatch.guide, 'wreck', -1)).toBeNull();
  });

  test('detours around a body rather than tunneling through a clear-ended chord', () => {
    const environment = {
      ship: createModularHome(false),
      shipPosition: { x: 0, y: 0 },
      targets: spaceTargets,
    };
    const start = { x: 1000, y: -120 };
    const end = { x: 1200, y: -120 };
    expect(evaTravelClear(environment, [start, end], 0, 200, clearance)).toBe(false);
    const route = planEvaRoute(environment, start, end, clearance);
    if (!route) throw new Error('Missing detour');
    expect(route.length).toBeGreaterThan(2);
    expect(evaRouteLength(route)).toBeGreaterThan(200);
    expect(evaTravelClear(environment, route, 0, evaRouteLength(route), clearance)).toBe(true);
  });

  test('pays out and rewinds the cable along real corners', () => {
    const route = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
    ];
    expect(evaRouteLength(route)).toBe(20);
    expect(evaPosition(route, 15)).toEqual({ x: 10, y: 5 });
    expect(evaTether(route, 15)).toEqual([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 5 },
    ]);
    expect(evaTether(route, 5)).toEqual([
      { x: 0, y: 0 },
      { x: 5, y: 0 },
    ]);
    expect(evaTether(route, 0)).toEqual([{ x: 0, y: 0 }]);
  });

  test('requires physical arrival, stopped and locked drive, and exclusive work availability', () => {
    const { environment, hatch, plan } = fixture();
    expect(
      startEvaExcursion(plan, environment, { x: hatch.guide.x + 1, y: hatch.guide.y }),
    ).toBeNull();
    expect(startEvaExcursion(plan, { ...environment, driveLocked: false }, hatch.guide)).toBeNull();
    expect(
      startEvaExcursion(plan, { ...environment, workAvailable: false }, hatch.guide),
    ).toBeNull();
  });

  test('walks continuously, holds work without power, and returns holding one pending receipt', () => {
    const { environment, plan, state } = fixture();
    const first = tickEvaExcursion(state, 1 / 30, environment);
    expect(first.distance).toBeCloseTo(plan.speed / 30);
    expect(
      evaDistance(evaExcursionReadout(first).position, evaExcursionReadout(state).position),
    ).toBeLessThanOrEqual(plan.speed / 30 + 1e-8);
    expect(evaPendingReceipt(first)).toBeNull();
    const work = advanceTo(first, 'work', environment);
    expect(work.progress).toBe(0);
    expect(tickEvaExcursion(work, 1, { ...environment, workPowered: false })).toEqual(work);
    const cargo = tickEvaExcursion(work, plan.workSeconds, environment);
    expect(cargo.phase).toBe('inbound');
    expect(evaExcursionReadout(cargo).holdingCargo).toBe(true);
    expect(evaPendingReceipt(cargo)).toBeNull();
    const returned = advanceTo(cargo, 'returned', { ...environment, workPowered: false });
    expect(evaExcursionReadout(returned).cableLength).toBe(0);
    expect(evaPendingReceipt(returned)).toEqual({ orderId: plan.orderId, work: plan.work });
    expect(tickEvaExcursion(returned, 1, environment)).toEqual(returned);
  });

  test('recall stops partial work without losing traveled distance or inventing cargo', () => {
    const { environment, state } = fixture();
    const work = advanceTo(state, 'work', environment);
    const partial = tickEvaExcursion(work, 0.5, environment);
    const recalled = recallEvaExcursion(partial);
    expect(recalled.phase).toBe('inbound');
    expect(recalled.distance).toBe(partial.distance);
    expect(recalled.progress).toBe(0.5);
    const returned = advanceTo(recalled, 'returned', { ...environment, workPowered: false });
    expect(evaExcursionReadout(returned).holdingCargo).toBe(false);
    expect(evaPendingReceipt(returned)).toBeNull();
  });

  test('holds if the ship moves or a return segment is blocked; resumes on clearance', () => {
    const { environment, state } = fixture();
    const work = advanceTo(state, 'work', environment);
    const cargo = tickEvaExcursion(work, 2, environment);
    expect(tickEvaExcursion(cargo, 1, { ...environment, driveStopped: false })).toEqual(cargo);
    expect(
      tickEvaExcursion(cargo, 1, {
        ...environment,
        shipPosition: { x: environment.shipPosition.x + 1, y: environment.shipPosition.y },
      }),
    ).toEqual(cargo);
    const point = evaExcursionReadout(cargo).position;
    const blocker = {
      id: 'test-obstruction',
      name: 'Synthetic obstruction',
      kind: 'asteroid' as const,
      position: point,
      radius: 5,
      stock: 1,
      deepStock: 0,
    };
    expect(
      tickEvaExcursion(cargo, 1, { ...environment, targets: [...environment.targets, blocker] }),
    ).toEqual(cargo);
    expect(tickEvaExcursion(cargo, 1, environment).distance).toBeLessThan(cargo.distance);
  });

  test('moving or unavailable wreck triggers return without remote recovery', () => {
    const { environment, state } = fixture();
    const work = advanceTo(state, 'work', environment);
    const moved = {
      ...environment,
      targets: environment.targets.map((target) =>
        target.id === 'wreck'
          ? { ...target, position: { x: target.position.x + 100, y: target.position.y } }
          : target),
    };
    const recalled = tickEvaExcursion(work, 1 / 30, moved);
    expect(recalled.recalled).toBe(true);
    expect(recalled.phase).toBe('inbound');
    expect(recalled.progress).toBe(0);
    expect(evaPendingReceipt(recalled)).toBeNull();
  });

  test('round trips every exterior phase and rejects inconsistent saves', () => {
    const { environment, state } = fixture();
    const work = advanceTo(state, 'work', environment);
    const inbound = tickEvaExcursion(work, 2, environment);
    const returned = advanceTo(inbound, 'returned', environment);
    for (const saved of [state, work, inbound, returned]) {
      const restored = restoreEvaExcursion(JSON.parse(JSON.stringify(saved)) as EvaExcursion);
      expect(restored).toEqual(saved);
      expect(restored).not.toBe(saved);
      if (!restored) throw new Error('Valid save rejected');
      expect(tickEvaExcursion(restored, 1 / 30, environment)).toEqual(
        tickEvaExcursion(saved, 1 / 30, environment),
      );
    }
    expect(restoreEvaExcursion({ ...state, distance: Infinity })).toBeNull();
    expect(restoreEvaExcursion({ ...state, phase: 'returned' })).toBeNull();
    expect(restoreEvaExcursion({ ...state, progress: 1 })).toBeNull();
    expect(restoreEvaExcursion({ ...inbound, distance: -1 })).toBeNull();
  });

  test('supports exterior repair progress without a material deposit', () => {
    const { environment, plan, hatch } = fixture();
    const repair = startEvaExcursion(
      { ...plan, work: { kind: 'repair', targetId: 'solar', damageVersion: 1 } },
      environment,
      hatch.guide,
    );
    if (!repair) throw new Error('Repair route rejected');
    const work = advanceTo(repair, 'work', environment);
    const inbound = tickEvaExcursion(work, 2, environment);
    const returned = advanceTo(inbound, 'returned', environment);
    expect(evaExcursionReadout(returned).holdingCargo).toBe(false);
    expect(evaPendingReceipt(returned)?.work.kind).toBe('repair');
  });
});

describe('detached pressure interlocks', () => {
  test('requires suited Callum inside a clear chamber and a stopped ship', () => {
    const ready = emptyEvaAirlock();
    for (const key of Object.keys(entry) as (keyof typeof entry)[])
      expect(enterEvaAirlock(ready, { ...entry, [key]: false })).toEqual(ready);
    const entered = enterEvaAirlock(ready, entry);
    expect(evaAirlockReadout(entered)).toMatchObject({
      innerOpen: false,
      outerOpen: false,
      driveLocked: true,
      tetherAttached: true,
      actorLocation: 'chamber',
    });
  });

  test('cycles both doors safely; confirms crossings and restores pressure without main power', () => {
    const sealed = enterEvaAirlock(emptyEvaAirlock(), entry);
    expect(tickEvaAirlock(sealed, 2, 2, false, true, true)).toEqual(sealed);
    const partial = tickEvaAirlock(sealed, 1, 2, true, false, true);
    expect(partial.pressure).toBe(0.5);
    const blocked = tickEvaAirlock(partial, 1, 2, true, false, false);
    expect(blocked.pressure).toBe(0);
    expect(evaAirlockReadout(blocked).outerOpen).toBe(false);
    const open = tickEvaAirlock(blocked, 1, 2, true, false, true);
    expect(evaAirlockReadout(open).outerOpen).toBe(true);
    expect(crossEvaAirlock(open, 'exit', false, true, true, true)).toEqual(open);
    const outside = crossEvaAirlock(open, 'exit', true, true, true, true);
    expect(evaAirlockReadout(outside).actorLocation).toBe('outside');
    expect(recallEvaAirlock(outside, true)).toEqual(outside);
    const chamber = crossEvaAirlock(outside, 'return', true, true, true, true);
    expect(recallEvaAirlock(chamber, false)).toEqual(chamber);
    const returnSealed = recallEvaAirlock(chamber, true);
    const normal = tickEvaAirlock(returnSealed, 2, 2, false, true, true);
    expect(evaAirlockReadout(normal)).toMatchObject({
      innerOpen: true,
      outerOpen: false,
      pressure: 1,
      driveLocked: true,
    });
    const done = crossEvaAirlock(normal, 'leave', true, true, true, true);
    expect(evaAirlockReadout(done)).toMatchObject({
      actorLocation: 'interior',
      driveLocked: false,
      tetherAttached: false,
    });
    for (const state of [
      sealed,
      partial,
      blocked,
      open,
      outside,
      chamber,
      returnSealed,
      normal,
      done,
    ]) {
      expect(validEvaAirlock(JSON.parse(JSON.stringify(state)))).toBe(true);
      const { innerOpen, outerOpen } = evaAirlockReadout(state);
      expect(innerOpen && outerOpen).toBe(false);
    }
  });

  test('recall before exit reverses pressure without putting the actor outside', () => {
    const partial = tickEvaAirlock(
      enterEvaAirlock(emptyEvaAirlock(), entry),
      1,
      2,
      true,
      false,
      true,
    );
    const recalled = recallEvaAirlock(partial, true);
    expect(recalled.pressure).toBe(0.5);
    expect(recalled.phase).toBe('repressurizing');
    expect(tickEvaAirlock(recalled, 1, 2, false, true, true).phase).toBe('inner-open');
    expect(validEvaAirlock({ ...partial, phase: 'outside' })).toBe(false);
    expect(validEvaAirlock({ ...partial, phase: 'ready' })).toBe(false);
  });
});
