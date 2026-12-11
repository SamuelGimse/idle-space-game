import {
  strict as assert,
} from 'node:assert';
import {
  test,
} from 'node:test';

import {
  createHome,
  stationFor,
  stations,
} from '../src/content/home.ts';
import {
  ShipCamera,
} from '../src/render/camera.ts';
import {
  expandedSceneSize,
} from '../src/render/construction.ts';
import {
  homeSceneSize,
} from '../src/render/deck.ts';
import {
  BlueprintEditor,
} from '../src/sim/blueprintEditor.ts';
import {
  blueprintRoom,
  planConstruction,
} from '../src/sim/constructionLayout.ts';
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

function setup(stock = 20) {
  const world = createHome();
  const session = new CrewSession(world, undefined, stock);
  session.setTransportPolicy('auto');
  return { world, session };
}

function tick(world, session, seconds = 1 / 30) {
  session.tick(seconds);
  const occupied = [session.travel, session.ellie.travel, session.bot.travel].flatMap(
    (actor) => actor.reservedTiles,
  );
  const humans = [session.travel, session.ellie.travel].flatMap((actor) => actor.reservedTiles);
  assert.equal(new Set(humans.map(tileKey)).size, humans.length);
  assert.ok(occupied.every((tile) => isWalkable(world, tile)));
}

function until(world, session, predicate, limit = 9000) {
  for (let step = 0; step < limit; step++) {
    if (predicate()) return;
    tick(world, session);
  }
  assert.fail('Condition timed out: ' + session.status + ' / ' + JSON.stringify(session.buildRows));
}

function reload(session) {
  const copy = setup();
  copy.session.restore(session.snapshot());
  return copy;
}

function plan(session) {
  assert.ok(session.requestBuild('workshop'));
  const placement = session.suggestBlueprint('build-1');
  assert.ok(placement);
  assert.ok(session.placeBlueprint('build-1', placement));
  return placement;
}

function stockBar(session, count = 1) {
  const saved = session.snapshot();
  saved.production.stock.ironBar = count;
  session.restore(saved);
}

function orderStage(session) {
  return session.snapshot().construction.orders[0]?.stage;
}

function buildProgress(session) {
  return session.snapshot().construction.orders[0]?.progress ?? 0;
}

test('24: rotation, mirror, proposed hatch, invalid overlap and disconnected placement', () => {
  const { world, session } = setup();
  stockBar(session);
  assert.ok(session.requestBuild('workshop'));
  const editor = new BlueprintEditor(session);
  assert.ok(editor.begin('build-1'));
  assert.ok(editor.preview.valid);
  const original = editor.preview.room;
  editor.rotate();
  assert.equal(editor.preview.room.width, original.height);
  assert.equal(editor.preview.room.height, original.width);
  editor.mirror();
  assert.match(editor.description, /Mirrored/);
  const ledger = session.ironBars;
  editor.point(world.rooms[0]);
  assert.equal(editor.preview.valid, false);
  assert.equal(editor.confirm(), false);
  editor.point({ x: 7, y: -2 });
  assert.equal(editor.confirm(), false, 'Existing solar array footprint is reserved');
  editor.point({ x: 60, y: 32 });
  assert.equal(editor.confirm(), false);
  assert.deepEqual(session.ironBars, ledger);
  assert.equal(world.rooms.length, 7);
  editor.cancel();
  const suggested = session.suggestBlueprint('build-1');
  assert.ok(session.blueprintPreview('build-1', suggested).door);
  assert.ok(session.placeBlueprint('build-1', suggested));
  assert.equal(session.buildRows[0].placed, true);
  assert.deepEqual(session.ironBars, ledger);
});

test('24: bounded dynamic scene and camera preserve original grid projection', () => {
  const { world } = setup();
  assert.deepEqual(expandedSceneSize(world.rooms, []), homeSceneSize);
  const room = blueprintRoom({
    id: 'build-1',
    kind: 'storage',
    x: 40,
    y: 25,
    rotation: 90,
    mirrored: true,
  });
  const size = expandedSceneSize(world.rooms, [{ room, valid: false }]);
  assert.ok(size.width > homeSceneSize.width && size.height > homeSceneSize.height);
  const camera = new ShipCamera(homeSceneSize, { width: 1280, height: 720 });
  camera.zoomBy(-1);
  camera.resizeWorld(size);
  const point = { x: 300, y: 140 };
  const inverse = camera.toWorld(camera.toViewport(point));
  assert.ok(Math.abs(inverse.x - point.x) < 1e-8 && Math.abs(inverse.y - point.y) < 1e-8);
});

test('25–26: Pip supplies iron; Callum carries it, pauses for family, builds once and walks into the room', () => {
  let { world, session } = setup();
  const placement = plan(session);
  assert.ok(session.requestSmeltIron('A'));
  until(world, session, () => orderStage(session) === 'carrying');
  assert.equal(session.ironBars.total, 0);
  assert.equal(session.callumCargo, 'ironBar');
  assert.equal(session.cancelBuild('build-1'), false);
  ({ world, session } = reload(session));
  assert.equal(session.callumCargo, 'ironBar');
  until(world, session, () => orderStage(session) === 'building' && buildProgress(session) > 1);
  const savedProgress = buildProgress(session);
  session.director.setClock(0);
  for (let i = 0; i < 90; i++) tick(world, session);
  assert.equal(buildProgress(session), savedProgress);
  ({ world, session } = reload(session));
  assert.equal(buildProgress(session), savedProgress);
  session.director.setClock(420);
  until(world, session, () => world.rooms.length === 8);
  const room = world.rooms.at(-1);
  assert.equal(room.id, 'module-build-1');
  assert.equal(room.x, placement.x);
  assert.equal(world.doors.length, 7);
  assert.equal(session.ironBars.total, 0);
  assert.equal(session.buildRows.length, 0);
  assert.equal(session.ironOre.total, 19);
  assert.ok(shortestRoute(world, session.travel.position, new Set([tileKey(room)])));
  ({ world, session } = reload(session));
  assert.equal(world.rooms.length, 8);
  assert.equal(world.doors.length, 7);
  const goal = world.rooms.at(-1);
  // Inspect the completed room using the same autonomous scheduler and shared hatch.
  until(world, session, () => !session.snapshot().construction.inspection);
  assert.deepEqual(session.travel.position, {
    x: goal.x + Math.floor(goal.width / 2),
    y: goal.y + Math.floor(goal.height / 2),
  });
});

test('25: construction cannot consume metal when no access route exists; cancellation releases it', () => {
  const { world, session } = setup();
  stockBar(session);
  const placement = plan(session);
  const candidate = planConstruction(world, { ...placement, id: 'build-1', kind: 'workshop' });
  const cabinDoor = world.doors.find((door) => door.roomIds.includes('cabin'));
  assert.ok(candidate.door.roomIds.includes('cabin'));
  assert.ok(session.toggleDoor(cabinDoor));
  for (let i = 0; i < 300; i++) tick(world, session);
  assert.equal(session.ironBars.total, 1);
  assert.equal(session.ironBars.reserved, 1);
  assert.equal(session.callumCargo, null);
  assert.ok(session.cancelBuild('build-1'));
  assert.equal(session.ironBars.available, 1);
});

test('26: changed geometry can load a different build at the same ID without stale doors', () => {
  const { world, session } = setup();
  stockBar(session, 2);
  plan(session);
  until(world, session, () => world.rooms.length === 8);
  const first = session.snapshot();
  assert.ok(session.requestBuild('storage'));
  const next = session.suggestBlueprint('build-2');
  assert.ok(next);
  assert.ok(session.placeBlueprint('build-2', next));
  until(world, session, () => world.rooms.length === 9);
  assert.ok(
    world.rooms.every((room) =>
      shortestRoute(
        world,
        stationFor('coffin').tiles[0],
        new Set(
          world.floorTiles
            .filter(
              (point) =>
                point.x >= room.x &&
                point.x < room.x + room.width &&
                point.y >= room.y &&
                point.y < room.y + room.height,
            )
            .map(tileKey),
        ),
      )),
  );
  session.restore(first);
  assert.equal(world.rooms.length, 8);
  for (const start of stations) {
    for (const end of stations)
      assert.ok(shortestRoute(world, start.tiles[0], new Set(end.tiles.map(tileKey))));
  }
  assert.equal(world.doors.length, 7);
  const corrupted = session.snapshot();
  corrupted.construction.completed[0].x = 0;
  corrupted.construction.completed[0].y = 6;
  assert.throws(() => session.restore(corrupted));
  assert.equal(world.rooms.length, 8);
});

test('27: solar interruption pauses actual furnace progress, save preserves power, restoration completes exactly once', () => {
  let { world, session } = setup();
  assert.ok(session.requestSmeltIron('A'));
  until(world, session, () => session.snapshot().production.orders[0].progressSeconds > 1);
  session.systems.solarEnabled = false;
  const previous = session.snapshot().production.orders[0].progressSeconds;
  for (let i = 0; i < 900; i++) tick(world, session);
  assert.equal(session.snapshot().production.orders[0].progressSeconds, previous);
  assert.equal(session.furnaceWorking, false);
  ({ world, session } = reload(session));
  assert.equal(session.systems.solarEnabled, false);
  assert.match(session.productionRows[0].status, /Waiting for solar power/);
  session.systems.solarEnabled = true;
  until(world, session, () => session.ironBars.total === 1);
  for (let i = 0; i < 600; i++) tick(world, session);
  assert.equal(session.ironBars.total, 1);
  assert.equal(session.ironOre.total, 19);
});

test('28: manual flight awaits pilot, accelerates, coasts, brakes, saves and pauses during sleep', () => {
  let { world, session } = setup();
  assert.equal(session.systems.setKey('KeyD', true), false);
  session.toggleManualFlight();
  session.systems.setKey('KeyD', true);
  assert.equal(session.manualFlightReady, false);
  assert.deepEqual(session.systems.position, { x: 0, y: 0 });
  until(world, session, () => session.manualFlightReady);
  const start = session.systems.position.x;
  const speed = session.systems.speed;
  for (let i = 0; i < 30; i++) tick(world, session);
  assert.ok(Math.abs(session.systems.position.x - start - speed - 16) < 1e-6);
  session.systems.setKey('KeyD', false);
  const coastStart = session.systems.position.x;
  const coastSpeed = session.systems.speed;
  for (let i = 0; i < 30; i++) tick(world, session);
  assert.ok(Math.abs(session.systems.position.x - coastStart - coastSpeed) < 1e-6);
  assert.equal(session.systems.enginesOn, false);
  const checkpoint = session.systems.position;
  ({ world, session } = reload(session));
  assert.deepEqual(session.systems.position, checkpoint);
  assert.equal(session.systems.speed, coastSpeed);
  session.brakeFlight();
  for (let i = 0; i < 60; i++) tick(world, session);
  assert.equal(session.systems.speed, 0);
  const stopped = session.systems.position;
  session.director.setClock(0);
  session.systems.setKey('KeyW', true);
  for (let i = 0; i < 60; i++) tick(world, session);
  assert.deepEqual(session.systems.position, stopped);
  session.toggleManualFlight();
  assert.equal(session.systems.manualRequested, false);
});
