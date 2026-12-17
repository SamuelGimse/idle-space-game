import {
  expect,
  it,
} from 'vitest';

import {
  newGame,
  restore,
} from '../src/v2/game.ts';
import {
  extract,
} from '../src/v2/mining.ts';
import {
  flyingModel,
  Prospector,
} from '../src/v2/odyssey.ts';
import {
  filterOres,
} from '../src/v2/oreFilter.ts';
import {
  distance,
} from '../src/v2/space.ts';

function fleet() {
  const g = newGame();
  g.mounts.fill('drone', 0, 5);
  return g;
}

function advance(g: ReturnType<typeof fleet>, frames: number) {
  for (let i = 0; i < frames; i++) {
    g.time += 1 / 30;
    extract(g, 1 / 30);
  }
}

function observe(g: ReturnType<typeof fleet>, frames: number) {
  const launches = [];
  const returns = [];
  let minSpacing = Infinity;
  for (let frame = 0; frame < frames; frame++) {
    const before = g.flights.slice();
    advance(g, 1);
    for (const f of g.flights) {
      if (!before.includes(f)) launches.push({ frame, slot: f.slot, kind: f.body.kind });
      if (f.phase !== 'work') continue;
      for (const other of g.flights) {
        if (other !== f && other.phase === 'work' && other.body.id === f.body.id)
          minSpacing = Math.min(minSpacing, distance(f, other));
      }
    }
    for (const f of before) if (!g.flights.includes(f)) returns.push(frame);
  }
  return { launches, returns, minSpacing };
}

it('varies launch and return times across three cycles without starving a bay', () => {
  const g = fleet();
  g.remaining['0,0/0'] = 100;
  g.remaining['0,0/1'] = 100;
  const { launches, returns } = observe(g, 22 * 30);
  for (let i = 0; i < 18; i += 6) {
    const wave = launches.slice(i, i + 6);
    expect(new Set(wave.map((l) => l.slot)).size).toBe(6);
    const times = wave.map((l) => l.frame);
    expect(Math.max(...times) - Math.min(...times)).toBeGreaterThan(50);
    expect(new Set(times.slice(1).map((t, j) => t - (times[j] ?? 0))).size).toBeGreaterThan(1);
    const docks = returns.slice(i, i + 6);
    expect(docks).toHaveLength(6);
    expect(Math.max(...docks) - Math.min(...docks)).toBeGreaterThan(40);
  }
});

it('distributes the first launches between both starting deposits', () => {
  const firstPicks = new Set();
  for (let seed = 0; seed < 12; seed++) {
    const g = fleet();
    g.time = seed;
    const { launches } = observe(g, 120);
    expect(launches).toHaveLength(6);
    firstPicks.add(launches[0]?.kind);
    expect(launches[0]?.frame).toBe(0);
    expect(launches[0]?.kind).not.toBe(launches[1]?.kind);
    for (const kind of ['iron', 'copper'])
      expect(launches.filter((l) => l.kind === kind).length).toBeGreaterThanOrEqual(2);
  }
  expect(firstPicks).toEqual(new Set(['iron', 'copper']));
});

it('fans out around the only enabled rock and delivers each load once across a reload', () => {
  const g = fleet();
  filterOres(g, ['iron'], 'only');
  advance(g, 7);
  const loaded = restore(JSON.stringify(g));
  const result = observe(g, 225);
  expect(observe(loaded, 225)).toEqual(result);
  expect(result.launches).toHaveLength(5);
  expect(result.minSpacing).toBeGreaterThan(30);
  expect(result.minSpacing).toBeLessThan(Infinity);
  expect(loaded.mined).toBe(18);
  expect(loaded.stock.iron).toBe(18);
  expect(loaded.flights).toHaveLength(0);
});

it('honors a priority without dispatching a whole fleet for the final unit', () => {
  const g = fleet();
  g.priority = '0,0/1';
  g.remaining[g.priority] = 1;
  const { launches } = observe(g, 120);
  expect(launches[0]?.kind).toBe('copper');
  expect(launches.filter((f) => f.kind === 'copper')).toHaveLength(1);
  expect(launches.filter((f) => f.kind === 'iron')).toHaveLength(5);
});

it('turns back when another tool depletes a target and keeps legacy flights playable', () => {
  const g = fleet();
  advance(g, 39);
  delete g.deployDelay;
  for (const f of g.flights) delete f.bearing;
  const loaded = restore(JSON.stringify(g));
  loaded.cooldown = 100;
  loaded.timers.fill(100);
  loaded.remaining['0,0/0'] = 0;
  advance(loaded, 1);
  expect(loaded.flights.some((f) => f.body.kind === 'iron' && f.phase !== 'home')).toBe(false);
  advance(loaded, 195);
  expect(loaded.stock.iron).toBe(0);
  expect(loaded.stock.copper).toBeGreaterThan(0);
  expect(loaded.flights).toHaveLength(0);
});

it('deploys the twin cutters and shows the sample case only on a loaded return', () => {
  const drone = flyingModel('drone');
  if (!(drone instanceof Prospector)) throw Error('Expected a Prospector');
  const sled = drone.getObjectByName('Prospector cutters');
  const load = drone.getObjectByName('Prospector sample case');
  const jets = drone.getObjectByName('Prospector jets');
  expect(drone.tips).toHaveLength(2);
  drone.animate('work', 0.5, 0, 2);
  expect(sled?.position.x).toBeGreaterThan(0);
  expect(load?.visible).toBe(false);
  expect(jets?.scale.x).toBeLessThan(0.2);
  drone.animate('home', 0.5, 3, 3);
  expect(sled?.position.x).toBe(0);
  expect(load?.visible).toBe(true);
  expect(jets?.scale.x).toBeGreaterThan(0.5);
  drone.animate('home', 0.5, 0, 3);
  expect(load?.visible).toBe(false);
});
