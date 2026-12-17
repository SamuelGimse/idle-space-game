import {
  expect,
  it,
} from 'vitest';

import {
  restore,
  survivalGame,
  tick,
} from '../src/v2/game.ts';
import {
  gearCell,
  gearViewBox,
} from '../src/v2/gearArt.ts';
import {
  baseBay,
} from '../src/v2/layout.ts';
import {
  distance,
} from '../src/v2/space.ts';
import {
  type Enemy,
  equip,
  type LevelChoice,
} from '../src/v2/survival.ts';
import {
  arsenal,
  buyWeapon,
  items,
  weaponMounts,
  weaponStats,
} from '../src/v2/survivalGear.ts';

const stop = { turn: 0, throttle: 0, brake: true };

it('gives every item and weapon a distinct illustrated cell inside the packed sheet', () => {
  const catalog = { ...items, ...arsenal };
  const ids = Object.keys(catalog) as LevelChoice[];
  expect(ids).toHaveLength(83);
  expect(new Set(ids.map(gearViewBox)).size).toBe(ids.length);
  for (const id of ids) {
    const { x, y } = gearCell(id);
    expect(y * 10 + x).toBe(catalog[id].tile);
    expect(catalog[id].tile).toBeGreaterThanOrEqual(0);
    expect(catalog[id].tile).toBeLessThan(ids.length);
  }
  expect(gearCell('bots')).toEqual({ x: 2, y: 8 });
});

function hangar() {
  const g = survivalGame();
  const r = g.survival;
  if (!r) throw Error('Expected survival');
  g.credits = 10000;
  r.spawn = 100;
  r.reload = 100;
  r.seed = 4;
  expect(buyWeapon(g, 'bots', baseBay(0))).toBe(true);
  return { g, r };
}
function foe(id: number, x: number, y: number): Enemy {
  return { id, x, y, kind: 'hound', hp: 100, max: 100, heading: 0, flash: 0, radius: 18, cool: 0 };
}

it('launches from the bay, splits targets, closes in and fires independently before returning', () => {
  const { g, r } = hangar();
  const a = foe(1, -205, 40),
    b = foe(2, 451, -105);
  r.enemies.push(a, b);
  tick(g, stop, 1 / 30);
  expect(r.escorts.map((bot) => bot.target)).toEqual([1, 2]);
  expect(a.hp).toBe(96);
  expect(b.hp).toBe(100);
  const saved = restore(JSON.stringify(g));
  for (let i = 0; i < 32; i++) {
    tick(g, stop, 1 / 30);
    tick(saved, stop, 1 / 30);
  }
  expect(b.hp).toBe(96);
  expect(a.hp).toBe(96);
  expect(saved.survival).toEqual(r);
  r.enemies = [foe(3, 1000, 0)];
  const fired = r.fired;
  for (let i = 0; i < 63; i++) tick(g, stop, 1 / 30);
  expect(r.fired).toBe(fired);
  for (const bot of r.escorts) {
    expect(bot.target).toBe(0);
    expect(distance(bot, g.position)).toBeGreaterThan(136);
    expect(distance(bot, g.position)).toBeLessThan(151);
  }
});

it('shares refits across copies and concentrates both pairs on one remaining target', () => {
  const { g, r } = hangar();
  expect(buyWeapon(g, 'bots', baseBay(1))).toBe(true);
  expect(weaponMounts(r, g.bays).map((m) => m.id)).toEqual(['coil', 'bots', 'bots']);
  r.offers = ['bots'];
  equip(r, 'bots');
  expect(weaponStats(r, 'bots', r.weapons.bots)).toMatchObject({ Bots: 2, Damage: 6 });
  r.enemies = [foe(1, 175, 12)];
  for (let i = 0; i < 19; i++) tick(g, stop, 1 / 30);
  expect(r.escorts).toHaveLength(4);
  expect(r.enemies[0]?.hp).toBe(76);
  expect(r.drillers).toEqual([]);
  expect(survivalGame(g).survival?.escorts).toEqual([]);
});

it('opens pre-escort saves with no free bot weapon and preserves the starter', () => {
  const g = survivalGame();
  const r = g.survival;
  if (!r) throw Error('Expected survival');
  const saved = restore(
    JSON.stringify({
      ...g,
      survival: { ...r, escorts: undefined, weapons: { ...r.weapons, bots: undefined } },
    }),
  );
  expect(saved.survival?.weapons).toMatchObject({ coil: 1, bots: 0 });
  expect(saved.survival?.escorts).toEqual([]);
  saved.credits = 180;
  expect(buyWeapon(saved, 'bots')).toBe(true);
  expect(saved.credits).toBe(0);
});
