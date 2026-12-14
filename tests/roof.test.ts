import {
  expect,
  test,
} from 'vitest';

import {
  createHome,
  createModularHome,
  createStarterHome,
} from '../src/content/home.ts';
import {
  ShipCamera,
} from '../src/render/camera.ts';
import {
  position,
} from '../src/render/deck.ts';
import {
  roofCoverage,
} from '../src/render/roof.ts';
import {
  composeHull,
} from '../src/sim/hullLayout.ts';
import {
  buildShip,
  type FloorTile,
  type Rectangle,
  roundedBowRight,
} from '../src/sim/ship.ts';
import {
  collisionParts,
  shipAnchorFor,
} from '../src/sim/shipGeometry.ts';

function covered(coverage: readonly Rectangle[], point: FloorTile): boolean {
  return coverage.some(
    (bounds) =>
      point.x >= bounds.x &&
      point.y >= bounds.y &&
      point.x < bounds.x + bounds.width &&
      point.y < bounds.y + bounds.height,
  );
}

test('roof covers floors, partitions and open doors in every supported ship without changing saves', () => {
  for (const ship of [createHome(), createModularHome(), createStarterHome(false)]) {
    const before = structuredClone(ship);
    const coverage = roofCoverage(ship);
    for (const point of [
      ...ship.floorTiles,
      ...ship.walls,
      ...ship.doors.flatMap((door) => door.tiles),
    ]) {
      const at = position(point);
      // Grid cells on the curved bow contain transparent corners; check the actual hull below.
      const bow = ship.rooms.find((room) => room.roundedBow);
      if (bow && point.x >= bow.x && point.y >= bow.y - 1 && point.y <= bow.y + bow.height)
        continue;
      const center = { x: at.x + 8, y: at.y + 8 };
      const anchor = shipAnchorFor(ship);
      if (covered(collisionParts(ship), { x: center.x - anchor.x, y: center.y - anchor.y }))
        expect(covered(coverage, center)).toBe(true);
    }
    expect(ship).toEqual(before);
  }
});

test('the roof retains the chamfer cut from the approved outer corner artwork', () => {
  const ship = createStarterHome(false);
  const corner = composeHull(ship).corners.find((entry) => entry.sprite === 'cornerL1NW');
  if (!corner) throw new Error('Missing chamfered corner');
  const at = position(corner.origin);
  const coverage = roofCoverage(ship);
  expect(covered(coverage, { x: at.x + 21, y: at.y })).toBe(false);
  expect(covered(coverage, { x: at.x + 22, y: at.y })).toBe(true);
});

test('rounded canopy follows every source-pixel row of the physical bow', () => {
  for (const ship of [createModularHome(), createStarterHome(false)]) {
    const bow = ship.rooms.find((room) => room.roundedBow);
    if (!bow) throw new Error('Missing rounded cockpit');
    const coverage = roofCoverage(ship);
    const at = position(bow);
    for (let row = -16; row < (bow.height + 1) * 16; row++) {
      const edge = at.x + roundedBowRight(bow, row);
      expect(covered(coverage, { x: edge - 1, y: at.y + row })).toBe(true);
      expect(covered(coverage, { x: edge, y: at.y + row })).toBe(false);
    }
  }
});

test('new room roofs preserve empty space between separate modules', () => {
  const ship = buildShip(
    [
      { id: 'module-a', x: 0, y: 0, width: 4, height: 4 },
      { id: 'module-b', x: 8, y: 0, width: 4, height: 4 },
    ],
    [],
  );
  const coverage = roofCoverage(ship);
  for (const point of [
    { x: 2, y: 2 },
    { x: 10, y: 2 },
  ])
    expect(covered(coverage, position(point))).toBe(true);
  expect(covered(coverage, position({ x: 6, y: 2 }))).toBe(false);
});

test('interior camera mode wins at Fit, close zoom, smooth zoom and after resize', () => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    const camera = new ShipCamera({ width: 712, height: 544 }, viewport);
    expect(camera.exteriorView).toBe(false);
    camera.zoomBy(-1);
    expect(camera.exteriorView).toBe(true);
    camera.resize({ width: 844, height: 390 });
    expect(camera.exteriorView).toBe(true);
    camera.reset();
    expect(camera.exteriorView).toBe(false);
    camera.zoomBy(1);
    expect(camera.exteriorView).toBe(false);
    camera.scrollBy(-120, camera.center);
    for (let frame = 0; frame < 90; frame++) camera.advanceZoom(1 / 60);
    expect(camera.exteriorView).toBe(false);
  }
});
