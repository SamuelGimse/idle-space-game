import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  power,
} from '../src/v2/equipment.ts';
import {
  type Game,
  launch,
  newGame,
  order,
  restore,
  stow,
  surveyStatus,
  targets,
  tick,
  wreckSignal,
} from '../src/v2/game.ts';
import {
  amount,
  capacity,
  manage,
  quote,
  send,
  unit,
  unload,
} from '../src/v2/industry.ts';
import {
  type Body,
  isOre,
  sector,
  span,
} from '../src/v2/space.ts';

const rest = { turn: 0, throttle: 0, brake: false };
function advance(g: Game, s: number) {
  for (let i = 0; i < s * 30; i++) tick(g, rest, 1 / 30);
}
function factory(g: Game, s: number) {
  for (let i = 0; i < s * 20; i++) manage(g, 0.05);
}
function find(g: Game, kind: Body['kind']) {
  const b = targets(g)
    .filter((body) => body.kind === kind)
    .sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0];
  if (!b) throw Error('Missing ' + kind);
  return b;
}
describe('V2 · continuous manual flight', () => {
  it('accelerates, coasts and turns freely through arbitrary headings even during construction', () => {
    const g = newGame();
    g.credits = 720;
    order(g, 'smelter', 1);
    for (let i = 0; i < 30; i++) tick(g, { turn: 0.65, throttle: 1, brake: false }, 1 / 60);
    expect(g.angle).toBeGreaterThan(0.15);
    expect(g.angle).toBeLessThan(0.23);
    expect(g.position.y).toBeGreaterThan(0);
    const v = { ...g.velocity };
    advance(g, 1);
    const coastSpeed = Math.hypot(g.velocity.x, g.velocity.y);
    expect(coastSpeed).toBeGreaterThan(0);
    expect(coastSpeed).toBeLessThan(Math.hypot(v.x, v.y) * 0.6);
    for (let i = 0; i < 50; i++) tick(g, { ...rest, brake: true }, 0.025);
    expect(Math.hypot(g.velocity.x, g.velocity.y)).toBe(0);
    expect(g.order).not.toBeNull();
  });
  it('slows the rudder for both keyboard and drag steering and settles after release', () => {
    for (const input of [
      { ...rest, turn: 1 },
      { ...rest, heading: Math.PI },
    ]) {
      const g = newGame();
      for (let i = 0; i < 60; i++) tick(g, input, 1 / 60);
      expect(g.angle).toBeGreaterThan(0.65);
      expect(g.angle).toBeLessThan(0.8);
      expect(g.spin).toBeCloseTo(0.92, 1);
      const start = g.angle;
      advance(g, 1);
      expect(g.angle - start).toBeLessThan(0.12);
      expect(g.spin).toBeLessThan(0.001);
    }
  });
  it('separates planets and leaves long clear stretches between ore fields', () => {
    const planets: Body[] = [];
    let rocks = 0,
      empty = 0;
    for (let x = -20; x < 20; x++)
      for (let y = -20; y < 20; y++) {
        const bodies = sector(x, y),
          ores = bodies.filter((b) => isOre(b.kind));
        expect(ores.length).toBeLessThanOrEqual(2);
        if (ores.length === 0) empty++;
        rocks += ores.length;
        planets.push(...bodies.filter((b) => b.kind === 'planet'));
      }
    expect(empty).toBeGreaterThan(420);
    expect(rocks).toBeLessThan(1700);
    expect(planets.length).toBeGreaterThan(10);
    expect(planets.length).toBeLessThan(60);
    for (const a of planets)
      for (const b of planets)
        if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(3 * span);
    expect(sector(0, 0).find((b) => b.kind === 'planet')?.id).toBe('0,0/4');
  });
  it('prioritizes a selected asteroid, collects finite ore and restores without offline time', () => {
    const g = newGame();
    const b = targets(g).find(
      (body) => isOre(body.kind) && body.y < 0 && Math.hypot(body.x, body.y) < 420,
    );
    if (!b) throw Error('Missing second asteroid');
    g.priority = b.id;
    tick(g, rest, 0.01);
    expect(g.aim?.id).toBe(b.id);
    expect(g.remaining[b.id]).toBe(b.stock - 1);
    expect(g.fragments.length).toBe(1);
    const loaded = restore(JSON.stringify(g));
    expect(loaded).toEqual(g);
    advance(loaded, 2);
    expect(loaded.bots.length).toBe(1);
    expect(amount(loaded.pod)).toBe(1);
  });
  it('pays only on return, respects filters and preserves a pending trip across saves', () => {
    const g = newGame();
    g.stock.copper = 8;
    g.stock.iron = 8;
    g.sell = ['iron'];
    factory(g, 9);
    expect(g.pod.iron).toBe(capacity(g));
    expect(g.trip).toBeGreaterThan(0);
    expect(g.credits).toBe(0);
    expect(send(g)).toBe(false);
    const s = restore(JSON.stringify(g));
    factory(s, 11);
    expect(s.credits).toBe(12);
    expect(s.stock.copper).toBe(8);
    g.trip = 0;
    g.sell = [];
    unload(g);
    expect(g.stock.iron).toBe(8);
  });
  it('allows early dispatch with a bot already loading and preserves the departure price', () => {
    const g = newGame();
    g.pod.ironBar = 1;
    g.stock.iron = 1;
    factory(g, 0.1);
    expect(send(g)).toBe(true);
    g.research = 150;
    expect(quote(g)).toBe(5);
    factory(g, 14);
    expect(g.credits).toBe(5);
    expect(g.pod.iron).toBe(1);
  });
  it('charges once, reserves a chosen bay and checks power before purchase', () => {
    const g = newGame();
    g.credits = 10000;
    expect(order(g, 'smelter', 1)).toBe(true);
    expect(order(g, 'smelter', 0)).toBe(false);
    expect(g.level.smelter).toBe(0);
    advance(g, 13);
    expect(g.slots[1]).toBe('smelter');
    expect(g.credits).toBe(9280);
    expect(power(g.level).free).toBe(1);
    expect(order(g, 'beam', 0)).toBe(false);
    expect(order(g, 'solar', 0)).toBe(true);
    advance(g, 13);
    expect(order(g, 'beam', 0)).toBe(true);
  });
  it('limits the first furnace to iron and lets sales include intermediate items', () => {
    const g = newGame();
    g.level.smelter = 1;
    g.sell = ['ironBar'];
    g.stock.iron = 1;
    g.stock.copper = 1;
    factory(g, 11);
    expect(g.pod.ironBar).toBe(1);
    expect(g.stock.copper).toBe(1);
    g.sell = ['copper'];
    unload(g);
    factory(g, 2);
    expect(g.stock.ironBar).toBe(1);
    expect(g.pod.copper).toBe(1);
  });
  it('moves two bars through a single automatic recipe and improves it through research', () => {
    const g = newGame();
    g.level.smelter = 2;
    g.level.press = 1;
    g.stock.iron = 1;
    g.stock.copper = 1;
    g.bots.push(null);
    g.sell = ['circuit'];
    g.research = 49;
    factory(g, 30);
    expect(g.pod.circuit).toBe(1);
    expect(amount(g.stock)).toBe(0);
    expect(g.processed).toBe(3);
    expect(unit(g, 'circuit')).toBeGreaterThan(21);
  });
  it('keeps anomalies visible throughout a scan, including after a save and return', () => {
    const g = newGame();
    const b: Body = {
      id: '0,0/5',
      x: 105,
      y: -388,
      kind: 'survey',
      stock: 1,
      radius: 25,
      name: 'Signal anomaly',
    };
    // A bot sent by an older version must complete its mission even after signal thinning.
    expect(targets(g).some((t) => t.id === b.id)).toBe(false);
    expect(launch(g, b)).toBe(true);
    expect(launch(g, b)).toBe(false);
    advance(g, 6);
    const loaded = restore(JSON.stringify(g));
    expect(targets(loaded).some((t) => t.id === b.id)).toBe(true);
    expect(surveyStatus(loaded, b)).toContain('Scanning');
    advance(loaded, 15);
    expect(loaded.research).toBe(10);
    expect(loaded.archive).toHaveLength(1);
    const complete = restore(JSON.stringify(loaded));
    expect(targets(complete).some((t) => t.id === b.id)).toBe(true);
    expect(surveyStatus(complete, b)).toBe('Surveyed');
    expect(launch(complete, b)).toBe(false);
    expect(complete.research).toBe(10);
  });
  it('finds the ship after a sector change, even with missions mid-save', () => {
    const g = newGame();
    const b = find(g, 'planet');
    g.position = { x: b.x, y: b.y };
    expect(launch(g, b)).toBe(true);
    expect(launch(g, b)).toBe(false);
    g.position.x += span * 5;
    g.sell = [];
    const s = restore(JSON.stringify(g));
    advance(s, 76);
    expect(s.missions).toHaveLength(0);
    expect(s.stock.copper).toBeGreaterThanOrEqual(12);
  });
  it('keeps wrecks rare, reports the sector, and awards a helper only once', () => {
    const g = newGame();
    let count = 0;
    let wreck: Body | undefined;
    for (let i = 1; i < 1001; i++) {
      const w = sector(i, 0).find((b) => b.kind === 'wreck');
      if (w) {
        wreck = w;
        count++;
      }
    }
    expect(count).toBeLessThan(45);
    if (!wreck) throw Error('No wreck');
    g.position = { x: wreck.x, y: wreck.y };
    expect(wreckSignal(g)).toBe(true);
    expect(launch(g, wreck)).toBe(true);
    advance(g, 40);
    expect(g.bots).toHaveLength(2);
    expect(launch(g, wreck)).toBe(false);
    expect(wreckSignal(g)).toBe(false);
  });
  it('reaches the first smelter in 10–15 minutes on a sustained eastbound collection run', () => {
    const g = newGame();
    while (g.time < 901 && g.credits < 720) tick(g, { ...rest, throttle: g.aim ? 0 : 1 }, 0.1);
    expect(g.credits).toBeGreaterThanOrEqual(720);
    expect(g.time).toBeGreaterThan(600);
    expect(g.time).toBeLessThan(900);
  });
});

import {
  rockSize,
} from '../src/v2/game.ts';
import {
  type FlightTool,
  miners,
  points,
} from '../src/v2/miners.ts';

describe('V2 mining mounts and receipts', () => {
  it('installs on the selected free mount and remembers it through save and load', () => {
    const g = newGame();
    expect(g.mounts).toHaveLength(10);
    expect(points).toHaveLength(10);
    expect(Object.keys(miners)).toHaveLength(18);
    g.credits = 500;
    g.sell = [];
    expect(order(g, 'beam', 10)).toBe(false);
    expect(order(g, 'beam', 6)).toBe(true);
    expect(g.mounts[6]).toBeNull();
    const loaded = restore(JSON.stringify(g));
    advance(loaded, 13);
    expect(loaded.mounts[6]).toBe('beam');
    expect(power(loaded.level).free).toBe(2);
    expect(order(loaded, 'lance', 6)).toBe(false);
    expect(order(loaded, 'lance', 0)).toBe(true);
  });
  it('converts an old pulse miner and preserves its credits and cargo', () => {
    const g = newGame();
    g.level.beam = 1;
    g.credits = 78;
    g.stock.titanium = 8;
    const loaded = restore(
      JSON.stringify({
        ...g,
        design: undefined,
        mounts: undefined,
        hits: undefined,
        timers: undefined,
        receipts: undefined,
      }),
    );
    expect(loaded.mounts[0]).toBe('beam');
    expect(loaded.design).toBe(0);
    expect(loaded.credits).toBe(78);
    expect(loaded.stock.titanium).toBe(8);
    advance(loaded, 1);
    expect(loaded.mined).toBe(2);
  });
  it('shows actual ore on pickup, shrinks the rock, and keeps debris separate from cargo', () => {
    const g = newGame();
    g.sell = [];
    tick(g, rest, 0.01);
    expect(g.hits).toHaveLength(1);
    expect(g.receipts).toHaveLength(0);
    expect(rockSize(1)).toBe(1);
    expect(rockSize(0.5)).toBeLessThan(0.75);
    expect(rockSize(0)).toBe(0);
    advance(g, 1);
    expect(g.receipts[0]).toMatchObject({ item: 'iron', count: 1 });
    expect(g.stock.iron).toBe(1);
    g.mounts[2] = 'arc';
    g.mounts[3] = 'rift';
    const rocks = targets(g).filter((b) => isOre(b.kind) && Math.hypot(b.x, b.y) < 620);
    const total = rocks.reduce((n, b) => n + b.stock, 0);
    advance(g, 30);
    expect(g.mined).toBe(total);
    expect(amount(g.stock)).toBe(total);
    expect(g.receipts).toHaveLength(0);
    expect(g.hits).toHaveLength(0);
    expect(g.fragments).toHaveLength(0);
  });
});

import {
  planned,
} from '../src/v2/game.ts';

it('reserves future capacity, mounts, levels and escalating prices in a persistent FIFO queue', () => {
  const g = newGame();
  g.credits = 10000;
  g.sell = [];
  expect(order(g, 'smelter', 1)).toBe(true);
  expect(order(g, 'beam', 1)).toBe(false);
  expect(order(g, 'solar', 0)).toBe(true);
  expect(order(g, 'beam', 1)).toBe(true);
  expect(order(g, 'lance', 1)).toBe(false);
  expect(order(g, 'smelter', 1)).toBe(true);
  expect(order(g, 'press', 1)).toBe(false);
  expect(order(g, 'engine', 0)).toBe(true);
  expect(order(g, 'engine', 0)).toBe(true);
  expect(g.credits).toBe(10000 - 720 - 35 - 125 - 1440 - 46 - 92);
  expect(power(planned(g).level).free).toBe(3);
  expect(g.level.smelter).toBe(0);
  expect(g.level.solar).toBe(0);
  advance(g, 13);
  const s = restore(JSON.stringify(g));
  expect(s.order?.id).toBe('solar');
  expect(s.level.smelter).toBe(1);
  expect(s.queue).toHaveLength(4);
  advance(s, 61);
  expect(s.order).toBeNull();
  expect(s.queue).toHaveLength(0);
  expect(s.level.engine).toBe(2);
  expect(s.level.smelter).toBe(2);
  expect(s.mounts[1]).toBe('beam');
  expect(s.credits).toBe(g.credits);
});

describe('V2 mining flights', () => {
  function ready(id: FlightTool) {
    const g = newGame();
    g.cooldown = 100;
    g.sell = [];
    g.level[id] = 1;
    g.mounts[0] = id;
    tick(g, rest, 1 / 30);
    expect(g.flights[0]?.kind).toBe(id);
    expect(g.mined).toBe(0);
    return g;
  }
  it('consumes ore on impact and not during a projectile flight', () => {
    const g = ready('pellet');
    advance(g, 0.15);
    expect(g.mined).toBe(0);
    advance(g, 1.2);
    expect(g.stock.iron).toBe(2);
  });
  it('makes the occasional bomb a heavy hit with a long recharge', () => {
    const g = ready('bomb');
    advance(g, 10);
    expect(g.mined).toBe(10);
    expect(g.stock.iron).toBe(10);
    expect(g.flights).toHaveLength(0);
  });
  it('bounces to a different asteroid and never double counts a depleted one', () => {
    const g = ready('bounce');
    advance(g, 2.8);
    expect(g.remaining['0,0/0']).toBe(16);
    // Two closer neighbours in the adjacent sector are reached before the copper at home.
    expect(Object.keys(g.remaining)).toHaveLength(3);
    expect(g.mined).toBe(6);
    expect(g.flights).toHaveLength(0);
  });
  it('seeks a new target when the original rock is gone', () => {
    const g = ready('seeker');
    advance(g, 0.15);
    g.remaining['0,0/0'] = 0;
    advance(g, 0.1);
    expect(g.flights[0]?.body.kind).toBe('copper');
    advance(g, 2);
    expect(g.mined).toBe(4);
    expect(g.remaining['0,0/0']).toBe(0);
  });
  it('keeps the full three seconds on the rock, including across reload', () => {
    const g = ready('dart');
    for (let i = 0; i < 45 && g.flights[0]?.phase === 'out'; i++) tick(g, rest, 1 / 30);
    expect(g.flights[0]?.phase).toBe('work');
    advance(g, 1);
    const loaded = restore(JSON.stringify(g));
    for (let i = 0; i < 59; i++) tick(loaded, rest, 1 / 30);
    expect(loaded.mined).toBe(0);
    tick(loaded, rest, 1 / 30);
    expect(loaded.mined).toBe(7);
  });
  it('keeps cargo on the drone until it catches the moving ship, even after a refit', () => {
    const g = ready('drone');
    for (let i = 0; i < 150 && g.flights[0]?.phase !== 'home'; i++) tick(g, rest, 1 / 30);
    expect(g.flights[0]?.cargo).toBe(5);
    expect(amount(g.stock)).toBe(0);
    expect(g.fragments).toHaveLength(0);
    stow(g, 0);
    const loaded = restore(JSON.stringify(g));
    loaded.velocity.x = -145;
    advance(loaded, 3);
    expect(loaded.stock.iron).toBe(5);
    expect(loaded.receipts.length).toBeLessThanOrEqual(1);
    expect(order(loaded, 'drone', 2)).toBe(true);
    expect(order(loaded, 'drone', 1)).toBe(false);
    expect(loaded.credits).toBe(0);
    advance(loaded, 12.2);
    expect(loaded.mounts[2]).toBe('drone');
  });
  it.each([
    ['saw', 4],
    ['vortex', 6],
  ] as const)('runs the complete %s sequence', (id, quantity) => {
    const g = ready(id);
    advance(g, 3.8);
    expect(g.mined).toBe(quantity);
    expect(g.flights).toHaveLength(0);
  });
});

it('damps lateral slip under power and comes to rest after a short coast at every engine tier', () => {
  for (const engine of [0, 5]) {
    const g = newGame();
    g.level.engine = engine;
    for (let i = 0; i < 180; i++) tick(g, { ...rest, throttle: 1, turn: 1 }, 1 / 60);
    expect(Math.abs(g.angle - Math.atan2(g.velocity.y, g.velocity.x))).toBeLessThan(0.16);
    expect(Math.hypot(g.velocity.x, g.velocity.y)).toBeGreaterThan((155 + engine * 30) * 0.9);
    advance(g, 4);
    expect(Math.hypot(g.velocity.x, g.velocity.y)).toBe(0);
  }
});
it('keeps new signals isolated and rare even across the expanded field of view', () => {
  const g = newGame();
  expect(targets(g, 3).some((b) => b.kind === 'survey')).toBe(false);
  expect(targets(g, 3).length).toBeGreaterThan(targets(g).length);
  const signals: Body[] = [];
  for (let i = -50; i < 50; i++)
    for (let j = -50; j < 50; j++) {
      const b = sector(i, j).find((o) => o.kind === 'survey');
      if (b) signals.push(b);
    }
  expect(signals.length).toBeGreaterThan(10);
  expect(signals.length).toBeLessThan(80);
  const anomaly = signals.find((b) => b.name === 'Signal anomaly');
  if (!anomaly) throw Error('Expected a rare anomaly');
  g.position = { x: anomaly.x, y: anomaly.y };
  expect(targets(g, 5).filter((b) => b.kind === 'survey')).toHaveLength(1);
  expect(launch(g, anomaly)).toBe(true);
  advance(g, 21);
  expect(surveyStatus(g, anomaly)).toBe('Surveyed');
  expect(g.research).toBe(10);
});
