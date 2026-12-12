import {
  expect,
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  type BuildKind,
} from '../src/sim/buildQueue.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  droneDockExterior,
} from '../src/sim/droneDock.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

function fresh(): CrewSession {
  return new CrewSession(createStarterHome(false), undefined, 0);
}

function until(session: CrewSession, ready: () => boolean, seconds = 420): void {
  for (let frame = 0; frame < seconds / simulationStep && !ready(); frame++) {
    if (session.director.phase !== 'work') session.director.setClock(420);
    session.tick(simulationStep);
  }
  expect(ready(), session.status + ' · ' + session.navigationSummary).toBe(true);
}

function build(session: CrewSession, kind: BuildKind): void {
  expect(session.requestBuild(kind)).toBe(true);
  const order = session.buildRows[0];
  const placement = order && session.suggestBlueprint(order.id);
  expect(order && placement && session.placeBlueprint(order.id, placement)).toBe(true);
  until(session, () => !session.buildRows.length);
}

test('a paid compact Drone Dock queues behind Pip, launches after processor installation, then delivers once after reload', () => {
  let session = fresh();
  const seed = session.snapshot();
  if (!seed.restoration) throw new Error('Missing compact fixture');
  seed.restoration.pipCommissioned = true;
  Object.assign(seed.production.stock, { ironBar: 2, metalRod: 1, mechanicalPart: 3 });
  session.restore(seed);
  session.director.setClock(420);
  session.mining?.cannon.setAutomatic(false);
  const targetId = 'asteroid';
  expect(session.requestMiningDrone(targetId)).toBe(false);

  build(session, 'corridor-straight');
  build(session, 'droneDock');
  const dock = droneDockExterior(session.travel.ship, { x: 0, y: 0 });
  const rotatedDock = droneDockExterior(session.travel.ship, { x: 0, y: 0 }, 1);
  if (!dock || !rotatedDock) throw new Error('Expected a valid drone exit at both headings');
  expect(rotatedDock.position).toEqual({ x: -dock.position.y, y: dock.position.x });
  build(session, 'corridor-straight');
  build(session, 'robotBay');
  expect(session.droneReadout?.phase).toBe('idle');
  expect(session.components.mechanicalPart.total).toBe(1);
  expect(session.robotCapacity).toEqual({ active: 1, maximum: 1 });
  while (session.systems.universe.remaining(targetId) > 1)
    expect(session.systems.universe.consume(targetId)).toBe(true);
  session.setCourse(targetId);
  until(session, () => session.systems.stopped && session.systems.withinRange(targetId));

  expect(session.requestMiningDrone(targetId)).toBe(true);
  expect(session.droneReadout?.queued).toBe(targetId);
  expect(session.systems.evaLocked).toBe(false);
  expect(session.systems.universe.remaining(targetId)).toBe(1);
  const queued = session.snapshot();
  const uncommissioned = structuredClone(queued);
  if (!uncommissioned.restoration) throw new Error('Missing compact fixture');
  uncommissioned.restoration.pipCommissioned = false;
  expect(() => fresh().restore(uncommissioned)).toThrow(/Invalid installed processor/);
  session = fresh();
  session.restore(queued);
  expect(session.droneReadout?.queued).toBe(targetId);
  expect(session.requestUpgrade('processor')).toBe(true);
  until(session, () => session.droneReadout?.phase === 'outbound');
  expect(session.systems.evaLocked).toBe(true);
  until(session, () => session.droneReadout?.carrying === true);
  expect(session.systems.universe.remaining(targetId)).toBe(0);
  const returning = session.snapshot();

  session = fresh();
  session.restore(returning);
  expect(session.droneReadout?.carrying).toBe(true);
  expect(session.systems.evaLocked).toBe(true);
  until(session, () => session.droneReadout?.phase === 'docked');
  expect(session.systems.evaLocked).toBe(true);
  const docked = session.snapshot();
  session = fresh();
  session.restore(docked);
  expect(session.systems.evaLocked).toBe(true);
  until(session, () => session.droneReadout?.completed === 1);
  expect(session.ironOre.total).toBe(1);
  expect(session.systems.evaLocked).toBe(false);
  expect(session.requestMiningDrone(targetId)).toBe(false);
  expect(session.robotCapacity).toEqual({ active: 1, maximum: 4 });
}, 30_000);
