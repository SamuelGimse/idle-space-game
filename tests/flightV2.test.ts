import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  power,
} from '../src/v2/equipment.ts';
import {
  fieldSite,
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
  mineralById,
} from '../src/v2/minerals.ts';
import {
  type Body,
  isOre,
  sector,
  span,
  vicinity,
} from '../src/v2/space.ts';

// Shot power is conserved even when a hit only partly releases the next unit.
function miningWork(g: Game) {
  return (
    vicinity(g.position, 2).reduce((work, b) => {
      if (!isOre(b.kind)) return work;
      return (
        work +
        (b.stock - (g.remaining[b.id] ?? b.stock)) * mineralById[b.kind].effort +
        (g.work[b.id] ?? 0)
      );
    }, 0) / 100
  );
}
const rest = { turn: 0, throttle: 0, brake: false };
function advance(g: Game, s: number) {
  for (let i = 0; i < s * 30; i++) tick(g, rest, 1 / 30);
}
function factory(g: Game, s: number) {
  for (let i = 0; i < s * 20; i++) manage(g, 0.05);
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
  it('removes planets and leaves long clear stretches between ore fields', () => {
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
    expect(planets).toHaveLength(0);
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
    expect(g.flights[0]).toMatchObject({ kind: 'drone', slot: -1, phase: 'out' });
    expect(g.fragments).toHaveLength(0);
    const loaded = restore(JSON.stringify(g));
    expect(loaded).toEqual(g);
    loaded.cooldown = 100;
    advance(loaded, 15);
    expect(loaded.remaining[b.id]).toBe(b.stock - 2);
    expect(loaded.bots.length).toBe(1);
    expect(loaded.pod.copper).toBe(2);
  });
  it('pays only on return, respects filters and preserves a pending trip across saves', () => {
    const g = newGame();
    g.stock.copper = 8;
    g.stock.iron = 20;
    g.sell = ['iron'];
    factory(g, 25);
    expect(g.pod.iron).toBe(capacity(g));
    expect(g.trip).toBeGreaterThan(0);
    expect(g.credits).toBe(0);
    expect(send(g)).toBe(false);
    const s = restore(JSON.stringify(g));
    expect(s.travelTime).toBe(40);
    factory(s, 20);
    expect(s.credits).toBe(0);
    factory(s, s.trip + 0.1);
    expect(s.credits).toBe(36);
    expect(s.stock.copper).toBe(8);
    g.trip = 0;
    g.sell = [];
    unload(g);
    expect(g.stock.iron).toBe(20);
  });
  it('allows early dispatch with a bot already loading and preserves the departure price', () => {
    const g = newGame();
    g.pod.ironBar = 1;
    g.stock.iron = 1;
    factory(g, 0.1);
    expect(send(g)).toBe(true);
    g.research = 150;
    expect(quote(g)).toBe(5);
    factory(g, 16);
    expect(g.credits).toBe(0);
    factory(g, 28);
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
    factory(g, 15);
    expect(g.pod.ironBar).toBe(1);
    expect(g.stock.copper).toBe(1);
    g.sell = ['copper'];
    unload(g);
    factory(g, 4);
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
    g.research = 149;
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
    expect(launch(g, fieldSite(g))).toBe(true);
    expect(launch(g, fieldSite(g))).toBe(false);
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
  it('reaches the first smelter in 10–15 minutes on an active run upgrading the bay and sending probes', () => {
    const g = newGame();
    while (g.time < 901 && g.credits < 720) {
      if (g.level.drone === 1 && !g.order && g.credits >= 58) order(g, 'drone', -1, true);
      launch(g, fieldSite(g));
      const target = g.aim;
      const dx = target ? target.x - g.position.x : 500;
      const dy = target ? target.y - g.position.y : 0;
      const heading = Math.atan2(dy, dx);
      const brake = Math.hypot(dx, dy) < 95 || Math.cos(heading - g.angle) < 0.82;
      tick(g, { ...rest, throttle: 1, brake, heading }, 0.1);
    }
    expect(g.credits).toBeGreaterThanOrEqual(720);
    expect(g.time).toBeGreaterThan(600);
    expect(g.time).toBeLessThan(900);
    // Repeated probe surveys now contribute research throughout the run.
    expect(g.career.probes).toBeGreaterThan(0);
    expect(stage(g.career.points.extraction)).toBe(1);
    expect(skillList(g).find((s) => s.id === 'mining')?.tier).toBe(0);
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
    expect(Object.keys(miners)).toHaveLength(19);
    g.credits = 20000;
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
    expect(loaded.mined).toBe(1);
  });
  it('shows actual ore on pickup, shrinks the rock, and keeps debris separate from cargo', () => {
    const g = newGame();
    g.sell = [];
    g.cooldown = 100;
    g.level.auxiliary = 1;
    g.mounts[0] = 'auxiliary';
    g.level.magnet = 20;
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

it('reserves future capacity, mounts, levels and escalating prices with parallel workers and ordered dependencies', () => {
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
  expect(g.credits).toBe(10000 - 720 - 35 - 7500 - 1440 - 46 - 92);
  expect(power(planned(g).level).free).toBe(3);
  expect(g.level.smelter).toBe(0);
  expect(g.level.solar).toBe(0);
  advance(g, 13);
  const s = restore(JSON.stringify(g));
  expect(s.order?.id).toBe('beam');
  expect(s.level.solar).toBe(1);
  expect(s.level.engine).toBe(1);
  expect(s.level.smelter).toBe(1);
  expect(s.queue).toHaveLength(2);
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
    g.cooldown = 100;
    g.level.auxiliary = 1;
    g.mounts[0] = 'auxiliary';
    g.level.magnet = 20;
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
    expect(miningWork(g)).toBe(6);
    expect(g.mined).toBe(5);
    expect(g.flights).toHaveLength(0);
  });
  it('seeks a new target when the original rock is gone', () => {
    const g = ready('seeker');
    advance(g, 0.15);
    g.remaining['0,0/0'] = 0;
    advance(g, 0.1);
    expect(g.flights[0]?.body.kind).toBe('copper');
    advance(g, 2);
    expect(miningWork(g) - 18).toBe(4);
    expect(g.mined).toBe(3);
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
    expect(g.flights[0]?.cargo).toBe(3);
    expect(amount(g.stock)).toBe(0);
    expect(g.fragments).toHaveLength(0);
    stow(g, 0);
    const loaded = restore(JSON.stringify(g));
    loaded.velocity.x = -145;
    advance(loaded, 3);
    expect(loaded.stock.iron).toBe(3);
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

import {
  equipment,
  facilities,
  type Room,
} from '../src/v2/equipment.ts';
import {
  missionRange,
} from '../src/v2/game.ts';
import {
  baseBay,
  clearance,
  shown,
} from '../src/v2/layout.ts';
import {
  type Miner,
} from '../src/v2/miners.ts';
import {
  toolPerformance,
} from '../src/v2/mining.ts';
import {
  advanceCareer,
  fields,
  gain,
  goals,
  maxPoints,
  rank,
  research,
  stage,
  thresholds,
} from '../src/v2/progression.ts';

describe('Odyssey progression', () => {
  it('translates an older flight once and safely completes a legacy planet probe', () => {
    const g = newGame();
    g.mined = 300;
    g.sales = 5;
    g.level.room = 1;
    g.slots.push(null);
    const old = {
      ...g,
      career: undefined,
      bays: undefined,
      storedLevels: undefined,
      deck: undefined,
      level: { room: 1 },
      missions: [
        {
          target: {
            id: '0,0/4',
            x: -515,
            y: -148,
            stock: 3,
            radius: 437,
            name: 'Svale',
            kind: 'planet',
          },
          left: 0.2,
          total: 75,
        },
      ],
    };
    const loaded = restore(JSON.stringify(old));
    expect(loaded.bays[2]).toEqual(baseBay(2));
    expect(loaded.level.lab).toBe(0);
    expect(rank(loaded.career.xp).level).toBeGreaterThan(1);
    expect(restore(JSON.stringify(loaded)).career).toEqual(loaded.career);
    expect(launch(loaded, fieldSite(loaded))).toBe(false);
    loaded.sell = [];
    advance(loaded, 1);
    expect(loaded.stock.titanium).toBe(6);
    expect(loaded.career.probes).toBe(1);
    expect(launch(loaded, fieldSite(loaded))).toBe(true);
  });
  it('all mounted tools can queue individual tiers, stay powered once and retain the tier after refit', () => {
    const ids = Object.keys(miners) as Miner[];
    expect(ids).toHaveLength(19);
    for (const id of ids) {
      const g = newGame();
      g.credits = 100000;
      g.level.reactor = 2;
      const start = toolPerformance(g, id);
      expect(order(g, id, 1)).toBe(true);
      for (let t = 1; t < 5; t++) expect(order(g, id, 1, true)).toBe(true);
      expect(planned(g).level[id]).toBe(5);
      expect(power(planned(g).level, g.slots, planned(g).mounts).used).toBe(miners[id].watts);
      advance(g, 12.5);
      stow(g, 1);
      expect(g.mounts[1]).toBe(id);
      advance(g, 49);
      expect(g.level[id]).toBe(5);
      expect(toolPerformance(g, id).reach).toBeGreaterThanOrEqual(start.reach);
      expect(toolPerformance(g, id).period).toBeLessThanOrEqual(start.period);
      stow(g, 1);
      const reload = restore(JSON.stringify(g));
      const credits = reload.credits;
      expect(order(reload, id, 3)).toBe(true);
      expect(reload.credits).toBe(credits);
      advance(reload, 13);
      expect(reload.level[id]).toBe(5);
      expect(reload.mounts[3]).toBe(id);
    }
  });
  it('reserves supported stacked bays, rejects duplicate or floating sites and remembers them', () => {
    const g = newGame();
    g.credits = 10000;
    const upper = { root: 0, row: 0, deck: 1 };
    const outer = { ...upper, row: 1 };
    expect(order(g, 'room', 2, false, outer)).toBe(false);
    expect(order(g, 'room', 2, false, upper)).toBe(true);
    expect(order(g, 'room', 3, false, upper)).toBe(false);
    expect(order(g, 'room', 3, false, outer)).toBe(true);
    expect(order(g, 'lab', 3)).toBe(true);
    expect(order(g, 'workshop', 2)).toBe(true);
    const flight = restore(JSON.stringify(g));
    expect(flight.bays).toHaveLength(2);
    advance(flight, 49);
    expect(flight.bays).toEqual([baseBay(0), baseBay(1), upper, outer]);
    expect(shown(flight.bays, 0, 1)).toBe(false);
    expect(shown(flight.bays, 2, 0)).toBe(false);
    expect(shown(flight.bays, 2, 1)).toBe(true);
    expect(clearance(flight.bays)).toBeGreaterThan(180);
    expect(flight.bots).toHaveLength(2);
  });
  it('rolls RP across capped studies, increasing reach, cycle speed, price and XP', () => {
    const g = newGame();
    const initial = toolPerformance(g, 'drone');
    g.level.quarters = 2;
    g.level.lab = 2;
    gain(g, 100, 10);
    expect(g.career.xp).toBe(130);
    expect(g.career.points.extraction).toBe(25);
    expect(rank(200)).toEqual({ level: 3, within: 0, needed: 160 });
    expect(toolPerformance(g, 'drone').period).toBe(initial.period);
    research(g, 75);
    expect(toolPerformance(g, 'drone').period).toBeLessThan(initial.period);
    g.career.focus = 'navigation';
    research(g, 1405);
    expect(missionRange(g)).toBe(660);
    expect(g.career.points.navigation).toBe(1405);
    research(g, maxPoints - 1400);
    expect(g.career.points.extraction).toBe(105);
    const baseValue = unit(g, 'core');
    research(g, maxPoints * fields.length);
    for (const id of fields) expect(stage(g.career.points[id])).toBe(thresholds.length);
    expect(unit(g, 'core')).toBeGreaterThan(baseValue);
    expect(unit(g, 'iron')).toBe(2);
  });
  it('builds nine working rooms to tier three and closes the production and contract loop', () => {
    const g = newGame();
    g.credits = 200000;
    for (let i = 0; i < 5; i++) expect(order(g, 'reactor', 0)).toBe(true);
    const rooms: Room[] = ['smelter', 'press', 'assembly', ...facilities];
    for (const [i, id] of rooms.entries()) {
      if (i >= planned(g).slots.length) expect(order(g, 'room', i)).toBe(true);
      for (let n = 0; n < 3; n++) expect(order(g, id, i)).toBe(true);
    }
    expect(order(g, 'room', 8)).toBe(false);
    advance(g, 480);
    expect(g.slots).toEqual(rooms);
    expect(g.bots.length).toBe(4);
    expect(g.career.installs).toBe(37);
    expect(g.career.points.extraction).toBeGreaterThan(0);
    expect(g.sell).toEqual(['core']);
    g.visited.push('1,0', '2,0');
    expect(order(g, 'drone', -1, true)).toBe(true);
    advance(g, 13);
    g.career.points.automation = maxPoints;
    expect(launch(g, fieldSite(g))).toBe(true);
    // Parallel builds let the press process the initial copper before the stock arrives.
    expect(g.stock.circuit).toBe(12);
    Object.assign(g.stock, { iron: 56, copper: 56, titanium: 56 });
    advance(g, 480);
    expect(g.career.cores).toBe(48);
    expect(g.pod.core).toBe(20);
    expect(send(g)).toBe(true);
    advance(g, g.trip + 1);
    expect(g.career.cores).toBe(68);
    expect(g.career.completed).toBe(goals.length);
    expect(g.career.runs).toBe(2);
    const paid = g.credits;
    expect(advanceCareer(g, 0)).toBe('');
    expect(g.credits).toBe(paid);
  });
});

import {
  price,
} from '../src/v2/equipment.ts';
import {
  duration,
  premium,
} from '../src/v2/industry.ts';
import {
  magnetRadius,
  toolSummary,
} from '../src/v2/toolStats.ts';

describe('V2 long-term mining and freight', () => {
  it('keeps loose stacks in the world until the pickup field reaches them, even after a reload', () => {
    const g = newGame();
    g.sell = [];
    g.cooldown = 100;
    g.level.auxiliary = 1;
    g.mounts[0] = 'auxiliary';
    expect(magnetRadius(g.level)).toBe(180);
    advance(g, 6);
    expect(g.fragments).toHaveLength(1);
    expect(g.fragments[0]?.count).toBe(g.mined);
    expect(g.stock.iron).toBe(0);
    const s = restore(JSON.stringify(g));
    s.cooldown = 100;
    s.timers.fill(100);
    advance(s, 1);
    expect(s.fragments).toEqual(g.fragments);
    const pile = s.fragments[0];
    if (!pile) throw Error('No iron pile');
    s.position = { x: pile.x - 181, y: pile.y };
    advance(s, 1);
    expect(pile.caught).toBe(false);
    s.position.x++;
    tick(s, rest, 1 / 30);
    expect(pile.caught).toBe(true);
    s.position.x -= 300;
    advance(s, 1);
    expect(s.stock.iron).toBe(g.mined);
    const reach = toolPerformance(g, 'drone').reach;
    g.level.magnet = 10;
    expect(toolPerformance(g, 'drone').reach).toBe(reach);
    g.cooldown = 100;
    g.timers.fill(100);
    advance(g, 1);
    expect(g.stock.iron).toBe(g.mined);
  });
  it('improves actual stats and previews at every level for every tool', () => {
    const g = newGame();
    const paths = new Set();
    for (const id of Object.keys(miners) as Miner[]) {
      const key = id;
      g.level[key] = 1;
      const path = [];
      for (; g.level[key] <= equipment[key].limit; g.level[key]++) {
        const stats = toolPerformance(g, id);
        const text = toolSummary(id, stats);
        expect(text, key).not.toBe(path.at(-1));
        expect(stats.period).toBeGreaterThan(0);
        if (id === 'bounce') expect(stats.hops).toBe(g.level.bounce + 1);
        path.push(text);
      }
      expect(path).toHaveLength(31);
      paths.add(path.join('/'));
    }
    expect(paths.size).toBe(19);
  });
  function volley(id: FlightTool, level: number) {
    const g = newGame();
    g.mounts[0] = id;
    g.level[id] = level;
    g.cooldown = 100;
    tick(g, rest, 1 / 30);
    g.timers[1] = 100;
    return g;
  }
  it('adds one real ricochet per level and preserves the flight through refit', () => {
    for (const level of [1, 2, 3]) {
      const g = volley('bounce', level);
      stow(g, 0);
      const s = restore(JSON.stringify(g));
      advance(s, 8);
      expect(s.flights).toHaveLength(0);
      expect(miningWork(s)).toBe(2 * (level + 2));
    }
  });
  it('turns multiple seekers in separate spirals, saves progress and resolves one hit per rocket', () => {
    const g = volley('seeker', 3);
    expect(g.flights.map((f) => f.lane)).toEqual([0, 1, 2]);
    advance(g, 0.2);
    expect(new Set(g.flights.map((f) => f.lift)).size).toBe(3);
    const first = g.flights[0]?.heading;
    const s = restore(JSON.stringify(g));
    advance(s, 0.2);
    expect(s.flights[0]?.heading).not.toEqual(first);
    advance(s, 2);
    expect(miningWork(s)).toBe(12);
    expect(s.mined).toBe(11);
    expect(s.flights).toHaveLength(0);
    expect(volley('seeker', 31).flights).toHaveLength(12);
  });
  it('keeps late prices increasing, honors queued costs and stops at the cap', () => {
    const g = newGame();
    for (const id of ['pod', 'magnet', 'cannon', ...(Object.keys(miners) as Miner[])] as const) {
      const cap = equipment[id].limit;
      let prev = 0;
      for (let n = (id in miners) ? 1 : 0; n < cap; n++) {
        g.level[id] = n;
        const cost = price(g.level, id);
        expect(cost).toBeGreaterThan(prev);
        prev = cost;
      }
      expect(prev).toBeGreaterThan((id === 'drone' ? 58 : equipment[id].cost) * cap);
    }
    g.level.pod = 118;
    const total = price(g.level, 'pod') + price({ ...g.level, pod: 119 }, 'pod');
    g.credits = total;
    expect(order(g, 'pod', 0)).toBe(true);
    expect(order(g, 'pod', 0)).toBe(true);
    expect(g.credits).toBe(0);
    g.credits = 1e8;
    expect(order(g, 'pod', 0)).toBe(false);
    expect(planned(restore(JSON.stringify(g))).level.pod).toBe(120);
  });
  it('preserves return time, cargo and locked quotes for veteran traders at every pod tier', () => {
    const g = newGame();
    g.sales = 100000;
    let last = 0,
      time = 40;
    for (let i = 0; i <= equipment.pod.limit; i++) {
      g.level.pod = i;
      expect(capacity(g)).toBeGreaterThan(last);
      expect(duration(g)).toBeLessThanOrEqual(time);
      expect(duration(g)).toBeGreaterThanOrEqual(15);
      last = capacity(g);
      time = duration(g);
    }
    expect(last).toBe(146);
    expect(premium(g.level)).toBe(116);
    g.dispatchAt = 6;
    g.stock.iron = 12;
    for (let i = 0; i < 160 && !g.trip; i++) manage(g, 0.05);
    expect(g.pod.iron).toBe(6);
    expect(g.trip).toBeGreaterThan(0);
    expect(g.credits).toBe(0);
    const s = restore(JSON.stringify(g));
    s.level.freight++;
    // 12 base credits, +116% pod and +50% veteran trading bonus at dispatch.
    expect(premium(g.level, g.sales)).toBe(166);
    expect(quote(s)).toBe(32);
    expect(s.travelTime).toBe(15);
    factory(s, 4);
    expect(s.credits).toBe(0);
    factory(s, s.trip + 0.1);
    expect(s.credits).toBe(32);
    expect(s.dispatchAt).toBe(6);
  });
});

import {
  batchSize,
  engineSpeed,
  panelPower,
  roomStats,
  specialists,
} from '../src/v2/equipment.ts';
import {
  gradeThresholds,
  metallurgy,
  skillCap,
  skillList,
  skills,
  skillTarget,
  trained,
} from '../src/v2/progression.ts';
describe('Long-term ship progression', () => {
  it('paces fresh skills and automatic studies while leaving XP and production counts alone', () => {
    const g = newGame();
    expect(skillList(g).map((s) => s.step)).toEqual([400, 200, 48, 20, 6]);
    expect(thresholds.slice(0, 4)).toEqual([100, 300, 700, 1400]);
    expect(gradeThresholds.slice(0, 3)).toEqual([150, 300, 450]);
    expect(duration(g)).toBe(40);
    g.level.pod = 4;
    expect(duration(g)).toBe(28);
    g.sales = 19;
    expect(duration(g)).toBe(28);
    g.sales++;
    expect(duration(g)).toBeCloseTo(26.6);
  });
  it('converts legacy training once without inventing cargo or restarting a pending sale', () => {
    const g = newGame();
    g.sales = 60;
    g.mined = 150;
    g.career.deliveries = 51;
    g.career.probes = 3;
    g.career.points.navigation = 355;
    g.research = 110;
    g.pod.core = 1;
    g.trip = 3;
    g.travelTime = 6;
    g.quote = 88;
    const old = { ...g, career: { ...g.career, trainingCredit: undefined } };
    const loaded = restore(JSON.stringify(old));
    expect(loaded.mined).toBe(150);
    expect(loaded.sales).toBe(60);
    expect(loaded.career.points.navigation).toBe(1420);
    expect(missionRange(loaded)).toBe(660);
    expect(metallurgy(loaded.research)).toBe(2);
    expect(skillList(loaded).map((s) => s.tier)).toEqual([1, 1, 0, 5, 1]);
    expect(skillList(loaded)[0]).toMatchObject({ progress: 200, step: 400 });
    expect(restore(JSON.stringify(loaded)).career).toEqual(loaded.career);
    expect(loaded.trip).toBe(3);
    expect(loaded.travelTime).toBe(6);
    factory(loaded, 3.1);
    expect(loaded.credits).toBe(88);
    expect(loaded.sales).toBe(61);
    expect(duration(loaded)).toBe(30);
    loaded.mined += 199;
    expect(skillList(loaded)[0]?.tier).toBe(1);
    loaded.mined++;
    expect(skillList(loaded)[0]?.tier).toBe(2);
  });
  it('keeps each earned skill, then increases the effort per level', () => {
    for (const key of Object.keys(skills) as (keyof typeof skills)[]) {
      const old = skills[key];
      expect(trained(key, old.step * old.basic)).toBe(old.basic);
      let interval = old.step;
      for (let n = old.basic + 1; n <= skillCap; n++) {
        const need = skillTarget(key, n);
        expect(need - skillTarget(key, n - 1)).toBeGreaterThan(interval);
        interval = need - skillTarget(key, n - 1);
        expect(trained(key, need - 1)).toBe(n - 1);
        expect(trained(key, need)).toBe(n);
      }
    }
    const g = newGame();
    g.sales = skillTarget('trading', 6);
    expect(premium(g.level, g.sales)).toBe(2);
    expect(skillList(g).find((s) => s.id === 'trading')).toMatchObject({ tier: 6, progress: 0 });
  });
  it('preserves the grade and locked quote in flight', () => {
    const g = newGame();
    for (const [i, n] of gradeThresholds.entries()) {
      expect(metallurgy(n - 1)).toBe(i);
      expect(metallurgy(n)).toBe(i + 1);
    }
    g.research = 150;
    g.pod.core = 1;
    const departure = quote(g);
    send(g);
    const s = restore(JSON.stringify(g));
    s.research = 300;
    expect(unit(s, 'core')).toBeGreaterThan(departure);
    expect(quote(s)).toBe(departure);
    expect(unit(s, 'iron')).toBe(2);
  });
  it('keeps all room and ship tiers meaningful beyond the first three levels', () => {
    for (const id of [
      'smelter',
      'assembly',
      'press',
      ...facilities,
      'bridge',
      'quarters',
      'pip',
      'cells',
      'reactor',
      'engine',
    ] as const) {
      const g = newGame();
      let previousCost = 0,
        previousStats = '';
      for (let i = 1; i <= equipment[id].limit; i++) {
        const cost = price(g.level, id);
        const stats = roomStats(id, i);
        expect(cost).toBeGreaterThan(previousCost);
        expect(stats).not.toBe(previousStats);
        previousCost = cost;
        previousStats = stats;
        g.level[id] = i;
      }
      expect(previousCost).toBeGreaterThan(100 * equipment[id].cost);
    }
    expect(batchSize(25)).toBe(10);
    expect(specialists(25)).toBe(6);
    expect(engineSpeed(30)).toBeGreaterThan(engineSpeed(5));
    expect(panelPower(25)).toBeGreaterThan(panelPower(3));
  });
  it('queues past the previous workshop cap without adding a bot on every tier', () => {
    const g = newGame();
    g.credits = 1000000;
    for (let i = 0; i < 10; i++) expect(order(g, 'workshop', 0)).toBe(true);
    const copy = restore(JSON.stringify(g));
    advance(copy, 121);
    expect(copy.level.workshop).toBe(10);
    expect(copy.bots).toHaveLength(5);
    expect(order(copy, 'workshop', 1)).toBe(true);
    advance(copy, 13);
    expect(copy.bots).toHaveLength(9);
  });
});
