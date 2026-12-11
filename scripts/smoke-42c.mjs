import {
  strict as assert,
} from 'node:assert';
import {
  test,
} from 'node:test';

import {
  createHome,
  createModularHome,
  expansionPorts,
  modularRoomIds,
  starterRooms,
  stationsFor,
} from '../src/content/home.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  planConstruction,
  replaceGeometry,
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

function until(session, condition, seconds = 180) {
  for (let i = 0; i < seconds / simulationStep; i++) {
    if (condition()) return;
    session.tick(simulationStep);
  }
  assert.ok(condition(), 'Restoration did not reach expected state');
}

test('42c: exactly twelve slots, six direct hatches and one entrance per room', () => {
  const ship = createModularHome();
  assert.equal(modularRoomIds.length, 12);
  assert.deepEqual(
    modularRoomIds.filter((id) => !ship.lockedRooms.has(id)),
    [...modularRoomIds].filter((id) => starterRooms.includes(id)),
  );
  assert.equal(ship.lockedRooms.size, 9);
  const spine = ship.rooms.find((room) => room.id === 'main-corridor');
  assert.equal(spine.height, 2);
  for (const id of modularRoomIds) {
    const doors = ship.doors.filter((door) => door.roomIds.includes(id));
    assert.equal(doors.length, 1);
    assert.ok(doors[0].roomIds.includes(spine.id));
    assert.equal(doors[0].open, !ship.lockedRooms.has(id));
    if (ship.lockedRooms.has(id)) assert.equal(isWalkable(ship, doors[0].tiles[0]), false);
  }
  const ports = expansionPorts(ship);
  assert.equal(ports.length, 6);
  for (const port of ports) {
    assert.equal(isWalkable(ship, port.tile), false);
    assert.ok(shortestRoute(ship, ship.astronaut.position, new Set([tileKey(port.approach)])));
  }
  const session = new CrewSession(ship);
  assert.equal(session.botAvailable, false);
  assert.equal(session.constructionAvailable, false);
  assert.equal(session.exploration.coffinFound, false);
  assert.equal(session.ironOre.total, 0);
  assert.equal(session.solarReadout.generation, 100);
  assert.equal(session.requestSmeltIron(), false);
  assert.equal(session.requestBuild('workshop'), false);
});

test('42c: all equipment approaches remain reachable in unlocked geometry', () => {
  const ship = createModularHome(false);
  for (const station of stationsFor(ship)) {
    assert.ok(
      shortestRoute(ship, ship.astronaut.position, new Set(station.tiles.map(tileKey))),
      station.id,
    );
  }
});

test('42c: modules attach at each of six hatches, not ordinary room walls', () => {
  for (const port of expansionPorts(createModularHome())) {
    const ship = createModularHome();
    const plan = planConstruction(ship, {
      id: port.id,
      kind: 'workshop',
      x: port.tile.x - 1,
      y: port.facing === 'north' ? port.tile.y - 3 : port.tile.y + 1,
      rotation: 0,
      mirrored: false,
    });
    assert.ok(plan, port.id);
    replaceGeometry(ship, plan.ship);
    assert.equal(expansionPorts(ship).length, 5);
    assert.equal(ship.lockedRooms.size, 9);
    assert.ok(
      shortestRoute(
        ship,
        ship.astronaut.position,
        new Set([tileKey({ x: plan.room.x, y: plan.room.y })]),
      ),
    );
  }
  const ship = createModularHome();
  assert.equal(
    planConstruction(ship, {
      id: 'bad',
      kind: 'workshop',
      x: 6,
      y: 0,
      rotation: 0,
      mirrored: false,
    }),
    null,
  );
});

test('42d: cargo cleanup and reserved scrap restoration survive interruption and reload', () => {
  let session = new CrewSession(createModularHome());
  session.director.setClock(480);
  assert.equal(session.requestRestoration('smelter'), false);
  assert.equal(session.requestRestoration('storage'), true);
  assert.equal(session.requestRestoration('storage'), false);
  until(session, () => session.roomReadout('storage').progress > 0.15);
  const working = session.snapshot();
  session = new CrewSession(createModularHome());
  session.restore(working);
  assert.deepEqual(session.snapshot(), working);
  until(session, () => session.cargoRestored);
  assert.equal(session.scrap.total, 0);
  assert.equal(session.recoverRoomScrap(), true);
  assert.equal(session.recoverRoomScrap(), false);
  assert.equal(session.scrap.total, 5);
  assert.equal(session.requestRestoration('smelter'), true);
  assert.equal(session.scrap.reserved, 3);
  assert.equal(session.cancelRestoration('smelter'), true);
  assert.equal(session.scrap.reserved, 0);
  assert.equal(session.requestRestoration('smelter'), true);
  until(session, () => session.roomReadout('smelter').collected);
  assert.equal(session.scrap.total, 2);
  assert.equal(session.callumCargo, 'scrap');
  const carrying = session.snapshot();
  session = new CrewSession(createModularHome());
  session.restore(carrying);
  assert.deepEqual(session.snapshot(), carrying);
  until(session, () => session.furnaceRestored);
  assert.equal(session.scrap.total, 2);
  assert.equal(session.scrap.reserved, 0);
  assert.equal(session.restoration.rows.length, 0);
  assert.equal(session.requestRestoration('smelter'), false);
  assert.equal(session.requestSmeltIron(), false);
});

test('42c: legacy saves load unchanged; cross-layout imports are rejected atomically', () => {
  const old = new CrewSession(createHome());
  const saved = old.snapshot();
  const legacy = new CrewSession(createHome());
  legacy.restore(saved);
  assert.deepEqual(legacy.snapshot(), saved);
  const modular = new CrewSession(createModularHome());
  const before = modular.snapshot();
  assert.throws(() => modular.restore(saved), /Different ship layout/);
  assert.deepEqual(modular.snapshot(), before);
});
