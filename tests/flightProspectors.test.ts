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

it('staggers launches and distributes six Prospectors evenly between the two starting deposits', () => {
  const firstPicks = new Set();
  for (let seed = 0; seed < 12; seed++) {
    const g = fleet();
    g.time = seed;
    advance(g, 1);
    expect(g.flights).toHaveLength(1);
    firstPicks.add(g.aim?.kind);
    advance(g, 23);
    expect(g.flights).toHaveLength(6);
    expect(g.flights.filter((f) => f.body.kind === 'iron')).toHaveLength(3);
    expect(g.flights.filter((f) => f.body.kind === 'copper')).toHaveLength(3);
    expect(new Set(g.flights.map((f) => f.elapsed)).size).toBe(6);
  }
  expect(firstPicks).toEqual(new Set(['iron', 'copper']));
});

it('fans out around the only enabled rock and delivers each load once across a reload', () => {
  const g = fleet();
  filterOres(g, ['iron'], 'only');
  advance(g, 24);
  const loaded = restore(JSON.stringify(g));
  advance(g, 40);
  advance(loaded, 40);
  expect(loaded.flights).toEqual(g.flights);
  expect(g.flights).toHaveLength(6);
  for (const f of g.flights) {
    expect(f.phase).toBe('work');
    expect(f.body.kind).toBe('iron');
    for (const other of g.flights) if (f !== other) expect(distance(f, other)).toBeGreaterThan(30);
  }
  advance(loaded, 96);
  expect(loaded.mined).toBe(18);
  expect(loaded.stock.iron).toBe(18);
  expect(loaded.flights).toHaveLength(0);
});

it('honors a priority without dispatching a whole fleet for the final unit', () => {
  const g = fleet();
  g.priority = '0,0/1';
  g.remaining[g.priority] = 1;
  advance(g, 24);
  expect(g.aim?.id).toBe(g.priority);
  expect(g.flights.filter((f) => f.body.id === g.priority)).toHaveLength(1);
  expect(g.flights.filter((f) => f.body.kind === 'iron')).toHaveLength(5);
});

it('turns back when another tool depletes a target and keeps legacy flights playable', () => {
  const g = fleet();
  advance(g, 24);
  for (const f of g.flights) delete f.bearing;
  const loaded = restore(JSON.stringify(g));
  loaded.remaining['0,0/0'] = 0;
  advance(loaded, 1);
  expect(loaded.flights.some((f) => f.body.kind === 'iron' && f.phase !== 'home')).toBe(false);
  advance(loaded, 135);
  expect(loaded.stock.iron).toBe(0);
  expect(loaded.stock.copper).toBeGreaterThan(0);
  expect(loaded.flights).toHaveLength(0);
});
