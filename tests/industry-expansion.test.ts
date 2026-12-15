import {
  expect,
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  industrySprite,
  machineArtIndex,
  materialArtNames,
  robotArtNames,
} from '../src/content/industryArt.ts';
import {
  technologies,
} from '../src/content/industryCatalog.ts';
import {
  industryRooms,
  roomFittings,
} from '../src/content/industryRooms.ts';
import {
  materialIds,
} from '../src/content/materials.ts';
import {
  type RecipeId,
} from '../src/content/recipes.ts';
import {
  robotIdentities,
} from '../src/content/robotIdentities.ts';
import {
  type PlacedBlueprint,
  planConstruction,
  suggestedPlacement,
} from '../src/sim/constructionLayout.ts';
import {
  droneDockExterior,
} from '../src/sim/droneDock.ts';
import {
  ShipSystems,
} from '../src/sim/flight.ts';
import {
  Industry,
} from '../src/sim/industry.ts';
import {
  IndustryDrones,
} from '../src/sim/industryDrones.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  MiningCannon,
} from '../src/sim/miningCannon.ts';
import {
  MiningDrone,
} from '../src/sim/miningDrone.ts';
import {
  ProductionOrders,
} from '../src/sim/production.ts';
import {
  RobotProcessor,
} from '../src/sim/robotProcessor.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  collisionParts,
} from '../src/sim/shipGeometry.ts';
import {
  Universe,
} from '../src/sim/universe.ts';

function requiredMachine(industry: Industry, id: string) {
  const machine = industry.machine(id);
  if (!machine) throw new Error('Missing test machine');
  return machine;
}

function factory() {
  const world = createStarterHome(false);
  for (const [index, kind] of (
    ['corridor-straight', 'corridor-straight', 'corridor-straight', 'industry-foundry'] as const
  ).entries()) {
    const id = 'expansion-' + index;
    const placement = suggestedPlacement(world, kind, id);
    const plan = placement && planConstruction(world, { ...placement, id, kind });
    if (!plan) throw new Error('Missing factory room');
    Object.assign(world, plan.ship);
  }
  const room = world.rooms.find((entry) => entry.moduleKind === 'industry-foundry');
  if (!room) throw new Error('Missing foundry');
  const roomId = room.id;
  const stock = new Inventory({
    ironOre: 100,
    ironBar: 100,
    ...Object.fromEntries(materialIds.map((id) => [id, 100])),
  });
  const orders = new ProductionOrders(undefined, stock);
  const industry = new Industry(world, stock, orders);
  industry.sync();
  const ready = industry.snapshot();
  ready.technologies = technologies.map((tech) => tech.id);
  industry.restore(ready);
  function finish() {
    for (let step = 0; step < 100 && orders.pendingCount; step++) {
      const task = orders.nextTransport(() => true);
      if (task) expect(orders.arrive(task)).toBe(true);
      orders.tick(1000);
      for (const order of orders.activeOrders)
        if (order.status === 'smelting')
          orders.workCraft(order.id, 1000, true, (id, work) => industry.complete(id, work));
    }
    expect(orders.pendingCount).toBe(0);
  }
  function install(id: RecipeId) {
    expect(industry.submit(id, roomId)).toBe(true);
    const order = orders.pending[0];
    if (!order) throw new Error('No installation');
    const machine = order.subjectId ?? order.stationId;
    finish();
    return machine;
  }
  return { world, room, industry, stock, orders, install, finish };
}

test('all new rooms, materials and robot roles have dedicated raster atlas coverage', () => {
  expect(materialArtNames).toHaveLength(24);
  expect(robotArtNames).toHaveLength(12);
  expect(Object.keys(roomFittings).sort()).toEqual(Object.keys(industryRooms).sort());
  expect(robotIdentities).toHaveLength(42);
  expect(new Set(robotIdentities.map((robot) => robot.origin)).size).toBe(14);
  expect(new Set(robotIdentities.map((robot) => robot.serial)).size).toBe(42);
  const originalArt = robotIdentities
    .slice(1)
    .map((robot) => industrySprite('Restored Bot', 1, robot.serial));
  expect(originalArt.every((sprite) => sprite?.atlas === 'industryOriginalRobots')).toBe(true);
  expect(new Set(originalArt.map((sprite) => sprite?.index)).size).toBe(41);
  expect(machineArtIndex('Electric Engine', 1)).not.toBe(machineArtIndex('Electric Engine', 5));
  expect(machineArtIndex('Battery Bank', 1)).not.toBe(machineArtIndex('Battery Bank', 5));
});

test('a physical growing bed grows independently, reloads, harvests once and regrows', () => {
  const { industry, install } = factory();
  const bed = install('F2');
  industry.tick(119);
  expect(industry.readyGardens).not.toContain(bed);
  industry.restore(industry.snapshot());
  industry.tick(1);
  expect(industry.readyGardens).toContain(bed);
  expect(industry.harvestBed(bed)).toBe(true);
  expect(industry.harvestBed(bed)).toBe(false);
  industry.toggle(bed);
  industry.tick(120);
  expect(industry.readyGardens).not.toContain(bed);
  industry.toggle(bed);
  industry.tick(120);
  expect(industry.readyGardens).toContain(bed);
});

test('pipe routes survive reload and a disconnected fuel mount loses its boost', () => {
  const { industry, install, stock } = factory();
  const engine = install('R34');
  const tank = install('R30');
  install('R31');
  expect(industry.connect(engine, tank, 'driveFuel')).toBe(true);
  const pipe = industry.snapshot().machines.find((machine) => machine.kind === 'Pipe');
  expect(pipe?.pipeRoute?.length).toBeGreaterThan(0);
  const fuel = stock.view('driveFuel').total;
  industry.tick(1);
  expect(industry.extraBoostDrives).toBe(1);
  expect(stock.view('driveFuel').total).toBe(fuel - 1);
  industry.burnBoost(4);
  expect(industry.machine(engine)?.fuelSeconds).toBe(26);
  industry.restore(industry.snapshot());
  expect(industry.extraBoostDrives).toBe(1);
  expect(industry.disconnect(engine, tank)).toBe(true);
  expect(industry.extraBoostDrives).toBe(0);
  industry.tick(300);
  expect(industry.machine(engine)?.fuelSeconds).toBe(26);
});

test('relocation is a paid physical service and preserves instance identity and Auto', () => {
  const { industry, install, orders, finish, stock, room } = factory();
  const bench = install('R01');
  expect(industry.setAutomatic(bench, 'R09')).toBe(true);
  const before = industry.machine(bench);
  const position = { ...before?.point };
  const kits = stock.view('serviceKit').total;
  expect(industry.relocate(bench, room.id, 90)).toBe(true);
  expect(industry.machine(bench)?.point).toEqual(position);
  expect(orders.pending[0]?.recipeId).toBe('Z6');
  industry.restore(industry.snapshot());
  orders.restore(orders.snapshot());
  finish();
  expect(industry.machine(bench)?.orientation).toBe(90);
  expect(industry.machine(bench)?.autoRecipeId).toBe('R09');
  expect(stock.view('serviceKit').total).toBe(kits - 1);
});

test('specialization choices require actual experience and survive portable saves', () => {
  const session = new CrewSession(createStarterHome(false));
  expect(session.chooseSkillBranch('mining', 'b')).toBe(false);
  const save = session.snapshot();
  if (!save.crewXp) throw new Error('No experience');
  save.crewXp.mining = 300;
  save.crewXp.research = 2340;
  session.restore(save);
  expect(session.chooseSkillBranch('mining', 'b')).toBe(true);
  expect(session.chooseSkillBranch('research', 'a')).toBe(true);
  const restored = new CrewSession(createStarterHome(false));
  restored.restore(session.snapshot());
  expect(restored.crewProgress.skills.find((entry) => entry.skill === 'mining')?.branch).toBe('b');
  expect(restored.crewProgress.skills.find((entry) => entry.skill === 'research')?.tier).toBe(2);
});

test('a beam applies fractional damage without projectiles and retains that damage after reload', () => {
  const universe = new Universe();
  const stock = new Inventory({ ironOre: 0, ironBar: 0 });
  const cannon = new MiningCannon(universe, stock, true);
  const muzzle = { x: 1750, y: 700 };
  cannon.tick(1 / 30, {
    muzzle,
    mountId: 'laser',
    operational: true,
    grantedWatts: 60,
    tuning: { beam: true, damage: 1, watts: 60 },
  });
  expect(cannon.projectiles).toHaveLength(0);
  expect(cannon.beams).toHaveLength(1);
  expect(cannon.health('asteroid')).toBeCloseTo(4 - 1 / 30);
  const restored = MiningCannon.fromSnapshot(universe, stock, cannon.snapshot(), true);
  expect(restored.health('asteroid')).toBe(cannon.health('asteroid'));
  for (let step = 0; step < 125; step++)
    restored.tick(1 / 30, {
      muzzle,
      mountId: 'laser',
      operational: true,
      grantedWatts: 60,
      tuning: { beam: true, damage: 1, watts: 60 },
    });
  expect(universe.remaining('asteroid')).toBe(0);
  expect(restored.fragments).toHaveLength(8);
});

test('survey recall grants no data and simultaneous mining and salvage retain separate cargo', () => {
  const ship = createStarterHome(false);
  const shipPosition = { x: 1200, y: 700 };
  const bow = Math.max(...collisionParts(ship).map((part) => part.x + part.width));
  const position = { x: shipPosition.x + bow + 7, y: shipPosition.y };
  const universe = new Universe();
  const inventory = new Inventory({ ironOre: 0, ironBar: 0 });
  let surveys = 0;
  const dock = {
    position: () => position,
    space: () => ({ ship, shipPosition, targets: universe.around(position, 1500) }),
    canReceive: () => true,
    receive: (material: (typeof materialIds)[number]) => {
      inventory.deposit(material, 1);
      return true;
    },
    survey: () => {
      surveys++;
      return true;
    },
  };
  const settings = { speed: 100, range: 1500, clearance: 3, miningSeconds: 2 };
  const survey = new MiningDrone(universe, 'survey', dock, { ...settings, survey: true });
  expect(survey.request('asteroid')).toBe(true);
  expect(survey.recall()).toBe(true);
  survey.tick(1);
  expect(surveys).toBe(0);
  const mine = new MiningDrone(universe, 'mine', dock, settings);
  const salvage = new MiningDrone(universe, 'salvage', dock, { ...settings, targetKind: 'wreck' });
  expect(mine.request('asteroid')).toBe(true);
  expect(salvage.request('wreck')).toBe(true);
  mine.tick(20);
  salvage.tick(20);
  mine.tick(2);
  salvage.tick(2);
  const savedWorld = universe.snapshot();
  const savedMine = mine.snapshot();
  const savedSalvage = salvage.snapshot();
  universe.restore(savedWorld);
  mine.restore(savedMine);
  salvage.restore(savedSalvage);
  mine.tick(20);
  salvage.tick(20);
  mine.tick(1);
  salvage.tick(1);
  expect(inventory.view('ironOre').total).toBe(1);
  expect(inventory.view('scrap').total).toBe(1);
  expect(universe.snapshot().extractionClaims).toBeUndefined();
  expect(surveys).toBe(0);
});

test('manufactured drones use their installed dock, independent charge and processor requests after reload', () => {
  const { world, room, industry, orders, stock, install } = factory();
  install('R24');
  install('R35');
  const miner = install('R36');
  const salvager = install('R37');
  const systems = new ShipSystems(world, true);
  const dock = droneDockExterior(world, { x: 0, y: 0 }, 0, room.id);
  if (!dock) throw new Error('No exterior access from installed dock');
  systems.restore({
    ...systems.snapshot(),
    position: { x: 1500 - dock.position.x, y: 300 - dock.position.y },
  });
  const processor = new RobotProcessor();
  processor.install();
  const fleet = new IndustryDrones(world, industry, systems, orders, processor, () => true);
  fleet.tick(120, 100);
  expect(industry.machine(miner)?.charge).toBe(1800);
  expect(industry.machine(salvager)?.charge).toBe(1800);
  expect(fleet.request(miner, 'asteroid')).toBe(true);
  expect(fleet.request(salvager, 'wreck')).toBe(true);
  expect(processor.activeCount).toBe(2);
  for (
    let step = 0;
    step < 400 &&
    fleet.readout.some((unit) => unit.phase === 'outbound' || unit.phase === 'mining');
    step++
  )
    fleet.tick(0.1, 100);
  const saved = fleet.snapshot();
  const universe = systems.universe.snapshot();
  expect(saved.every((unit) => unit.state.mission?.carrying)).toBe(true);
  industry.restore(industry.snapshot());
  systems.universe.restore(universe);
  fleet.restore(saved);
  const ore = stock.view('ironOre').total;
  const scrap = stock.view('scrap').total;
  for (let step = 0; step < 400 && fleet.active; step++) fleet.tick(0.1, 100);
  expect(fleet.active).toBe(false);
  expect(stock.view('ironOre').total).toBe(ore + 1);
  expect(stock.view('scrap').total).toBe(scrap + 1);
  expect(processor.activeCount).toBe(0);
});

test('a fission plant receives one physical reactor cell before generating and uses no Work slot', () => {
  const { industry, orders, stock, install } = factory();
  const plant = install('R43');
  orders.onServiceDelivery = (order) => industry.complete(order.recipeId, order);
  const initial = stock.view('reactorCell').total;
  industry.tick(0.1);
  expect(industry.generation).toBe(0);
  expect(orders.manualPendingCount).toBe(0);
  expect(stock.view('reactorCell').total).toBe(initial);
  const pickup = orders.nextTransport(() => true);
  if (!pickup) throw new Error('Missing cell pickup');
  expect(orders.arrive(pickup)).toBe(true);
  expect(stock.view('reactorCell').total).toBe(initial - 1);
  expect(industry.generation).toBe(0);
  const delivery = orders.nextTransport(() => true);
  if (!delivery) throw new Error('Missing cell delivery');
  expect(orders.arrive(delivery)).toBe(true);
  expect(orders.arrive(delivery)).toBe(false);
  expect(industry.machine(plant)?.fuelSeconds).toBe(300);
  expect(industry.generation).toBe(600);
  expect(orders.pendingCount).toBe(0);
  const saved = orders.snapshot();
  const refuel = saved.orders.find((order) => order.recipeId === 'Z8');
  expect(refuel?.status).toBe('completed');
  expect(refuel?.progressSeconds).toBeGreaterThan(0);
  orders.restore(saved);
  expect(orders.snapshot()).toEqual(saved);
  orders.restore({
    ...saved,
    orders: saved.orders.map((order) =>
      order.recipeId === 'Z8' ? { ...order, progressSeconds: 0 } : order),
  });
  expect(orders.snapshot()).toEqual(saved);
  expect(stock.view('reactorCell').total).toBe(initial - 1);
  expect(industry.machine(plant)?.fuelSeconds).toBe(300);
  orders.canServiceBackground = () => false;
  industry.tick(300);
  expect(industry.generation).toBe(0);
  industry.tick(1);
  expect(orders.pendingCount).toBe(0);
});

test('a pipe routed between rooms survives automatic door closure and reload', () => {
  const { world, industry, install, finish, orders } = factory();
  const tank = install('R30');
  install('R31');
  expect(industry.submit('R32', 'engine')).toBe(true);
  const refinery = orders.pending[0]?.subjectId ?? orders.pending[0]?.stationId;
  if (!refinery) throw new Error('Missing refinery');
  finish();
  expect(industry.assignFluid(tank, 'coolant')).toBe(true);
  expect(industry.connect(refinery, tank, 'coolant')).toBe(true);
  const route = industry.snapshot().machines.find((unit) => unit.kind === 'Pipe')?.pipeRoute;
  const doors = world.doors.filter((door) =>
    door.tiles.some((tile) => route?.some((point) => point.x === tile.x && point.y === tile.y)));
  expect(doors.length).toBeGreaterThan(0);
  for (const door of doors) door.open = false;
  const saved = industry.snapshot();
  industry.restore(saved);
  expect(industry.snapshot()).toEqual(saved);
  expect(industry.machine(refinery)?.links).toContain(tank);
});

test('reactor reserve and radar refits affect actual machinery and retain energy', () => {
  const { industry, install, finish, room } = factory();
  install('R04');
  expect(industry.electricDriveStrength).toBe(0);
  industry.settlePower(40, 45);
  expect(industry.machine('reactor')?.charge).toBe(1800);
  expect(industry.electricDriveStrength).toBe(1);
  industry.burnDrive(10);
  expect(industry.machine('reactor')?.charge).toBe(1500);
  expect(industry.submit('U10', room.id, 'reactor')).toBe(true);
  finish();
  expect(industry.machine('reactor')?.charge).toBe(1500);
  industry.settlePower(20, 60);
  expect(industry.machine('reactor')?.charge).toBe(2700);
  expect(industry.submit('R27', room.id, 'pilotSeat')).toBe(true);
  finish();
  expect(industry.radarRange).toBe(2700);
  const systems = new ShipSystems(createStarterHome(false), true);
  systems.universe.extraRadarRange = () => industry.radarRange;
  expect(systems.universe.radarRange).toBe(2700);
  industry.damage('pilotSeat', 1);
  expect(systems.universe.radarRange).toBe(1800);
});

test('the original ship-computer refit increases the real saved Work capacity', () => {
  const session = new CrewSession(createStarterHome(false));
  const save = session.snapshot();
  if (!save.industry) throw new Error('No industry');
  save.industry.technologies = technologies.map((tech) => tech.id);
  save.production.stock = { ironOre: 0, ironBar: 50, copperBar: 50, circuit: 50, glass: 50 };
  session.restore(save);
  session.director.setClock(420);
  expect(session.director.capacity).toBe(3);
  expect(session.requestIndustryRecipe('U16', 'cockpit', 'desk')).toBe(true);
  for (let step = 0; step < 6000 && session.director.level < 2; step++) session.tick(0.1);
  expect(session.industry.machine('desk')?.level).toBe(2);
  expect(session.director.capacity).toBe(5);
  const restored = new CrewSession(createStarterHome(false));
  restored.restore(session.snapshot());
  expect(restored.director.capacity).toBe(5);
});

test('an old expedition migrates installed machine footprints and Auto choices with its room', () => {
  const previous = createStarterHome(false, 4);
  const session = new CrewSession(previous);
  const inventory = new Inventory({ ironOre: 0, ironBar: 20, copperBar: 20 });
  const orders = new ProductionOrders(undefined, inventory);
  const industry = new Industry(previous, inventory, orders);
  industry.sync();
  industry.restore({ ...industry.snapshot(), technologies: ['T00', 'T01'] });
  expect(industry.submit('R01', 'storage')).toBe(true);
  const work = orders.pending[0];
  if (!work) throw new Error('No workbench job');
  for (let step = 0; step < 2; step++) {
    const task = orders.nextTransport(() => true);
    if (!task) throw new Error('Missing delivery');
    expect(orders.arrive(task)).toBe(true);
  }
  expect(orders.workCraft(work.id, 1000, true, (id, order) => industry.complete(id, order))).toBe(
    true,
  );
  const machine = industry.snapshot().machines.find((unit) => unit.id.startsWith('machine:'));
  if (!machine) throw new Error('No workbench');
  expect(industry.setAutomatic(machine.id, 'R09')).toBe(true);
  const saved = session.snapshot();
  saved.industry = industry.snapshot();
  saved.production = orders.snapshot();
  expect(saved.bridgeRevision).toBe(4);
  const oldRoom = previous.rooms.find((room) => room.id === 'storage');
  const current = createStarterHome(false);
  const newRoom = current.rooms.find((room) => room.id === 'storage');
  if (!oldRoom || !newRoom) throw new Error('No cargo room');
  const restored = new CrewSession(current);
  restored.restore(saved);
  expect(restored.snapshot().bridgeRevision).toBe(5);
  expect(restored.industry.machine(machine.id)?.autoRecipeId).toBe('R09');
  expect(restored.industry.machine(machine.id)?.point).toEqual({
    x: machine.point.x + newRoom.x - oldRoom.x,
    y: machine.point.y + newRoom.y - oldRoom.y,
  });
  expect(restored.materialStock.ironBar.total).toBe(inventory.view('ironBar').total);
  expect(restored.materialStock.copperBar.total).toBe(inventory.view('copperBar').total);
});

test('a mounted panel is commissioned by physical exterior work and resumes its EVA checkpoint', () => {
  let session = new CrewSession(createStarterHome(false));
  const initial = session.snapshot();
  initial.production.stock = { ironOre: 0, ironBar: 10, copperBar: 10, glass: 3 };
  session.restore(initial);
  session.director.setClock(420);
  const initialGeneration = session.systems.generation;
  expect(session.requestIndustryRecipe('R03', 'storage')).toBe(true);
  const mount = session.industry
    .snapshot()
    .machines.find((machine) => machine.mount && !machine.installed);
  if (!mount) throw new Error('No panel site');
  for (
    let step = 0;
    step < 12000 &&
    !(
      session.evaReadout?.targetId === mount.id &&
      session.evaReadout.phase === 'work' &&
      session.evaReadout.progress > 0
    );
    step++
  )
    session.tick(0.1);
  expect(session.evaReadout?.targetId).toBe(mount.id);
  expect(session.industry.machine(mount.id)?.installed).toBe(false);
  expect(session.systems.evaLocked).toBe(true);
  const checkpoint = session.snapshot();
  session = new CrewSession(createStarterHome(false));
  session.restore(checkpoint);
  expect(session.evaReadout?.targetId).toBe(mount.id);
  for (let step = 0; step < 12000 && !session.industry.machine(mount.id)?.installed; step++)
    session.tick(0.1);
  expect(session.industry.machine(mount.id)?.installed).toBe(true);
  expect(session.systems.evaLocked).toBe(false);
  expect(session.materialStock.ironBar.total).toBe(9);
  expect(session.materialStock.copperBar.total).toBe(9);
  expect(session.materialStock.glass.total).toBe(2);
  expect(session.systems.generation).toBe(initialGeneration + 90);
});

test('a commissioned expansion airlock runs the real pressure cycle and survives an outside checkpoint', () => {
  const world = createStarterHome(false);
  const initial = new CrewSession(world).snapshot();
  const completed: PlacedBlueprint[] = [];
  for (const kind of [
    'corridor-straight',
    'corridor-straight',
    'corridor-straight',
    'industry-airlock',
  ] as const) {
    const id = 'build-' + (completed.length + 1);
    const at = suggestedPlacement(world, kind, id);
    const blueprint = at && { ...at, kind, id };
    const plan = blueprint && planConstruction(world, blueprint);
    if (!plan || !blueprint) throw new Error('No airlock site');
    completed.push(blueprint);
    Object.assign(world, plan.ship);
  }
  const room = world.rooms.find((entry) => entry.moduleKind === 'industry-airlock');
  if (!room) throw new Error('No expansion airlock');
  const inventory = new Inventory({ ironOre: 0, ironBar: 50, copperBar: 50, glass: 10 });
  const orders = new ProductionOrders(undefined, inventory);
  const industry = new Industry(world, inventory, orders);
  industry.sync();
  industry.restore({ ...industry.snapshot(), technologies: ['T00', 'T01'] });
  expect(industry.submit('F16', room.id)).toBe(true);
  const work = orders.pending[0];
  if (!work) throw new Error('No chamber job');
  for (let step = 0; step < 2; step++) {
    const task = orders.nextTransport(() => true);
    if (!task) throw new Error('No chamber delivery');
    expect(orders.arrive(task)).toBe(true);
  }
  expect(orders.workCraft(work.id, 1000, true, (id, order) => industry.complete(id, order))).toBe(
    true,
  );
  const chamber = industry.installed.find((unit) => unit.kind === 'Airlock Chamber');
  if (!chamber) throw new Error('No chamber');
  initial.construction.completed = completed;
  initial.construction.nextId = 5;
  initial.doors = world.doors.map(({ id, open }) => ({ id, open }));
  initial.industry = industry.snapshot();
  initial.production = orders.snapshot();
  let session = new CrewSession(createStarterHome(false));
  session.restore(initial);
  session.director.setClock(420);
  expect(session.requestIndustryRecipe('R03', room.id)).toBe(true);
  const panel = session.industry
    .snapshot()
    .machines.find((machine) => machine.mount && !machine.installed);
  if (!panel) throw new Error('No panel');
  for (let step = 0; step < 18000 && session.evaReadout?.phase !== 'work'; step++)
    session.tick(0.1);
  expect(session.evaReadout?.phase).toBe('work');
  const checkpoint = session.snapshot();
  expect(checkpoint.eva?.mission?.hatch.roomId).toBe(room.id);
  expect(session.industry.toggle(chamber.id)).toBe(false);
  session = new CrewSession(createStarterHome(false));
  session.restore(checkpoint);
  for (let step = 0; step < 18000 && !session.industry.machine(panel.id)?.installed; step++)
    session.tick(0.1);
  expect(session.industry.machine(panel.id)?.installed).toBe(true);
  expect(session.systems.evaLocked).toBe(false);
});

test('Ellie visits paid home furniture with her own route and never accepts an industrial station', () => {
  let session = new CrewSession(createStarterHome(false));
  const save = session.snapshot();
  save.production.stock = { ironOre: 0, ironBar: 10, copperBar: 10 };
  if (!save.industry) throw new Error('Missing industry state');
  save.industry.technologies = ['T00', 'T01'];
  session.restore(save);
  session.director.setClock(420);
  expect(session.requestIndustryRecipe('F8', 'cabin')).toBe(true);
  const shelf = session.industry
    .snapshot()
    .machines.find((machine) => machine.kind === 'Toy Shelf');
  if (!shelf) throw new Error('No toy shelf');
  for (
    let step = 0;
    step < 6000 && (!session.industry.machine(shelf.id)?.installed || session.food.meals?.active);
    step++
  )
    session.tick(0.1);
  expect(session.ellie.visitHome('furnace')).toBe(false);
  expect(session.ellie.visitHome(shelf.id)).toBe(true);
  expect(session.ellie.goal).toBe('homeVisit');
  const checkpoint = session.snapshot();
  session = new CrewSession(createStarterHome(false));
  session.restore(checkpoint);
  expect(session.ellie.goal).toBe('homeVisit');
  expect(session.snapshot().ellie.homeStation).toBe(shelf.id);
  expect(session.snapshot().production.orders.some((order) => order.carrierId === 'ellie')).toBe(
    false,
  );
});

test('commissioning selects the original robot, preserves its role and prevents duplicate bodies', () => {
  const { industry, install, finish, orders } = factory();
  install('R24');
  for (
    let index = 0;
    industry.items.filter((find) => find.kind === 'robot').length < 2 && index < 100;
    index++
  )
    industry.salvage('robot-source-' + index);
  const originals = industry.items.filter((find) => find.kind === 'robot');
  const selected = originals[1];
  if (!selected) throw new Error('No second robot');
  expect(industry.restoreFind(selected.id)).toBe(true);
  const underway = industry.snapshot();
  const planned = underway.machines.find((unit) => unit.originalFindId === selected.id);
  expect(planned?.installed).toBe(false);
  expect(industry.restoreFind(selected.id)).toBe(false);
  industry.restore(underway);
  orders.restore(orders.snapshot());
  finish();
  const robot = industry.installed.find((unit) => unit.originalFindId === selected.id);
  expect(robot?.robotRole).toBe(
    robotIdentities.find((identity) => identity.serial === selected.definitionId)?.role,
  );
  expect(industry.items.find((find) => find.id === selected.id)).toMatchObject({
    name: selected.name,
    definitionId: selected.definitionId,
    restored: true,
    location: 'equipped',
  });
  expect(industry.items.find((find) => find.id === originals[0]?.id)?.restored).toBe(false);
  expect(industry.moveFind(selected.id, 'museum')).toBe(false);
  expect(industry.moveFind(selected.id, 'storage')).toBe(false);
  const duplicate = industry.snapshot();
  if (!robot) throw new Error('No commissioned robot');
  const another = duplicate.machines.find((unit) => unit.id !== robot.id);
  if (!another) throw new Error('No machine');
  another.originalFindId = selected.id;
  expect(() => industry.restore(duplicate)).toThrow('Invalid original robot assignment');
});

test('an Echo preserves one original effect across reload and rejects chains and duplicate use', () => {
  const { industry, install } = factory();
  install('R51');
  install('R17');
  for (let index = 0; index < 3; index++) industry.salvage('echo-source-' + index);
  const ready = industry.snapshot();
  for (const find of ready.finds) {
    find.kind = 'tool';
    find.restored = true;
    find.rarity = 'Legendary';
  }
  industry.restore(ready);
  const [source, target, third] = industry.items;
  if (!source || !target || !third) throw new Error('Missing originals');
  expect(industry.bindEcho(source.id, target.id)).toBe(true);
  expect(industry.bindEcho(source.id, third.id)).toBe(false);
  expect(industry.bindEcho(third.id, source.id)).toBe(false);
  expect(industry.moveFind(source.id, 'museum')).toBe(false);
  expect(industry.moveFind(target.id, 'equipped')).toBe(true);
  const bonus = industry.equipmentBonus;
  industry.restore(industry.snapshot());
  expect(industry.equipmentBonus).toBe(bonus);
  expect(industry.unbindEcho(target.id)).toBe(true);
  expect(industry.items.find((find) => find.id === source.id)).toEqual(source);
  expect(industry.moveFind(source.id, 'museum')).toBe(true);
  industry.restore(industry.snapshot());
  expect(industry.items.find((find) => find.id === source.id)?.location).toBe('museum');
});

test('a high-level engine can cruise and reload above the original speed limit', () => {
  const world = createStarterHome(false);
  const systems = new ShipSystems(world, true);
  Object.assign(world, {
    exteriorEquipment: [
      {
        id: 'machine:1',
        kind: 'Boost Engine',
        side: 'south',
        x: 100,
        y: 500,
        width: 32,
        height: 32,
        installed: true,
        level: 5,
      },
    ],
  });
  systems.extraBoostDrives = () => 1;
  systems.engineSpeed = () => ({ electric: 1.9, boost: 3 });
  expect(systems.setCruise({ heading: 0, speed: 576, obstacles: 'avoid' })).toBe(true);
  const state = systems.snapshot();
  state.velocity = { x: 500, y: 0 };
  systems.restore(state);
  expect(systems.speed).toBe(500);
  expect(systems.snapshot().cruiseCourse?.speed).toBe(576);
  const corrupt = systems.snapshot();
  corrupt.velocity = { x: 577, y: 0 };
  expect(() => systems.restore(corrupt)).toThrow('Invalid velocity');
});

test('Furnace III makes the Prism Glass consumed by Phase Lens and charged warp construction', () => {
  const { industry, install, finish, orders, stock, room } = factory();
  install('R29');
  install('R49');
  install('R14');
  for (const material of ['prismGlass', 'phaseLens'] as const) {
    expect(stock.reserve('clear-' + material, material, 100)).toBe(true);
    expect(stock.withdraw('clear-' + material, material, 100)).toBe(true);
  }
  const dust = stock.view('prismDust').total;
  for (let index = 0; index < 2; index++) {
    expect(industry.submit('R73', room.id)).toBe(true);
    finish();
    expect(stock.view('prismGlass').total).toBe(1);
    expect(industry.submit('R74', room.id)).toBe(true);
    finish();
    expect(stock.view('prismGlass').total).toBe(0);
  }
  expect(stock.view('prismDust').total).toBe(dust - 2);
  expect(stock.view('phaseLens').total).toBe(2);
  const drive = install('R50');
  expect(stock.view('phaseLens').total).toBe(0);
  const tank = install('R30');
  install('R31');
  expect(industry.connect(drive, tank, 'coolant')).toBe(true);
  industry.settlePower(60, 120);
  industry.restore(industry.snapshot());
  orders.restore(orders.snapshot());
  expect(industry.machine(drive)?.charge).toBe(7200);
  expect(stock.view('prismDust').total).toBe(dust - 2);
});

test('same-fluid tanks have separate contents and an isolated full tank cannot feed an empty connected tank', () => {
  const { industry, install, stock } = factory();
  const engine = install('R34');
  const first = install('R30');
  const second = install('R30');
  install('R31');
  expect(industry.assignFluid(first, 'driveFuel')).toBe(true);
  expect(industry.assignFluid(second, 'driveFuel')).toBe(true);
  expect(industry.tanks.readout(first).quantity).toBe(40);
  expect(industry.tanks.readout(second).quantity).toBe(40);
  expect(industry.connect(engine, first, 'driveFuel')).toBe(true);
  const total = stock.view('driveFuel').total;
  for (let index = 0; index < 40; index++)
    expect(
      industry.tanks.consume(requiredMachine(industry, engine), 'driveFuel', 1, 'test-fuel'),
    ).toBe(true);
  expect(industry.tanks.readout(first).quantity).toBe(0);
  expect(industry.tanks.readout(second).quantity).toBe(40);
  expect(
    industry.tanks.consume(requiredMachine(industry, engine), 'driveFuel', 1, 'test-fuel'),
  ).toBe(false);
  expect(stock.view('driveFuel').total).toBe(total - 40);
  industry.restore(industry.snapshot());
  expect(industry.tanks.readout(first).quantity).toBe(0);
  expect(industry.disconnect(engine, first)).toBe(true);
  expect(industry.connect(engine, second, 'driveFuel')).toBe(true);
  expect(
    industry.tanks.consume(requiredMachine(industry, engine), 'driveFuel', 1, 'test-fuel'),
  ).toBe(true);
  expect(industry.tanks.readout(second).quantity).toBe(39);
});

test('fluid recipes reserve specific tanks, release on cancel and retain the same draw across reload', () => {
  const { industry, install, orders, stock, room, finish } = factory();
  const refinery = install('R32');
  const gas = install('R30');
  const fuel = install('R30');
  install('R31');
  install('R31');
  expect(industry.connect(refinery, gas, 'cloudGas')).toBe(true);
  expect(industry.connect(refinery, fuel, 'driveFuel')).toBe(true);
  expect(industry.submit('R69', room.id, refinery)).toBe(true);
  const first = orders.pending[0];
  if (!first) throw new Error('No refinery job');
  expect(first.fluidInputs).toEqual([{ tankId: gas, material: 'cloudGas', quantity: 2 }]);
  expect(industry.tanks.readout(gas).reserved).toBe(2);
  expect(orders.cancel(first.id)).toBe(true);
  expect(industry.tanks.readout(gas).reserved).toBe(0);
  expect(industry.submit('R69', room.id, refinery)).toBe(true);
  const second = orders.pending[0];
  if (!second) throw new Error('No replacement job');
  industry.restore(industry.snapshot());
  orders.restore(orders.snapshot());
  industry.tanks.reconcile();
  expect(orders.pending[0]?.fluidInputs).toEqual(second.fluidInputs);
  const total = stock.view('cloudGas').total;
  const contents = industry.tanks.readout(gas).quantity;
  orders.canFeed = (order) => industry.feedAvailable(order);
  orders.canReceive = (order) => industry.canReceive(order);
  expect(industry.disconnect(refinery, gas)).toBe(true);
  const pickup = orders.nextTransport(() => true);
  if (!pickup) throw new Error('No ice pickup');
  expect(orders.arrive(pickup)).toBe(true);
  const delivery = orders.nextTransport(() => true);
  if (!delivery) throw new Error('No ice delivery');
  expect(orders.arrive(delivery)).toBe(false);
  expect(industry.tanks.readout(gas).quantity).toBe(contents);
  expect(stock.view('cloudGas').total).toBe(total);
  expect(industry.connect(refinery, gas, 'cloudGas')).toBe(true);
  expect(orders.arrive(delivery)).toBe(true);
  expect(industry.tanks.readout(gas).quantity).toBe(contents - 2);
  expect(stock.view('cloudGas').total).toBe(total - 2);
  expect(
    industry.tanks.consume(requiredMachine(industry, refinery), 'driveFuel', 40, 'clear-fuel'),
  ).toBe(true);
  finish();
  expect(industry.tanks.readout(fuel).quantity).toBe(2);
});

test('legacy fluid totals migrate into separate tanks once and impossible compartment saves are rejected', () => {
  const { industry, install, stock } = factory();
  const first = install('R30');
  const second = install('R30');
  industry.assignFluid(first, 'coolant');
  industry.assignFluid(second, 'coolant');
  const legacy = industry.snapshot();
  for (const machine of legacy.machines) delete machine.tankQuantity;
  industry.restore(legacy);
  industry.tanks.reconcile();
  expect(industry.tanks.readout(first).quantity).toBe(40);
  expect(industry.tanks.readout(second).quantity).toBe(40);
  const migrated = industry.snapshot();
  industry.restore(migrated);
  industry.tanks.reconcile();
  expect(industry.snapshot()).toEqual(migrated);
  expect(stock.view('coolant').total).toBe(100);
  const reserved = stock.reserve('remove-coolant', 'coolant', 50);
  expect(reserved).toBe(true);
  expect(stock.withdraw('remove-coolant', 'coolant', 50)).toBe(true);
  expect(() => industry.tanks.reconcile()).toThrow('Tank quantities exceed shared inventory');
});

test('precision component quality reaches installed machinery and an advanced refit preserves it', () => {
  const { industry, orders, stock, room, finish } = factory();
  stock.deposit('ironBar', 1, 1);
  stock.deposit('copperBar', 1, 1);
  orders.preferPrecision = () => true;
  expect(industry.submit('R03', room.id)).toBe(true);
  const job = orders.pending[0];
  if (!job) throw new Error('No panel');
  finish();
  const panel = industry.machine(job.subjectId ?? job.stationId);
  expect(panel?.quality).toBeGreaterThan(0.5);
  if (!panel) throw new Error('No quality panel');
  const quality = panel.quality;
  industry.preserveQuality = () => true;
  expect(industry.submit('U01', room.id, panel.id)).toBe(true);
  finish();
  expect(industry.machine(panel.id)?.quality).toBeGreaterThanOrEqual(quality ?? 0.5);
  industry.restore(industry.snapshot());
  expect(industry.machine(panel.id)?.quality).toBeGreaterThanOrEqual(quality ?? 0.5);
});

test('a recycler specialist can substitute an approved recovered circuit recipe without touching unique originals', () => {
  const { industry, orders, stock, install, room, finish } = factory();
  install('R18');
  industry.recyclerTier = () => 3;
  industry.salvage('retained-original');
  const originals = industry.items;
  const boards = stock.view('brokenBoard').total;
  expect(industry.submit('R10', room.id)).toBe(true);
  expect(orders.pending[0]?.recipeId).toBe('R76');
  finish();
  expect(stock.view('brokenBoard').total).toBe(boards - 1);
  expect(industry.items).toEqual(originals);
});

test('original analysis is a physical once-only lab job that retains provenance and links research questions', () => {
  const { industry, orders, stock, finish } = factory();
  industry.salvage('analyzed-wreck');
  const original = industry.items[0];
  if (!original) throw new Error('No original');
  const circuits = stock.view('circuit').total;
  expect(industry.analyzeFind(original.id)).toBe(true);
  expect(industry.analyzeFind(original.id)).toBe(false);
  expect(orders.pending[0]?.recipeId).toBe('Z9');
  finish();
  expect(industry.items[0]).toMatchObject({
    id: original.id,
    source: original.source,
    origin: original.origin,
    analyzed: true,
  });
  expect(stock.view('circuit').total).toBe(circuits - 1);
  expect(industry.analyzeFind(original.id)).toBe(false);
  industry.restore(industry.snapshot());
  expect(industry.items[0]?.analyzed).toBe(true);
});

test('advanced analyst dispatch uses separate free labs while preserving each original subject', () => {
  const { industry, orders, install, finish } = factory();
  install('R15');
  industry.shareResearchData = () => true;
  industry.salvage('parallel-analysis-one');
  industry.salvage('parallel-analysis-two');
  const [first, second] = industry.items;
  if (!first || !second) throw new Error('No original subjects');
  expect(industry.analyzeFind(first.id)).toBe(true);
  expect(industry.analyzeFind(second.id)).toBe(true);
  expect(new Set(orders.pending.map((order) => order.stationId)).size).toBe(2);
  finish();
  expect(industry.items.every((find) => find.analyzed)).toBe(true);
});

test('a switched-off rig can be physically refitted and retains the selected off state', () => {
  const { industry, orders, install, room, finish } = factory();
  const rig = install('R28');
  expect(industry.toggle(rig)).toBe(true);
  expect(industry.submit('R42', room.id, rig)).toBe(true);
  const order = orders.pending[0];
  if (!order) throw new Error('No deep rig refit');
  expect(industry.operational(order)).toBe(true);
  finish();
  expect(industry.machine(rig)).toMatchObject({ kind: 'Deep Rig', enabled: false });
});
