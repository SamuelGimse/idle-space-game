import {
  deepStrictEqual,
  equal,
  ok,
} from 'node:assert';

import {
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  deckSignalAreas,
  readDeckSignals,
} from '../src/render/deckSignals.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import type {
  ProductionOrder,
} from '../src/sim/production.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  contains,
} from '../src/sim/ship.ts';

test('room repair signals follow real requirements, queued work and restored saves', () => {
  const world = createStarterHome();
  const session = new CrewSession(world, undefined, 0);
  const signals = () => readDeckSignals(world, (id) => session.roomReadout(id), []);
  deepStrictEqual(
    signals().map((entry) => [entry.target, entry.state]),
    [
      [{ roomId: 'storage' }, 'restore'],
      [{ roomId: 'smelter' }, 'blocked'],
      [{ roomId: 'makerLab' }, 'blocked'],
    ],
  );
  ok(session.requestRestoration('storage'));
  equal(signals()[0]?.state, 'queued');
  const checkpoint = session.snapshot();
  session.restore(checkpoint);
  equal(signals()[0]?.state, 'queued');
  session.director.setClock(420);
  for (let step = 0; step < 3000 && session.roomReadout('storage').locked; step++)
    session.tick(simulationStep);
  equal(session.roomReadout('storage').locked, false);
  ok(!signals().some((entry) => 'roomId' in entry.target && entry.target.roomId === 'storage'));
});

test('finished output signals group each machine and clear as its output is picked up', () => {
  const world = createStarterHome(false);
  const order: ProductionOrder = {
    id: 'test-smelt',
    recipeId: 'smeltIron',
    stationId: 'furnace',
    status: 'ready-output',
    progressSeconds: 12,
  };
  const roomStatus = () => ({
    locked: false,
    supported: false,
    canOrder: false,
    queued: false,
    name: '',
    progress: 0,
  });
  const signals = readDeckSignals(world, roomStatus, [order, { ...order, id: 'second' }]);
  equal(signals.length, 1);
  equal(signals[0]?.state, 'ready');
  deepStrictEqual(readDeckSignals(world, roomStatus, [{ ...order, status: 'carrying-bar' }]), []);
  deepStrictEqual(readDeckSignals(world, roomStatus, [{ ...order, status: 'smelting' }]), []);
  const projected = deckSignalAreas(world, signals, (point) => ({
    x: point.x * 3,
    y: point.y * 3,
  }));
  const area = projected[0];
  ok(area);
  equal(area.action, 'select');
  equal(area.width, 44);
  equal(area.height, 44);
  ok(contains(area, { x: area.x + 22, y: area.y + 22 }));
});
