import {
  expect,
  test,
} from 'vitest';

import {
  expansionEquipment,
} from '../src/content/expansionEquipment.ts';
import {
  createStarterHome,
  stationFor,
} from '../src/content/home.ts';
import {
  catalogInputs,
  industryRecipes,
  industryUpgrades,
  originalCatalog,
  technologies,
} from '../src/content/industryCatalog.ts';
import {
  industryRooms,
} from '../src/content/industryRooms.ts';
import {
  materialIds,
} from '../src/content/materials.ts';
import {
  recipeFor,
  recipeInputs,
} from '../src/content/recipes.ts';
import {
  BuildQueue,
} from '../src/sim/buildQueue.ts';
import {
  planConstruction,
  suggestedPlacement,
} from '../src/sim/constructionLayout.ts';
import {
  ShipSystems,
} from '../src/sim/flight.ts';
import {
  Industry,
} from '../src/sim/industry.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  ProductionOrders,
} from '../src/sim/production.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

function transport(orders: ProductionOrders, station: string): void {
  const task = orders.nextTransport(() => true);
  expect(task?.stationId).toBe(station);
  if (!task) throw new Error('Missing physical transport');
  expect(orders.arrive(task)).toBe(true);
  expect(orders.arrive(task)).toBe(false);
}

function until(session: CrewSession, done: () => boolean): void {
  for (let step = 0; step < 6000 && !done(); step++) session.tick(0.1);
  expect(done(), session.status + '\n' + JSON.stringify(session.snapshot().production.orders)).toBe(
    true,
  );
}

test('all original recipes and technologies retain exact costs, times and dependencies', () => {
  expect(materialIds).toHaveLength(37);
  expect(Object.keys(industryRooms)).toHaveLength(42);
  expect(industryRecipes).toHaveLength(79);
  expect(technologies).toHaveLength(29);
  expect(industryUpgrades).toHaveLength(19);
  for (const source of originalCatalog.recipes) {
    const recipe = recipeFor(source.id as `R${number}`);
    expect(recipeInputs(recipe)).toEqual(catalogInputs(source.inputs));
    expect(recipe.durationSeconds).toBe(source.seconds);
    expect(recipe.powerWatts).toBe(source.power * 15);
  }
  const visited = new Set<string>();
  function visit(id: string, path: string[]): void {
    expect(path).not.toContain(id);
    const tech = technologies.find((entry) => entry.id === id);
    expect(tech).toBeDefined();
    if (visited.has(id)) return;
    for (const dependency of tech?.requires ?? []) visit(dependency, [...path, id]);
    visited.add(id);
  }
  for (const tech of technologies) visit(tech.id, []);
});

test('multi-material reservations and withdrawals are atomic, idempotent and shared with construction', () => {
  const stock = new Inventory({ ironOre: 0, ironBar: 2, copperBar: 1 });
  const costs = [
    { material: 'ironBar' as const, quantity: 2 },
    { material: 'copperBar' as const, quantity: 1 },
  ];
  expect(stock.reserve('construction', 'copperBar', 1)).toBe(true);
  expect(stock.reserveMany('frame', costs)).toBe(false);
  expect(stock.view('ironBar').reserved).toBe(0);
  stock.release('construction');
  expect(stock.reserveMany('frame', costs)).toBe(true);
  expect(stock.reserveMany('frame', [...costs].reverse())).toBe(true);
  expect(stock.withdraw('frame', 'ironBar', 2)).toBe(false);
  expect(stock.view('copperBar').total).toBe(1);
  expect(stock.withdrawMany('frame', costs)).toBe(true);
  expect(stock.withdrawMany('frame', costs)).toBe(false);
  expect(stock.totalUnits).toBe(0);
});

test('two transport workers own different loads and resume both after saving', () => {
  const orders = new ProductionOrders({ ironOre: 0, ironBar: 2, copperBar: 1, silicates: 1 });
  orders.submit('glass', 'R08', { stationId: 'machine:furnace' });
  orders.submit('frame', 'R09', { stationId: 'machine:bench' });
  const a = orders.nextTransport(() => true, 'robot-a');
  if (!a) throw new Error('Missing first load');
  expect(orders.claimTransport(a)).toBe(true);
  const b = orders.nextTransport(() => true, 'robot-b');
  if (!b) throw new Error('Missing second load');
  expect(a.orderId).not.toBe(b.orderId);
  expect(orders.claimTransport(b)).toBe(true);
  expect(orders.arrive(a)).toBe(true);
  expect(orders.arrive(b)).toBe(true);
  expect(orders.carriedMaterialFor('robot-a')).toBe('silicates');
  expect(orders.carriedMaterialFor('robot-b')).toBe('ironBar');
  const saved = orders.snapshot();
  const restored = new ProductionOrders();
  restored.restore(saved);
  expect(restored.snapshot()).toEqual(saved);
  const deliverA = restored.nextTransport(() => true, 'robot-a');
  const deliverB = restored.nextTransport(() => true, 'robot-b');
  if (!deliverA || !deliverB) throw new Error('Missing delivery custody');
  expect(restored.arrive({ ...deliverA, workerId: 'robot-b' })).toBe(false);
  expect(restored.arrive(deliverA)).toBe(true);
  expect(restored.arrive(deliverB)).toBe(true);
  expect(restored.activeOrders).toHaveLength(2);
  expect(restored.stock('ironBar').total).toBe(0);
  expect(restored.stock('copperBar').total).toBe(0);
});

test('two manufactured haulers use physical paths, slots and independently saved batteries', () => {
  let session = new CrewSession(createStarterHome(false));
  const saved = session.snapshot();
  saved.production.stock = {
    ironOre: 20,
    ironBar: 100,
    copperBar: 100,
    glass: 20,
    silicates: 10,
    frame: 30,
    circuit: 30,
    driveUnit: 10,
  };
  if (!saved.industry) throw new Error('Missing industrial state');
  saved.industry.technologies = technologies.map((tech) => tech.id);
  session.restore(saved);
  session.director.setClock(420);
  function manufacture(recipe: 'R22' | 'R24' | 'R25'): void {
    const kind = recipeFor(recipe).installs;
    const installed = session.industry.installed.filter((machine) => machine.kind === kind).length;
    expect(session.shipRooms.some((room) => session.requestIndustryRecipe(recipe, room.id))).toBe(
      true,
    );
    // Poll the commissioned instances; serializing the entire game on every simulation step
    // made this physical integration test exceed its unchanged five-second budget on CI.
    until(
      session,
      () =>
        session.industry.installed.filter((machine) => machine.kind === kind).length ===
        installed + 1,
    );
  }
  manufacture('R22');
  manufacture('R24');
  manufacture('R25');
  manufacture('R25');
  expect(session.industryRobots.readout).toHaveLength(2);
  expect(session.robotCapacity?.maximum).toBe(4);
  session.director.setClock(0);
  expect(session.requestIndustryRecipe('R08', 'smelter')).toBe(true);
  expect(session.requestIndustryRecipe('R09', 'makerLab')).toBe(true);
  until(session, () => session.industryRobots.readout.some((robot) => !!robot.cargo));
  const transit = session.snapshot();
  const carrierIds = transit.production.orders
    .filter((order) => order.carrierId)
    .map((order) => order.carrierId);
  expect(carrierIds.length).toBeGreaterThan(0);
  session = new CrewSession(createStarterHome(false));
  session.restore(transit);
  expect(session.snapshot().industryRobots).toEqual(transit.industryRobots);
  until(session, () =>
    session
      .snapshot()
      .production.orders.some((order) => order.recipeId === 'R09' && order.status === 'smelting'));
  expect(session.industryRobots.readout.every((robot) => robot.slot === 'active')).toBe(true);
});

test('different installed machines process concurrently while each machine keeps its own queue', () => {
  const stock = new Inventory({ ironOre: 0, ironBar: 4, copperBar: 2, silicates: 1 });
  let orders = new ProductionOrders(undefined, stock);
  orders.submit('glass', 'R08', { stationId: 'machine:furnace' });
  orders.submit('frame', 'R09', { stationId: 'machine:bench' });
  orders.submit('next-frame', 'R09', { stationId: 'machine:bench' });
  transport(orders, 'coffin');
  transport(orders, 'machine:furnace');
  transport(orders, 'coffin');
  transport(orders, 'machine:bench');
  expect(orders.nextTransport(() => true)).toBeNull();
  orders.tick(3);
  orders.workCraft('frame', 3);
  expect(orders.get('glass')?.progressSeconds).toBe(3);
  expect(orders.get('frame')?.progressSeconds).toBe(3);
  const saved = orders.snapshot();
  orders = new ProductionOrders();
  orders.restore(saved);
  orders.tick(100);
  orders.workCraft('frame', 100);
  transport(orders, 'machine:furnace');
  transport(orders, 'coffin');
  transport(orders, 'machine:bench');
  transport(orders, 'coffin');
  expect(orders.stock('glass').total).toBe(1);
  expect(orders.stock('frame').total).toBe(1);
  expect(orders.get('next-frame')?.status).toBe('reserved');
  expect(orders.stock('ironBar').reserved).toBe(2);
  const before = orders.snapshot();
  const corrupt = structuredClone(before);
  const firstOrder = corrupt.orders[0];
  if (!firstOrder) throw new Error('Missing fixture');
  firstOrder.recipeId = 'R999';
  expect(() => orders.restore(corrupt)).toThrow();
  expect(orders.snapshot()).toEqual(before);
});

test('new room blueprints exceed twelve rooms and allow repeated special rooms', () => {
  const stock = new Inventory({ ironOre: 0, ironBar: 30 });
  const world = createStarterHome(false);
  const queue = new BuildQueue(stock, world);
  for (let index = 0; index < 20; index++) queue.add('industry-workshop');
  queue.add('robotBay');
  queue.add('robotBay');
  const saved = queue.snapshot();
  queue.restore(saved);
  expect(queue.rows).toHaveLength(22);
});

test('a second physical furnace runs a different metal recipe alongside the original furnace', () => {
  const world = createStarterHome(false);
  for (const kind of ['corridor-straight', 'industry-smelter'] as const) {
    const placement = suggestedPlacement(world, kind, kind);
    if (!placement) throw new Error('Missing test expansion placement');
    const plan = planConstruction(world, { ...placement, id: kind, kind });
    if (!plan) throw new Error('Invalid test expansion geometry');
    Object.assign(world, plan.ship);
  }
  const stock = new Inventory({ ironOre: 3, copperOre: 2, ironBar: 10, copperBar: 10 });
  const orders = new ProductionOrders(undefined, stock);
  const industry = new Industry(world, stock, orders);
  industry.sync();
  expect(industry.submit('R02', 'module-industry-smelter')).toBe(true);
  const build = orders.pending[0];
  if (!build) throw new Error('Missing furnace installation');
  transport(orders, 'coffin');
  transport(orders, build.stationId);
  orders.workCraft(build.id, 1000, true, (recipe, order) => industry.complete(recipe, order));
  expect(industry.submit('R06', 'smelter', 'furnace')).toBe(true);
  expect(industry.submit('R07', 'storage', build.stationId)).toBe(true);
  transport(orders, 'coffin');
  transport(orders, 'furnace');
  transport(orders, 'coffin');
  transport(orders, build.stationId);
  orders.tick(2);
  expect(orders.activeOrders.map((order) => order.progressSeconds)).toEqual([2, 2]);
  const saved = orders.snapshot();
  orders.restore(saved);
  expect(orders.snapshot()).toEqual(saved);
  orders.tick(1000);
  expect(orders.activeOrders.every((order) => order.status === 'ready-output')).toBe(true);
  transport(orders, 'furnace');
  transport(orders, 'coffin');
  transport(orders, build.stationId);
  transport(orders, 'coffin');
  expect(stock.view('ironBar').total).toBe(7);
  expect(stock.view('copperBar').total).toBe(9);
  expect(industry.setAutomatic('furnace', 'R08')).toBe(true);
  expect(industry.setAutomatic(build.stationId, 'R07')).toBe(true);
  const preferences = industry.snapshot();
  industry.restore(preferences);
  expect(industry.machine('furnace')?.autoRecipeId).toBe('R08');
  expect(industry.machine(build.stationId)?.autoRecipeId).toBe('R07');
  orders.receiveMaterial('silicates', 1);
  industry.automate(true);
  expect(orders.pending.map((order) => order.recipeId)).toEqual(['R08', 'R07']);
  expect(orders.manualPendingCount).toBe(0);
});

test('idle machine automation releases uncollected reservations for a new manual order', () => {
  const orders = new ProductionOrders({ ironOre: 0, ironBar: 2, copperBar: 1 });
  orders.submit('auto-machine-1', 'R09', { stationId: 'craftBench' });
  expect(orders.manualPendingCount).toBe(0);
  expect(orders.stock('ironBar').reserved).toBe(2);
  orders.submit('manual-frame', 'R09', { stationId: 'craftBench' });
  expect(orders.get('auto-machine-1')?.status).toBe('cancelled');
  expect(orders.get('manual-frame')?.status).toBe('reserved');
  expect(orders.manualPendingCount).toBe(1);
});

test('a workbench automatic component waits for idle crew before active crafting', () => {
  const orders = new ProductionOrders({ ironOre: 0, ironBar: 2, copperBar: 1 });
  let idle = true;
  orders.canServiceBackground = () => idle;
  orders.submit('auto-machine-1', 'R09', { stationId: 'craftBench' });
  transport(orders, 'coffin');
  transport(orders, 'craftBench');
  idle = false;
  expect(orders.craftingOrder).toBeUndefined();
  expect(orders.workCraft('auto-machine-1', 100)).toBe(false);
  expect(orders.get('auto-machine-1')?.progressSeconds).toBe(0);
  idle = true;
  expect(orders.craftingOrder?.id).toBe('auto-machine-1');
  expect(orders.workCraft('auto-machine-1', 100)).toBe(true);
  transport(orders, 'craftBench');
  transport(orders, 'coffin');
  expect(orders.stock('frame').total).toBe(1);
});

test('an automatic carried load survives a busy queue and reload; its output waits for idle service', () => {
  const orders = new ProductionOrders({ ironOre: 0, ironBar: 0, silicates: 1 });
  let idle = true;
  orders.canServiceBackground = () => idle;
  orders.submit('auto-machine-1', 'R08', { stationId: 'furnace' });
  transport(orders, 'coffin');
  const saved = orders.snapshot();
  idle = false;
  orders.restore(saved);
  transport(orders, 'furnace');
  orders.tick(100);
  expect(orders.get('auto-machine-1')?.status).toBe('ready-output');
  expect(orders.nextTransport(() => true)).toBeNull();
  expect(orders.stock('glass').total).toBe(0);
  idle = true;
  transport(orders, 'furnace');
  transport(orders, 'coffin');
  expect(orders.stock('glass').total).toBe(1);
});

test('a waiting manual component can collect glass from an already paid automatic batch', () => {
  const orders = new ProductionOrders({ ironOre: 0, ironBar: 0, copperBar: 2, silicates: 1 });
  orders.canServiceBackground = () => orders.manualPendingCount === 0;
  orders.submit('auto-machine-1', 'R08', { stationId: 'furnace' });
  transport(orders, 'coffin');
  transport(orders, 'furnace');
  orders.tick(100);
  orders.submit('manual-circuit', 'R10', { stationId: 'craftBench' });
  expect(orders.get('manual-circuit')?.status).toBe('waiting-materials');
  transport(orders, 'furnace');
  transport(orders, 'coffin');
  expect(orders.get('manual-circuit')?.status).toBe('reserved');
  expect(orders.stock('glass').reserved).toBe(1);
  expect(orders.manualPendingCount).toBe(1);
});

test('Auto can be configured with a full Work queue and makes glass without occupying a slot', () => {
  let session = new CrewSession(createStarterHome(false));
  const initial = session.snapshot();
  initial.production.stock = { ironOre: 0, ironBar: 2, silicates: 3 };
  session.restore(initial);
  session.director.setClock(420);
  for (let index = 0; index < session.director.capacity; index++)
    expect(session.director.enqueue('coffee')).toBe(true);
  expect(session.canOrder).toBe(false);
  expect(session.setIndustryAutomatic('furnace', 'R08')).toBe(true);
  session.tick(0.1);
  expect(session.snapshot().production.orders).toHaveLength(0);
  for (const order of session.director.queue) session.director.cancel(order.id);
  until(session, () =>
    session.snapshot().production.orders.some((order) => order.status === 'carrying-ore'));
  expect(session.usedCapacity).toBe(0);
  expect(session.productionRows).toHaveLength(0);
  const carrying = session.snapshot();
  session = new CrewSession(createStarterHome(false));
  session.restore(carrying);
  expect(session.industry.machine('furnace')?.autoRecipeId).toBe('R08');
  expect(session.setIndustryAutomatic('furnace', null)).toBe(true);
  until(session, () => session.materialStock.glass.total === 1);
  for (let step = 0; step < 300; step++) session.tick(0.1);
  expect(session.materialStock.glass.total).toBe(1);
  expect(session.usedCapacity).toBe(0);
  expect(session.industry.machine('furnace')?.autoRecipeId).toBeUndefined();
});

test('idle machine production does not wake Callum for a new load at night', () => {
  const session = new CrewSession(createStarterHome(false));
  const initial = session.snapshot();
  initial.production.stock = { ironOre: 0, ironBar: 0, silicates: 2 };
  session.restore(initial);
  session.director.setClock(0);
  expect(session.setIndustryAutomatic('furnace', 'R08')).toBe(true);
  session.tick(0.1);
  expect(session.director.phase).toBe('sleep');
  expect(session.snapshot().production.orders[0]?.status).toBe('reserved');
  expect(session.usedCapacity).toBe(0);
});

test('a damaged automatic machine can receive physical repair service without discarding its batch', () => {
  const world = createStarterHome(false);
  const stock = new Inventory({ ironOre: 0, ironBar: 0, silicates: 1, serviceKit: 1 });
  const orders = new ProductionOrders(undefined, stock);
  const industry = new Industry(world, stock, orders);
  industry.sync();
  orders.poweredFor = (order) => industry.operational(order);
  orders.canServiceBackground = () => orders.manualPendingCount === 0;
  industry.setAutomatic('furnace', 'R08');
  industry.automate(true);
  transport(orders, 'coffin');
  transport(orders, 'furnace');
  industry.damage('furnace', 1);
  expect(industry.repair('furnace')).toBe(true);
  const repair = orders.pending.find((order) => order.recipeId === 'Z1');
  if (!repair) throw new Error('Missing service job');
  transport(orders, 'coffin');
  transport(orders, 'furnace');
  const checkpoint = orders.snapshot();
  orders.restore(checkpoint);
  expect(orders.snapshot()).toEqual(checkpoint);
  orders.workCraft(repair.id, 1000, true, (id, order) => industry.complete(id, order));
  expect(industry.machine('furnace')?.health).toBe(1);
  orders.tick(100);
  transport(orders, 'furnace');
  transport(orders, 'coffin');
  expect(stock.view('glass').total).toBe(1);
  expect(stock.view('serviceKit').total).toBe(0);
});

test('an order short of a known ingredient waits without partially reserving other ingredients', () => {
  const world = createStarterHome(false);
  const stock = new Inventory({ ironOre: 0, ironBar: 2, copperBar: 1 });
  const orders = new ProductionOrders(undefined, stock);
  const industry = new Industry(world, stock, orders);
  industry.sync();
  industry.restore({ ...industry.snapshot(), technologies: ['T00', 'T01'] });
  stock.reserve('other', 'copperBar', 1);
  stock.withdraw('other', 'copperBar', 1);
  expect(industry.submit('R09', 'makerLab')).toBe(true);
  expect(orders.pending[0]?.status).toBe('waiting-materials');
  expect(stock.view('ironBar').reserved).toBe(0);
  orders.receiveMaterial('copperBar', 1);
  expect(orders.pending[0]?.status).toBe('reserved');
  expect(stock.view('ironBar').reserved).toBe(2);
});

test('warp consumes connected coolant and its dedicated reserve only after a mapped safe jump', () => {
  const world = createStarterHome(false);
  for (const [index, kind] of [
    'corridor-straight',
    'corridor-straight',
    'corridor-straight',
    'industry-foundry',
  ].entries()) {
    const buildKind = kind as 'corridor-straight' | 'industry-foundry';
    const id = buildKind === 'industry-foundry' ? buildKind : 'warp-access-' + index;
    const placement = suggestedPlacement(world, buildKind, id);
    const plan = placement && planConstruction(world, { ...placement, id, kind: buildKind });
    if (!plan) throw new Error('Missing warp test room');
    Object.assign(world, plan.ship);
  }
  const stock = new Inventory({
    ironOre: 0,
    ironBar: 30,
    copperBar: 30,
    glass: 10,
    phaseLens: 3,
    fluxCoil: 3,
    titaniumAlloy: 3,
    heatSink: 2,
    coolant: 2,
  });
  const orders = new ProductionOrders(undefined, stock);
  const industry = new Industry(world, stock, orders);
  industry.sync();
  const ready = industry.snapshot();
  ready.technologies = technologies.map((tech) => tech.id);
  industry.restore(ready);
  function install(recipe: 'R50' | 'R30' | 'R31'): string {
    expect(industry.submit(recipe, 'module-industry-foundry')).toBe(true);
    const order = orders.pending[0];
    if (!order) throw new Error('Missing warp installation');
    transport(orders, 'coffin');
    transport(orders, order.stationId);
    orders.workCraft(order.id, 1000, true, (id, work) => industry.complete(id, work));
    return order.stationId;
  }
  const drive = install('R50');
  const tank = install('R30');
  install('R31');
  expect(industry.assignFluid(tank, 'coolant')).toBe(true);
  industry.settlePower(60, 120);
  expect(industry.machine(drive)?.charge).toBe(7200);
  const systems = new ShipSystems(world, true);
  const target = systems.target('wreck');
  if (!target) throw new Error('Missing mapped destination');
  systems.universe.scan(target.position);
  expect(industry.warp(systems, 'wreck')).toBe(false);
  expect(stock.view('coolant').total).toBe(2);
  expect(industry.connect(drive, tank, 'coolant')).toBe(true);
  expect(industry.warp(systems, 'unknown')).toBe(false);
  expect(industry.machine(drive)?.charge).toBe(7200);
  expect(industry.warp(systems, 'wreck')).toBe(true);
  expect(industry.machine(drive)?.charge).toBe(0);
  expect(stock.view('coolant').total).toBe(0);
  expect(industry.warp(systems, 'wreck')).toBe(false);
});

test('Callum physically delivers multi-resource components and completes laboratory research after reload', () => {
  let session = new CrewSession(createStarterHome(false));
  const saved = session.snapshot();
  saved.production.stock = {
    ironOre: 0,
    ironBar: 20,
    copperBar: 20,
    silicates: 8,
    glass: 5,
    scrap: 2,
  };
  session.restore(saved);
  session.director.setClock(420);
  expect(session.requestIndustryRecipe('T01', 'makerLab')).toBe(true);
  until(session, () => session.industry.hasTechnology('T01'));
  const researchBefore = session.snapshot().crewXp?.research ?? 0;
  expect(session.requestIndustryRecipe('R09', 'makerLab')).toBe(true);
  until(session, () =>
    session
      .snapshot()
      .production.orders.some((order) => order.recipeId === 'R09' && order.progressSeconds > 1));
  const midway = session.snapshot();
  session = new CrewSession(createStarterHome(false));
  session.restore(midway);
  until(session, () => session.materialStock.frame.total === 1);
  expect(session.materialStock.ironBar.total).toBe(18);
  expect(session.materialStock.copperBar.total).toBe(19);
  expect(session.requestIndustryRecipe('T03', 'makerLab')).toBe(true);
  until(session, () => session.industry.hasTechnology('T03'));
  expect(session.materialStock.glass.total).toBe(4);
  expect(session.snapshot().crewXp?.research).toBeCloseTo(researchBefore + 60);
});

test('separately installed machines keep physical IDs, placement and partially completed construction', () => {
  const world = createStarterHome(false);
  let session = new CrewSession(world);
  const saved = session.snapshot();
  saved.production.stock = { ironOre: 0, ironBar: 30, copperBar: 20 };
  session.restore(saved);
  session.director.setClock(420);
  expect(session.requestIndustryRecipe('R01', 'storage')).toBe(true);
  const planned = session.industry
    .snapshot()
    .machines.find((machine) => machine.id.startsWith('machine:'));
  expect(planned?.installed).toBe(false);
  if (!planned) throw new Error('Missing installation');
  expect(stationFor(planned.id, world)?.tiles).toEqual([planned.approach]);
  until(session, () =>
    session
      .snapshot()
      .production.orders.some((order) => order.recipeId === 'R01' && order.progressSeconds > 2));
  const midway = session.snapshot();
  session = new CrewSession(createStarterHome(false));
  session.restore(midway);
  until(session, () => session.industry.machine(planned.id)?.installed === true);
  expect(session.materialStock.ironBar.total).toBe(28);
  expect(session.materialStock.copperBar.total).toBe(19);
  const after = session.snapshot();
  const corrupt = structuredClone(after);
  const firstMachine = corrupt.industry?.machines[0];
  if (corrupt.industry && firstMachine)
    corrupt.industry.machines.push(structuredClone(firstMachine));
  expect(() => session.restore(corrupt)).toThrow();
  expect(session.snapshot()).toEqual(after);
});

test('unique salvage retains its identity and properties and never enters consumable stock', () => {
  const session = new CrewSession(createStarterHome(false));
  session.industry.salvage('wreck:sample');
  const first = session.industry.snapshot();
  session.industry.salvage('wreck:sample');
  expect(session.industry.snapshot()).toEqual(first);
  expect(first.finds).toHaveLength(1);
  const saved = session.snapshot();
  const restored = new CrewSession(createStarterHome(false));
  restored.restore(saved);
  expect(restored.industry.items).toEqual(first.finds);
  expect(restored.materialStock.brokenBoard.total).toBe(1);
  expect(restored.materialStock.robotParts.total).toBe(1);
});

test('refinery reserves both solids and tank inputs, stops on disconnection and fills only its output tank', () => {
  const world = createStarterHome(false);
  const stock = new Inventory({
    ironOre: 0,
    ironBar: 100,
    copperBar: 100,
    glass: 100,
    frame: 100,
    circuit: 100,
    cloudGas: 2,
    waterIce: 1,
  });
  const orders = new ProductionOrders(undefined, stock);
  const industry = new Industry(world, stock, orders);
  industry.sync();
  const state = industry.snapshot();
  state.technologies = technologies.map((tech) => tech.id);
  industry.restore(state);
  orders.canFeed = (order) => industry.feedAvailable(order);
  orders.canReceive = (order) => industry.canReceive(order);
  orders.poweredFor = (order) => industry.operational(order);
  function install(id: 'R30' | 'R31' | 'R32'): string {
    const previous = new Set(industry.snapshot().machines.map((machine) => machine.id));
    const queued = world.rooms.some((room) => industry.submit(id, room.id));
    expect(queued).toBe(true);
    const machine = industry.snapshot().machines.find((entry) => !previous.has(entry.id));
    if (!machine) throw new Error('Missing installed instance');
    transport(orders, 'coffin');
    transport(orders, machine.id);
    const work = orders.craftingOrder;
    if (!work) throw new Error('Missing installation work');
    expect(
      orders.workCraft(work.id, 1000, true, (recipe, order) => industry.complete(recipe, order)),
    ).toBe(true);
    return machine.id;
  }
  const input = install('R30');
  const output = install('R30');
  install('R31');
  install('R31');
  const refinery = install('R32');
  expect(industry.assignFluid(input, 'cloudGas')).toBe(true);
  expect(industry.assignFluid(output, 'driveFuel')).toBe(true);
  expect(industry.connect(refinery, input, 'cloudGas')).toBe(true);
  expect(industry.connect(refinery, output, 'driveFuel')).toBe(true);
  expect(industry.submit('R69', 'storage', refinery)).toBe(true);
  expect(stock.view('cloudGas')).toEqual({ total: 2, reserved: 2, available: 0 });
  transport(orders, 'coffin');
  expect(stock.view('waterIce').total).toBe(0);
  expect(stock.view('cloudGas').total).toBe(2);
  expect(industry.disconnect(refinery, input)).toBe(true);
  const delivery = orders.nextTransport(() => true);
  if (!delivery) throw new Error('Missing solid delivery');
  expect(orders.arrive(delivery)).toBe(false);
  const saved = orders.snapshot();
  orders.restore(saved);
  expect(stock.view('cloudGas').reserved).toBe(2);
  expect(industry.connect(refinery, input, 'cloudGas')).toBe(true);
  expect(orders.arrive(delivery)).toBe(true);
  expect(stock.view('cloudGas').total).toBe(0);
  orders.tick(3);
  expect(industry.disconnect(refinery, output)).toBe(true);
  const before = orders.snapshot();
  orders.tick(100);
  expect(orders.snapshot()).toEqual(before);
  expect(industry.connect(refinery, output, 'driveFuel')).toBe(true);
  orders.tick(100);
  expect(stock.view('driveFuel').total).toBe(2);
  expect(orders.nextTransport(() => true)).toBeNull();
});

test('repeated legacy special rooms have unique fixtures and service points', () => {
  const world = createStarterHome(false);
  const first = { id: 'bay-a', x: 45, y: 2, width: 5, height: 5, moduleKind: 'robotBay' as const };
  const second = { ...first, id: 'bay-b', x: 51 };
  Object.assign(world, { rooms: [...world.rooms, first, second] });
  expect(expansionEquipment(first, world)?.fixture.id).toBe('bayRobotDock');
  expect(expansionEquipment(second, world)?.fixture.id).toBe('module-machine:bay-b');
  expect(expansionEquipment(second, world)?.station.tiles).toEqual([{ x: 53, y: 4 }]);
});

test('installed power and extraction mounts keep independent condition, levels and saved charge', () => {
  const world = createStarterHome(false);
  const stock = new Inventory({
    ironOre: 0,
    ironBar: 100,
    copperBar: 100,
    glass: 20,
    frame: 20,
    circuit: 20,
    serviceKit: 10,
    solarCell: 20,
  });
  const orders = new ProductionOrders(undefined, stock);
  const industry = new Industry(world, stock, orders);
  industry.sync();
  const initial = industry.snapshot();
  initial.technologies = technologies.map((tech) => tech.id);
  industry.restore(initial);
  function install(recipe: 'R03' | 'R20' | 'X1' | 'X2'): string {
    expect(world.rooms.some((room) => industry.submit(recipe, room.id))).toBe(true);
    const order = orders.pending.find((entry) => entry.recipeId === recipe);
    if (!order) throw new Error('Missing installation');
    transport(orders, 'coffin');
    transport(orders, order.stationId);
    expect(orders.workCraft(order.id, 1000, true, (id, work) => industry.complete(id, work))).toBe(
      true,
    );
    return order.subjectId ?? order.stationId;
  }
  const panel = install('R03');
  const battery = install('R20');
  const cannon = install('X1');
  const light = install('X2');
  expect(industry.generation).toBe(90);
  industry.settlePower(10, 60);
  expect(industry.machine(battery)?.charge).toBe(600);
  expect(industry.damage(panel, 1)).toBe(true);
  expect(industry.generation).toBe(0);
  expect(industry.reservePower).toBe(60);
  industry.damage(battery, 1);
  expect(industry.reservePower).toBe(0);
  expect(industry.cannonMounts).toHaveLength(2);
  expect(industry.refitMount(cannon)).toBe(true);
  const refit = orders.pending.find((order) => order.recipeId === 'Z4');
  if (!refit) throw new Error('Missing refit');
  transport(orders, 'coffin');
  transport(orders, cannon);
  orders.workCraft(refit.id, 1000, true, (id, order) => industry.complete(id, order));
  expect(industry.machine(cannon)?.level).toBe(2);
  expect(industry.machine(light)?.level).toBe(1);
  expect(industry.cannonMounts.find((mount) => mount.id === cannon)?.tuning.range).toBe(280);
  const saved = industry.snapshot();
  industry.restore(saved);
  expect(industry.snapshot()).toEqual(saved);
  expect(industry.machine(battery)?.charge).toBe(600);
});
