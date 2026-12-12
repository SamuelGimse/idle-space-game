import {
  expect,
  test,
} from 'vitest';

import {
  createHome,
} from '../src/content/home.ts';
import {
  screenPoint,
  ShipCamera,
} from '../src/render/camera.ts';
import {
  position,
} from '../src/render/deck.ts';
import {
  pickArea,
} from '../src/render/selection.ts';

const shipSize = { width: 656, height: 288 };
const viewport = { width: 1200, height: 720 };

function furnaceArea() {
  const fixture = createHome().fixtures.find((item) => item.id === 'furnace');
  if (!fixture) throw new Error('Missing furnace');
  return { ...position(fixture), width: 48, height: 48, action: 'select' as const, fixture };
}

test('the same smelter is picked at different zoom levels and camera positions', () => {
  const camera = new ShipCamera(shipSize, viewport);
  const furnace = furnaceArea();
  const worldPoint = { x: furnace.x + 24, y: furnace.y + 24 };
  for (let step = 0; step < 4; step++) {
    const target = camera.toViewport(worldPoint);
    expect(pickArea([furnace], target, camera.display, shipSize)).toBe(furnace);
    const back = camera.toWorld(target);
    expect(back.x).toBeCloseTo(worldPoint.x, 8);
    expect(back.y).toBeCloseTo(worldPoint.y, 8);
    camera.zoomBy(1, target);
    camera.pan(-40, 12);
  }
});

test('pointer anchor stays stable when zooming away from world boundaries', () => {
  const camera = new ShipCamera(shipSize, viewport);
  camera.zoomBy(1);
  camera.zoomBy(1);
  const anchor = { x: 530, y: 350 };
  const before = camera.toWorld(anchor);
  camera.zoomBy(1, anchor);
  const after = camera.toWorld(anchor);
  expect(Math.abs(after.x - before.x)).toBeLessThanOrEqual(0.25);
  expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(0.25);
});

test('reset and resize fit the ship, and pan is bounded', () => {
  const camera = new ShipCamera(shipSize, viewport);
  camera.zoomBy(1);
  camera.pan(99999, -99999);
  expect(camera.display.left).toBe(0);
  expect(camera.display.top).toBe((viewport.height - camera.display.height) / 2);
  camera.reset();
  expect(camera.atFit).toBe(true);
  expect(camera.canZoomOut).toBe(true);
  camera.resize({ width: 390, height: 844 });
  expect(camera.display.width).toBeCloseTo(390);
  expect(camera.display.top).toBeGreaterThan(0);
});

test('client coordinates are translated to the canvas backing dimensions', () => {
  const local = screenPoint(
    { x: 450, y: 300 },
    {
      left: 50,
      top: 100,
      width: 800,
      height: 400,
    },
    { width: 1200, height: 600 },
  );
  expect(local).toEqual({ x: 600, y: 300 });
});

test('space overview reaches 1/32 of fit and preserves the relative scale on resize', () => {
  const camera = new ShipCamera(shipSize, viewport);
  const fit = camera.zoom;
  for (let index = 0; index < 20; index++) camera.zoomBy(-1);
  expect(camera.zoom).toBeCloseTo(fit / 32);
  expect(camera.canZoomOut).toBe(false);
  expect(camera.zoomLabel).toBe('3.1% Fit');
  expect(camera.display.width).toBeCloseTo(viewport.width / 32);
  expect(camera.visibleRegion).toEqual({ x: 0, y: 0, ...shipSize });
  const center = { x: shipSize.width / 2, y: shipSize.height / 2 };
  expect(camera.toViewport(center)).toEqual(camera.center);
  camera.resize({ width: 390, height: 844 });
  expect(camera.display.width).toBeCloseTo(390 / 32);
  expect(camera.atFit).toBe(false);
  expect(camera.canZoomOut).toBe(false);
  camera.reset();
  expect(camera.atFit).toBe(true);
  expect(camera.display.width).toBeCloseTo(390);
});

test('wheel zoom eases around its anchor and overview permits free pan', () => {
  const camera = new ShipCamera(shipSize, viewport);
  const fit = camera.zoom;
  const anchor = { x: 420, y: 340 };
  const before = camera.toWorld(anchor);
  camera.scrollBy(120, anchor);
  expect(camera.zoom).toBe(fit);
  expect(camera.advanceZoom(1 / 60)).toBe(true);
  const firstFrame = camera.zoom;
  expect(firstFrame).toBeLessThan(fit);
  camera.advanceZoom(1 / 60);
  expect(camera.zoom).toBeLessThan(firstFrame);
  expect(camera.toWorld(anchor).x).toBeCloseTo(before.x);
  expect(camera.toWorld(anchor).y).toBeCloseTo(before.y);
  const { left, top } = camera.display;
  camera.pan(-1600, 130);
  expect(camera.display.left).toBeCloseTo(left - 1600);
  expect(camera.display.top).toBeCloseTo(top + 130);
  expect(camera.visibleRegion.width).toBe(0);
  camera.reset();
  expect(camera.atFit).toBe(true);
});
