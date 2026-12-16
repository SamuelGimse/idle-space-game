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
  const b = targets(g).find((body) => body.kind === kind);
  if (!b) throw Error('Missing ' + kind);
  return b;
}
describe('V2 · continuous manual flight', () => {
  it('accelerates, coasts and turns freely through arbitrary headings even during construction', () => {
    const g = newGame();
    g.credits = 720;
    order(g, 'smelter', 1);
    for (let i = 0; i < 30; i++) tick(g, { turn: 0.65, throttle: 1, brake: false }, 1 / 60);
    expect(g.angle).toBeGreaterThan(0.4);
    expect(g.angle).toBeLessThan(0.9);
    expect(g.position.y).toBeGreaterThan(0);
    const v = { ...g.velocity };
    advance(g, 1);
    expect(g.velocity).toEqual(v);
    for (let i = 0; i < 50; i++) tick(g, { ...rest, brake: true }, 0.025);
    expect(Math.hypot(g.velocity.x, g.velocity.y)).toBe(0);
    expect(g.order).not.toBeNull();
  });
  it('prioritizes a selected asteroid, collects finite ore and restores without offline time', () => {
    const g = newGame();
    const b = targets(g).find(
      (body) => isOre(body.kind) && body.y > 0 && Math.hypot(body.x, body.y) < 420,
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
