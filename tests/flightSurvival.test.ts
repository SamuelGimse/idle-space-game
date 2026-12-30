import {
  expect,
  it,
} from 'vitest';

import {
  available,
  facilities,
  price,
  survivalEquipment,
} from '../src/v2/equipment.ts';
import {
  addCargoBot,
  cargoBotPrice,
  fieldSite,
  launch,
  newGame,
  order,
  planned,
  restore,
  setDrill,
  survivalGame,
  targets,
  tick,
  watch,
} from '../src/v2/game.ts';
import {
  duration,
  manage,
  productionPath,
  quote,
  recipesFor,
  send,
  unit,
  unlockProduction,
} from '../src/v2/industry.ts';
import {
  baseBay,
  extensions,
  sectionOrigin,
} from '../src/v2/layout.ts';
import {
  buyFleet,
  saleMultiplier,
  supply,
} from '../src/v2/legacy.ts';
import {
  isOre,
  survivalOres,
} from '../src/v2/minerals.ts';
import {
  dockPoint,
  extract,
} from '../src/v2/mining.ts';
import {
  canTarget,
  filterOres,
  requirementText,
  unlocked,
  yieldHint,
} from '../src/v2/oreFilter.ts';
import {
  blocked,
  equip,
  isWeaponChoice,
  needed,
  newRun,
  wave,
} from '../src/v2/survival.ts';
import {
  bladeCount,
  buyWeapon,
  cadence,
  items,
  miningItems,
  newWeapons,
  weaponBuildPrice,
  weaponIds,
  weaponLimit,
  weaponMenu,
  weaponMounts,
  weaponStats,
  weaponUpgradePrice,
} from '../src/v2/survivalGear.ts';
import {
  toolPerformance,
} from '../src/v2/toolStats.ts';
const stop = { turn: 0, throttle: 0, brake: true };
function game() {
  const g = survivalGame();
  const r = newRun();
  r.seed = 4;
  g.survival = r;
  return { g, r };
}
it('keeps old flights peaceful while survival awards XP but no credits for kills', () => {
  const friendly = restore(JSON.stringify(newGame()));
  const { g, r } = game();
  for (let i = 0; i < 390; i++) {
    tick(friendly, stop, 1 / 30);
    tick(g, stop, 1 / 30);
  }
  expect(friendly.survival).toBeUndefined();
  expect(friendly.time).toBeGreaterThan(5);
  expect(r.kills).toBeGreaterThan(0);
  expect(g.credits).toBe(0);
  expect(r.xp).toBe(1);
  expect(r.serial).toBe(1);
  expect(r.enemies).toHaveLength(0);
  expect(g.mined).toBeGreaterThan(0);
});
it('starts with one weak cannon and auto-mining, then introduces pairs and stacking items', () => {
  const { g, r } = game();
  expect(Object.values(r.levels).every((n) => n === 0)).toBe(true);
  const firstHunterHp = new Set<number>();
  for (let i = 0; i < 30 * 65 && !r.offers.length; i++) {
    tick(g, stop, 1 / 30);
    expect(r.enemies.length).toBeLessThanOrEqual(1);
    expect(r.shots.length).toBeLessThanOrEqual(1);
    if (r.shots.length) expect(r.shots[0]?.damage).toBe(3);
    if (!r.kills && r.enemies[0]) firstHunterHp.add(r.enemies[0].hp);
    if (i === 0) expect(g.flights[0]?.kind).toBe('drone');
  }
  expect([...firstHunterHp]).toEqual([8, 5, 2]);
  expect(r.level).toBe(2);
  expect(r.time).toBeGreaterThan(40);
  expect(r.kills).toBe(4);
  expect(g.aim).not.toBeNull();
  expect(r.offers).toContain('rail');
  expect(r.offers).not.toContain('split');
  equip(r, 'rail');
  expect(r.weapons).toEqual(newWeapons());
  expect(buyWeapon(g, 'rockets')).toBe(false);
  r.time = 70;
  r.spawn = 0;
  tick(g, stop, 1 / 30);
  expect(r.enemies).toHaveLength(2);
  r.offers = ['rail'];
  equip(r, 'rail');
  expect(r.levels.rail).toBe(2);
  expect(r.weapons).toEqual(newWeapons());
});
it('mines automatically from launch, respects filters and accepts an optional priority', () => {
  for (const g of [newGame(), survivalGame()]) {
    tick(g, stop, 1 / 30);
    expect(g.flights[0]?.body.kind).toBe('iron');
    expect(g.priority).toBe('');
  }
  const { g } = game();
  filterOres(g, ['iron', 'copper'], 'off');
  tick(g, stop, 1 / 30);
  expect(g.flights).toHaveLength(0);
  filterOres(g, ['copper'], 'on');
  for (let i = 0; i < 10; i++) tick(g, stop, 1 / 30);
  expect(g.flights[0]?.body.kind).toBe('copper');
  const chosen = survivalGame();
  chosen.priority = '0,0/1';
  tick(chosen, stop, 1 / 30);
  expect(chosen.flights[0]?.body.id).toBe(chosen.priority);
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
  if (!run || !first || isWeaponChoice(first)) throw Error('Expected a first item');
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
  r.time = 419.99;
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
  expect(r.nextBoss).toBe(480);
});
it('mixes refits into the same deck on odd and even levels without a guaranteed slot', () => {
  for (const level of [2, 3, 4, 5]) {
    const { g, r } = game();
    const outcomes = new Set<boolean>();
    for (let seed = 0; seed < 150; seed++) {
      r.level = level - 1;
      r.seed = seed;
      r.offers = [];
      r.xp = needed(r);
      tick(g, stop, 0.01);
      expect(new Set(r.offers).size).toBe(3);
      expect(r.offers.filter(isWeaponChoice).every((id) => id === 'coil')).toBe(true);
      outcomes.add(r.offers.some(isWeaponChoice));
    }
    expect(outcomes).toEqual(new Set([false, true]));
  }
});
it('offers a free rank only for installed weapons and saves the choice until claimed', () => {
  const { g, r } = game();
  r.seed = 29;
  r.xp = needed(r);
  tick(g, stop, 0.02);
  expect(r.offers).toEqual(['rail', 'miningSpeed', 'coil']);
  const saved = restore(JSON.stringify(g));
  const run = saved.survival;
  if (!run) throw Error('Missing run');
  equip(run, 'rockets');
  expect(run.weapons.rockets).toBe(0);
  equip(run, 'coil');
  equip(run, 'coil');
  expect(run.weapons.coil).toBe(2);
  expect(run.offers).toHaveLength(0);
  expect(run.fittings).toEqual([]);
  expect(saved.credits).toBe(0);
  expect(saved.bays).toHaveLength(0);
  run.xp = needed(run);
  tick(saved, stop, 0.02);
  expect(run.offers).toContain('rail');
  equip(run, 'rail');
  run.weapons.coil = 10;
  saved.credits = 140;
  expect(buyWeapon(saved, 'rockets')).toBe(true);
  run.seed = 31;
  run.xp = needed(run);
  tick(saved, stop, 0.02);
  expect(run.offers.filter(isWeaponChoice)).toEqual(['rockets']);
  equip(run, 'rockets');
  expect(run.weapons.rockets).toBe(2);
  expect(saved.bays).toHaveLength(1);
  expect(saved.credits).toBe(0);
  run.weapons.rockets = 10;
  run.level = 5;
  run.xp = needed(run);
  tick(saved, stop, 0.02);
  expect(run.offers).toHaveLength(3);
  expect(run.offers.some(isWeaponChoice)).toBe(false);
});
it('eases contact damage for the first two waves only', () => {
  for (const [time, damage] of [
    [0, 6],
    [70, 8],
    [140, 10],
    [350, 12],
  ] as const) {
    const { g, r } = game();
    r.time = time;
    r.enemies.push(contact(1));
    tick(g, stop, 0.02);
    expect(r.hp).toBe(100 - damage);
  }
});
it('spaces out the second attacker only during the first paired wave', () => {
  function distances(time: number) {
    const { g, r } = game();
    r.time = time;
    r.spawn = 0;
    tick(g, stop, 0.01);
    return r.enemies.map((e) => Math.hypot(e.x - g.position.x, e.y - g.position.y));
  }
  const pair = distances(70);
  const trio = distances(140);
  expect(pair).toHaveLength(2);
  expect(trio).toHaveLength(3);
  expect(pair[0]).toBeCloseTo(trio[0] ?? 0, -1);
  expect((pair[1] ?? 0) - (trio[1] ?? 0)).toBeCloseTo(70, -1);
});
it('repairs hull after four quiet seconds, restarting the delay on a new hit', () => {
  const { g, r } = game();
  r.spawn = 100;
  r.enemies.push(contact(1));
  tick(g, stop, 0.02);
  r.enemies = [];
  for (let i = 0; i < 90; i++) tick(g, stop, 1 / 30);
  expect(r.hp).toBe(94);
  r.enemies.push(contact(2));
  tick(g, stop, 0.02);
  r.enemies = [];
  const loaded = restore(JSON.stringify(g));
  for (let i = 0; i < 120; i++) tick(loaded, stop, 1 / 30);
  expect(loaded.survival?.hp).toBeCloseTo(88);
  for (let i = 0; i < 60; i++) tick(loaded, stop, 1 / 30);
  expect(loaded.survival?.hp).toBeCloseTo(90);
});
it('stacks flask bonuses on the base repair, pauses on item choices and caps at upgraded hull', () => {
  const { g, r } = game();
  r.spawn = 100;
  r.levels.hull = 1;
  r.hp = 120;
  r.offers = ['canteen'];
  tick(g, stop, 0.03);
  expect(r.hp).toBe(120);
  equip(r, 'canteen');
  r.offers = ['canteen'];
  equip(r, 'canteen');
  for (let i = 0; i < 30; i++) tick(g, stop, 1 / 30);
  expect(r.hp).toBeCloseTo(123);
  for (let i = 0; i < 30; i++) tick(g, stop, 1 / 30);
  expect(r.hp).toBe(125);
});
it('shields absorb hits, prevent stacked damage, and recharge after combat', () => {
  const { g, r } = game();
  r.spawn = 100;
  r.offers = ['shield'];
  equip(r, 'shield');
  r.enemies.push(contact(1), contact(2));
  tick(g, stop, 0.02);
  expect(r.shield).toBe(14);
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
it('brings packs, bosses and brood reinforcements in from outside the camera', () => {
  const { g, r } = game();
  r.spawn = 0;
  r.time = 599.99;
  r.nextBoss = 600;
  const edge = () => 2450;
  tick(g, stop, 0.02, edge);
  expect(r.enemies).toHaveLength(10);
  const boss = r.enemies.find((e) => e.kind === 'brood');
  if (!boss) throw Error('Missing brood');
  const range = ({ x, y }: { x: number; y: number }) => Math.hypot(x, y);
  for (const e of r.enemies) expect(range(e)).toBeGreaterThan(2400);
  const first = r.enemies[1];
  if (!first) throw Error('Missing wave');
  const start = range(first);
  Object.assign(boss, { x: 300, y: 0, cool: 0 });
  tick(g, stop, 1 / 30, edge);
  expect(range(first)).toBeLessThan(start);
  expect(r.enemies).toHaveLength(16);
  for (const e of r.enemies.slice(10)) expect(range(e)).toBeGreaterThan(2400);
  for (let i = 0; i < 120; i++) tick(g, stop, 1 / 30, edge);
  expect(range(first)).toBeLessThan(2400);
});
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
it('spends pod credits on weapons and mining and installs orders during flight', () => {
  const { g, r } = game();
  g.pod.iron = 12;
  expect(send(g)).toBe(true);
  const payout = g.quote;
  g.trip = 0.01;
  r.spawn = 100;
  r.enemies.push({ ...contact(1), x: 240, hp: 3 });
  for (let i = 0; i < 14; i++) tick(g, stop, 1 / 30);
  expect(g.credits).toBe(payout);
  const cost = price(g.level, 'drone', false, true);
  g.credits += cost;
  expect(order(g, 'drone', -1, true)).toBe(true);
  expect(g.credits).toBe(payout);
  for (let i = 0; i < 370; i++) tick(g, stop, 1 / 30);
  expect(g.level.drone).toBe(2);
  const costRocket = weaponBuildPrice(r, 'rockets', g.bays);
  expect(buyWeapon(g, 'rockets')).toBe(true);
  expect(g.credits).toBe(payout - costRocket);
  expect(weaponUpgradePrice(r, 'rockets')).toBeGreaterThan(costRocket);
  expect(buyWeapon(g, 'rockets')).toBe(false);
  expect(restore(JSON.stringify(g)).survival?.weapons.rockets).toBe(1);
  expect(buyWeapon(newGame(), 'rockets')).toBe(false);
});
it('requires a second automatic ore sale for rockets and resets weapons on death', () => {
  const { g, r } = game();
  for (let i = 0; i < 30 * 85 && !g.sales; i++) {
    tick(g, stop, 1 / 30);
    if (r.offers.length) equip(r, 'rail');
    if (!g.sales) expect(g.credits).toBe(0);
  }
  expect(g.sales).toBe(1);
  expect(g.credits).toBe(108);
  expect(g.time).toBeGreaterThan(40);
  expect(g.time).toBeLessThan(45);
  expect(r.serial).toBeLessThanOrEqual(4);
  expect(r.hp).toBe(100);
  expect(r.flow.reduce((n, d) => n + d.sold, 0)).toBe(6);
  expect(weaponUpgradePrice(r, 'coil')).toBeLessThanOrEqual(g.credits);
  expect(buyWeapon(g, 'rockets')).toBe(false);
  for (let i = 0; i < 2100 && g.sales < 2; i++) {
    tick(g, stop, 1 / 30);
    if (r.offers.length) equip(r, r.offers[0] ?? 'rail');
  }
  expect(g.sales).toBe(2);
  expect(g.credits).toBe(228); // four Fe and two Cu on the second trip, plus two bonuses
  expect(buyWeapon(g, 'rockets')).toBe(true);
  expect(survivalGame(g).survival?.weapons).toEqual(newWeapons());
});
it.each(weaponIds)('fires %s independently and persists in-flight effects', (id) => {
  const { g, r } = game();
  g.credits = 500;
  r.spawn = 99;
  r.reload = id === 'coil' ? 0 : 10;
  expect(buyWeapon(g, id)).toBe(true);
  r.enemies.push({ ...contact(1), x: 175, y: 12, hp: 100, max: 100 });
  tick(g, stop, 1 / 30);
  expect(r.lastWeapon).toBe(id);
  expect(r.fired).toBeGreaterThan(0);
  const saved = restore(JSON.stringify(g));
  for (let i = 0; i < 28; i++) {
    tick(g, stop, 1 / 30);
    tick(saved, stop, 1 / 30);
  }
  expect(r.enemies[0]?.hp).toBeLessThan(100);
  expect(saved.survival).toEqual(r);
});
it.each([false, true])(
  'credits a gold vein once on return while keeping its ore, drill %s',
  (drill) => {
    const { g } = game();
    const rocks = targets(g, 14).filter((b) => isOre(b.kind));
    const seams = rocks.filter((b) => b.gold);
    expect(seams.length / rocks.length).toBeGreaterThan(0.03);
    expect(seams.length / rocks.length).toBeLessThan(0.13);
    expect(targets(newGame(), 14).some((b) => b.gold)).toBe(false);
    const gold = targets(g).find((b) => b.gold);
    if (!gold || !isOre(gold.kind)) throw Error('Expected nearby gold');
    g.position = { x: gold.x - 260, y: gold.y };
    g.priority = gold.id;
    g.remaining[gold.id] = 4;
    if (drill) setDrill(g, -1, true);
    for (let i = 0; i < 600 && !g.flights.some((f) => f.phase === 'home'); i++) extract(g, 1 / 30);
    const bot = g.flights[0];
    expect(bot?.body.gold).toBe(true);
    const count = bot?.cargo ?? 0;
    expect(count).toBeGreaterThan(0);
    if (drill) expect(count).toBe(4);
    expect(g.credits).toBe(0);
    const loaded = restore(JSON.stringify(g));
    for (let i = 0; i < 240 && !loaded.credits; i++) extract(loaded, 1 / 30);
    expect(loaded.stock[gold.kind]).toBe(count);
    expect(loaded.receipts[0]?.credits).toBe(count * 6);
    expect(loaded.credits).toBe(count * 6);
    expect(loaded.sales).toBe(0);
    expect(restore(JSON.stringify(loaded)).credits).toBe(count * 6);
  },
);
it('limits Survival to four ores without modifying the shared sector cache', () => {
  const { g } = game();
  const catalog = (flight: typeof g) =>
    targets(flight, 14)
      .map((b) => b.kind)
      .filter(isOre);
  const ores = catalog(g);
  expect(new Set(ores)).toEqual(new Set(survivalOres));
  const counts = survivalOres.map((id) => ores.filter((x) => x === id).length);
  expect(counts).toEqual([...counts].sort((a, b) => b - a));
  expect(new Set(catalog(newGame())).size).toBeGreaterThan(4);
});
it('reserves five production slots per type, independently of upgrades and queue state', () => {
  const { g, r } = game();
  g.level.solar = 14;
  g.credits = 1e8;
  r.spawn = 200;
  for (const id of ['smelter', 'press', 'assembly'] as const) {
    const first = g.slots.length;
    for (let i = 0; i < 5; i++) expect(order(g, id, g.slots.length)).toBe(true);
    const before = JSON.stringify(g);
    expect(order(g, id, g.slots.length)).toBe(false);
    expect(JSON.stringify(g)).toBe(before);
    expect(order(g, id, first)).toBe(true);
    expect(planned(g).level[id]).toBe(2);
  }
  const saved = restore(JSON.stringify(g));
  for (let i = 0; i < 3000; i++) tick(saved, stop, 1 / 30);
  for (const id of ['smelter', 'press', 'assembly'] as const) {
    expect(saved.slots.filter((s) => s === id)).toHaveLength(5);
    expect(saved.level[id]).toBe(2);
    expect(order(saved, id, saved.slots.length)).toBe(false);
  }
});
it('allows repeated upgrades past tier 25 and charges more', () => {
  const { g } = game();
  g.credits = 1e12;
  expect(order(g, 'smelter', 0)).toBe(true);
  expect(order(g, 'smelter', 1)).toBe(false); // The starter panel only supplies 4 kW.
  expect(order(g, 'smelter', 0)).toBe(true);
  expect(order(g, 'winder', 1)).toBe(false);
  const late = survivalGame();
  late.slots[0] = 'smelter';
  late.level.smelter = 25;
  late.credits = 1e12;
  const cost = price(late.level, 'smelter', false, true);
  expect(order(late, 'smelter', 0)).toBe(true);
  expect(late.credits).toBe(1e12 - cost);
  for (let i = 0; i < 375; i++) tick(late, stop, 1 / 30);
  expect(late.level.smelter).toBe(26);
  expect(restore(JSON.stringify(late)).level.smelter).toBe(26);
  expect(price({ ...late.level, smelter: 26 }, 'smelter', false, true)).toBeGreaterThan(cost * 1.7);
});
it.each(survivalOres)('automatically refines %s through all three machines to a sale', (id) => {
  const { g } = game();
  expect(recipesFor(g)).toHaveLength(12);
  const path = productionPath(id, g);
  expect(path.map((r) => r.id)).toEqual(['smelter', 'press', 'assembly']);
  let value = unit(g, id);
  for (const step of path) {
    expect(unit(g, step.output)).toBeGreaterThan(value);
    value = unit(g, step.output);
    g.slots.push(step.id);
    g.level[step.id] = 1;
    unlockProduction(g, step.id);
  }
  g.stock[id] = 6;
  for (let i = 0; i < 4500 && !g.sales; i++) manage(g, 1 / 30);
  expect(g.processed).toBe(18);
  expect(g.sales).toBe(1);
  expect(g.credits).toBe(6 * value + 36);
});

it('only deploys mining or drill bots, even when an old save had a mining cannon', () => {
  const { g, r } = game();
  g.credits = 100000;
  r.level = 2;
  r.spawn = 60;
  expect(order(g, 'beam', 0)).toBe(false);
  expect(order(g, 'pellet', 0)).toBe(false);
  expect(launch(g, fieldSite(g))).toBe(false);
  g.level.smelter = 1;
  expect(buyFleet(g, 'drones')).toBe(false);
  g.fleet.drones = 3;
  supply(g, 40);
  expect(g.stock.iron).toBe(0);
  g.mounts[0] = 'beam';
  g.level.beam = 3;
  const restored = restore(JSON.stringify(g));
  expect(restored.mounts[0]).toBe('drone');
  expect(restored.survival?.drillers).toEqual([0]);
  expect(restored.level.drone).toBe(3);
  tick(restored, stop, 1 / 30);
  expect(restored.flights.every((f) => f.kind === 'drone')).toBe(true);
});
it('drills more slowly, stays anchored through a save and returns the whole deposit across sectors', () => {
  const { g, r } = game();
  r.spawn = 90;
  setDrill(g, -1, true);
  expect(toolPerformance(g, 'drone', g.level, true).interval).toBeCloseTo(
    toolPerformance(g, 'drone').interval * 1.45,
  );
  for (let i = 0; i < 30 * 8; i++) tick(g, stop, 1 / 30);
  const f = g.flights[0];
  expect(f?.phase).toBe('work');
  expect(f?.cargo).toBe(9);
  expect(g.stock.iron).toBe(0);
  const loaded = restore(JSON.stringify(g));
  setDrill(loaded, -1, false);
  loaded.position.x = 2800;
  for (let i = 0; i < 30 * 7; i++) tick(loaded, stop, 1 / 30);
  expect(loaded.remaining['0,0/0']).toBe(0);
  expect(loaded.flights[0]?.phase).toBe('home');
  expect(loaded.flights[0]?.cargo).toBe(18);
  expect(loaded.stock.iron).toBe(0);
  for (let i = 0; i < 30 * 10 && !loaded.receipts.length; i++) tick(loaded, stop, 1 / 30);
  expect(loaded.receipts[0]?.count).toBe(18);
  expect(loaded.fragments).toHaveLength(0);
  expect(loaded.survival?.drillers).toEqual([]);
});

it('keeps the old run, in-flight sales and pending item choices through migration', () => {
  const { g, r } = game();
  r.offers = ['rail', 'shield', 'drive'];
  r.kills = 15;
  g.pod.iron = 5;
  g.trip = 5;
  g.quote = 10;
  const raw = JSON.stringify(g, (k, v) =>
    ['weapons', 'shells', 'timers', 'drillers', 'surge', 'strikes', 'fired', 'dispatchAt'].includes(
      k,
    )
      ? undefined
      : v);
  const restored = restore(raw);
  expect(restored.survival?.weapons).toEqual(newWeapons());
  expect(restored.survival?.offers).toEqual(r.offers);
  expect(restored.survival?.kills).toBe(15);
  expect(restored.dispatchAt).toBe(6);
  expect(manage(restored, 5)).toBe(10);
});

it.each([
  [1, 5],
  [4, 10],
  [9, 15],
] as const)('staggers independent trips for Mk %i and reaches %i active bots', (level, count) => {
  const { g, r } = game();
  g.level.drone = level;
  r.level = 2;
  g.remaining['0,0/0'] = 500;
  g.priority = '0,0/0';
  g.mounts.fill('drone', 0, 4);
  const step = (state: typeof g) => {
    state.time += 1 / 30;
    extract(state, 1 / 30);
  };
  for (let i = 0; i < 110 && g.flights.length < count; i++) {
    const last = g.flights.length;
    step(g);
    expect(g.flights.length).toBeLessThanOrEqual(last + 1);
  }
  expect(g.flights).toHaveLength(count);
  expect(new Set(g.flights.map((f) => f.slot + '/' + f.lane)).size).toBe(count);
  const saved = restore(JSON.stringify(g));
  for (let i = 0; i < 175; i++) {
    step(g);
    step(saved);
    expect(g.flights.length).toBeLessThanOrEqual(count);
  }
  expect(saved.flights).toEqual(g.flights);
  expect(saved.stock.iron).toBeGreaterThan(0);
  expect(saved.stock).toEqual(g.stock);
});
it('reserves four new towers including both bot types and blocks the sixth even before installation', () => {
  const { g, r } = game();
  g.credits = 5000;
  g.level.solar = 1;
  g.solarSides.push(-1);
  r.spawn = 90;
  for (let i = 0; i < 4; i++)
    expect(order(g, 'drone', i, false, baseBay(4 - i), i % 2 === 0)).toBe(true);
  const paid = g.credits;
  expect(order(g, 'drone', 4, false, baseBay(0))).toBe(false);
  expect(g.credits).toBe(paid);
  expect(g.bays.map((b) => b.root)).toEqual([4, 3, 2, 1]);
  const saved = restore(JSON.stringify(g));
  for (let i = 0; i < 380; i++) tick(saved, stop, 1 / 30);
  expect(saved.survival?.drillers).toEqual([0, 2]);
  expect(saved.mounts.filter(Boolean)).toHaveLength(4);
  expect(dockPoint(saved, 2)).toEqual(sectionOrigin(saved, 2));
  expect(order(saved, 'drone', -1, true)).toBe(true);
  expect(saved.bays).toHaveLength(4);
});
it('anchors weapons and machines at selected hull sites and leaves them there on upgrades', () => {
  const { g } = game();
  g.credits = 9999;
  g.level.solar = 1;
  g.solarSides.push(-1);
  expect(order(g, 'smelter', 0, false, baseBay(3))).toBe(true);
  expect(buyWeapon(g, 'lance', baseBay(3))).toBe(false);
  const above = extensions(g.bays).find((o) => o.mode === 'Stack')?.site;
  if (!above) throw Error('Missing stack site');
  expect(buyWeapon(g, 'lance', above)).toBe(false);
  const side = extensions(g.bays, true).find((o) => o.parent === 0)?.site;
  if (!side) throw Error('Missing side site');
  expect(buyWeapon(g, 'lance', side)).toBe(true);
  expect(buyWeapon(g, 'lance')).toBe(true);
  expect(order(g, 'smelter', 0)).toBe(true);
  const priceBefore = g.credits;
  expect(order(g, 'press', 2, false, above)).toBe(false);
  expect(g.credits).toBe(priceBefore);
  expect(order(g, 'press', 2, false, baseBay(5))).toBe(false);
  expect(order(g, 'room', 2, false, baseBay(5))).toBe(false);
  expect(order(g, 'drone', 0, false, { ...baseBay(3), deck: -1 })).toBe(false);
  expect(g.credits).toBe(priceBefore);
  expect(order(g, 'press', 2, false, baseBay(1))).toBe(true);
  expect(g.bays.map((b) => [b.root, b.row, b.deck])).toEqual([
    [3, 0, 0],
    [3, 1, 0],
    [1, 0, 0],
  ]);
  expect(g.bays[1]?.weapon).toBe('lance');
  const saved = restore(JSON.stringify(g));
  expect(saved.bays).toEqual(g.bays);
  for (let i = 0; i < 765; i++) tick(saved, stop, 1 / 30);
  expect(saved.slots).toEqual(['smelter', null, 'press']);
  expect(saved.level.smelter).toBe(2);
});
it('offers mining at the first level and every third level, with actual speed, range and force bonuses', () => {
  const { g, r } = game();
  r.spawn = 90;
  const initial = toolPerformance(g, 'drone');
  for (let level = 2; level <= 11; level++) {
    r.xp = needed(r);
    tick(g, stop, 1 / 30);
    expect(r.offers).toHaveLength(3);
    const offered = r.offers.filter((k) => !isWeaponChoice(k) && miningItems.includes(k));
    expect(offered.length).toBeLessThanOrEqual(1);
    if (level % 3 === 2) expect(offered).toHaveLength(1);
    if (level === 2) expect(offered).toEqual(['miningSpeed']);
    equip(r, level === 2 ? 'miningSpeed' : (r.offers[0] ?? 'rail'));
  }
  expect(toolPerformance(g, 'drone').interval).toBeLessThan(initial.interval);
  expect(toolPerformance(g, 'drone').period).toBeLessThan(initial.period);
  r.levels.botReach = 1;
  r.levels.botForce = 2;
  expect(toolPerformance(g, 'drone', g.level, true).reach).toBe(520);
  expect(toolPerformance(g, 'drone').count).toBe(initial.count + 2);
});
it('removes facility and trade route purchases only in Survival and refunds legacy routes once', () => {
  const { g } = game();
  g.credits = 5000;
  g.level.smelter = 1;
  for (const id of facilities) {
    expect(survivalEquipment(id)).toBe(false);
    expect(order(g, id, 0)).toBe(false);
  }
  expect(buyFleet(g, 'routes')).toBe(false);
  g.fleet.routes = 1;
  g.level.garden = 1;
  g.slots = ['garden'];
  g.bays = [baseBay(0)];
  expect(saleMultiplier(g)).toBe(1);
  const restored = restore(JSON.stringify(g));
  expect(restored.fleet.routes).toBe(0);
  expect(restored.level.garden).toBe(0);
  expect(restored.credits).toBe(6200 + price(restored.level, 'garden', false, true));
  expect(restore(JSON.stringify(restored)).credits).toBe(restored.credits);
  const friendly = newGame();
  friendly.credits = 5000;
  friendly.level.reactor = 2;
  friendly.level.smelter = 1;
  expect(buyFleet(friendly, 'routes')).toBe(true);
  expect(saleMultiplier(friendly)).toBeGreaterThan(1);
  expect(order(friendly, 'garden', 0)).toBe(true);
});

it('raises combat XP quadratically after the opening and carries surplus through a saved level choice', () => {
  const { g, r } = game();
  expect([1, 2, 3, 5, 10, 20].map((level) => needed({ ...r, level }))).toEqual([
    4,
    8,
    14,
    32,
    112,
    422,
  ]);
  r.spawn = 99;
  r.level = 10;
  r.xp = 110;
  tick(g, stop, 1 / 30);
  expect(r.offers).toHaveLength(0);
  r.scrap.push({ x: 0, y: 0, age: 0, value: 12 });
  tick(g, stop, 1 / 30);
  const saved = restore(JSON.stringify(g)).survival;
  if (!saved || !saved.offers[0]) throw Error('Missing level choice');
  expect(saved.level).toBe(11);
  expect(saved.xp).toBe(10);
  equip(saved, saved.offers[0]);
  expect(saved.offers).toHaveLength(0);
  expect(needed(saved)).toBe(134);
});

it('keeps a drill bot in its moving hatch during launch and lowers it before unloading', () => {
  const { g, r } = game();
  r.level = 2;
  r.spawn = 90;
  setDrill(g, -1, true);
  extract(g, 1 / 30);
  g.position.x += 25;
  g.angle = 0.2;
  extract(g, 0.2);
  expect(g.flights[0]?.launching).toBeCloseTo(0.2);
  expect(g.flights[0]).toMatchObject(dockPoint(g, -1));
  const saved = restore(JSON.stringify(g));
  for (let i = 0; i < 600 && saved.flights[0]?.landing === undefined; i++) extract(saved, 1 / 30);
  expect(saved.flights[0]?.landing).toBeGreaterThan(0);
  expect(saved.stock.iron).toBe(0);
  for (let i = 0; i < 9; i++) extract(saved, 1 / 30);
  expect(saved.stock.iron).toBe(18);
});

it('charges for extra firepower without inflating prices of installed weapons', () => {
  const { g, r } = game();
  g.credits = 9999;
  const mk2 = weaponUpgradePrice(r, 'coil'),
    lance = weaponBuildPrice(r, 'lance', g.bays);
  expect(mk2).toBe(70);
  expect(buyWeapon(g, 'rockets')).toBe(true);
  expect(weaponUpgradePrice(r, 'coil')).toBe(mk2);
  const second = weaponBuildPrice(r, 'lance', g.bays);
  expect(second).toBeGreaterThan(lance);
  expect(buyWeapon(g, 'rockets')).toBe(true);
  expect(weaponBuildPrice(r, 'lance', g.bays)).toBe(second);
  expect(weaponUpgradePrice(r, 'rockets')).toBeGreaterThan(140);
  expect(weaponBuildPrice(restore(JSON.stringify(g)).survival ?? newRun(), 'lance', g.bays)).toBe(
    second,
  );
});
it('counts queued towers in the price and rejects unaffordable purchases before placement', () => {
  const { g } = game();
  g.credits = 659;
  expect(order(g, 'drone', 0)).toBe(true);
  expect(g.credits).toBe(419);
  expect(order(g, 'drone', 1)).toBe(false);
  expect(g.bays).toHaveLength(1);
  g.credits++;
  expect(order(g, 'drone', 1)).toBe(true);
  expect(g.credits).toBe(0);
  expect(price(g.level, 'solar', false, true)).toBe(60);
  expect(available(g.level, g.slots, 'engine', 72, false, g.mounts, true)).toBe(
    'Need 33 more credits',
  );
  const ranks = Array.from({ length: 30 }, (_, i) =>
    price({ ...g.level, drone: i + 1 }, 'drone', false, true));
  expect(new Set(ranks).size).toBe(30);
  expect(ranks).toEqual([...ranks].sort((x, y) => x - y));
});
it('rewards ore rarity, with distinct bot tiers and a locked quote for a pod in transit', () => {
  const { g } = game();
  expect(survivalOres.map((id) => unit(g, id))).toEqual([12, 18, 30, 45]);
  expect(unit(g, 'ironBar')).toBe(24);
  expect(unit(g, 'ironPlate')).toBe(42);
  expect(unit(g, 'armor')).toBe(78);
  g.level.drone = 2;
  expect(unlocked(g, 'titanium')).toBe(true);
  expect(unlocked(g, 'gibbsite')).toBe(false);
  expect(requirementText('gibbsite', true)).toContain('3');
  expect(yieldHint('drone', 2, true)).toContain('Al');
  expect(canTarget(g, 'drone', 3, 'gibbsite')).toBe(true);
  expect(unit(newGame(), 'iron')).toBe(2);
  g.pod.iron = 6;
  send(g);
  g.quote = 96;
  const loaded = restore(JSON.stringify(g));
  manage(loaded, loaded.trip);
  expect(loaded.credits).toBe(96);
});

it('uses solar power alone and retires old ship refits without stranding the production line', () => {
  const { g } = game();
  g.credits = 2000;
  for (const id of ['pip', 'bridge', 'quarters', 'reactor'] as const) {
    expect(survivalEquipment(id)).toBe(false);
    expect(order(g, id, 0)).toBe(false);
  }
  g.level.reactor = 1;
  g.level.pip = 1;
  g.level.smelter = 1;
  g.slots = ['smelter'];
  g.bays = [baseBay(0)];
  expect(order(g, 'press', 1)).toBe(true);
  g.queue.push({ id: 'bridge', bay: 0, left: 12 });
  const loaded = restore(JSON.stringify(g));
  expect(loaded.level.reactor + loaded.level.pip).toBe(0);
  expect(loaded.level.solar).toBe(1);
  expect(loaded.solarSides).toHaveLength(2);
  expect(loaded.credits).toBe(g.credits + 8 + 17 + 20);
  expect(loaded.queue).toHaveLength(0);
  const saved = restore(JSON.stringify(loaded));
  expect(saved.credits).toBe(loaded.credits);
  for (let i = 0; i < 370; i++) tick(saved, stop, 1 / 30);
  expect(saved.level.press).toBe(1);
});

it('keeps five open edges for repeated side builds in Survival and all hull modes in Friendly', () => {
  const { g } = game();
  g.credits = 99999;
  for (let row = 0; row < 5; row++) {
    const sites = extensions(g.bays, true);
    expect(sites).toHaveLength(5);
    expect(sites.every((o) => o.site.deck === 0 && o.site.root < 5)).toBe(true);
    expect(order(g, 'room', row, false, sites[2]?.site)).toBe(true);
    expect(g.bays[row]?.row).toBe(row);
  }
  const restored = restore(JSON.stringify(g));
  expect(restored.bays).toEqual(g.bays);
  expect(extensions(newGame().bays).map((o) => o.mode)).toEqual(
    expect.arrayContaining(['Stack', 'Below', 'Lengthen']),
  );
});

it('holds both crew at their controls and suppresses research for the entire run', () => {
  const { g, r } = game();
  r.spawn = 120;
  for (const t of [0, 14, 221, 479, 700, 1190, 1417, 2000]) {
    g.time = t;
    expect(watch(g, false)).toMatchObject({ place: 'helm', sit: 1, act: 'pilot', pace: 0 });
    expect(watch(g, true)).toMatchObject({ place: 'booster', sit: 1, act: 'pilot', pace: 0 });
  }
  for (let i = 0; i < 300; i++) tick(g, stop, 1 / 30);
  expect(g.moments).toEqual([]);
  expect(g.career.xp).toBe(0);
  expect(g.research).toBe(0);
  expect(Object.values(g.career.points).every((v) => v === 0)).toBe(true);
});
it('hires independent cargo bots without consuming mining towers or resurrecting the workshop', () => {
  const { g } = game();
  g.credits = cargoBotPrice(g);
  expect(addCargoBot(g)).toBe(true);
  expect(addCargoBot(g)).toBe(false);
  expect(g.credits).toBe(0);
  expect(g.mounts.filter(Boolean)).toHaveLength(0);
  expect(g.level.workshop).toBe(0);
  g.stock.iron = 6;
  manage(g, 0.01);
  expect(g.bots.filter(Boolean)).toHaveLength(2);
  expect(restore(JSON.stringify(g)).bots).toHaveLength(2);
  expect(addCargoBot(newGame())).toBe(false);
});
it('pays a capped starter bonus for just the first three Survival deliveries', () => {
  const { g } = game();
  expect(quote(g)).toBe(0);
  for (const [load, payout] of [
    [1, 18],
    [6, 108],
    [12, 180],
    [6, 72],
  ] as const) {
    g.pod.iron = load;
    expect(quote(g)).toBe(payout);
    expect(send(g)).toBe(true);
    const before = g.credits;
    manage(g, g.trip);
    expect(g.credits - before).toBe(payout);
  }
  expect(restore(JSON.stringify(g)).sales).toBe(4);
  const friendly = newGame();
  friendly.pod.iron = 6;
  expect(quote(friendly)).toBe(12);
});
it('starts Survival trips at 30 seconds and preserves the timing of older flights', () => {
  const { g } = game();
  expect(duration(newGame())).toBe(40);
  expect(duration(g)).toBe(30);
  expect(duration(g, { ...g.level, pod: 4 })).toBe(24);
  expect(duration(g, { ...g.level, pod: 120 })).toBe(20);
  g.pod.iron = 6;
  send(g);
  expect(g.trip).toBe(30);
  const saved = restore(JSON.stringify({ ...g, travelTime: 60, trip: 47 }));
  expect(saved.travelTime).toBe(60);
  expect(saved.trip).toBe(47);
  expect(duration(saved)).toBe(30);
});
it('keeps one fitting per stacked item, including earlier saves, and locks in pod terms', () => {
  const { g, r } = game();
  expect(Object.keys(items)).toHaveLength(76);
  expect(duration(g)).toBe(30);
  expect(cadence(r, 'coil')).toBe(1.5);
  g.pod.iron = 6;
  send(g);
  for (const id of ['spring', 'spring', 'powder', 'shades', 'stamp', 'polish'] as const) {
    r.offers = [id];
    equip(r, id);
  }
  expect(cadence(r, 'coil')).toBeCloseTo(1.5 / 1.1);
  r.rush = 1;
  expect(cadence(r, 'coil')).toBeCloseTo(1.5 / 1.25);
  expect(r.fittings).toEqual(['spring', 'powder', 'shades', 'stamp', 'polish']);
  expect(duration(g)).toBeCloseTo(30 / 1.1);
  expect(g.travelTime).toBe(30);
  expect(quote(g)).toBe(108);
  const restored = restore(JSON.stringify(g));
  expect(restored.survival?.fittings).toEqual(r.fittings);
  const old = restore(
    JSON.stringify(g, (k, v) => (k === 'fittings' || k === 'flow' ? undefined : v)),
  );
  expect(old.survival?.fittings).toHaveLength(5);
  expect(old.survival?.levels.spring).toBe(2);
  expect(old.survival?.flow).toEqual([]);
});
it('drops old mining and sales samples only when 60 seconds of play have passed', () => {
  const { g, r } = game();
  r.spawn = 100;
  r.flow.push({ time: 0, mined: 3, sold: 0 }, { time: 1, mined: 0, sold: 6 });
  r.time = 59.98;
  tick(g, stop, 0.03);
  expect(r.flow).toEqual([{ time: 1, mined: 0, sold: 6 }]);
  expect(restore(JSON.stringify(g)).survival?.flow).toEqual(r.flow);
});

it('counts the starter and every copy, keeps upgrades available and preserves legacy loadouts', () => {
  const { g, r } = game();
  g.credits = 20000;
  expect(weaponLimit).toBe(5);
  expect(weaponMenu(r, false)).toEqual(['coil']);
  expect(weaponMenu(r, true)).toEqual(weaponIds);
  expect(buyWeapon(g, 'rockets')).toBe(true);
  const cost = weaponBuildPrice(r, 'rockets', g.bays);
  const credits = g.credits;
  expect(buyWeapon(g, 'rockets', baseBay(1))).toBe(true);
  expect(g.credits).toBe(credits - cost);
  expect(weaponBuildPrice(r, 'lance', g.bays)).toBeGreaterThan(
    weaponBuildPrice(r, 'lance', g.bays.slice(0, 1)),
  );
  expect(r.weapons.rockets).toBe(1);
  expect(buyWeapon(g, 'coil', baseBay(2))).toBe(true);
  expect(buyWeapon(g, 'tesla')).toBe(true);
  expect(weaponMounts(r, g.bays)).toHaveLength(5);
  expect(weaponMenu(r, false)).toEqual(['coil', 'rockets', 'tesla']);
  expect(weaponMenu(r, true)).toEqual(weaponIds);
  const before = JSON.stringify(g);
  expect(buyWeapon(g, 'lance', baseBay(4))).toBe(false);
  expect(buyWeapon(g, 'rockets', baseBay(4))).toBe(false);
  expect(JSON.stringify(g)).toBe(before);
  expect(buyWeapon(g, 'rockets')).toBe(true);
  expect(r.weapons.rockets).toBe(2);
  expect(g.bays).toHaveLength(4);
  r.weapons.lance = 3;
  const old = restore(JSON.stringify(g));
  expect(weaponMounts(old.survival ?? newRun(), old.bays)).toHaveLength(6);
  expect(buyWeapon(old, 'mortar')).toBe(false);
  expect(buyWeapon(old, 'lance')).toBe(true);
  expect(old.survival?.weapons.lance).toBe(4);
});

it('keeps an old weapon without a bay when installing a second copy', () => {
  const { g, r } = game();
  r.weapons.saw = 2;
  g.credits = 5000;
  const loaded = restore(JSON.stringify(g));
  expect(buyWeapon(loaded, 'saw', baseBay(0))).toBe(true);
  const saved = restore(JSON.stringify(loaded));
  const run = saved.survival ?? newRun();
  expect(weaponMounts(run, saved.bays)).toHaveLength(3);
  expect(bladeCount(run, saved.bays)).toBe(6);
});

it.each(weaponIds)('mounts two %s weapons with shared rank and independent fire', (id) => {
  const { g, r } = game();
  g.credits = 99999;
  r.spawn = 200;
  r.reload = id === 'coil' ? 0 : 30;
  if (id !== 'coil') expect(buyWeapon(g, id, baseBay(0))).toBe(true);
  r.weapons[id] = 10;
  expect(buyWeapon(g, id, baseBay(1))).toBe(true);
  expect(r.weapons[id]).toBe(10);
  r.enemies.push({ ...contact(1), x: 175, hp: 9999, max: 9999 });
  const saved = restore(JSON.stringify(g));
  const run = saved.survival ?? newRun();
  expect(weaponMounts(run, saved.bays).filter((m) => m.id === id)).toHaveLength(2);
  tick(saved, stop, 1 / 30);
  if (id === 'saw') {
    expect(bladeCount(run, saved.bays)).toBe(16);
    expect(run.fired).toBeGreaterThan(0);
  } else {
    expect(run.fired).toBe(2);
    const bay = saved.bays.length - 1;
    expect(run.timers[bay]).toBeGreaterThan(0);
    if (id === 'coil') expect(run.shots[0]?.y).not.toBe(run.shots[1]?.y);
    const resumed = restore(JSON.stringify(saved));
    tick(resumed, stop, 1 / 30);
    expect(resumed.survival?.fired).toBe(2);
  }
});

it('previews ranked weapon changes without spending credits or mutating the run', () => {
  const { r } = game();
  const snapshot = JSON.stringify(r);
  expect(weaponStats(r, 'coil', 1)).toMatchObject({ Damage: 3, Interval: '1.50 s' });
  expect(weaponStats(r, 'coil', 2)).toMatchObject({ Damage: 6, Interval: '1.38 s' });
  expect(JSON.stringify(r)).toBe(snapshot);
  r.levels.tube = 1;
  r.levels.flare = 1;
  expect(weaponStats(r, 'rockets', 2)).toMatchObject({ Rockets: 4, Damage: 15 });
  for (const id of weaponIds)
    expect(Number(weaponStats(r, id, 2).Damage)).toBeGreaterThan(
      Number(weaponStats(r, id, 1).Damage),
    );
});
