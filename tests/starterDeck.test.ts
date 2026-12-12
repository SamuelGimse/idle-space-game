import {
  expect,
  it,
} from 'vitest';

import {
  createStarterHome,
  expansionPorts,
  physicalRoomId,
  stationsFor,
} from '../src/content/home.ts';
import {
  evaAirlockCandidate,
} from '../src/sim/evaAirlockGeometry.ts';
import {
  shortestRoute,
} from '../src/sim/path.ts';
import {
  isWalkable,
  tileKey,
} from '../src/sim/ship.ts';

it('keeps one physical room for each shared service and four reachable expansion hatches', () => {
  const ship = createStarterHome(false);
  expect(ship.rooms.filter(({ width, height }) => width === 5 && height === 5)).toHaveLength(6);
  expect(physicalRoomId(ship, 'collection')).toBe('storage');
  expect(physicalRoomId(ship, 'greenhouse')).toBe('kitchen');
  expect(physicalRoomId(ship, 'researchLab')).toBe('makerLab');
  expect(physicalRoomId(ship, 'probeBay')).toBe('airlock');
  const ports = expansionPorts(ship);
  expect(ports).toHaveLength(4);
  expect(ports.every((port) => port.undeveloped)).toBe(true);
  expect(ship.rooms.some((room) => room.id.startsWith('cross-'))).toBe(false);
  expect(ship.rooms.find((room) => room.id === 'cockpit')?.x).toBe(24);
  for (const { approach, tile } of ports) {
    const route = shortestRoute(ship, ship.astronaut.position, new Set([tileKey(approach)]));
    expect(route).not.toBeNull();
    expect(isWalkable(ship, tile)).toBe(false);
  }
  const eva = evaAirlockCandidate({ ship, shipPosition: { x: 0, y: 0 }, targets: [] }, 3);
  expect(eva).not.toBeNull();
  expect(ports.some((port) => eva && tileKey(port.tile) === tileKey(eva.outerWall))).toBe(false);
});

it('connects every station to the spine once rooms are restored', () => {
  const ship = createStarterHome(false);
  for (const station of stationsFor(ship)) {
    expect(
      shortestRoute(ship, ship.astronaut.position, new Set(station.tiles.map(tileKey))),
      station.id,
    ).not.toBeNull();
  }
});
