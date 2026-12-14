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
  CrewSession,
} from '../src/sim/session.ts';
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

test.each([
  { key: 'KeyW', x: 0, y: -64 },
  { key: 'KeyA', x: -64, y: 0 },
  { key: 'KeyS', x: 0, y: 64 },
  { key: 'KeyD', x: 64, y: 0 },
])('classic $key thrust follows the screen axes at every saved heading', ({ key, x, y }) => {
  for (const heading of [0, 1, 2, 3, 0.375]) {
    const systems = openSpace();
    systems.restore({ ...systems.snapshot(), heading });
    expect(systems.setKey(key, true)).toBe(true);
    systems.tick(1, true);
    expect(systems.velocity.x).toBeCloseTo(x);
    expect(systems.velocity.y).toBeCloseTo(y);
    expect(systems.heading).toBe(heading);
  }
});

test('diagonal thrust is normalized and release coasts until braking', () => {
  const systems = openSpace();
  systems.setKey('KeyW', true);
  systems.setKey('KeyD', true);
  systems.tick(1, true);
  expect(systems.speed).toBeCloseTo(64);
  expect(systems.velocity.x).toBeCloseTo(64 / Math.sqrt(2));
  expect(systems.velocity.y).toBeCloseTo(-64 / Math.sqrt(2));
  const motion = systems.velocity;
  systems.releaseKeys();
  systems.tick(1, true);
  expect(systems.velocity).toEqual(motion);
  expect(systems.enginesOn).toBe(false);
  systems.brake();
  systems.tick(2, true);
  expect(systems.stopped).toBe(true);
});

test('quarter turns are immediate, rate limited and preserve momentum', () => {
  const systems = openSpace();
  systems.setKey('KeyD', true);
  systems.tick(0.25, true);
  systems.releaseKeys();
  const motion = systems.velocity;
  expect(systems.turnShip(1)).toBe(true);
  expect(systems.heading).toBe(1);
  expect(systems.turnShip(1)).toBe(false);
  systems.tick(1, true);
  expect(systems.heading).toBe(1);
  expect(systems.velocity).toEqual(motion);
  expect(systems.turnShip(-1)).toBe(true);
  expect(systems.heading).toBe(0);
  expect(systems.setKey('KeyQ', true)).toBe(false);
  expect(systems.setKey('KeyE', true)).toBe(false);
  expect(systems.snapshot()).not.toHaveProperty('steering');
});

test('cargo still slows linear acceleration without turning lateral thrust into steering', () => {
  const light = openSpace();
  const heavy = openSpace(1000);
  for (const systems of [light, heavy]) {
    systems.setKey('KeyA', true);
    systems.tick(1, true);
    expect(systems.heading).toBe(0);
    expect(systems.velocity.x).toBeLessThan(0);
  }
  expect(heavy.speed).toBeLessThan(light.speed);
});

test('continuous-steering saves retain pose and velocity without resuming angular input', () => {
  const systems = openSpace();
  const saved = {
    ...systems.snapshot(),
    heading: 0.375,
    velocity: { x: 64, y: -32 },
    steering: { velocity: 0.45, target: 1.75 },
  };
  systems.restore(saved);
  expect(systems.position).toEqual(saved.position);
  expect(systems.heading).toBe(saved.heading);
  expect(systems.velocity).toEqual(saved.velocity);
  expect(systems.snapshot()).not.toHaveProperty('steering');
  systems.tick(1, true);
  expect(systems.heading).toBe(saved.heading);
  expect(systems.velocity).toEqual(saved.velocity);
  expect(systems.turnShip(1)).toBe(true);
  expect(systems.heading).toBeCloseTo(1.375);
});

test('loading a played session preserves paid jobs, inventory and machinery', () => {
  const session = new CrewSession(createStarterHome(false));
  const ready = session.snapshot();
  ready.production.stock = { ironOre: 2, ironBar: 1, copperOre: 3 };
  session.restore(ready);
  expect(session.requestSmeltIron()).toBe(true);
  const before = session.snapshot();
  const played = {
    ...before,
    systems: {
      ...before.systems,
      position: { x: 10000, y: 10000 },
      velocity: { x: 64, y: -32 },
      heading: 0.375,
      manualRequested: true,
      braking: false,
      steering: { velocity: -0.4, target: 3.5 },
    },
  };
  session.restore(played);
  const loaded = session.snapshot();
  expect(loaded.production).toEqual(before.production);
  expect(loaded.industry).toEqual(before.industry);
  expect(loaded.restoration).toEqual(before.restoration);
  expect(loaded.systems.position).toEqual(played.systems.position);
  expect(loaded.systems.velocity).toEqual(played.systems.velocity);
  expect(loaded.systems.heading).toBe(played.systems.heading);
  expect(loaded.systems).not.toHaveProperty('steering');
  session.tick(0.1);
  expect(session.systems.heading).toBe(played.systems.heading);
});

test('pilot absence, released controls and EVA retain their movement guards', () => {
  const systems = openSpace();
  const start = systems.position;
  systems.setKey('KeyD', true);
  systems.tick(1, false);
  expect(systems.position).toEqual(start);
  systems.tick(1, true);
  expect(systems.speed).toBeGreaterThan(0);
  systems.manualRequested = false;
  systems.brake();
  systems.tick(2, true);
  expect(systems.lockEva()).toBe(true);
  const position = systems.position;
  expect(systems.turnShip(1)).toBe(false);
  systems.setKey('KeyD', true);
  systems.tick(1, true);
  expect(systems.position).toEqual(position);
});

test('the complete rotation sweep still prevents a quarter turn near a body', () => {
  const systems = openSpace();
  const wreck = systems.target('wreck');
  if (!wreck) throw new Error('Missing wreck');
  systems.restore({
    ...systems.snapshot(),
    position: { x: wreck.position.x - 500, y: wreck.position.y },
  });
  const position = systems.position;
  expect(systems.turnShip(1)).toBe(false);
  expect(systems.heading).toBe(0);
  expect(systems.position).toEqual(position);
  expect(systems.collisions).toBe(0);
});

test('fractional hull geometry remains available for played saves', () => {
  const ship = createStarterHome();
  for (const turn of [0.17, 0.5, 1.3, 2.7, 3.99]) {
    const hull = orientedHull(ship, turn);
    for (const part of collisionParts(ship)) {
      for (const point of [part, { x: part.x + part.width, y: part.y + part.height }])
        expect(distanceToHull(rotateShipPoint(point, turn), hull)).toBeLessThan(1e-6);
    }
    const point = { x: 123, y: -57 };
    const returned = rotateShipPoint(rotateShipPoint(point, turn), (4 - turn) % 4);
    expect(returned.x).toBeCloseTo(point.x);
    expect(returned.y).toBeCloseTo(point.y);
    expect(distanceToHull({ x: 1000, y: 1000 }, hull)).toBeGreaterThan(500);
  }
});

test('heading and retired steering records retain strict validation; legacy flight is unchanged', () => {
  const systems = openSpace();
  for (const heading of [NaN, Infinity, -0.1, 4])
    expect(() => systems.restore({ ...systems.snapshot(), heading })).toThrow(
      'Invalid ship heading',
    );
  for (const velocity of [NaN, Infinity, -1.1, 1.1])
    expect(() => systems.restore({ ...systems.snapshot(), steering: { velocity } })).toThrow(
      'Invalid ship steering',
    );
  const legacy = new ShipSystems(createHome());
  legacy.manualRequested = true;
  legacy.setKey('KeyW', true);
  legacy.tick(1, true);
  expect(legacy.velocity.x).toBe(0);
  expect(legacy.velocity.y).toBeCloseTo(-32);
  expect(legacy.setKey('KeyQ', true)).toBe(false);
  expect(legacy.turnShip(1)).toBe(false);
});
