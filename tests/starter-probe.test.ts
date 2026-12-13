import {
  deepStrictEqual,
  equal,
  ok,
  throws,
} from 'node:assert';

import {
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  planFlight,
} from '../src/sim/exploration.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

const planetId = 'sector:3:-4:outerPlanet';

function setup(target = planetId) {
  const world = createStarterHome(false);
  const session = new CrewSession(world, undefined, 0);
  const universe = session.systems.universe;
  const planet = universe.target(target);
  ok(planet);
  universe.observe(target);
  ok(universe.consume('wreck'));
  const position = planFlight(
    { x: planet.position.x - planet.radius - 900, y: planet.position.y },
    target,
    session.systems.hull,
    [planet],
  ).at(-1);
  ok(position);
  session.systems.restore({ ...session.systems.snapshot(), position });
  session.exploration.restore(
    { ...session.exploration.snapshot(), expedition: true, coffinFound: true, wreckSalvaged: true },
    false,
  );
  const door = world.doors.find((entry) => entry.roomIds.includes('airlock'));
  ok(door);
  return { door, session };
}

function until(session: CrewSession, done: () => boolean): void {
  for (let step = 0; step < 200 / simulationStep && !done(); step++) {
    session.tick(simulationStep);
  }
  ok(done(), session.status);
}

test.each([planetId, 'sector:-12:-4:outerPlanet'])(
  'manual flight enters orbit of %s while moving and releases the pilot',
  (target) => {
    const { session } = setup(target);
    session.director.setClock(540);
    session.toggleManualFlight();
    until(session, () => session.manualFlightReady);
    ok(session.pilotSeated);
    equal(session.enterOrbit('asteroid'), false);
    ok(session.pilotSeated);

    ok(session.setFlightKey('KeyA', true));
    session.tick(0.3);
    ok(session.systems.speed > 0);
    equal(session.targetReadout(target)?.orbit?.requirement, null);
    const position = session.systems.position;
    ok(session.enterOrbit(target));
    deepStrictEqual(session.systems.position, position);
    equal(session.systems.orbitTarget, target);
    equal(session.systems.manualRequested, false);
    equal(session.pilotSeated, false);

    const restored = setup(target).session;
    restored.restore(session.snapshot());
    equal(restored.systems.orbitTarget, target);
    equal(restored.pilotSeated, false);
    restored.tick(2);
    ok(restored.systems.position.x !== position.x || restored.systems.position.y !== position.y);
  },
);

test('setting a target or survey waypoint hands off moving manual flight to the autopilot', () => {
  const session = new CrewSession(createStarterHome(false), undefined, 0);
  session.director.setClock(540);
  session.toggleManualFlight();
  until(session, () => session.manualFlightReady);
  ok(session.setFlightKey('KeyD', true));
  session.tick(0.4);
  ok(session.systems.speed > 0);
  equal(session.setCourse('unknown'), false);
  ok(session.systems.manualRequested);
  ok(session.setCourse('asteroid'));
  equal(session.systems.manualRequested, false);
  equal(session.pilotSeated, false);
  equal(session.systems.autoTarget, 'asteroid');

  session.toggleManualFlight();
  until(session, () => session.manualFlightReady);
  ok(session.setSurveyCourse({ sector: { x: -1, y: 0 } }));
  equal(session.systems.manualRequested, false);
  equal(session.pilotSeated, false);
  ok(session.systems.cruiseCourse?.waypoint);
});

test('compact probe seals the shared chamber, conserves cargo, and resumes a returning checkpoint', () => {
  const { door, session } = setup();
  const sourceStock = session.systems.universe.remaining(planetId);
  equal(session.mineTarget(planetId), false);
  ok(session.enterOrbit(planetId));
  ok(session.mineTarget(planetId));
  equal(session.mineTarget(planetId), false);
  equal(session.canStartEva, false);
  equal(session.setCruise({ heading: 90, speed: 30, obstacles: 'avoid' }), false);
  equal(session.toggleDoor(door), false);
  until(session, () => !!session.probeReadout?.floorOpen);
  equal(door.open, false);
  equal(session.probeReadout?.pressure, 0);
  equal(session.ironOre.total, 0);
  until(session, () => (session.probeReadout?.flight?.elapsed ?? 0) > 110);
  ok(session.probePosition);
  equal(session.systems.orbitTarget, planetId);
  equal(session.systems.universe.remaining(planetId), sourceStock);
  equal(session.ironOre.total, 0);

  const checkpoint = session.snapshot();
  const broken = structuredClone(checkpoint);
  ok(broken.probe?.mission);
  broken.probe.mission.cargo = 2;
  throws(() => session.restore(broken), /Invalid mining probe mission/);
  deepStrictEqual(session.snapshot().probe, checkpoint.probe);

  const resumed = setup();
  resumed.session.restore(checkpoint);
  deepStrictEqual(resumed.session.snapshot().probe, checkpoint.probe);
  equal(resumed.session.ironOre.total, 0);
  const location = resumed.session.systems.position;
  resumed.session.tick(5);
  equal(resumed.session.ironOre.total, 0);
  equal(resumed.session.systems.universe.remaining(planetId), sourceStock);
  ok(resumed.session.systems.position.x !== location.x);
  until(resumed.session, () => !resumed.session.probe?.active);
  equal(resumed.session.ironOre.total, 1);
  equal(resumed.session.systems.universe.remaining(planetId), sourceStock - 1);
  equal(resumed.session.probeReadout?.completed, 1);
  equal(resumed.door.open, true);
  equal(resumed.session.systems.evaLocked, false);
  equal(resumed.session.systems.orbitTarget, planetId);
  resumed.session.tick(5);
  equal(resumed.session.ironOre.total, 1);
  ok(resumed.session.setCruise({ heading: 90, speed: 30, obstacles: 'avoid' }));
  equal(resumed.session.systems.orbitTarget, null);
});

test('recall during the pressure cycle reopens the chamber without an ore receipt', () => {
  const { door, session } = setup();
  const sourceStock = session.systems.universe.remaining(planetId);
  ok(session.enterOrbit(planetId));
  ok(session.mineTarget(planetId));
  until(session, () => !door.open && (session.probeReadout?.pressure ?? 1) < 1);
  session.brakeFlight();
  equal(session.systems.orbitTarget, planetId);
  until(session, () => !session.probe?.active);
  equal(session.probeReadout?.pressure, 1);
  equal(session.probeReadout?.floorOpen, false);
  equal(session.systems.evaLocked, false);
  equal(session.systems.orbitTarget, null);
  equal(door.open, true);
  equal(session.ironOre.total, 0);
  equal(session.systems.universe.remaining(planetId), sourceStock);
});
