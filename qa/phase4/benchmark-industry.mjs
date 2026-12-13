/** Seeded scale fixture; independent of fresh-game balance evidence. */
import {
  mkdirSync,
  writeFileSync,
} from 'node:fs';
import {
  performance,
} from 'node:perf_hooks';
import {
  pathToFileURL,
} from 'node:url';

import {
  createStarterHome,
  expansionPorts,
} from '../../src/content/home.ts';
import {
  technologies,
} from '../../src/content/industryCatalog.ts';
import {
  materialIds,
} from '../../src/content/materials.ts';
import {
  compactRoomCount,
  planConstruction,
} from '../../src/sim/constructionLayout.ts';
import {
  Industry,
} from '../../src/sim/industry.ts';
import {
  Inventory,
} from '../../src/sim/inventory.ts';
import {
  ProductionOrders,
} from '../../src/sim/production.ts';
import {
  RobotProcessor,
} from '../../src/sim/robotProcessor.ts';
import {
  CrewSession,
} from '../../src/sim/session.ts';
import {
  TransportBot,
} from '../../src/sim/transportBot.ts';

export function industryScaleFixture() {
  const world = createStarterHome(false);
  const completed = [];
  let nextId = 1;
  let corridors = 0;
  const started = performance.now();
  function commit(kind, at) {
    const blueprint = { ...at, kind, id: 'build-' + nextId++ };
    const plan = planConstruction(world, blueprint);
    if (!plan) return null;
    completed.push(blueprint);
    Object.assign(world, plan.ship);
    return plan.room;
  }
  function trunk() {
    const ports = expansionPorts(world)
      .filter((port) => port.facing === 'south' && port.tile.x < 18)
      .sort((a, b) => b.tile.y - a.tile.y);
    for (const port of ports) {
      const room = commit('corridor-cross', {
        ...port.tile,
        rotation: 0,
        mirrored: false,
        lane: 0,
      });
      if (room) {
        corridors++;
        return room;
      }
    }
    throw new Error('No continuation for corridor backbone');
  }
  for (let index = 0; index < 3; index++) trunk();
  while (compactRoomCount(world) < 48) {
    const junction = trunk();
    for (const side of ['east', 'west']) {
      const ports = expansionPorts(world).filter(
        (port) => port.roomId === junction.id && port.facing === side,
      );
      let added = false;
      for (const port of ports)
        for (let offset = 0; offset < 5 && !added; offset++)
          if (
            commit('industry-workshop', {
              x: side === 'east' ? port.tile.x + 1 : port.tile.x - 5,
              y: port.tile.y - offset,
              rotation: 0,
              mirrored: false,
            })
          )
            added = true;
      if (!added) throw new Error('No connected workshop ' + side);
    }
    if (compactRoomCount(world) < 48) trunk();
  }
  const placementMs = performance.now() - started;
  const stock = new Inventory({
    ironOre: 10000,
    ironBar: 10000,
    ...Object.fromEntries(materialIds.map((id) => [id, 10000])),
  });
  const orders = new ProductionOrders(undefined, stock);
  const industry = new Industry(world, stock, orders);
  industry.sync();
  const ready = industry.snapshot();
  ready.technologies = technologies.map((tech) => tech.id);
  industry.restore(ready);
  function install(recipe, room) {
    const before = new Set(industry.snapshot().machines.map((unit) => unit.id));
    if (!industry.submit(recipe, room.id))
      throw new Error('No footprint for ' + recipe + ' in ' + room.id);
    for (let step = 0; step < 100 && orders.pendingCount; step++) {
      const task = orders.nextTransport(() => true);
      if (task) orders.arrive(task);
      orders.tick(1000);
      for (const order of orders.activeOrders)
        if (order.status === 'smelting')
          orders.workCraft(order.id, 1000, true, (id, order) => industry.complete(id, order));
    }
    if (orders.pendingCount) throw new Error('Unfinished seeded installation');
    const machine = industry.installed.find((unit) => !before.has(unit.id));
    if (!machine) throw new Error('No commissioned unit');
    return machine;
  }
  const rooms = world.rooms.filter((room) => room.moduleKind === 'industry-workshop');
  const types = ['R24', 'R22', 'R23', 'R02', 'R14', 'R15', 'R18', 'F2'];
  for (const [index, room] of rooms.entries()) {
    if (index >= rooms.length - 5) continue;
    const machine = install(types[index % types.length], room);
    if (machine.kind === 'Furnace') industry.setAutomatic(machine.id, 'R06');
    if (machine.kind === 'Fabricator') industry.setAutomatic(machine.id, 'R10');
  }
  const robotRecipes = ['R25', 'R25', 'R39', 'R40', 'R46'];
  const robotStates = [];
  for (const [index, recipe] of robotRecipes.entries()) {
    const room = rooms[rooms.length - 5 + index];
    const unit = install(recipe, room);
    const bot = new TransportBot(world, orders, () => false, unit.id, unit.kind);
    bot.commission(unit.approach);
    robotStates.push({ id: unit.id, state: bot.snapshot(), workId: null });
  }
  let panels = 0;
  for (const room of rooms.slice(-12)) {
    if (panels >= 8) break;
    try {
      install('R03', room);
      panels++;
    } catch (error) {
      if (!String(error).includes('No footprint')) throw error;
    }
  }
  if (panels < 8) throw new Error('Insufficient test-scene power');
  const seed = new CrewSession(createStarterHome(false)).snapshot();
  seed.construction.completed = completed;
  seed.construction.nextId = nextId;
  seed.doors = world.doors.map(({ id, open }) => ({ id, open }));
  seed.industry = industry.snapshot();
  seed.production = orders.snapshot();
  seed.industryRobots = robotStates;
  const processor = new RobotProcessor();
  const processors = industry.installed.filter((unit) => unit.kind === 'Processor').length;
  for (let index = 0; index < processors; index++) processor.install();
  seed.robotProcessor = processor.snapshot();
  const session = new CrewSession(createStarterHome(false));
  session.restore(seed);
  session.director.setClock(420);
  return {
    session,
    stats: {
      rooms: compactRoomCount(world),
      corridors,
      floorTiles: world.floorTiles.length,
      machines: industry.installed.length,
      robots: robotStates.length,
      generation: industry.generation + 100,
      placementMs: Math.round(placementMs),
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync('qa-output', { recursive: true });
  const fixture = industryScaleFixture();
  let session = fixture.session;
  const stats = fixture.stats;
  if (process.argv.includes('--fixture'))
    writeFileSync('qa-output/industry-scale-fixture.json', JSON.stringify(session.snapshot()));
  const days = process.argv.includes('--day') ? 1 : 0;
  const duration = days ? 1440 : 60;
  const started = performance.now();
  let reloads = 0;
  const fault = session.industry.installed.find(
    (unit) => unit.kind === 'Furnace' && unit.id !== 'furnace',
  );
  if (days && fault) {
    session.industry.damage(fault.id, 1);
    if (!session.industry.repair(fault.id)) throw new Error('No physical repair job');
  }
  if (days) {
    session.industry.salvage('stress-wreck');
    const find = session.industry.items[0];
    if (!find || !session.industry.analyzeFind(find.id)) throw new Error('No analysis work');
  }
  for (let step = 0; step < duration * 10; step++) {
    session.tick(0.1);
    if (days && step > 0 && step % 1200 === 0) {
      const state = session.snapshot();
      writeFileSync('qa-output/industry-stress-latest.json', JSON.stringify(state));
      session = new CrewSession(createStarterHome(false));
      session.restore(state);
      reloads++;
      console.log(
        JSON.stringify({
          simulatedSeconds: step / 10,
          reloads,
          activeRobots: session.industryRobots.readout.filter((robot) => robot.slot === 'active')
            .length,
        }),
      );
    }
  }
  if (
    days &&
    (session.industry.machine(fault?.id ?? '')?.health !== 1 ||
      !session.industry.items[0]?.analyzed)
  )
    throw new Error('Manual repair or analysis starved behind Auto');
  const result = {
    ...stats,
    simulatedSeconds: duration,
    simulationMs: Math.round(performance.now() - started),
    reloads,
    completed: session.snapshot().production.orders.filter((order) => order.status === 'completed')
      .length,
    scope: 'Seeded Node model; browser rendering measured separately',
  };
  if (days) {
    writeFileSync('qa-output/industry-stress-report.json', JSON.stringify(result, null, 2));
    writeFileSync('qa-output/industry-stress-checkpoint.json', JSON.stringify(session.snapshot()));
  }
  console.log(JSON.stringify(result, null, 2));
}
