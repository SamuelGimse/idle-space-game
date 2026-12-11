import {
  strict as assert,
} from 'node:assert';
import {
  readFileSync,
} from 'node:fs';
import {
  test,
} from 'node:test';

import {
  createHome,
  stationFor,
  stations,
} from '../src/content/home.ts';
import {
  homeSceneSize,
  position,
  tile,
} from '../src/render/deck.ts';
import {
  composeHull,
} from '../src/render/hullLayout.ts';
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

const legacy = JSON.parse(
  readFileSync(new URL('../tests/fixtures/legacy-23d.json', import.meta.url), 'utf8'),
);
const mainRooms = ['engine', 'smelter', 'storage', 'workshop', 'cockpit'];

function setup() {
  const ship = createHome();
  const session = new CrewSession(ship, undefined, 20);
  return { ship, session };
}

function checkActors(ship, session) {
  const reserved = [session.travel, session.ellie.travel, session.bot.travel].flatMap(
    (journey) => journey.reservedTiles,
  );
  const humans = [session.travel, session.ellie.travel].flatMap((actor) => actor.reservedTiles);
  assert.equal(new Set(humans.map(tileKey)).size, humans.length);
  assert.ok(reserved.every((point) => isWalkable(ship, point)));
}

test('Main deck shares both edges; cabin and galley match the cargo walls and central hatches', () => {
  const ship = createHome();
  const cargo = ship.rooms.find((room) => room.id === 'storage');
  const main = mainRooms.map((id) => ship.rooms.find((room) => room.id === id));
  for (const [index, room] of main.entries()) {
    assert.equal(room.y, cargo.y);
    assert.equal(room.height, cargo.height);
    if (index > 0) assert.equal(room.x, main[index - 1].x + main[index - 1].width + 1);
  }
  for (const id of ['cabin', 'kitchen']) {
    const room = ship.rooms.find((entry) => entry.id === id);
    assert.equal(room.x, cargo.x);
    assert.equal(room.width, cargo.width);
    const door = ship.doors.find((entry) => entry.roomIds.includes(id));
    assert.equal(door.tiles[0].x, cargo.x + Math.floor(cargo.width / 2));
  }
  assert.deepEqual(
    ship.doors
      .filter((door) => !door.roomIds.includes('cabin') && !door.roomIds.includes('kitchen'))
      .map((door) => door.tiles[0].y),
    [8, 8, 8, 8],
  );
  assert.equal(ship.doors.length, 6);
  const rendered = composeHull(ship);
  const pieces = [
    ...rendered.pieces.map((piece) => piece.tile),
    ...rendered.corners.flatMap((corner) => corner.covered),
  ];
  assert.equal(new Set(pieces.map(tileKey)).size, pieces.length);
  assert.deepEqual(new Set(pieces.map(tileKey)), new Set(ship.walls.map(tileKey)));
  for (const point of [...ship.floorTiles, ...ship.walls]) {
    const pixel = position(point);
    assert.ok(pixel.x >= 0 && pixel.y >= 0);
    assert.ok(pixel.x + tile <= homeSceneSize.width && pixel.y + tile <= homeSceneSize.height);
  }
});

test('Every usable floor cell and station remains reachable in the aligned layout', () => {
  const ship = createHome();
  const targets = [...ship.floorTiles, ...ship.doors.flatMap((door) => door.tiles)].filter(
    (point) => isWalkable(ship, point),
  );
  for (const target of targets) {
    assert.ok(
      shortestRoute(ship, ship.astronaut.position, new Set([tileKey(target)])),
      tileKey(target),
    );
  }
  for (const start of stations) {
    for (const end of stations) {
      assert.ok(shortestRoute(ship, start.tiles[0], new Set(end.tiles.map(tileKey))));
    }
  }
});

test('Actual 23d save preserves live cargo, ledger, orders and unaffected movement', () => {
  const { ship, session } = setup();
  session.restore(legacy.actual);
  assert.equal(session.botCargo, 'ironOre');
  const migrated = session.snapshot();
  assert.equal(migrated.layout, 'home-v3');
  assert.deepEqual(migrated.production, legacy.actual.production);
  assert.deepEqual(migrated.construction, legacy.actual.construction);
  assert.deepEqual(migrated.callum, legacy.actual.callum);
  assert.deepEqual(migrated.pip.travel, legacy.actual.pip.travel);
  for (let step = 0; step < 9000 && session.ironBars.total !== 1; step++) {
    session.tick(1 / 30);
    checkActors(ship, session);
  }
  assert.equal(session.ironBars.total, 1);
  assert.equal(session.ironOre.total, 19);
});

test('Removed edge cells and shifted cabin hatch migrate to safe unoccupied positions', () => {
  const { ship, session } = setup();
  session.restore(legacy.boundary);
  checkActors(ship, session);
  const saved = session.snapshot();
  assert.equal(saved.layout, 'home-v3');
  assert.deepEqual(saved.ellie.travel.position, { x: 15, y: 5 });
  assert.equal(saved.callum.progress, 0);
  assert.equal(saved.callum.stepEnd, null);
  assert.deepEqual(saved.production, legacy.boundary.production);
  assert.equal(session.botCargo, 'ironOre');
  assert.deepEqual(saved.doors, legacy.boundary.doors);
  const reloaded = new CrewSession(createHome());
  reloaded.restore(saved);
  assert.deepEqual(reloaded.snapshot(), saved);
});

test('Legacy goal follows moved furniture; unrelated invalid saves are still rejected', () => {
  const { session } = setup();
  const saved = structuredClone(legacy.actual);
  saved.callum.order = { id: 'foodFridge', tiles: [{ x: 18, y: 12 }], facing: 'east' };
  session.restore(saved);
  assert.deepEqual(session.travel.active.tiles, stationFor('foodFridge').tiles);
  const good = session.snapshot();
  saved.callum.position = { x: 999, y: 999 };
  assert.throws(() => session.restore(saved));
  assert.deepEqual(session.snapshot(), good);
});

test('Every removed home-v2 walkable tile has a valid migration', () => {
  assert.equal(legacy.removedTiles.length, 14);
  for (const position of legacy.removedTiles) {
    const { ship, session } = setup();
    const saved = structuredClone(legacy.actual);
    saved.callum.position = position;
    saved.callum.stepEnd = null;
    saved.callum.progress = 0;
    session.restore(saved);
    checkActors(ship, session);
    assert.ok(isWalkable(ship, session.travel.position));
    assert.deepEqual(session.snapshot().production, saved.production);
  }
});
