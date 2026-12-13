import {
  expect,
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  DeepSpace,
} from '../src/sim/deepSpace.ts';
import {
  ShipSystems,
} from '../src/sim/flight.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  MaterialYield,
} from '../src/sim/materialYield.ts';
import {
  economicalRoutes,
  precisionApproach,
  solarExposure,
} from '../src/sim/navigationMethods.ts';
import {
  ProductionOrders,
} from '../src/sim/production.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  encounterSite,
  encounterSites,
} from '../src/sim/spaceEncounters.ts';
import {
  TransportBot,
} from '../src/sim/transportBot.ts';

test('reload retains a dispatched robot pickup when another equal-priority job moves ahead', () => {
  const world = createStarterHome(false);
  let orders = new ProductionOrders({ ironOre: 3, ironBar: 0 });
  orders.submit('first', 'smeltIron');
  orders.submit('second', 'smeltIron', { stationId: 'craftBench' });
  orders.transportPreference = (_worker, order) => (order.id === 'second' ? -1 : 0);
  const bot = new TransportBot(world, orders, () => false, 'bot');
  bot.setEnabled(true);
  bot.tick(0.1);
  const savedBot = bot.snapshot();
  expect(savedBot.task?.orderId).toBe('second');
  const save = orders.snapshot();
  orders = new ProductionOrders();
  orders.restore(save);
  const restored = new TransportBot(world, orders, () => false, 'bot');
  expect(() => restored.restore(savedBot)).not.toThrow();
  expect(restored.snapshot()).toEqual(savedBot);
  const task = savedBot.task;
  if (!task) throw new Error('No dispatched task');
  expect(orders.isCurrent(task)).toBe(true);
  expect(orders.restoreTransport({ ...task, workerId: 'duplicate' })).toBe(false);
  expect(orders.restoreTransport({ ...task, action: 'deliver-ore' })).toBe(false);
});

test('finite cargo resumes every input trip without duplicate spending or lost station cargo', () => {
  let orders = new ProductionOrders({ ironOre: 0, ironBar: 2, copperBar: 1 });
  orders.carryCapacity = () => 1;
  orders.submit('frame', 'R09');
  let delivered = 0;
  let pickups = 0;
  for (let step = 0; step < 20 && orders.pendingCount; step++) {
    const task = orders.nextTransport(() => true);
    if (task) {
      expect(orders.arrive(task)).toBe(true);
      if (task.action === 'collect-ore') {
        pickups++;
        expect(orders.carriedQuantity).toBe(1);
      }
      if (task.action === 'deliver-ore') delivered++;
    }
    const save = orders.snapshot();
    orders = new ProductionOrders();
    orders.restore(save);
    orders.carryCapacity = () => 1;
    if (orders.craftingOrder) orders.workCraft(orders.craftingOrder.id, 100);
  }
  expect(pickups).toBe(3);
  expect(delivered).toBe(3);
  expect(orders.pendingCount).toBe(0);
  expect(orders.stock('frame').total).toBe(1);
  expect(orders.stock('ironBar').total).toBe(0);
  expect(orders.stock('copperBar').total).toBe(0);
});

test('a large output batch is physically returned in capacity-limited trips across reload', () => {
  let orders = new ProductionOrders({ ironOre: 5, ironBar: 0 });
  orders.carryCapacity = () => 2;
  orders.submit('batch', 'smeltIron', { batch: 5 });
  let outputTrips = 0;
  for (let step = 0; step < 30 && orders.pendingCount; step++) {
    const task = orders.nextTransport(() => true);
    if (task) {
      expect(orders.arrive(task)).toBe(true);
      if (task.action === 'deliver-bar') outputTrips++;
    }
    orders.tick(1000);
    const save = orders.snapshot();
    orders = new ProductionOrders();
    orders.restore(save);
    orders.carryCapacity = () => 2;
  }
  expect(outputTrips).toBe(3);
  expect(orders.stock('ironBar').total).toBe(5);
  expect(orders.stock('ironOre').total).toBe(0);
  expect(orders.completed).toBe(1);
});

test('precision parts use the shared stock and best-first reservations retain quality through partial pickups', () => {
  const stock = new Inventory({ ironOre: 0, ironBar: 3 });
  stock.restorePrecision({ ironBar: 1 });
  expect(stock.reserveMany('ordinary', [{ material: 'ironBar', quantity: 1 }])).toBe(true);
  expect(stock.reserveMany('precise', [{ material: 'ironBar', quantity: 2 }], true)).toBe(true);
  expect(stock.reservedPrecision('precise')).toBe(1);
  expect(stock.withdrawPart('precise', [{ material: 'ironBar', quantity: 1 }])).toBe(true);
  expect(stock.precisionQuantity('ironBar')).toBe(0);
  expect(stock.view('ironBar')).toEqual({ total: 2, reserved: 2, available: 0 });
  expect(stock.withdraw('ordinary', 'ironBar', 1)).toBe(true);
  expect(stock.withdraw('precise', 'ironBar', 1)).toBe(true);
  expect(stock.view('ironBar').total).toBe(0);
  expect(() => stock.restorePrecision({ ironBar: 1 })).toThrow('Invalid precision stock');
});

test('a precision output is assigned once, physically delivered and preserved in the save', () => {
  let orders = new ProductionOrders({ ironOre: 0, ironBar: 2, copperBar: 1 });
  orders.precisionChance = () => 1;
  orders.submit('precise-frame', 'R09');
  for (let step = 0; step < 10 && orders.pendingCount; step++) {
    const task = orders.nextTransport(() => true);
    if (task) orders.arrive(task);
    if (orders.craftingOrder) orders.workCraft(orders.craftingOrder.id, 100);
    const save = orders.snapshot();
    orders = new ProductionOrders();
    orders.restore(save);
    orders.precisionChance = () => 1;
  }
  expect(orders.snapshot().precision).toEqual({ frame: 1 });
  expect(orders.stock('frame').total).toBe(1);
  expect(orders.completed).toBe(1);
});

test('precision follows the actual crafter rather than the worker who delivered ingredients', () => {
  const orders = new ProductionOrders({ ironOre: 0, ironBar: 2, copperBar: 1, silicates: 1 });
  const observed: [string, boolean][] = [];
  orders.precisionChance = (order, automated) => {
    observed.push([order.recipeId, automated]);
    return 0;
  };
  orders.submit('human-craft', 'R09');
  for (let step = 0; step < 2; step++) {
    const task = orders.nextTransport(() => true, 'pip');
    if (!task) throw new Error('No robotic ingredient delivery');
    expect(orders.arrive(task)).toBe(true);
  }
  orders.workCraft('human-craft', 100, true, () => false, 'primary');
  orders.submit('autonomous-glass', 'R08');
  for (let step = 0; step < 6 && orders.get('autonomous-glass')?.status !== 'smelting'; step++) {
    const task = orders.nextTransport(() => true);
    if (task) orders.arrive(task);
  }
  orders.tick(100);
  expect(observed).toEqual([
    ['R09', false],
    ['R08', true],
  ]);
});

test('mining yield carries fractions through reload without changing raw source mass', () => {
  let bonus = new MaterialYield();
  let delivered = 0;
  for (let raw = 0; raw < 12; raw++) {
    delivered += bonus.collect('copperOre', 1, 0.25);
    const save = bonus.snapshot();
    bonus = new MaterialYield();
    bonus.restore(save);
  }
  expect(delivered).toBe(15);
  expect(bonus.snapshot().copperOre).toBe(0);
  expect(() => bonus.restore({ copperOre: 1 })).toThrow('Invalid mining yield remainder');
});

test('navigation compares collision-free routes, estimates charging and weights actual sunlight', () => {
  const start = { x: 0, y: 0 };
  const end = { x: 2000, y: 0 };
  const hull = [{ x: -10, y: -10, width: 20, height: 20 }];
  const routes = economicalRoutes(start, [end], hull, [], 2, 200);
  expect(routes.length).toBeGreaterThanOrEqual(2);
  expect(routes[0]?.distance).toBe(2000);
  expect(routes[0]?.chargingStops).toBeGreaterThan(0);
  const sunlit = economicalRoutes(start, [end], hull, [], 3, 200);
  expect(sunlit[0]?.energy).toBeLessThan(routes[0]?.energy ?? 0);
  expect(
    solarExposure({ x: 100, y: 100 }, [
      {
        id: 'planet',
        kind: 'planet',
        name: 'Planet',
        position: { x: 0, y: 0 },
        radius: 100,
        stock: 1,
        deepStock: 0,
      },
    ]),
  ).toBe(0.4);
  expect(
    solarExposure({ x: -100, y: -100 }, [
      {
        id: 'planet',
        kind: 'planet',
        name: 'Planet',
        position: { x: 0, y: 0 },
        radius: 100,
        stock: 1,
        deepStock: 0,
      },
    ]),
  ).toBe(1);
});

test('an economical pilot preserves a charging stop through reload and resumes after charging', () => {
  const world = createStarterHome(false);
  let systems = new ShipSystems(world, true);
  const initial = systems.snapshot();
  initial.batteryCharge = 0;
  systems.restore(initial);
  systems.economicalPilot = () => 2;
  const target = systems.target('asteroid');
  if (!target) throw new Error('No asteroid');
  systems.universe.scan(target.position);
  expect(systems.setAuto('asteroid')).toBe(true);
  systems.tick(0.1, false);
  expect(systems.navigation.charging).toBe(true);
  const checkpoint = systems.snapshot();
  systems = new ShipSystems(world, true);
  systems.economicalPilot = () => 2;
  systems.restore(checkpoint);
  expect(systems.navigation.charging).toBe(true);
  systems.settleBattery(100, systems.generation, 0);
  systems.tick(0.1, false);
  expect(systems.navigation.charging).toBe(false);
  expect(systems.speed).toBeGreaterThan(0);
});

test('two physical cargo owners can exchange at a shared stop without recreating their loads', () => {
  const orders = new ProductionOrders({ ironOre: 0, ironBar: 4, copperBar: 2 });
  orders.submit('first-frame', 'R09');
  orders.submit('second-frame', 'R09', { stationId: 'machine:2' });
  const first = orders.nextTransport(() => true, 'primary');
  if (!first) throw new Error('No first load');
  orders.arrive(first);
  const second = orders.nextTransport(() => true, 'pip');
  if (!second) throw new Error('No second load');
  orders.arrive(second);
  const stock = orders.snapshot().stock;
  expect(orders.exchangeCargo('primary', 'pip', 2)).toBe(false);
  expect(orders.exchangeCargo('primary', 'pip', 1)).toBe(true);
  expect(orders.cargoFor('primary')?.id).toBe('second-frame');
  expect(orders.cargoFor('pip')?.id).toBe('first-frame');
  expect(orders.snapshot().stock).toEqual(stock);
  const restored = new ProductionOrders();
  restored.restore(orders.snapshot());
  expect(restored.cargoFor('pip')?.id).toBe('first-frame');
});

test('precision approaches finish on an actual reachable scan side', () => {
  const target = {
    id: 'wreck',
    kind: 'wreck' as const,
    name: 'Wreck',
    position: { x: 600, y: 0 },
    radius: 40,
    stock: 1,
    deepStock: 0,
  };
  const route = precisionApproach(
    { x: 0, y: 0 },
    target,
    [{ x: -10, y: -10, width: 20, height: 20 }],
    [target],
  );
  expect(route.length).toBeGreaterThan(0);
  const dock = route.at(-1);
  if (!dock) throw new Error('Missing precision dock');
  expect(dock.x).toBeLessThan(target.position.x);
  expect(dock.x).toBeGreaterThan(500);
});

test('signal specialists distinguish echoes and cross-correlate two independent transmissions across reload', () => {
  let space = new DeepSpace();
  space.signalHunter = () => 3;
  const sites = encounterSites({ x: -250000, y: -250000, width: 500000, height: 500000 }).filter(
    (site) => site.type === 'transmission',
  );
  const [first, second] = sites;
  if (!first || !second) throw new Error('Missing independent transmitters');
  const context = (position: { x: number; y: number }, time: number) => ({
    position,
    time,
    velocity: { x: 0, y: 0 },
    radarRange: 1800,
  });
  space.advance(0.1, context(first.anchor, 22));
  space.advance(0.1, context(second.anchor, 22));
  expect(space.scan(first.id, context(first.anchor, 22))).toBe(true);
  expect(space.scan(second.id, context(second.anchor, 22))).toBe(true);
  expect(space.readContact(first.id, context(first.anchor, 26))?.nextScanIn).toBe(5);
  expect(space.readContact(first.id, context(first.anchor, 26))?.signalClass).toBe('independent');
  const ghost = encounterSite('encounter:ghostSignal:0:-1');
  if (!ghost) throw new Error('No echo source');
  expect(space.readContact(ghost.id, context(ghost.anchor, 26))?.signalClass).toBe('echo');
  const save = space.snapshot();
  space = new DeepSpace();
  space.signalHunter = () => 3;
  space.restore(save);
  expect(space.readContact(first.id, context(first.anchor, 26))?.fragments).toBe(1);
});

test('advanced branches survive a session reload and do not copy crew numeric carry bonuses onto robots', () => {
  let session = new CrewSession(createStarterHome(false));
  const save = session.snapshot();
  if (!save.crewXp) throw new Error('No skills');
  for (const skill of [
    'mechanics',
    'crafting',
    'piloting',
    'mining',
    'exploration',
    'robotics',
    'logistics',
    'research',
  ] as const)
    save.crewXp[skill] = 7140;
  session.restore(save);
  expect(session.chooseSkillBranch('robotics', 'b')).toBe(true);
  expect(session.chooseSkillBranch('logistics', 'b')).toBe(true);
  expect(session.chooseSkillBranch('exploration', 'a')).toBe(true);
  expect(session.industryRobots.coordinatorTier()).toBe(3);
  expect(session.industryRobots.routerTier()).toBe(3);
  expect(session.deepSpace?.archive.signalHunter()).toBe(3);
  expect(session.carryingCapacity('primary')).toBeGreaterThan(session.carryingCapacity('pip'));
  const saved = session.snapshot();
  session = new CrewSession(createStarterHome(false));
  session.restore(saved);
  expect(session.industryRobots.coordinatorTier()).toBe(3);
  expect(session.deepSpace?.archive.signalHunter()).toBe(3);
});
