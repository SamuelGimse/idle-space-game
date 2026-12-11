import {
  strict as assert,
} from 'node:assert';
import {
  log,
} from 'node:console';

import {
  createHome,
  stationFor,
} from '../src/content/home.ts';
import {
  screenPoint,
  ShipCamera,
} from '../src/render/camera.ts';
import {
  homeSceneSize,
  position,
} from '../src/render/deck.ts';
import {
  pickArea,
} from '../src/render/selection.ts';
import {
  Journey,
} from '../src/sim/journey.ts';

const size = homeSceneSize;
let count = 0;
for (const viewport of [
  { width: 390, height: 844 },
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
]) {
  const camera = new ShipCamera(size, viewport);
  const home = createHome();
  for (const fixture of home.fixtures) {
    if (!stationFor(fixture.id)) continue;
    const area = {
      ...position(fixture),
      width: fixture.width * 16,
      height: fixture.height * 16,
      action: 'select',
      fixture,
    };
    camera.reset();
    for (let zoom = 0; zoom < 6; zoom++) {
      const worldPoint = { x: area.x + area.width / 2, y: area.y + area.height / 2 };
      const target = camera.toViewport(worldPoint);
      const restored = camera.toWorld(target);
      assert.ok(Math.abs(restored.x - worldPoint.x) < 1e-8);
      assert.ok(Math.abs(restored.y - worldPoint.y) < 1e-8);
      assert.equal(pickArea([area], target, camera.display, size), area);
      camera.zoomBy(1, target);
      camera.pan(43, -21);
      count++;
    }
  }
  const journey = new Journey(home);
  const furnace = stationFor('furnace');
  assert.ok(furnace);
  journey.go(furnace);
  for (let step = 0; step < 180; step++) journey.tick(0.1);
  assert.equal(journey.state, 'arrived');
  camera.reset();
  assert.equal(camera.canZoomOut, true);
  assert.ok(camera.display.left >= -0.01);
  assert.ok(camera.display.top >= -0.01);
}
assert.deepEqual(
  screenPoint(
    { x: 450, y: 300 },
    {
      left: 50,
      top: 100,
      width: 800,
      height: 400,
    },
    { width: 1200, height: 600 },
  ),
  { x: 600, y: 300 },
);
log('Step 10: ' + count + ' projection/picking checks and 3 routes passed.');

// Overview levels are relative to Fit, including after resize.
for (const viewport of [
  { width: 390, height: 844 },
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
]) {
  const camera = new ShipCamera(size, viewport);
  const fit = camera.zoom;
  const fittedWidth = camera.display.width;
  for (let index = 0; index < 12; index++) camera.zoomBy(-1);
  assert.ok(Math.abs(camera.zoom - fit / 32) < 1e-8);
  assert.equal(camera.canZoomOut, false);
  assert.equal(camera.zoomLabel, '3.1% Fit');
  assert.ok(Math.abs(camera.display.width - fittedWidth / 32) < 1e-8);
  assert.deepEqual(camera.visibleRegion, { x: 0, y: 0, ...size });
  const center = { x: size.width / 2, y: size.height / 2 };
  const mapped = camera.toViewport(center);
  assert.ok(Math.abs(mapped.x - camera.center.x) < 1e-8);
  assert.ok(Math.abs(mapped.y - camera.center.y) < 1e-8);
  const testPoint = { x: 224, y: 152 };
  const restored = camera.toWorld(camera.toViewport(testPoint));
  assert.ok(Math.abs(restored.x - testPoint.x) < 1e-8);
  assert.ok(Math.abs(restored.y - testPoint.y) < 1e-8);
  camera.resize({ width: 800, height: 600 });
  assert.equal(camera.zoomLabel, '3.1% Fit');
  assert.equal(camera.canZoomOut, false);
  assert.ok(Math.abs(camera.display.width - 25) < 1e-8);
  for (let index = 0; index < 6; index++) camera.zoomBy(1);
  assert.equal(camera.atFit, true);
  for (let index = 0; index < 20; index++) camera.zoomBy(1);
  assert.equal(camera.zoom, 8);
  assert.equal(camera.canZoomIn, false);
  camera.reset();
  assert.equal(camera.zoomLabel, 'Fit');
}
log('Space overview: 3 viewport sizes, 1/32 Fit, resize, reverse projection, 8x and reset passed.');
