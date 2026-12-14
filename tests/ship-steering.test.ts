import {
  expect,
  test,
} from 'vitest';

import {
  createHome,
  createStarterHome,
} from '../src/content/home.ts';
import {
  ShipSystems,
} from '../src/sim/flight.ts';
import {
  collisionParts,
  distanceToHull,
  orientedHull,
  rotateShipPoint,
} from '../src/sim/shipGeometry.ts';

function openSpace(cargo = 0): ShipSystems {
  const systems = new ShipSystems(createStarterHome(), false, () => cargo);
  systems.restore({ ...systems.snapshot(), position: { x: 10000, y: 10000 } });
  systems.manualRequested = true;
  return systems;
}

test('forward and reverse thrust follow the bow while steering alone preserves momentum', () => {
  const systems = openSpace();
  systems.setKey('KeyW', true);
  systems.tick(1, true);
  expect(systems.velocity.x).toBeCloseTo(64);
  expect(systems.velocity.y).toBeCloseTo(0);
  systems.setKey('KeyW', false);
  const before = systems.velocity;
  systems.setKey('KeyD', true);
  systems.tick(1, true);
  expect(systems.heading).toBeGreaterThan(0);
  expect(systems.heading).toBeLessThan(1);
  expect(systems.velocity).toEqual(before);
  expect(systems.enginesOn).toBe(false);
  systems.releaseKeys();
  systems.setKey('KeyW', true);
  systems.tick(0.5, true);
  expect(systems.velocity.x).toBeGreaterThan(before.x);
  expect(systems.velocity.y).toBeGreaterThan(0);
  systems.releaseKeys();
  const forward = systems.velocity;
  systems.setKey('KeyS', true);
  systems.tick(0.5, true);
  expect(systems.velocity.x).toBeCloseTo(before.x);
  expect(systems.velocity.y).toBeCloseTo(before.y);
  expect(systems.velocity).not.toEqual(forward);
});

test('held steering and thrust form an arc with momentum lagging behind the bow', () => {
  const systems = openSpace();
  systems.setKey('KeyW', true);
  systems.tick(2, true);
  systems.setKey('KeyD', true);
  systems.tick(1.5, true);
  const bow = (systems.heading * Math.PI) / 2;
  const course = Math.atan2(systems.velocity.y, systems.velocity.x);
  expect(course).toBeGreaterThan(0);
  expect(course).toBeLessThan(bow);
  expect(systems.position.y).toBeGreaterThan(10000);
  expect(systems.collisions).toBe(0);
});

test('steering eases in and out, respects cargo mass and allows rotation at rest', () => {
  const light = openSpace();
  const heavy = openSpace(1000);
  for (const systems of [light, heavy]) {
    systems.setKey('KeyA', true);
    systems.tick(0.5, true);
    systems.setKey('KeyA', false);
  }
  expect(4 - light.heading).toBeGreaterThan(4 - heavy.heading);
  expect(light.speed).toBe(0);
  expect(light.stopped).toBe(false);
  const released = light.heading;
  light.tick(1, true);
  expect(light.heading).toBeLessThan(released);
  expect(light.stopped).toBe(true);
  expect(light.snapshot().steering).toBeUndefined();
  const stopped = light.heading;
  light.tick(1, true);
  expect(light.heading).toBe(stopped);
});

test('quarter-turn commands are gradual and their in-progress state survives reload', () => {
  const systems = openSpace();
  expect(systems.turnShip(1)).toBe(true);
  expect(systems.heading).toBe(0);
  systems.tick(0.6, true);
  expect(systems.heading).toBeGreaterThan(0);
  expect(systems.heading).toBeLessThan(1);
  const saved = systems.snapshot();
  const restored = openSpace();
  restored.restore(saved);
  expect(restored.snapshot()).toEqual(saved);
  systems.tick(3, true);
  restored.tick(3, true);
  expect(restored.snapshot()).toEqual(systems.snapshot());
  expect(restored.heading).toBe(1);
  expect(restored.stopped).toBe(true);
});

test('braking, focus release, pilot absence and EVA locks cancel steering', () => {
  for (const cancel of ['brake', 'release', 'pilot', 'exit'] as const) {
    const systems = openSpace();
    systems.setKey('KeyE', true);
    systems.tick(0.5, true);
    const heading = systems.heading;
    if (cancel === 'brake') systems.brake();
    if (cancel === 'release') systems.releaseKeys();
    if (cancel === 'exit') systems.manualRequested = false;
    systems.tick(1, cancel !== 'pilot');
    expect(systems.heading).toBe(heading);
    expect(systems.snapshot().steering).toBeUndefined();
    systems.manualRequested = false;
    expect(systems.lockEva()).toBe(true);
    expect(systems.turnShip(1)).toBe(false);
    systems.setKey('KeyD', true);
    systems.tick(1, true);
    expect(systems.heading).toBe(heading);
  }
});

test('rotation clearance blocks a turn near a body without changing momentum or causing contact', () => {
  const systems = openSpace();
  const wreck = systems.target('wreck');
  if (!wreck) throw new Error('Missing wreck');
  systems.restore({
    ...systems.snapshot(),
    position: { x: wreck.position.x - 500, y: wreck.position.y },
  });
  const position = systems.position;
  expect(systems.turnShip(1)).toBe(false);
  systems.setKey('KeyD', true);
  systems.tick(1, true);
  expect(systems.heading).toBe(0);
  expect(systems.position).toEqual(position);
  expect(systems.collisions).toBe(0);
});

test('fractional hull rotation covers source pixels and preserves sparse hull geometry', () => {
  const ship = createStarterHome();
  for (const turn of [0.17, 0.5, 1.3, 2.7, 3.99]) {
    const hull = orientedHull(ship, turn);
    for (const part of collisionParts(ship)) {
      for (const point of [part, { x: part.x + part.width, y: part.y + part.height }]) {
        expect(distanceToHull(rotateShipPoint(point, turn), hull)).toBeLessThan(1e-6);
      }
    }
    const point = { x: 123, y: -57 };
    const returned = rotateShipPoint(rotateShipPoint(point, turn), (4 - turn) % 4);
    expect(returned.x).toBeCloseTo(point.x);
    expect(returned.y).toBeCloseTo(point.y);
    expect(distanceToHull({ x: 1000, y: 1000 }, hull)).toBeGreaterThan(500);
  }
});

test('older quarter headings remain valid and malformed steering is rejected', () => {
  const systems = openSpace();
  for (const heading of [0, 1, 2, 3]) {
    systems.restore({ ...systems.snapshot(), heading });
    expect(systems.heading).toBe(heading);
  }
  for (const heading of [NaN, Infinity, -0.1, 4]) {
    expect(() => systems.restore({ ...systems.snapshot(), heading })).toThrow(
      'Invalid ship heading',
    );
  }
  for (const velocity of [NaN, Infinity, -1.1, 1.1]) {
    expect(() => systems.restore({ ...systems.snapshot(), steering: { velocity } })).toThrow(
      'Invalid ship steering',
    );
  }
  const legacy = new ShipSystems(createHome());
  legacy.manualRequested = true;
  legacy.setKey('KeyW', true);
  legacy.tick(1, true);
  expect(legacy.velocity.x).toBe(0);
  expect(legacy.velocity.y).toBeCloseTo(-32);
  expect(legacy.setKey('KeyQ', true)).toBe(false);
  expect(legacy.turnShip(1)).toBe(false);
});
