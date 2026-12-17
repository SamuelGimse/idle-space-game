import {
  expect,
  it,
} from 'vitest';

import {
  fieldSite,
  launch,
  newGame,
  restore,
  stow,
  targets,
  tick,
} from '../src/v2/game.ts';
import {
  baseOres,
  minerals,
} from '../src/v2/minerals.ts';
import {
  extract,
} from '../src/v2/mining.ts';
import {
  allowed,
  filterOres,
  supportsOre,
  unlocked,
} from '../src/v2/oreFilter.ts';
import {
  sector,
} from '../src/v2/space.ts';

it('starts with only Fe and Cu and gives every mineral a reachable weapon requirement', () => {
  const g = newGame();
  expect(minerals.filter((m) => allowed(g, m.id)).map((m) => m.symbol)).toEqual([
    'Fe',
    'Fe',
    'Fe',
    'Cu',
    'Cu',
    'Cu',
  ]);
  for (const m of minerals) expect(supportsOre('rift', 31, m.id)).toBe(true);
  expect(unlocked(g, 'titanium')).toBe(false);
  g.level.drone = 2;
  expect(unlocked(g, 'titanium')).toBe(true);
  expect(supportsOre('drone', 31, 'sperrylite')).toBe(false);
  expect(supportsOre('rift', 25, 'sperrylite')).toBe(false);
  expect(supportsOre('rift', 26, 'sperrylite')).toBe(true);
  g.mounts[0] = 'vortex';
  g.level.vortex = 26;
  expect(allowed(g, 'sperrylite')).toBe(true);
  stow(g, 0);
  expect(allowed(g, 'sperrylite')).toBe(false);
});
it('ignores an impossible priority and never sends the starter drone to a platinum deposit', () => {
  const rock = sector(9, -1).find((b) => b.kind === 'sperrylite');
  if (!rock) throw Error('Missing seam');
  const g = newGame();
  g.position = { x: rock.x, y: rock.y };
  g.priority = rock.id;
  g.level.drone = 31;
  g.mounts[0] = 'rift';
  g.level.rift = 25;
  for (const b of targets(g)) if (b.id !== rock.id) g.remaining[b.id] = 0;
  for (let i = 0; i < 100; i++) extract(g, 0.1);
  expect(g.aim).toBeNull();
  expect(g.flights).toHaveLength(0);
  expect(g.work[rock.id]).toBeUndefined();
  g.level.rift = 26;
  extract(g, 0.3);
  expect(g.work[rock.id]).toBeGreaterThan(0);
  expect(g.flights).toHaveLength(0);
});
it('retargets, saves exclusions and respects a disabled ore even when it is closer and prioritized', () => {
  const g = newGame();
  const iron = targets(g).find((b) => b.kind === 'iron');
  if (!iron) throw Error('Missing iron');
  filterOres(g, ['copper'], 'only');
  g.priority = iron.id;
  const s = restore(JSON.stringify(g));
  extract(s, 0.02);
  expect(s.aim?.kind).toBe('copper');
  expect(allowed(s, 'malachite')).toBe(false);
  filterOres(s, ['copper'], 'off');
  expect(s.aim).toBeNull();
  for (let i = 0; i < 100; i++) extract(s, 0.1);
  expect(s.flights).toEqual([]);
  expect(s.mined).toBe(0);
  expect(launch(s, fieldSite(s))).toBe(false);
  filterOres(s, ['iron'], 'on');
  extract(s, 0.3);
  expect(s.aim?.kind).toBe('iron');
});
it('returns previously collected cargo and blocks new damage after a filter change', () => {
  const g = newGame();
  extract(g, 0.01);
  for (let i = 0; i < 120 && g.flights[0]?.phase !== 'home'; i++) extract(g, 0.03);
  expect(g.flights[0]?.cargo).toBe(3);
  filterOres(g, baseOres, 'off');
  for (let i = 0; i < 100; i++) extract(g, 0.1);
  expect(g.stock.iron).toBe(3);
  expect(g.mined).toBe(3);
});
it('filters sector probes and upgrades saves without changing inventory', () => {
  const g = newGame();
  g.stock.titanium = 27;
  const s = restore(JSON.stringify({ ...g, ignoredOres: undefined }));
  expect(s.ignoredOres).toEqual([]);
  expect(launch(s, fieldSite(s))).toBe(true);
  s.cooldown = 100;
  s.sell = [];
  tick(s, { turn: 0, throttle: 0, brake: true }, 76);
  expect(s.stock.titanium).toBe(27);
  expect(s.stock.copper).toBe(12);
});

it('keeps secondary shots and explosions inside an iron-only filter', () => {
  for (const id of ['bomb', 'vortex', 'bounce', 'seeker', 'dart', 'arc'] as const) {
    const g = newGame();
    filterOres(g, ['iron'], 'only');
    g.mounts[0] = id;
    g.level[id] = 12;
    g.cooldown = 100;
    g.position = { x: 341, y: 105 };
    for (let step = 0; step < 210; step++) extract(g, 1 / 30);
    expect(g.mined).toBeGreaterThan(0);
    expect(g.hits.every((h) => h.body.kind === 'iron')).toBe(true);
    expect(g.flights.every((f) => f.body.kind === 'iron')).toBe(true);
    for (const body of targets(g))
      if (body.kind !== 'iron') {
        expect(g.work[body.id]).toBeUndefined();
        expect(g.remaining[body.id]).toBeUndefined();
      }
  }
});
