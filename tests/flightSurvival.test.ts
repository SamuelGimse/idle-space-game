import {
  expect,
  it,
} from 'vitest';

import {
  newGame,
  restore,
  tick,
} from '../src/v2/game.ts';
import {
  blocked,
  equip,
  needed,
  newRun,
  wave,
} from '../src/v2/survival.ts';
const stop = { turn: 0, throttle: 0, brake: true };
function game() {
  const g = newGame();
  const r = newRun();
  r.seed = 4;
  g.survival = r;
  return { g, r };
}
it('keeps old flights peaceful while survival fires automatically and grants credits', () => {
  const friendly = restore(JSON.stringify(newGame()));
  const { g, r } = game();
  for (let i = 0; i < 160; i++) {
    tick(friendly, stop, 1 / 30);
    tick(g, stop, 1 / 30);
  }
  expect(friendly.survival).toBeUndefined();
  expect(friendly.time).toBeGreaterThan(5);
  expect(r.kills).toBeGreaterThan(0);
  expect(g.credits).toBeGreaterThan(0);
  expect(r.enemies.length).toBeGreaterThan(0);
});
it('freezes the whole flight for a persistent, single-use choice of three upgrades', () => {
  const { g, r } = game();
  r.scrap.push({ x: 10, y: 5, value: needed(r), age: 0 });
  tick(g, stop, 0.02);
  expect(r.level).toBe(2);
  expect(new Set(r.offers).size).toBe(3);
  const loaded = restore(JSON.stringify(g));
  const run = loaded.survival;
  const first = run?.offers[0];
  if (!run || !first) throw Error('No level options');
  expect(run.offers).toEqual(r.offers);
  const before = JSON.stringify(loaded);
  tick(loaded, { turn: 1, throttle: 1, brake: false }, 0.03);
  expect(JSON.stringify(loaded)).toBe(before);
  equip(run, first);
  equip(run, first);
  expect(run.levels[first]).toBe(1);
  expect(blocked(run)).toBe(false);
  tick(loaded, stop, 0.03);
  expect(run.time).toBeGreaterThan(r.time);
});
it('escalates to the Warden and telegraphs a spread of hostile bolts', () => {
  const { g, r } = game();
  r.time = 59.99;
  r.spawn = 99;
  tick(g, stop, 0.02);
  expect(wave(r)).toBe(4);
  const boss = r.enemies[0];
  if (!boss) throw Error('Missing Warden');
  expect(boss.kind).toBe('warden');
  boss.x = 345;
  boss.y = 0;
  boss.cool = 0.01;
  tick(g, stop, 0.02);
  expect(r.shots.filter((s) => s.enemy)).toHaveLength(5);
  expect(r.nextBoss).toBe(120);
});
it('shields absorb hits, prevent stacked damage, and recharge after combat', () => {
  const { g, r } = game();
  r.spawn = 100;
  r.offers = ['shield'];
  equip(r, 'shield');
  const bolt = { x: 0, y: 0, vx: 0, vy: 0, damage: 12, enemy: true, life: 1 };
  r.shots.push({ ...bolt }, { ...bolt });
  tick(g, stop, 0.02);
  expect(r.shield).toBe(8);
  expect(r.hp).toBe(100);
  for (let i = 0; i < 210; i++) tick(g, stop, 1 / 30);
  expect(r.shield).toBe(20);
});
it('ends the run at zero hull and preserves only records in the next run', () => {
  const { g, r } = game();
  r.hp = 1;
  r.kills = 14;
  r.levels.rail = 2;
  r.time = 35;
  r.shots.push({ x: 0, y: 0, vx: 0, vy: 0, damage: 14, enemy: true, life: 1 });
  tick(g, stop, 0.02);
  expect(r.hp).toBe(0);
  const dead = restore(JSON.stringify(g));
  tick(dead, stop, 2);
  expect(dead.time).toBe(g.time);
  const fresh = newRun(dead.survival);
  expect(fresh).toMatchObject({
    round: 2,
    time: 0,
    kills: 0,
    hp: 100,
    level: 1,
    levels: { rail: 0 },
    bestKills: 14,
    best: r.time,
  });
  expect(fresh.enemies).toHaveLength(0);
});
it('continues the same battle and timing across a reload', () => {
  const { g, r } = game();
  for (let i = 0; i < 35; i++) tick(g, stop, 1 / 30);
  const loaded = restore(JSON.stringify(g));
  for (let i = 0; i < 35; i++) {
    tick(g, stop, 1 / 30);
    tick(loaded, stop, 1 / 30);
  }
  expect(loaded.survival).toEqual(r);
});
