import {
  Group,
} from 'three';
import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  power,
  price,
} from '../src/v2/equipment.ts';
import {
  newGame,
  order,
  planned,
  restore,
  stow,
  tick,
  workingOrders,
} from '../src/v2/game.ts';
import {
  botRoute,
} from '../src/v2/industry.ts';
import {
  extensions,
  shown,
} from '../src/v2/layout.ts';
import {
  recordOre,
} from '../src/v2/minerals.ts';
import {
  type Miner,
  miners,
  primary,
} from '../src/v2/miners.ts';
import {
  repairCrew,
} from '../src/v2/repair.ts';

describe('Prospector loadout', () => {
  it('keeps a free built-in drone bay and much cheaper tuning than new mounts', () => {
    const g = newGame();
    expect(g.level.drone).toBe(1);
    expect(g.mounts.filter(Boolean)).toHaveLength(0);
    expect(price(g.level, 'drone')).toBe(58);
    expect(Math.min(...Object.keys(miners).map((id) => price(g.level, id as Miner, true)))).toBe(
      6300,
    );
    g.credits = 58;
    expect(order(g, 'drone', -1, true)).toBe(true);
    expect(g.credits).toBe(0);
    expect(planned(g).level.drone).toBe(2);
    g.credits = 100000;
    expect(order(g, 'drone', 0)).toBe(true);
    const next = planned(g);
    expect(next.mounts[0]).toBe('drone');
    expect(next.level.drone).toBe(2);
    expect(power(next.level, next.slots, next.mounts).free).toBe(
      power(g.level, g.slots, g.mounts).free - 2,
    );
  });
  it('preserves previous mounts and tune orders when converting the original cannon', () => {
    const g = newGame();
    g.mounts[2] = 'drone';
    g.level.drone = 4;
    const migrated = restore(
      JSON.stringify({
        ...g,
        level: { ...g.level, drill: 5 },
        order: { id: 'drill', bay: 0, left: 7 },
      }),
    );
    expect(migrated.level.drone).toBe(6);
    expect(planned(migrated).level.drone).toBe(7);
    expect(migrated.mounts[2]).toBe('drone');
    stow(g, 2);
    expect(g.level.drone).toBe(4);
    expect(order(g, 'drone', 1)).toBe(true);
    expect(g.credits).toBe(0);
  });
});
describe('service flight', () => {
  it('holds off the hull, moves both mechanics while welding, returns to pick up another job and leaves', () => {
    const crew = repairCrew(new Group());
    const g = newGame();
    g.order = { id: 'drone', bay: -1, left: 12 };
    g.queue.push({ id: 'engine', bay: 0, left: 12 });
    const ship = crew.ship;
    const working = crew.bots.map(() => 0);
    const paths = crew.bots.map(() => 0);
    const samples = [];
    for (let i = 0; i < 360; i++) {
      g.time = i / 30;
      g.angle = g.time * 0.43;
      g.order.left = 12 - g.time;
      const prev = crew.bots.map((b) => b.model.position.clone());
      crew.update(g, primary);
      expect(ship.position.length()).toBeGreaterThan(140);
      if (i > 120 && i < 250) {
        samples.push(ship.position.x);
        crew.bots.forEach((b, j) => {
          if (b.welding) working[j] = (working[j] ?? 0) + 1;
          paths[j] = (paths[j] ?? 0) + b.model.position.distanceTo(prev[j] ?? b.model.position);
        });
      }
    }
    expect(Math.max(...samples) - Math.min(...samples)).toBeGreaterThan(60);
    expect(Math.min(...paths)).toBeGreaterThan(100);
    expect(Math.min(...working)).toBeGreaterThan(40);
    expect(ship.position.length()).toBeGreaterThan(500);
    g.time = 12;
    const engine = { x: -190, y: 0 };
    const next = g.queue.shift();
    if (!next) throw Error('No second job');
    g.order = next;
    crew.update(g, engine);
    expect(ship.position.length()).toBeGreaterThan(500);
    g.order.left = 0.1;
    g.time = 23.9;
    crew.update(g, engine);
    expect(ship.position.length()).toBeGreaterThan(500);
    g.order = null;
    crew.update(g);
    expect(ship.visible).toBe(false);
    expect(crew.bots.some((b) => b.model.visible || b.welding)).toBe(false);
  });
});

it('runs seven ships, then assigns the next job after a save and reload', () => {
  const g = newGame();
  g.credits = 1e6;
  for (const id of [
    'engine',
    'bridge',
    'quarters',
    'pod',
    'reactor',
    'cells',
    'pip',
    'magnet',
  ] as const)
    expect(order(g, id, 0)).toBe(true);
  expect(new Set(workingOrders(g).map((j) => j.ship)).size).toBe(7);
  expect(g.queue.at(-1)?.ship).toBeUndefined();
  const idle = { turn: 0, throttle: 0, brake: false };
  tick(g, idle, 5);
  const loaded = restore(JSON.stringify(g));
  expect(workingOrders(loaded).map((j) => j.left)).toEqual(Array(7).fill(7));
  tick(loaded, idle, 7);
  expect(loaded.career.installs).toBe(7);
  expect(workingOrders(loaded)).toMatchObject([{ id: 'magnet', left: 12 }]);
  tick(loaded, idle, 12);
  expect(loaded.order).toBeNull();
  expect(loaded.career.installs).toBe(8);
});
it('stacks ore of the same element while keeping separate pickup windows', () => {
  const { receipts } = newGame();
  recordOre(receipts, 'iron', 1, 0);
  recordOre(receipts, 'copper', 1, 0.4);
  recordOre(receipts, 'magnetite', 2, 0.9);
  recordOre(receipts, 'iron', 1, 1.6);
  recordOre(receipts, 'iron', 1, 3);
  expect(receipts.map((r) => r.count)).toEqual([4, 1, 1]);
});

it('builds up, beside and below in parallel and sends cargo down the lift after reload', () => {
  const g = newGame();
  g.credits = 100000;
  for (const mode of ['Stack', 'Outward', 'Below'] as const) {
    const plan = planned(g);
    const choice = extensions(plan.bays).find((o) => o.mode === mode && o.parent === 0);
    if (!choice) throw Error(mode);
    expect(order(g, 'room', plan.bays.length, false, choice.site)).toBe(true);
  }
  expect(order(g, 'room', 5, false, { root: 0, deck: -2, row: 0 })).toBe(true);
  expect(order(g, 'smelter', 5)).toBe(true);
  expect(workingOrders(g)).toHaveLength(3);
  const controls = { turn: 0, throttle: 0, brake: true };
  tick(g, controls, 12);
  const s = restore(JSON.stringify(g));
  expect(s.bays[4]?.deck).toBe(-1);
  expect(workingOrders(s).map((j) => j.id)).toEqual(['room']);
  tick(s, controls, 12);
  expect(s.deck).toBe(-2);
  expect(s.slots[5]).toBeNull();
  tick(s, controls, 12);
  expect(s.slots[5]).toBe('smelter');
  expect(shown(s.bays, 5, -2)).toBe(true);
  expect(shown(s.bays, 5, 0)).toBe(false);
  const { route } = botRoute(s, 0, { from: 'stock', to: 'smelter', bay: 5 });
  expect(route.map((p) => p.z)).toContain(-61);
  expect(route.map((p) => p.z)).toContain(-122);
});
