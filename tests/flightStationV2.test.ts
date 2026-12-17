import {
  Box3,
  Vector3,
} from 'three';
import {
  expect,
  it,
} from 'vitest';

import {
  bonus,
  botAt,
  frameAt,
  frames,
  specialties,
} from '../src/v2/bots.ts';
import {
  createCrew,
} from '../src/v2/crew.ts';
import {
  power,
} from '../src/v2/equipment.ts';
import {
  rewardCue,
} from '../src/v2/flightSound.ts';
import {
  fieldSite,
  launch,
  newGame,
  order,
  planned,
  restore,
  tick,
} from '../src/v2/game.ts';
import {
  botRoute,
  capacity,
  manage,
} from '../src/v2/industry.ts';
import {
  aftLength,
  baseBay,
  bayPoint,
  extensions,
} from '../src/v2/layout.ts';
import {
  buildShip,
  release,
} from '../src/v2/models.ts';
import {
  remember,
  rewards,
  snapshot,
} from '../src/v2/rewards.ts';
import {
  renderCue,
  soundLength,
} from '../src/v2/soundDesign.ts';

const pilot = { throttle: 0, brake: false, turn: 0 };
function flight(g: ReturnType<typeof newGame>, seconds: number) {
  for (let i = 0; i < seconds * 20; i++) tick(g, pilot, 0.05);
}
it('builds seven full-beam sections with two usable rooms each, side wings, links and a stacked deck', () => {
  const g = newGame();
  g.credits = 100000;
  for (let n = 0; n < 7; n++) {
    const layout = planned(g);
    const next = extensions(layout.bays).find((o) => o.mode === 'Lengthen');
    expect(next?.site.root).toBe(5 + n);
    expect(order(g, 'room', layout.slots.length, false, next?.site)).toBe(true);
  }
  const plan = planned(g);
  expect(aftLength(plan.bays)).toBe(504);
  expect(plan.slots).toHaveLength(16);
  expect(extensions(plan.bays).some((o) => o.mode === 'Lengthen')).toBe(false);
  for (let n = 2; n < 16; n += 2) {
    const a = bayPoint(n, 0, plan.bays),
      b = bayPoint(n + 1, 0, plan.bays);
    expect(a.x).toBe(b.x);
    expect(a.y).toBe(34);
    expect(b.y).toBe(-34);
  }
  const wing = { root: 6, row: 1, deck: 0 };
  expect(order(g, 'room', 16, false, wing)).toBe(true);
  const link = extensions(planned(g).bays).find((o) => o.mode === 'Link');
  expect(link?.site.root).toBe(7);
  expect(order(g, 'room', 17, false, link?.site)).toBe(true);
  expect(order(g, 'room', 18, false, { root: 7, row: 1, deck: 1 })).toBe(true);
  const installed = restore(JSON.stringify(g));
  flight(installed, 125);
  expect(installed.bays).toEqual(planned(g).bays);
  const ship = buildShip(installed);
  const aisle = ship.getObjectByName('Central corridor 504');
  expect(aisle).toBeDefined();
  if (aisle) expect(new Box3().setFromObject(aisle).getSize(new Vector3()).y).toBeGreaterThan(104);
  expect(ship.getObjectByName('Cross passage')).toBeDefined();
  expect(ship.getObjectByName('Reactor 0')?.position.x).toBe(-504);
  release(ship);
});
it('never offers extension points on the nose and preserves old installations when relocating bow sockets', () => {
  const g = newGame();
  expect(extensions(g.bays).every((o) => bayPoint(-1, 0, g.bays, o.site).x < 80)).toBe(true);
  g.bays.push(baseBay(7));
  g.slots.push('lab');
  g.level.lab = 1;
  const restored = restore(JSON.stringify({ ...g, solarSides: undefined }));
  expect(restored.slots).toEqual([null, null, 'lab', null]);
  expect(restored.bays.slice(-2)).toEqual([baseBay(5), baseBay(12)]);
  expect(restore(JSON.stringify(restored))).toEqual(restored);
});
it('reserves power for duplicate furnaces and dispatches both trays without duplicating ore', () => {
  const g = newGame();
  g.credits = 10000;
  g.cooldown = 100;
  expect(order(g, 'smelter', 0)).toBe(true);
  expect(order(g, 'smelter', 1)).toBe(false);
  expect(order(g, 'solar', -1)).toBe(true);
  expect(order(g, 'smelter', 1)).toBe(true);
  expect(order(g, 'smelter', 1)).toBe(true);
  flight(g, 49);
  expect(g.solarSides).toEqual([1, -1]);
  expect(power(g.level, g.slots).used).toBe(6);
  expect(g.level.smelter).toBe(2);
  g.sell = [];
  g.stock.iron = 4;
  g.bots = [null, null];
  manage(g, 0.01);
  expect(g.bots.map((j) => j?.count)).toEqual([2, 2]);
  expect(g.bots[0]?.bay).not.toBe(g.bots[1]?.bay);
  expect(g.stock.iron).toBe(0);
  const save = restore(JSON.stringify(g));
  for (let i = 0; i < 500; i++) manage(save, 0.05);
  expect(save.stock.ironBar).toBe(4);
  expect(save.processed).toBe(4);
});
it('gives every workshop its full complement of specialists when built or upgraded', () => {
  const g = newGame();
  g.credits = 40000;
  order(g, 'workshop', 0);
  order(g, 'workshop', 0);
  order(g, 'workshop', 1);
  order(g, 'workshop', 1);
  flight(g, 50);
  expect(g.bots.length).toBe(7);
  expect(g.patrol[0]).toBeGreaterThan(0);
  expect(new Set(Array.from({ length: 8 }, (_, i) => botAt(i).role))).toEqual(
    new Set(Object.keys(specialties)),
  );
});
it('tends the garden, serves one meal at lunch and expires the timed buff during play', () => {
  const g = newGame();
  g.level.garden = 1;
  g.slots[0] = 'garden';
  g.sell = [];
  const jobs = new Set<string>();
  for (let i = 0; i < 1500; i++) {
    manage(g, 0.1);
    if (g.bots[0]?.to === 'garden') jobs.add(g.garden.phase);
  }
  expect([...jobs]).toEqual(['plant', 'water', 'harvest']);
  g.time = 427.95;
  g.garden.meals = 2;
  tick(g, pilot, 0.1);
  expect(g.garden.buff).toBeGreaterThan(239);
  expect(g.garden.meals).toBe(1);
  const s = restore(JSON.stringify(g));
  flight(s, 241);
  expect(s.garden.buff).toBe(0);
});
it('lets extra bots fill a pod more quickly without overbooking the last slot', () => {
  const g = newGame();
  g.dispatchAt = 6;
  g.stock.iron = 9;
  g.pod.copper = 1;
  g.bots = [null, null, null];
  manage(g, 0.01);
  expect(g.bots.filter(Boolean)).toHaveLength(2);
  expect(g.stock.iron).toBe(4);
  for (let i = 0; i < 50; i++) manage(g, 0.1);
  expect(g.pod.iron + g.pod.copper).toBe(Math.min(capacity(g), g.dispatchAt));
  expect(g.trip).toBeGreaterThan(0);
});
it('queues simultaneous salvage and level rewards once and synthesizes distinct, bounded cues', () => {
  const g = newGame(),
    previous = snapshot(g);
  g.career.recovered++;
  g.bots.push(null);
  g.career.xp = 81;
  expect(rewards(g, previous).map((c) => c.category)).toEqual(['Salvage complete', 'Level up']);
  expect(rewards(g, snapshot(g))).toEqual([]);
  const fingerprints = new Set<number>();
  for (const kind of [
    'level',
    'capture',
    'shatter',
    'hit',
    'salvage',
    'launch',
    'harvest',
    'research',
  ] as const) {
    const samples = new Float32Array(Math.round(soundLength(kind) * 24000));
    renderCue(kind, samples, 24000, 0);
    expect(samples.every((v) => Number.isFinite(v) && Math.abs(v) < 0.5)).toBe(true);
    const energy = samples.reduce((n, v) => n + v * v, 0);
    expect(energy).toBeGreaterThan(0.1);
    fingerprints.add(energy);
  }
  expect(fingerprints.size).toBe(8);
});

it('adds all six V1 chassis to the original crew specialties with working bonuses', () => {
  const g = newGame();
  const basic = newGame();
  g.bots = Array(7).fill(null);
  const kits = g.bots.map((_, i) => frameAt(i)).slice(1);
  expect(kits).toEqual(Object.keys(frames));
  for (const [i, frame] of kits.entries()) {
    expect(createCrew('Pip', i + 1).model.getObjectByName('Pip frame ' + frame)).toBeDefined();
  }
  expect(botAt(42).serial).not.toEqual(botAt(0).serial);
  expect(bonus(g, 'miningDrone')).toBeGreaterThan(0);
  expect(bonus(g, 'salvageDrone')).toBeGreaterThan(0.18);
  for (const f of [g, basic]) {
    launch(f, fieldSite(f));
    f.level.smelter = 1;
    f.batches.smelter = { left: 2, output: 'ironBar' };
    manage(f, 0.1);
  }
  expect(g.missions[0]?.total).toBeLessThan(75);
  expect(g.batches.smelter?.left).toBeLessThan(basic.batches.smelter?.left ?? 0);
  g.stock.iron = 30;
  g.level.pod = 16;
  manage(g, 0.1);
  expect(g.bots[3]?.count).toBe(6);
  expect(g.bots[5]?.total).toBeLessThan(g.bots[0]?.total ?? 0);
});
it('uses the complete path to the far end of a long hull for bot travel', () => {
  const g = newGame();
  for (let i = 0; i < 7; i++) {
    g.bays.push(baseBay(5 + i), baseBay(12 + i));
    g.slots.push(null, null);
  }
  g.level.smelter = 1;
  g.slots[15] = 'smelter';
  g.sell = [];
  g.stock.iron = 1;
  manage(g, 0.1);
  const job = g.bots[0];
  if (!job) throw Error('missing bot');
  const path = botRoute(g, 0, job);
  expect(path.route.at(-1)).toEqual(path.route[0]);
  expect(path.distance).toBeGreaterThan(900);
  expect(job.total).toBeGreaterThan(9);
  expect(path.distance / job.total).toBeLessThanOrEqual(94.01);
});
it('persists first delivery medals and the reward log, without replaying credit or XP', () => {
  const g = newGame();
  g.stock.iron = 10;
  const before = snapshot(g);
  manage(g, 0.1);
  manage(g, 6);
  const cards = rewards(g, before);
  expect(cards.map((r) => r.category)).toContain('First delivery');
  remember(g, cards);
  const saved = restore(JSON.stringify(g));
  expect(saved.log).toEqual(g.log);
  expect(saved.firstTrips).toEqual([0]);
  expect(rewards(saved, snapshot(saved))).toEqual([]);
  manage(saved, 6);
  expect(saved.firstTrips).toEqual([0]);
  const old = restore(
    JSON.stringify({ ...g, log: undefined, moments: undefined, firstTrips: undefined }),
  );
  expect(old).toMatchObject({ log: [], moments: [], firstTrips: [] });
});
it('shows a wreck find with its backstory and plays each simultaneous reward in order', () => {
  const g = newGame();
  g.bots = Array(5).fill(null);
  g.career.xp = 75;
  const before = snapshot(g);
  g.missions.push({ target: { ...fieldSite(g), kind: 'wreck' }, total: 10, left: 0.01 });
  tick(g, pilot, 0.05);
  const cards = rewards(g, before);
  expect(cards[0]?.story).toContain(botAt(5).history);
  expect(cards[0]?.detail).toContain('+3 titanium');
  expect(g.stock.titanium).toBe(3);
  expect(cards.map((c) => rewardCue(c.category)).slice(0, 2)).toEqual(['salvage', 'level']);
});
