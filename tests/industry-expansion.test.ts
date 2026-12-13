import {
  expect,
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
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
  orders.canServiceBackground = () => false;
  industry.tick(300);
  expect(industry.generation).toBe(0);
  industry.tick(1);
  expect(orders.pendingCount).toBe(0);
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
