import {
  expect,
  it,
} from 'vitest';

import {
  newGame,
  order,
  restore,
  targets,
  tick,
} from '../src/v2/game.ts';
import {
  amount,
  discover,
  goods,
  items,
  knownProducts,
  manage,
  productionPath,
  quote,
  recipes,
  send,
  unit,
  unlockProduction,
} from '../src/v2/industry.ts';
import {
  alloys,
  bar,
  isOre,
  metals,
  mineralAt,
  mineralById,
  minerals,
  miningDamage,
  stages,
} from '../src/v2/minerals.ts';
import {
  extract,
} from '../src/v2/mining.ts';
import {
  sector,
} from '../src/v2/space.ts';

it('assigns all 75 minerals to reachable probability intervals and gives pricier rocks more resistance and lower odds', () => {
  expect(minerals).toHaveLength(75);
  expect(metals).toHaveLength(25);
  expect(new Set(items).size).toBe(items.length);
  expect(new Set(minerals.map((m) => m.name)).size).toBe(75);
  let fraction = 0;
  for (const m of minerals) {
    expect(mineralAt(fraction + m.frequency / 2)).toBe(m.id);
    fraction += m.frequency;
    expect(goods[m.id].value).toBe(m.value);
    expect(m.formula).toContain(m.symbol);
    const paths = recipes.filter((r) => r.input.includes(m.id));
    expect(paths).toEqual([{ id: 'smelter', input: [m.id], min: m.tier, output: bar(m.metal) }]);
    expect(goods[bar(m.metal)].value).toBeGreaterThan(m.value);
    for (const cheaper of minerals.filter((o) => o.value < m.value)) {
      expect(m.frequency).toBeLessThan(cheaper.frequency);
      expect(m.effort).toBeGreaterThan(cheaper.effort);
    }
  }
  expect(fraction).toBeCloseTo(1, 10);
  const kinds = new Set();
  for (let x = -65; x <= 65; x++)
    for (let y = -65; y <= 65; y++)
      for (const b of sector(x, y)) if (isOre(b.kind)) kinds.add(b.kind);
  expect(kinds.size).toBe(75);
});
it('lets multiple cannons share saved work on the same rare rock, with no free cargo or XP on partial hits', () => {
  const rock = sector(9, -1).find((b) => b.kind === 'sperrylite');
  if (!rock) throw Error('Missing platinum seam');
  const g = newGame();
  g.position = { x: rock.x, y: rock.y };
  g.priority = rock.id;
  g.mounts[0] = 'rift';
  g.mounts[1] = 'rift';
  g.cooldown = 100;
  g.level.rift = 26;
  for (const b of targets(g)) if (b.id !== rock.id) g.remaining[b.id] = 0;
  const damage = miningDamage('sperrylite', 7, 25);
  extract(g, 0.01);
  expect(g.hits.map((h) => h.slot)).toEqual([0, 1]);
  expect(g.work[rock.id]).toBe(2 * damage);
  expect(g.fragments).toEqual([]);
  expect(g.mined).toBe(0);
  expect(g.career.xp).toBe(0);
  const s = restore(JSON.stringify(g));
  s.timers.fill(100);
  const hp = mineralById.sperrylite.effort;
  const hits = Math.ceil(hp / damage);
  expect(hp).toBeGreaterThan(30000);
  expect(miningDamage('sperrylite', 3, 0)).toBe(300);
  expect(miningDamage('sperrylite', 3, 30)).toBeGreaterThan(5000);
  for (let i = 2; i < hits - 1; i++) {
    s.timers[1] = 0;
    extract(s, 0.01);
  }
  expect(s.work[rock.id]).toBe((hits - 1) * damage);
  expect(s.mined).toBe(0);
  s.timers[1] = 0;
  extract(s, 0.2);
  expect(s.work[rock.id] ?? 0).toBe(hits * damage - hp);
  expect(s.mined).toBe(1);
  expect(s.stock.sperrylite).toBe(1);
  expect(s.receipts[0]?.item).toBe('sperrylite');
  expect(s.sell).toContain('sperrylite');
  expect(s.discovered).toEqual(['sperrylite']);
});
it('keeps the original kind of a half-mined rock in an older save without changing its quoted sale', () => {
  const g = newGame();
  const old = sector(9, -1).find((b) => b.kind === 'sperrylite');
  if (!old) throw Error('Missing rock');
  g.position = { x: old.x, y: old.y };
  g.remaining[old.id] = 7;
  g.pod.iron = 4;
  send(g);
  const s = restore(
    JSON.stringify(g, (key, v) =>
      ['work', 'oldVeins', 'discovered', 'sperrylite', 'platinumBar'].includes(key) ? undefined : v),
  );
  expect(targets(s).find((b) => b.id === old.id)?.kind).toBe('copper');
  expect(s.stock.platinumBar).toBe(0);
  expect(s.pod.sperrylite).toBe(0);
  expect(quote(s)).toBe(8);
  expect(sector(9, -1).find((b) => b.id === old.id)?.kind).toBe('sperrylite');
});
it('unlocks all mineral variants at a tier and routes material to the new alloy only after the upgrade', () => {
  const g = newGame();
  g.cooldown = 1e6;
  g.credits = 1e6;
  g.level.reactor = 8;
  g.trip = 200;
  for (const id of ['gibbsite', 'diaspore', 'boehmite', 'sphalerite'] as const) discover(g, id);
  for (let i = 0; i < 5; i++) expect(order(g, 'smelter', 0)).toBe(true);
  const run = (seconds: number) => {
    for (let i = 0; i < seconds * 10; i++) tick(g, { turn: 0, brake: true, throttle: 0 }, 0.1);
  };
  run(62);
  expect(g.sell).toEqual(expect.arrayContaining(['aluminiumBar', 'zincBar']));
  expect(g.discovered.some((id) => g.sell.includes(id))).toBe(false);
  expect(order(g, 'press', 1)).toBe(true);
  expect(order(g, 'press', 1)).toBe(true);
  run(26);
  expect(g.sell).toContain('aluminiumAlloy');
  expect(g.sell).not.toContain('zincBar');
  expect(g.sell).not.toContain('aluminiumBar');
});
it('refines every specialty mineral and transports and sells all eleven alloys without duplicating inputs', () => {
  for (const [left, right] of alloys) {
    const g = newGame();
    g.slots = ['smelter', 'press'];
    g.level.smelter = 25;
    g.level.press = 12;
    g.bots = [null, null, null];
    g.research = 150;
    for (const m of minerals.filter((m) => m.metal === left || m.metal === right)) {
      discover(g, m.id);
      g.stock[m.id] = 1;
      expect(unit(g, m.id)).toBe(m.value);
    }
    const output = `${left}Alloy` as const;
    expect(g.sell).toContain(output);
    for (let i = 0; i < 1800; i++) manage(g, 0.1);
    expect(g.pod[output], output).toBe(3);
    expect(amount(g.stock)).toBe(0);
    expect(g.processed).toBe(9);
    expect(goods[output].value).toBeGreaterThan(goods[bar(left)].value + goods[bar(right)].value);
    expect(send(g)).toBe(true);
    const payment = quote(g);
    const s = restore(JSON.stringify(g));
    manage(s, 50);
    expect(s.credits).toBe(payment);
  }
});

it('routes each new alloy through all four advanced machines and pays only for the finished unit', () => {
  expect(recipes).toHaveLength(135);
  expect(new Set(recipes.flatMap((r) => r.input)).size).toBe(
    recipes.flatMap((r) => r.input).length,
  );
  for (const [index, [a, b]] of alloys.entries()) {
    const g = newGame();
    g.level.smelter = 25;
    g.level.press = index + 2;
    g.slots = ['smelter', 'press', ...stages];
    g.bots = Array(6).fill(null);
    const left = minerals.find((m) => m.metal === a),
      right = minerals.find((m) => m.metal === b);
    if (!left || !right) throw Error('Missing mineral');
    discover(g, left.id);
    discover(g, right.id);
    g.stock[left.id] = 1;
    g.stock[right.id] = 1;
    const chain = productionPath(left.id);
    expect(chain.map((r) => r.id)).toEqual(g.slots);
    const product = chain.at(-1)?.output;
    if (!product) throw Error('Missing final product');
    for (const step of chain) {
      expect(goods[step.output].value).toBeGreaterThan(
        step.input.reduce((sum, item) => sum + goods[item].value, 0),
      );
    }
    for (const id of [...stages].reverse()) {
      g.level[id] = index + 2;
      unlockProduction(g, id);
    }
    expect(knownProducts(g)).toContain(product);
    expect(g.sell).toContain(product);
    for (const step of chain) for (const item of step.input) expect(g.sell).not.toContain(item);
    for (let i = 0; i < 200; i++) manage(g, 0.1);
    const s = restore(JSON.stringify(g));
    for (let i = 0; i < 2000; i++) manage(s, 0.1);
    expect(s.processed).toBe(7);
    expect(s.pod[product]).toBe(1);
    expect(amount(s.stock)).toBe(0);
    expect(send(s)).toBe(true);
    expect(manage(s, 41)).toBe(goods[product].value);
  }
});
