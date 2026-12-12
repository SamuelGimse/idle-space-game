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
  session.systems.restore({
    ...session.systems.snapshot(),
    position: { x: planet.position.x - 400, y: planet.position.y - 300 },
  });
  session.exploration.restore(
    { ...session.exploration.snapshot(), expedition: true, coffinFound: true, wreckSalvaged: true },
    false,
  );
  const door = world.doors.find((entry) => entry.roomIds.includes('airlock'));
  ok(door);
  return { door, session };
}

function until(session: CrewSession, done: () => boolean): void {
  for (let step = 0; step < 120 / simulationStep && !done(); step++) {
    session.tick(simulationStep);
  }
  ok(done(), session.status);
}

test('compact probe seals the shared chamber, conserves cargo, and resumes a returning checkpoint', () => {
  const { door, session } = setup();
  const sourceStock = session.systems.universe.remaining(planetId);
  ok(session.mineTarget(planetId));
  equal(session.mineTarget(planetId), false);
  equal(session.canStartEva, false);
  equal(session.toggleDoor(door), false);
  until(session, () => !!session.probeReadout?.floorOpen);
  equal(door.open, false);
  equal(session.probeReadout?.pressure, 0);
  equal(session.ironOre.total, 0);
  until(session, () => session.probeReadout?.cargo === 1);
  ok(session.probePosition);
  equal(session.systems.universe.remaining(planetId), sourceStock - 1);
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
  until(resumed.session, () => !resumed.session.probe?.active);
  equal(resumed.session.ironOre.total, 1);
  equal(resumed.session.systems.universe.remaining(planetId), sourceStock - 1);
  equal(resumed.session.probeReadout?.completed, 1);
  equal(resumed.door.open, true);
  equal(resumed.session.systems.evaLocked, false);
  resumed.session.tick(5);
  equal(resumed.session.ironOre.total, 1);
});

test('recall during the pressure cycle reopens the chamber without an ore receipt', () => {
  const { door, session } = setup();
  const sourceStock = session.systems.universe.remaining(planetId);
  ok(session.mineTarget(planetId));
  until(session, () => !door.open && (session.probeReadout?.pressure ?? 1) < 1);
  session.probe?.recall();
  until(session, () => !session.probe?.active);
  equal(session.probeReadout?.pressure, 1);
  equal(session.probeReadout?.floorOpen, false);
  equal(session.systems.evaLocked, false);
  equal(door.open, true);
  equal(session.ironOre.total, 0);
  equal(session.systems.universe.remaining(planetId), sourceStock);
});
