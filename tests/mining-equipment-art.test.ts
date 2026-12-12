import {
  readFileSync,
} from 'node:fs';

import {
  expect,
  test,
} from 'vitest';

import {
  default as manifest,
} from '../src/assets/sprites.json';
import {
  createModularHome,
  stationFor,
} from '../src/content/home.ts';
import {
  cannonAimFrame,
  miningExteriorBounds,
} from '../src/render/miningEquipment.ts';
import {
  contains,
  isWalkable,
} from '../src/sim/ship.ts';
import {
  miningMounts,
  miningRoomControls,
  shipAnchorFor,
  tilePosition,
} from '../src/sim/shipGeometry.ts';

test('all mining art uses indexed transparent native sprites', () => {
  for (const [id, width, height] of [
    ['magnetFloor', 24, 48],
    ['magnetPort', 24, 24],
    ['cannonConsole', 30, 12],
    ['cannonBase', 34, 22],
    ['cannonBarrels', 96, 96],
  ] as const) {
    const entry = manifest.files.find((item) => item.id === id);
    if (!entry) throw new Error('Missing mining texture');
    expect(entry.size).toEqual([width, height]);
    const bytes = readFileSync(new URL('../src/assets/' + entry.file, import.meta.url));
    expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(bytes.readUInt32BE(16)).toBe(width);
    expect(bytes.readUInt32BE(20)).toBe(height);
    expect(bytes[25]).toBe(3);
    expect(bytes.includes('tRNS')).toBe(true);
  }
});

test('magnet is one aligned floor assembly with no added collision or changed service point', () => {
  const ship = createModularHome(false);
  const room = ship.rooms.find((entry) => entry.id === 'collection');
  const receiver = ship.fixtures.find((entry) => entry.id === 'collectorIntake');
  const controls = miningRoomControls(ship);
  const mounts = miningMounts(ship);
  if (!room || !receiver || !controls || !mounts) throw new Error('Missing mining hardware');
  const { collector, collectorFloor, southWall } = controls;
  expect(collector).toEqual({ ...tilePosition(receiver), width: 24, height: 48 });
  expect(collector.y + collector.height).toBe(southWall);
  expect(collectorFloor.y + collectorFloor.height).toBe(southWall);
  expect(collectorFloor.height).toBe(16);
  expect(collectorFloor.y).toBe(tilePosition(receiver).y + receiver.height * 16);
  expect(stationFor('collectorIntake', ship)?.tiles).toEqual([
    { x: room.x + 3, y: room.y + 3 },
  ]);
  for (const x of [receiver.x, receiver.x + 1]) {
    expect(isWalkable(ship, { x, y: room.y + room.height - 1 })).toBe(true);
  }
  expect(contains(collector, { x: collector.x + 12, y: southWall - 1 })).toBe(true);
  const anchor = shipAnchorFor(ship);
  const exterior = { x: mounts.collector.x + anchor.x, y: mounts.collector.y + anchor.y };
  expect(exterior.x).toBe(collector.x + collector.width / 2);
  expect(miningExteriorBounds(exterior, 'collector').y).toBe(southWall);
});

test('cannon barrel selects native frames around its fixed muzzle', () => {
  const frames = Array.from({ length: 9 }, (_, index) => {
    const angle = Math.PI / 2 + ((index - 4) * Math.PI) / 12;
    return cannonAimFrame({ x: Math.cos(angle), y: Math.sin(angle) });
  });
  expect(frames).toEqual(Array.from({ length: 9 }, (_, index) => index));
  expect(cannonAimFrame()).toBe(4);
  expect(cannonAimFrame({ x: 0, y: 0 })).toBe(4);
  expect(cannonAimFrame({ x: 1, y: 0 })).toBe(0);
  expect(cannonAimFrame({ x: -1, y: 0 })).toBe(8);
});
