import {
  expect,
  test,
} from 'vitest';

import {
  createModularHome,
  expansionPorts,
} from '../src/content/home.ts';
import {
  type PlacedBlueprint,
  planConstruction,
  replaceGeometry,
  suggestedPlacement,
} from '../src/sim/constructionLayout.ts';
import {
  planHatchCorridor,
} from '../src/sim/corridorGeometry.ts';
import {
  shortestRoute,
} from '../src/sim/path.ts';
import {
  buildShip,
  isWalkable,
  tileKey,
} from '../src/sim/ship.ts';

function starter() {
  const ship = createModularHome();
  const placement = suggestedPlacement(ship, 'workshop', 'preview-test');
  if (!placement) throw new Error('Missing construction placement');
  const blueprint: PlacedBlueprint = { ...placement, kind: 'workshop', id: 'preview-test' };
  const plan = planConstruction(ship, blueprint);
  if (!plan) throw new Error('Missing construction plan');
  return { ship, blueprint, plan };
}

test('rectangular preview retains closed doors without sharing mutable state', () => {
  const { ship, blueprint, plan } = starter();
  const live = ship.doors.find((door) => !door.open);
  if (!live || !ship.lockedRooms) throw new Error('Expected locked starter rooms');
  const copied = plan.ship.doors.find((door) => door.id === live.id);
  if (!copied) throw new Error('Missing preview door');
  expect(copied.open).toBe(false);
  copied.open = true;
  plan.ship.lockedRooms?.clear();
  plan.door.open = false;
  expect(live.open).toBe(false);
  expect(ship.lockedRooms.size).toBe(9);
  const fresh = planConstruction(ship, blueprint);
  expect(fresh?.ship.doors.find((door) => door.id === live.id)?.open).toBe(false);
  expect(fresh?.ship.lockedRooms?.size).toBe(9);
  expect(fresh?.door.open).toBe(true);
});

test('cached structural plan refreshes door state and revalidates room locks', () => {
  const { ship, blueprint, plan } = starter();
  const neighbor = plan.door.roomIds.find((id) => id !== plan.room.id);
  const live = ship.doors.find((door) => door.roomIds.includes('cabin'));
  if (!neighbor || !live || !ship.lockedRooms) throw new Error('Missing starter geometry');
  const wasOpen = live.open;
  live.open = !wasOpen;
  const refreshed = planConstruction(ship, blueprint);
  expect(refreshed?.ship.doors.find((door) => door.id === live.id)?.open).toBe(!wasOpen);
  ship.lockedRooms.add(neighbor);
  expect(planConstruction(ship, blueprint)).toBeNull();
  ship.lockedRooms.delete(neighbor);
  expect(planConstruction(ship, blueprint)).not.toBeNull();
});

test('installing a preview preserves live door references and room locks', () => {
  const { ship, plan } = starter();
  const oldDoors = [...ship.doors];
  const locks = ship.lockedRooms;
  replaceGeometry(ship, plan.ship);
  for (const door of oldDoors) {
    expect(ship.doors.find((entry) => entry.id === door.id)).toBe(door);
  }
  expect(ship.lockedRooms).toBe(locks);
  expect(ship.rooms.some((room) => room.id === plan.room.id)).toBe(true);
  expect(ship.doors.find((door) => door.id === plan.door.id)).not.toBe(plan.door);
});

test('corridor route preview has independent door and lock state', () => {
  const ship = createModularHome();
  const port = expansionPorts(ship)[0];
  const live = ship.doors.find((door) => !door.open);
  if (!port || !live) throw new Error('Missing starter geometry');
  const plan = planHatchCorridor(ship, {
    id: 'corridor-preview',
    portId: port.id,
    kind: 'straight',
    rotation: 0,
    mirrored: false,
    lane: 0,
  });
  const copied = plan?.routePreview.doors.find((door) => door.id === live.id);
  if (!plan || !copied) throw new Error('Missing corridor preview');
  copied.open = true;
  plan.routePreview.lockedRooms?.clear();
  expect(live.open).toBe(false);
  expect(ship.lockedRooms?.size).toBe(9);
  expect(plan.routePreview.doors.find((door) => door.id === plan.door.id)).toBe(plan.door);
});

test('replaced doors and fixtures invalidate walkability and route caches', () => {
  const ship = buildShip(
    [
      { id: 'first', x: 0, y: 0, width: 3, height: 3 },
      { id: 'second', x: 4, y: 0, width: 3, height: 3 },
    ],
    [],
    1,
  );
  const start = { x: 1, y: 1 };
  const goal = { x: 5, y: 1 };
  const goals = new Set([tileKey(goal)]);
  const door = ship.doors[0];
  const threshold = door?.tiles[0];
  if (!door || !threshold) throw new Error('Missing door');
  expect(shortestRoute(ship, start, goals)).not.toBeNull();
  Object.assign(ship, { doors: [{ ...door, open: false }] });
  expect(isWalkable(ship, threshold)).toBe(false);
  expect(shortestRoute(ship, start, goals)).toBeNull();
  Object.assign(ship, { doors: [{ ...door, open: true }] });
  expect(shortestRoute(ship, start, goals)).not.toBeNull();
  Object.assign(ship, { fixtures: [{ ...goal, id: 'bed', width: 1, height: 1 }] });
  expect(isWalkable(ship, goal)).toBe(false);
  expect(shortestRoute(ship, start, goals)).toBeNull();
});
