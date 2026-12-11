import {
  strict as assert,
} from 'node:assert';

import {
  createHome,
  stationFor,
  stations,
} from '../src/content/home.ts';
import {
  instantiateRooms,
} from '../src/content/roomTemplates.ts';
import {
  depthOrder,
} from '../src/render/depth.ts';
import {
  buildLighting,
} from '../src/render/light.ts';
import {
  ActorGroup,
} from '../src/sim/actorGroup.ts';
import {
  SimulationClock,
  simulationStep,
} from '../src/sim/clock.ts';
import {
  CrewDirector,
} from '../src/sim/crewDirector.ts';
import {
  computerCapacity,
  computerSprite,
} from '../src/sim/equipment.ts';
import {
  Journey,
} from '../src/sim/journey.ts';
import {
  shortestRoute,
} from '../src/sim/path.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  isWalkable,
  tileKey,
} from '../src/sim/ship.ts';

function run(session, seconds) {
  for (let i = 0; i < Math.round(seconds / simulationStep); i++) {
    session.tick(simulationStep);
    const reserved = new Set(session.travel.reservedTiles.map(tileKey));
    for (const point of session.travel.reservedTiles)
      assert.ok(isWalkable(worlds.get(session), point));
    for (const point of session.ellie.travel.reservedTiles) {
      assert.ok(!reserved.has(tileKey(point)), 'Actors overlap at ' + tileKey(point));
      assert.ok(isWalkable(worlds.get(session), point));
    }
  }
}

function destination(x, y) {
  return { id: 'test', tiles: [{ x, y }], facing: 'east' };
}

const worlds = new WeakMap();
function setup() {
  const world = createHome();
  const session = new CrewSession(world);
  worlds.set(session, world);
  return { world, session };
}

// Every door checks the child's current tile and next in-flight edge as well as Dad.
{
  const world = createHome();
  const group = new ActorGroup(world);
  const father = new Journey(world);
  const door = world.doors.find((item) => item.roomIds.includes('engine'));
  const point = door.tiles[0];
  world.daughter.position = { x: point.x - 1, y: point.y };
  const child = new Journey(world, world.daughter);
  group.add(father);
  group.add(child);
  child.go(destination(point.x + 1, point.y));
  assert.equal(group.toggleDoor(door), false);
  child.tick(1 / 3);
  assert.equal(group.doorOccupant(door), 'ellie');
  assert.equal(group.toggleDoor(door), false);
  child.tick(2);
  assert.equal(group.toggleDoor(door), true);
  assert.equal(door.open, false);
  console.log('Door safety: both registered actors, approach and fractional crossing passed.');
}

// A goal change may reverse a fractional step but never change the drawn feet instantly.
{
  const world = createHome();
  world.daughter.position = { x: 14, y: 13 };
  const child = new Journey(world, world.daughter);
  child.go(destination(15, 13));
  child.tick(1 / 3);
  const feet = child.feet;
  assert.equal(feet.x, 14.5);
  child.go(destination(14, 14));
  assert.deepEqual(child.feet, feet);
  child.tick(1 / 3);
  assert.deepEqual(child.feet, { x: 14, y: 13 });
  child.tick(2);
  assert.deepEqual(child.feet, { x: 14, y: 14 });
  console.log('Ellie retarget: continuous feet and correct arrival passed.');
}

// A blocked first order must not prevent a reachable later order from completing.
{
  const { world, session } = setup();
  const door = world.doors.find(
    (item) => item.roomIds.includes('smelter') && item.roomIds.includes('storage'),
  );
  assert.equal(session.toggleDoor(door), true);
  const { director } = session;
  assert.ok(director.enqueue('furnace', 'high'));
  assert.ok(director.enqueue('pilotSeat'));
  run(session, 15);
  assert.equal(director.finished, 1);
  assert.equal(director.queue[0].stationId, 'furnace');
  assert.equal(director.orderStatus(director.queue[0]), 'Path blocked');
  assert.equal(session.toggleDoor(door), true);
  run(session, 45);
  assert.equal(director.finished, 2);
  console.log(
    'Blocked queue: skips unreachable high-priority work and resumes it after reopening.',
  );
}

// The order keeps its identity and progress during family time.
{
  const { world, session } = setup();
  world.astronaut.position = { ...stationFor('furnace').tiles[0] };
  const { director } = session;
  director.enqueue('furnace');
  director.setClock(1046);
  run(session, 3);
  const progress = director.activeOrder.progressSeconds;
  assert.ok(progress > 2.9 && progress < 3.1);
  const id = director.activeOrder.id;
  run(session, 1.1);
  assert.equal(director.phase, 'help-ellie');
  const paused = director.queue.find((order) => order.id === id);
  assert.ok(paused.progressSeconds >= progress);
  director.setClock(1095);
  assert.equal(director.activeOrder.id, id);
  assert.equal(director.activeOrder.progressSeconds, paused.progressSeconds);
  run(session, 30);
  assert.equal(director.finished, 1);
  console.log('Family interruptions: manual order identity and partial progress preserved.');
}

// Priority, capacity and removal are independent of graphic/UI implementation.
{
  const { world, session } = setup();
  const director = new CrewDirector(new Journey(world));
  assert.ok(director.enqueue('furnace', 'low'));
  assert.ok(director.enqueue('tools', 'normal'));
  assert.ok(director.enqueue('pilotSeat', 'high'));
  director.tick(simulationStep);
  assert.equal(director.activeOrder.stationId, 'pilotSeat');
  assert.equal(director.enqueue('coffee'), false);
  for (let i = 0; i < 20; i++) director.upgradeComputer();
  assert.equal(director.level, 5);
  assert.equal(director.capacity, 11);
  assert.equal(computerCapacity(5), 11);
  assert.equal(computerSprite(5), 'shipComputerL5');
  assert.throws(() => computerCapacity(6));
  director.cancel(director.activeOrder.id);
  assert.equal(director.activeOrder, null);
  assert.equal(session.canUpgrade, true);
  console.log('Queue priority, capacity, active cancellation, and L5 cap passed.');
}

{
  const { world, session } = setup();
  const { director } = session;
  world.astronaut.position = { ...stationFor('garden').tiles[0] };
  director.enqueue('garden');
  run(session, 7.1);
  assert.equal(director.herbCount, 1);
  assert.equal(director.plantsReady, false);
  const elapsed = director.elapsedMinutes;
  for (const minute of [0, 1095, 750, 420, 1439, 420]) director.setClock(minute);
  assert.equal(director.elapsedMinutes, elapsed);
  assert.equal(director.plantsReady, false);
  run(session, 121);
  assert.equal(director.plantsReady, true);
  console.log('Clock jumps do not accelerate plant growth; elapsed-time regrowth passed.');
}

{
  const { world, session } = setup();
  const door = world.doors.find((item) => item.roomIds.includes('cabin'));
  assert.equal(session.toggleDoor(door), true);
  session.director.setClock(1080);
  run(session, 20);
  assert.equal(session.director.familyComplete, false);
  assert.equal(session.director.childSleeping, false);
  assert.equal(session.director.phase, 'ellie-bedtime');
  assert.equal(session.toggleDoor(door), true);
  run(session, 60);
  assert.equal(session.director.childSleeping, true);
  assert.equal(session.director.phase, 'work');
  assert.deepEqual(session.ellie.feet, { x: 14, y: 4 });
  console.log('Bedtime waits for real arrival of Dad and Ellie, even beyond the nominal window.');
}

{
  const clock = new SimulationClock(0);
  let simulated = 0;
  let steps = clock.pump(30_000, (dt) => {
    simulated += dt;
  });
  assert.equal(steps, 120);
  assert.ok(clock.backlog > 25);
  while (clock.backlog + 1e-9 >= simulationStep) {
    steps += clock.pump(30_000, (dt) => {
      simulated += dt;
    });
  }
  assert.equal(steps, 900);
  assert.ok(Math.abs(simulated - 30) < 1e-7);
  console.log('Fixed-step clock: a delayed 30-second pump retains all 900 simulation steps.');
}

function bfsDistance(ship, start, goals) {
  const queue = [{ tile: start, distance: 0 }];
  const seen = new Set([tileKey(start)]);
  for (let index = 0; index < queue.length; index++) {
    const { tile, distance } = queue[index];
    if (goals.has(tileKey(tile))) return distance;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const next = { x: tile.x + dx, y: tile.y + dy };
      const key = tileKey(next);
      if (seen.has(key) || !isWalkable(ship, next)) continue;
      seen.add(key);
      queue.push({ tile: next, distance: distance + 1 });
    }
  }
  return null;
}

{
  const ship = createHome();
  let checks = 0;
  for (let mask = 0; mask < 2 ** ship.doors.length; mask++) {
    ship.doors.forEach((door, index) => {
      door.open = Boolean(mask & (1 << index));
    });
    for (const from of stations) {
      for (const to of stations) {
        const goals = new Set(to.tiles.map(tileKey));
        const route = shortestRoute(ship, from.tiles[0], goals);
        const expected = bfsDistance(ship, from.tiles[0], goals);
        assert.equal(route ? route.length - 1 : null, expected);
        if (route) for (const tile of route) assert.ok(isWalkable(ship, tile));
        checks++;
      }
    }
  }
  const goals = new Set(stations[0].tiles.map(tileKey));
  const route = shortestRoute(ship, stations[1].tiles[0], goals);
  route.pop();
  assert.ok(shortestRoute(ship, stations[1].tiles[0], goals).length > route.length);
  console.log(
    `A* matches independent BFS on ${checks} routes (all 64 door combinations); cache isolation passed.`,
  );
}

{
  const ordered = depthOrder([
    { depth: 10, id: 'ellie' },
    { depth: 8, id: 'table' },
    { depth: 6, id: 'callum' },
  ]);
  assert.deepEqual(
    ordered.map((item) => item.id),
    ['callum', 'table', 'ellie'],
  );
  const renderLight = buildLighting(
    16,
    12,
    [{ x: 8, y: 5, radius: 7, rgb: [1, 0.7, 0.4], pulse: true }],
    [],
  );
  const full = new Uint8ClampedArray(16 * 12 * 4).fill(220);
  const crop = new Uint8ClampedArray(8 * 6 * 4).fill(220);
  renderLight(full, 2, 0.4, { x: 6, y: 5 });
  renderLight(crop, 2, 0.4, { x: 6, y: 5 }, { x: 3, y: 2, width: 8, height: 6 });
  for (let y = 0; y < 6; y++) {
    const start = ((y + 2) * 16 + 3) * 4;
    assert.deepEqual(crop.slice(y * 32, y * 32 + 32), full.slice(start, start + 32));
  }
  const layout = instantiateRooms([{ id: 'smelter', x: 20, y: 30 }]);
  assert.deepEqual(layout.stations[0].tiles[0], { x: 22, y: 34 });
  assert.equal(layout.furniture[0].x, 21);
  console.log('Depth sorting, cropped-light equality and relative room templates passed.');
}

{
  const { session } = setup();
  const phases = new Set();
  const sleep = new Set();
  for (let minute = 0; minute < 1440; minute++) {
    run(session, 1);
    phases.add(session.director.phase);
    if (session.director.childSleeping) sleep.add(session.director.minute);
  }
  assert.deepEqual(phases, new Set(['work', 'play-break', 'help-ellie', 'ellie-bedtime', 'sleep']));
  assert.ok(sleep.size > 600);
  console.log('Full day: 43,200 fixed steps, all five phases, no shared reserved actor tile.');
}
