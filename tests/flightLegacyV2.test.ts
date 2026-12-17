import {
  expect,
  it,
} from 'vitest';

import {
  machines,
  power,
} from '../src/v2/equipment.ts';
import {
  type Game,
  newGame,
  nextExpedition,
  order,
  planned,
  restore,
  stow,
  tick,
} from '../src/v2/game.ts';
import {
  manage,
  quote,
  send,
  unit,
} from '../src/v2/industry.ts';
import {
  baseBay,
} from '../src/v2/layout.ts';
import {
  buyFleet,
  droneCount,
  fleetCost,
  prestige,
  routeMultiplier,
  saleMultiplier,
  supply,
  unlockPerk,
} from '../src/v2/legacy.ts';
import {
  advanceCareer,
  goals,
  objective,
} from '../src/v2/progression.ts';

function run(g: Game, seconds: number) {
  for (let i = 0; i < seconds * 10; i++) tick(g, { turn: 0, throttle: 0, brake: true }, 0.1);
}
it('only banks paid sales, carries excess forward and cannot claim the same stars twice', () => {
  const g = newGame();
  g.design = 4;
  g.credits = 999999;
  g.career.earned = 9999;
  g.level.reactor = 3;
  g.pod.iron = 2;
  expect(send(g)).toBe(true);
  expect(nextExpedition(g)).toBeNull();
  expect(unlockPerk(g, 'grant')).toBe(false);
  manage(g, 41);
  const fresh = nextExpedition(g);
  if (!fresh) throw new Error('Paid sales should unlock prestige');
  expect(fresh.design).toBe(4);
  expect(fresh.credits).toBe(0);
  expect(fresh.level.reactor).toBe(0);
  expect(g.level.reactor).toBe(3);
  expect(prestige(fresh)).toMatchObject({
    owned: 1,
    available: 1,
    pending: 0,
    sales: 10003,
    next: 40000,
  });
  expect(nextExpedition(fresh)).toBeNull();
  expect(unlockPerk(fresh, 'grant')).toBe(true);
  expect(unlockPerk(fresh, 'scouts')).toBe(false);
  expect(fresh.credits).toBe(180);
  expect(saleMultiplier(fresh)).toBe(1.1);
  fresh.career.earned = 29997;
  const again = restore(JSON.stringify(nextExpedition(fresh)));
  expect(again.legacy.departures).toBe(2);
  expect(again.credits).toBe(180);
  expect(prestige(again)).toMatchObject({ owned: 2, available: 1, pending: 0, next: 90000 });
  expect(unlockPerk(again, 'grant')).toBe(false);
  expect(unlockPerk(again, 'scouts')).toBe(true);
  run(again, 250);
  expect(again.career.earned).toBeGreaterThan(0);
});
it('keeps trade routes out of locked quotes and sends equal ore to the hold without training', () => {
  const g = newGame();
  g.credits = 3000;
  expect(buyFleet(g, 'drones')).toBe(false);
  g.level.smelter = 1;
  expect(buyFleet(g, 'drones')).toBe(true);
  expect(droneCount(g)).toBe(1);
  supply(g, 29);
  expect(g.stock.iron).toBe(0);
  const s = restore(JSON.stringify(g));
  supply(s, 1);
  expect(s.stock).toMatchObject({ iron: 1, copper: 1, titanium: 0 });
  s.level.drone = 2;
  s.ignoredOres = ['iron'];
  supply(s, 30);
  expect(s.stock).toMatchObject({ iron: 1, copper: 2, titanium: 1 });
  expect(s.mined).toBe(0);
  s.pod.iron = 10;
  send(s);
  expect(buyFleet(s, 'routes')).toBe(true);
  expect(quote(s)).toBe(20);
  expect(fleetCost(s, 'routes')).toBeGreaterThan(1200);
  expect(buyFleet(s, 'routes')).toBe(false);
  manage(s, 41);
  expect(s.career.earned).toBe(20);
  s.pod.iron = 10;
  expect(quote(s)).toBe(22);
  expect(routeMultiplier(10) / routeMultiplier(9)).toBeCloseTo(1.65);
});
it('hydrates old inventories and increases endless freight requirements without replaying rewards', () => {
  const g = newGame();
  Object.assign(g.career, { completed: goals.length, runs: 4, cores: 90 });
  const old = JSON.stringify(g, (key, value) =>
    ['fleet', 'legacy', 'freightCores', 'jump', 'coil', 'ion'].includes(key) ? undefined : value);
  const s = restore(old);
  expect(s.pod.jump).toBe(0);
  expect(s.stock.coil).toBe(0);
  expect(advanceCareer(s, 0)).toBe('');
  expect(objective(s)).toMatchObject({ need: 35, current: 0 });
  s.career.cores += 36;
  advanceCareer(s, 0);
  expect(s.credits).toBe(1260);
  expect(objective(s)).toMatchObject({ need: 40, current: 1 });
  expect(advanceCareer(s, 0)).toBe('');
});
it('reserves power per copy, fires per mount and refits each stored copy once at the shared tier', () => {
  const g = newGame();
  g.credits = 50000;
  g.cooldown = 500;
  expect(order(g, 'bounce', 1)).toBe(true);
  expect(order(g, 'bounce', 1)).toBe(false);
  expect(order(g, 'bounce', 2)).toBe(true);
  expect(order(g, 'bounce', 3)).toBe(false);
  expect(order(g, 'bounce', 1, true)).toBe(true);
  const plan = planned(g);
  expect(power(plan.level, plan.slots, plan.mounts).free).toBe(0);
  expect(plan.level.bounce).toBe(2);
  const s = restore(JSON.stringify(g));
  run(s, 37);
  s.remaining = {};
  s.flights = [];
  s.timers.fill(0);
  run(s, 0.1);
  expect(s.flights.map((f) => f.slot)).toEqual([1, 2]);
  stow(s, 1);
  expect(s.level.bounce).toBe(2);
  stow(s, 2);
  expect(s.level.bounce).toBe(0);
  const saved = restore(JSON.stringify(s));
  const paid = saved.credits;
  expect(order(saved, 'bounce', 3)).toBe(true);
  expect(order(saved, 'bounce', 4)).toBe(true);
  expect(saved.credits).toBe(paid);
  expect(saved.stowed).toEqual([]);
  run(saved, 25);
  expect(saved.level.bounce).toBe(2);
  expect(saved.mounts.filter((id) => id === 'bounce')).toHaveLength(2);
});
it('builds two of every production machine and turns matched ore into jump drives with physical transfers', () => {
  const g = newGame();
  g.cooldown = 1e6;
  g.level.reactor = 30;
  g.level.solar = 10;
  g.credits = 1e6;
  g.slots = Array(12).fill(null);
  g.bays = g.slots.map((_, i) => baseBay(i));
  expect(order(g, 'forge', 0)).toBe(false);
  for (const [i, id] of machines.entries()) {
    expect(order(g, id, i * 2)).toBe(true);
    expect(order(g, id, i * 2 + 1)).toBe(true);
    if (id === 'smelter') {
      expect(order(g, id, 0)).toBe(true);
      expect(order(g, id, 0)).toBe(true);
    }
  }
  run(g, 171);
  expect(g.sell).toEqual(['jump']);
  expect(g.level.forge).toBe(1);
  expect(power(g.level, g.slots).used).toBe(72);
  expect(unit(g, 'jump')).toBeGreaterThan(unit(g, 'ion'));
  g.stock.iron = g.stock.copper = g.stock.titanium = 6;
  g.bots = Array(14).fill(null);
  run(g, 32);
  const s = restore(JSON.stringify(g));
  run(s, 450);
  expect(s.pod.jump).toBe(6);
  expect(s.processed).toBe(48);
  expect(Object.values(s.stock).every((n) => !n)).toBe(true);
  expect(send(s)).toBe(true);
  const expected = quote(s);
  run(s, 41);
  expect(s.career.cores).toBe(6);
  expect(s.career.earned).toBe(expected);
});
