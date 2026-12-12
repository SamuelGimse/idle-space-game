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

const planetId = 'sector:0:0:planet';

function setup() {
  const world = createStarterHome(false);
  const session = new CrewSession(world, undefined, 0);
  const universe = session.systems.universe;
  const planet = universe.target(planetId);
  ok(planet);
  universe.observe(planetId);
  ok(universe.consume('wreck'));
  const position = planFlight(
    { x: planet.position.x - planet.radius - 900, y: planet.position.y },
    planetId,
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

test('manual flight hands off a moving compact ship to orbit and releases the pilot', () => {
  const { session } = setup();
  session.director.setClock(540);
  session.toggleManualFlight();
  until(session, () => session.manualFlightReady);
  ok(session.pilotSeated);
  equal(session.enterOrbit('asteroid'), false);
  ok(session.pilotSeated);

  ok(session.setFlightKey('KeyA', true));
  session.tick(0.3);
  ok(session.systems.speed > 0);
  equal(session.targetReadout(planetId)?.orbit?.requirement, null);
  const position = session.systems.position;
  ok(session.enterOrbit(planetId));
  deepStrictEqual(session.systems.position, position);
  equal(session.systems.orbitTarget, planetId);
  equal(session.systems.manualRequested, false);
  equal(session.pilotSeated, false);

  const restored = setup().session;
  restored.restore(session.snapshot());
  equal(restored.systems.orbitTarget, planetId);
  equal(restored.pilotSeated, false);
  restored.tick(2);
  ok(restored.systems.position.x !== position.x || restored.systems.position.y !== position.y);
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
