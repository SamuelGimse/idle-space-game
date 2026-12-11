import {
  strict as assert,
} from 'node:assert';
import {
  test,
} from 'node:test';

import {
  createHome,
  stationFor,
} from '../src/content/home.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  stationPanelFor,
  targetAction,
} from '../src/sim/panels.ts';
import {
  shortestRoute,
} from '../src/sim/path.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  tileKey,
} from '../src/sim/ship.ts';

function setup() {
  return new CrewSession(createHome(), undefined, 20);
}

test('42b: Work PC and Construction PC are distinct reachable stations', () => {
  const world = createHome();
  const work = stationFor('desk');
  const construction = stationFor('constructionPc');
  assert.ok(work && construction);
  assert.equal(stationPanelFor(work.id), 'computer');
  assert.equal(stationPanelFor(construction.id), 'construction');
  assert.notDeepEqual(work.tiles, construction.tiles);
  for (const station of [work, construction]) {
    assert.ok(shortestRoute(world, world.astronaut.position, new Set(station.tiles.map(tileKey))));
  }
  assert.equal(stationPanelFor('furnace'), 'production');
  assert.equal(stationPanelFor('coffin'), 'inventory');
  assert.equal(stationPanelFor('pilotSeat'), 'cockpit');
  assert.equal(stationFor('chest'), undefined);
  assert.equal(stationFor('locker'), undefined);
  assert.equal(stationFor('console')?.id, 'pilotSeat');
});

test('42b: displayed gauges follow simulated machine state and solar input', () => {
  const session = setup();
  assert.equal(session.furnaceReadout.progress, 0);
  assert.equal(session.furnaceReadout.state, 'Idle');
  assert.equal(session.solarReadout.generation, 100);
  session.systems.solarEnabled = false;
  assert.equal(session.solarReadout.generation, 0);
  session.requestSmeltIron('gauge');
  session.setTransportPolicy('auto');
  for (let i = 0; i < 240 / simulationStep && session.furnaceReadout.ore === 0; i++) {
    session.tick(simulationStep);
  }
  assert.equal(session.furnaceReadout.state, 'Waiting for power');
  assert.equal(session.furnaceReadout.demand, 60);
  assert.equal(session.furnaceReadout.supplied, 0);
  assert.equal(session.furnaceReadout.progress, 0);
  session.systems.solarEnabled = true;
  session.tick(simulationStep);
  assert.equal(session.furnaceReadout.state, 'Smelting');
  assert.equal(session.furnaceReadout.supplied, 60);
  assert.ok(session.furnaceReadout.progress > 0);
});

test('42b: target readouts are discovery-specific and do not replace pilot state', () => {
  const session = setup();
  assert.equal(session.flightReadout.speed, 0);
  assert.equal(session.flightReadout.enginesOn, false);
  assert.equal(session.flightReadout.direction, 'Stationary');
  assert.equal(targetAction('wreck'), 'Salvage wreck');
  assert.equal(targetAction('asteroid'), 'Mine iron ore');
  assert.equal(targetAction('planet'), 'Collect in orbit');
  const target = session.targetReadout('asteroid');
  assert.ok(target);
  assert.equal(target.kind, 'asteroid');
  assert.ok(target.distance > 0);
  assert.equal(target.canMine, false);
  const saved = session.snapshot();
  const restored = setup();
  restored.restore(saved);
  assert.deepEqual(restored.snapshot(), saved);
  assert.deepEqual(restored.flightReadout, session.flightReadout);
  assert.deepEqual(restored.targetReadout('asteroid'), target);
});
