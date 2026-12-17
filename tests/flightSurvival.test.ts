import {
  expect,
  it,
} from 'vitest';

import {
  price,
} from '../src/v2/equipment.ts';
import {
  newGame,
  order,
  restore,
  tick,
} from '../src/v2/game.ts';
import {
  send,
} from '../src/v2/industry.ts';
import {
  blocked,
  buyModule,
  combatPrice,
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
  expect(r.serial).toBe(1);
  expect(r.enemies).toHaveLength(0);
  expect(g.flights).toHaveLength(0);
});
it('starts with one weak cannon, then introduces mining, pairs and combat modules in stages', () => {
  const { g, r } = game();
  expect(Object.values(r.levels).every((n) => n === 0)).toBe(true);
  const firstHunterHp = new Set<number>();
  for (let i = 0; i < 30 * 30 && !r.offers.length; i++) {
    tick(g, stop, 1 / 30);
    expect(r.enemies.length).toBeLessThanOrEqual(1);
    expect(r.shots.length).toBeLessThanOrEqual(1);
    if (r.shots.length) expect(r.shots[0]?.damage).toBe(3);
    if (!r.kills && r.enemies[0]) firstHunterHp.add(r.enemies[0].hp);
    if (r.level === 1) expect(g.aim).toBeNull();
  }
  expect([...firstHunterHp]).toEqual([8, 5, 2]);
  expect(r.level).toBe(2);
  expect(r.time).toBeGreaterThan(20);
  expect(r.kills).toBe(4);
  expect(g.aim).not.toBeNull();
  expect(r.offers).toContain('rail');
  expect(r.offers).not.toContain('split');
  equip(r, 'rail');
  g.credits = 1000;
  expect(buyModule(g, 'split')).toBe(false);
  expect(g.credits).toBe(1000);
  r.time = 30;
  r.spawn = 0;
  tick(g, stop, 1 / 30);
  expect(r.enemies).toHaveLength(2);
  r.level = 4;
  expect(buyModule(g, 'split')).toBe(true);
  expect(buyModule(g, 'chain')).toBe(false);
  r.level = 5;
  expect(buyModule(g, 'chain')).toBe(true);
  expect(buyModule(g, 'blast')).toBe(false);
  r.level = 6;
  expect(buyModule(g, 'blast')).toBe(true);
});
it('enables early mining on request and leaves automatic mining intact in Friendly', () => {
  const friendly = newGame();
  const { g } = game();
  tick(friendly, stop, 1 / 30);
  expect(friendly.aim).toBeTruthy();
  if (!friendly.aim) throw Error('No starting asteroid');
  g.priority = friendly.aim.id;
  tick(g, stop, 1 / 30);
  expect(g.aim?.id).toBe(friendly.aim.id);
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
it('telegraphs an ancient guardian charge and commits to its line without shooting', () => {
  const { g, r } = game();
  r.time = 179.99;
  r.spawn = 99;
  tick(g, stop, 0.02);
  expect(wave(r)).toBe(7);
  const boss = r.enemies[0];
  if (!boss) throw Error('Missing Warden');
  expect(boss.kind).toBe('warden');
  boss.x = 345;
  boss.y = 0;
  boss.cool = 0.73;
  r.reload = 10;
  tick(g, stop, 0.02);
  const heading = boss.heading;
  g.position.y = 180;
  for (let i = 0; i < 29; i++) tick(g, stop, 1 / 30);
  expect(boss.heading).toBe(heading);
  expect(boss.x).toBeLessThan(270);
  expect(r.shots).toEqual([]);
  expect(r.nextBoss).toBe(240);
});
it('shields absorb hits, prevent stacked damage, and recharge after combat', () => {
  const { g, r } = game();
  r.spawn = 100;
  r.offers = ['shield'];
  equip(r, 'shield');
  r.enemies.push(contact(1), contact(2));
  tick(g, stop, 0.02);
  expect(r.shield).toBe(12);
  r.enemies = [];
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
  r.enemies.push(contact(1));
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

function contact(id: number) {
  return {
    kind: 'hound' as const,
    id,
    x: 12,
    y: 0,
    hp: 8,
    max: 8,
    radius: 18,
    heading: 0,
    cool: 2,
    flash: 0,
  };
}
it('keeps even late waves organic and hatches a brood instead of firing bolts', () => {
  const { g, r } = game();
  r.time = 599.99;
  r.nextBoss = 600;
  r.reload = 40;
  tick(g, stop, 0.02);
  const mother = r.enemies[0];
  if (!mother) throw Error('No brood');
  expect(mother.kind).toBe('brood');
  mother.cool = 0.01;
  mother.x = 350;
  mother.y = 0;
  const before = r.enemies.length;
  tick(g, stop, 0.02);
  expect(r.enemies.length).toBe(before + 6);
  expect(r.shots).toHaveLength(0);
});
it('converts earlier ships and cancels hostile ammunition on restore', () => {
  const { g, r } = game();
  const old = {
    ...g,
    survival: { ...r, enemies: [{ ...contact(1), kind: 'lancer' }], shots: [{ enemy: true }] },
  };
  const loaded = restore(JSON.stringify(old));
  expect(loaded.survival?.enemies[0]?.kind).toBe('ray');
  expect(loaded.survival?.shots).toHaveLength(0);
});
it('spends kill and pod credits on the same upgrades and installs orders during flight', () => {
  const { g, r } = game();
  g.pod.iron = 10;
  expect(send(g)).toBe(true);
  const payout = g.quote;
  g.trip = 0.01;
  r.spawn = 100;
  r.enemies.push({ ...contact(1), x: 240, hp: 3 });
  for (let i = 0; i < 14; i++) tick(g, stop, 1 / 30);
  expect(g.credits).toBe(payout + 12);
  const cost = price(g.level, 'drone');
  g.credits += cost;
  expect(order(g, 'drone', -1, true)).toBe(true);
  expect(g.credits).toBe(payout + 12);
  for (let i = 0; i < 370; i++) tick(g, stop, 1 / 30);
  expect(g.level.drone).toBe(2);
  expect(buyModule(g, 'hull')).toBe(false);
  g.credits = combatPrice(r, 'hull');
  expect(buyModule(g, 'hull')).toBe(true);
  expect(g.credits).toBe(0);
  expect(r.hp).toBe(125);
  expect(restore(JSON.stringify(g)).survival?.levels.hull).toBe(1);
  expect(buyModule(newGame(), 'hull')).toBe(false);
});
