import {
  readFileSync,
} from 'node:fs';

import {
  expect,
  test,
} from 'vitest';

import {
  createStarterHome,
  stationFor,
} from '../src/content/home.ts';
import {
  humanoidFrames,
  humanoidSheetSize,
} from '../src/content/humanoidAtlas.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  planConstruction,
  replaceGeometry,
  suggestedPlacement,
} from '../src/sim/constructionLayout.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  contains,
} from '../src/sim/ship.ts';

function until(session: CrewSession, ready: () => boolean, seconds = 220): void {
  for (let step = 0; step < seconds / simulationStep && !ready(); step++)
    session.tick(simulationStep);
  expect(ready(), session.status).toBe(true);
}

function funded(titaniumBar = 3): CrewSession {
  const session = new CrewSession(createStarterHome(false));
  const saved = session.snapshot();
  session.restore({
    ...saved,
    production: { ...saved.production, stock: { ironOre: 0, ironBar: 10, titaniumBar } },
  });
  session.director.setClock(420);
  return session;
}

test('starts broken in an Engine Bay corner alongside the original Pip', () => {
  const session = new CrewSession(createStarterHome());
  const world = session.travel.ship;
  const engine = world.rooms.find((room) => room.id === 'engine');
  const dock = world.fixtures.find((fixture) => fixture.id === 'humanoidDock');
  expect(engine && dock && contains(engine, dock)).toBe(true);
  expect(dock).toMatchObject({ x: 4, y: 11 });
  expect(session.humanoid?.travel.position).toEqual({ x: 4, y: 11 });
  expect(session.humanoidReadout).toMatchObject({
    installed: false,
    status: 'Damaged',
    material: 'Titanium bar',
    required: 3,
    seconds: 120,
    canOrder: false,
  });
  expect(session.damagedPip).not.toBeNull();
  session.tick(20);
  expect(session.humanoid?.travel.position).toEqual({ x: 4, y: 11 });
  expect(session.humanoid?.travel.active).toBeNull();
});

test('pre-humanoid machinery keeps its footprint and the damaged newcomer gets a saved safe berth', () => {
  const world = createStarterHome(false);
  const session = new CrewSession(world);
  const humanoid = session.humanoid;
  if (!humanoid) throw new Error('No humanoid');
  const original = { ...humanoid.travel.position };
  Object.assign(world, {
    fixtures: [...world.fixtures, { id: 'machine:legacy', ...original, width: 1, height: 1 }],
  });
  humanoid.restore(undefined, false);
  expect(humanoid.travel.position).not.toEqual(original);
  const saved = humanoid.snapshot();
  expect(saved.berth).toEqual(humanoid.travel.position);
  humanoid.restore(saved, false);
  expect(humanoid.snapshot()).toEqual(saved);
  Object.assign(world, {
    fixtures: world.fixtures.filter((fixture) => fixture.id !== 'machine:legacy'),
  });
  humanoid.restore(saved, false);
  expect(humanoid.snapshot()).toEqual(saved);
});

test('requires advanced metal, reserves it once and releases an uncollected repair', () => {
  const short = funded(2);
  expect(short.requestRestoration('humanoid')).toBe(false);
  expect(short.snapshot().production.stock.ironBar).toBe(10);
  const session = funded();
  expect(session.requestRestoration('humanoid')).toBe(true);
  expect(session.requestRestoration('humanoid')).toBe(false);
  expect(session.humanoidReadout.cost.committed).toBe(true);
  expect(session.snapshot().production.stock.titaniumBar).toBe(3);
  expect(session.cancelRestoration('humanoid')).toBe(true);
  expect(session.humanoidReadout.canOrder).toBe(true);
  expect(session.snapshot().production.stock.titaniumBar).toBe(3);
});

test('carries titanium, welds at the chassis for 120 seconds and preserves both reload phases', () => {
  let session = funded();
  expect(session.requestRestoration('humanoid')).toBe(true);
  until(session, () => session.callumCargo === 'titaniumBar');
  const carrying = session.snapshot();
  expect(carrying.production.stock.titaniumBar).toBeUndefined();
  session = funded(0);
  session.restore(carrying);
  expect(session.callumCargo).toBe('titaniumBar');
  until(session, () => (session.restorationWeld?.progress ?? 0) > 0.2);
  expect(session.travel.position).toEqual(
    stationFor('humanoidDock', session.travel.ship)?.tiles[0],
  );
  const welding = session.snapshot();
  const progress =
    welding.restoration?.orders.find((order) => order.roomId === 'humanoid')?.progress ?? 0;
  expect(progress).toBeGreaterThan(24);
  expect(session.cancelRestoration('humanoid')).toBe(false);
  session = funded(0);
  session.restore(welding);
  expect(session.snapshot()).toEqual(welding);
  expect(session.humanoidReadout.installed).toBe(false);
  until(session, () => session.humanoidReadout.installed);
  expect(session.snapshot().crewXp?.robotics).toBeCloseTo(120);
  expect(session.humanoidReadout.active).toBe(true);
  expect(session.requestRestoration('humanoid')).toBe(false);
  expect(session.snapshot().production.stock.titaniumBar).toBeUndefined();
  session.tick(12);
  const active = session.snapshot();
  const reloaded = funded(0);
  reloaded.restore(active);
  expect(reloaded.snapshot()).toEqual(active);
  reloaded.beginExpedition();
  expect(reloaded.humanoidReadout.installed).toBe(false);
});

test('old saves acquire the broken robot and malformed actor state never changes a running game', () => {
  const session = funded();
  const old = session.snapshot();
  delete old.humanoid;
  session.restore(old);
  expect(session.humanoidReadout.installed).toBe(false);
  expect(session.snapshot().production).toEqual(old.production);
  const accepted = session.snapshot();
  const invalid = structuredClone(accepted);
  if (!invalid.humanoid) throw new Error('Missing humanoid');
  invalid.humanoid.travel.position = { x: 900, y: 900 };
  expect(() => session.restore(invalid)).toThrow('Invalid humanoid state');
  expect(session.snapshot()).toEqual(accepted);
});

test('uses a separate processor request and lets Pip retain the first slot', () => {
  const session = funded();
  const saved = session.snapshot();
  if (!saved.restoration) throw new Error('Missing restoration');
  saved.restoration = { ...saved.restoration, pipCommissioned: true, humanoidCommissioned: true };
  session.restore(saved);
  expect(session.humanoidReadout.status).toBe('Waiting for processor slot');
  const waiting = session.snapshot();
  expect(waiting.robotProcessor?.requests).toEqual([
    { id: 'pip', role: 'haulBot' },
    { id: 'humanoid', role: 'repairBot' },
  ]);
  session.tick(20);
  expect(session.humanoid?.travel.position).toEqual({ x: 4, y: 11 });
  session.restore(waiting);
  expect(session.snapshot()).toEqual(waiting);
});

test('physically repairs a damaged smelter, resumes mid-weld and credits only actual automated work', () => {
  const session = funded();
  const saved = session.snapshot();
  if (!saved.restoration) throw new Error('Missing restoration');
  saved.restoration = { ...saved.restoration, humanoidCommissioned: true };
  saved.systems.damage = { furnace: true, repairSeconds: 2, collisions: 1 };
  session.restore(saved);
  until(session, () => !!session.humanoid?.welding && session.systems.repairProgress > 0.3);
  expect(session.humanoid?.travel.position).toEqual(
    stationFor('furnace', session.travel.ship)?.tiles[0],
  );
  const working = session.snapshot();
  const remaining = funded();
  remaining.restore(working);
  expect(remaining.snapshot()).toEqual(working);
  until(remaining, () => !remaining.systems.furnaceDamaged);
  expect(remaining.snapshot().crewXp?.mechanics).toBeCloseTo(0.6);
  expect(remaining.snapshot().production.stock).toEqual(saved.production.stock);
});

test('commissioning Pip after the humanoid preserves a working starter hauling slot', () => {
  const session = funded();
  const saved = session.snapshot();
  if (!saved.restoration) throw new Error('Missing restoration');
  saved.restoration = { ...saved.restoration, humanoidCommissioned: true };
  saved.production.stock = { ...saved.production.stock, ironOre: 1 };
  session.restore(saved);
  expect(session.humanoidReadout.active).toBe(true);
  expect(session.requestRestoration('pip')).toBe(true);
  until(session, () => session.botAvailable);
  expect(session.snapshot().robotProcessor?.requests).toEqual([
    { id: 'pip', role: 'haulBot' },
    { id: 'humanoid', role: 'repairBot' },
  ]);
  expect(session.humanoidReadout.active).toBe(false);
  expect(session.setTransportPolicy('pip')).toBe(true);
  expect(session.requestSmeltIron('humanoid-order-check')).toBe(true);
  until(session, () => session.botCargo === 'ironOre');
  const carrying = session.snapshot();
  const reloaded = funded();
  reloaded.restore(carrying);
  expect(reloaded.snapshot()).toEqual(carrying);
  until(reloaded, () => reloaded.ironBars.total === 8);
});

test('sprite sheet retains transparency and all eight native crop rectangles fit its source', () => {
  const png = readFileSync(new URL('../src/assets/robots/humanoid-v1.png', import.meta.url));
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual(humanoidSheetSize);
  expect(png[25]).toBe(6);
  for (const frames of Object.values(humanoidFrames))
    for (const [x, y, width, height] of Object.values(frames)) {
      expect(x + width).toBeLessThanOrEqual(humanoidSheetSize[0]);
      expect(y + height).toBeLessThanOrEqual(humanoidSheetSize[1]);
    }
});

test('Pip hauling and humanoid maintenance share the smelter safely with a real Robot Bay', () => {
  const geometry = createStarterHome(false);
  const completed = [];
  for (const [id, kind] of [
    ['build-1', 'corridor-straight'],
    ['build-2', 'robotBay'],
  ] as const) {
    const placement = suggestedPlacement(geometry, kind, id);
    if (!placement) throw new Error('Missing Robot Bay site');
    const blueprint = { ...placement, id, kind };
    const plan = planConstruction(geometry, blueprint);
    if (!plan) throw new Error('Invalid Robot Bay plan');
    completed.push(blueprint);
    replaceGeometry(geometry, plan.ship);
  }
  const session = funded();
  const saved = session.snapshot();
  if (!saved.restoration) throw new Error('Missing restoration');
  saved.restoration = { ...saved.restoration, pipCommissioned: true, humanoidCommissioned: true };
  saved.construction = { completed, nextId: 3, orders: [] };
  saved.doors = geometry.doors.map(({ id, open }) => ({ id, open }));
  saved.robotProcessor = {
    processors: 1,
    requests: [
      { id: 'pip', role: 'haulBot' },
      { id: 'humanoid', role: 'repairBot' },
    ],
  };
  saved.production.stock = { ironOre: 1, ironBar: 0 };
  saved.systems.damage = { furnace: true, repairSeconds: 0, collisions: 1 };
  session.restore(saved);
  expect(session.humanoidReadout.active).toBe(true);
  expect(session.setTransportPolicy('pip')).toBe(true);
  expect(session.requestSmeltIron('two-robots')).toBe(true);
  until(session, () => session.botCargo === 'ironOre');
  const carrying = session.snapshot();
  session.restore(carrying);
  expect(session.snapshot()).toEqual(carrying);
  until(session, () => session.ironBars.total === 1);
  expect(session.systems.furnaceDamaged).toBe(false);
  expect(session.snapshot().crewXp?.mechanics).toBeCloseTo(0.8);
  expect(session.ironOre.total).toBe(0);
  expect(session.botCargo).toBeNull();
});
