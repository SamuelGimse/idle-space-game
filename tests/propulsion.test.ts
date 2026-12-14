import {
  expect,
  test,
} from 'vitest';

import {
  createHome,
  createStarterHome,
} from '../src/content/home.ts';
import {
  acceleration,
  ShipSystems,
} from '../src/sim/flight.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';

const compactAcceleration = 64;
const compactMaximumSpeed = 192;

function fly(systems: ShipSystems, seconds: number): number {
  systems.manualRequested = true;
  expect(systems.setKey('KeyW', true)).toBe(true);
  systems.tick(seconds, true);
  return systems.speed;
}

test('compact flight starts at 12 metres per second, coasts, and brakes to rest in two seconds', () => {
  const systems = new ShipSystems(createStarterHome());
  expect(systems.propulsion.brakingAcceleration).toBe(96);
  expect(fly(systems, 3)).toBeCloseTo(compactMaximumSpeed);
  expect(systems.position.y).toBeCloseTo(-288);
  systems.setKey('KeyW', false);
  systems.tick(1, true);
  expect(systems.speed).toBeCloseTo(compactMaximumSpeed);
  expect(systems.enginesOn).toBe(false);
  systems.brake();
  systems.tick(2, true);
  expect(systems.speed).toBeCloseTo(0);
  expect(systems.position.y).toBeCloseTo(-672);
  expect(systems.collisions).toBe(0);

  const legacy = new ShipSystems(createHome());
  expect(legacy.propulsion.maximumSpeed).toBe(96);
  expect(legacy.propulsion.brakingAcceleration).toBe(48);
  expect(fly(legacy, 3)).toBeCloseTo(96);
});

test('older compact momentum and explicit cruise speeds survive while new waypoints use the faster drive', () => {
  const systems = new ShipSystems(createStarterHome());
  systems.restore({ ...systems.snapshot(), velocity: { x: 0, y: -96 } });
  expect(systems.speed).toBe(96);
  expect(fly(systems, 1)).toBeCloseTo(160);
  systems.brake();
  systems.tick(2, true);
  systems.manualRequested = false;
  expect(systems.setCruise({ heading: 0, speed: 48, obstacles: 'avoid' })).toBe(true);
  const checkpoint = systems.snapshot();
  const restored = new ShipSystems(createStarterHome());
  restored.restore(checkpoint);
  expect(restored.cruiseCourse?.speed).toBe(48);
  expect(restored.snapshot()).toEqual(checkpoint);
  expect(restored.setWaypoint({ x: 0, y: -2000 })).toBe(true);
  expect(restored.cruiseCourse?.speed).toBe(compactMaximumSpeed);
  restored.tick(30, false);
  expect(restored.position).toEqual({ x: 0, y: -2000 });
  expect(restored.stopped).toBe(true);
  expect(restored.collisions).toBe(0);
});

test('24 m/s checkpoints retain position and course while adopting the 12 m/s drive cap', () => {
  const systems = new ShipSystems(createStarterHome());
  expect(systems.setWaypoint({ x: 0, y: -2000 })).toBe(true);
  const previous = systems.snapshot();
  expect(previous.flightTuning).toBe(2);
  delete previous.flightTuning;
  previous.velocity = { x: 0, y: -384 };
  if (!previous.cruiseCourse) throw new Error('Missing waypoint course');
  previous.cruiseCourse.speed = 384;
  const loaded = new ShipSystems(createStarterHome());
  loaded.restore(previous);
  expect(loaded.position).toEqual(previous.position);
  expect(loaded.speed).toBe(compactMaximumSpeed);
  expect(loaded.cruiseCourse).toEqual({ ...previous.cruiseCourse, speed: compactMaximumSpeed });
  const migrated = loaded.snapshot();
  expect(migrated.flightTuning).toBe(2);
  loaded.restore(migrated);
  expect(loaded.snapshot()).toEqual(migrated);
  loaded.tick(30, false);
  expect(loaded.position).toEqual({ x: 0, y: -2000 });
  expect(loaded.stopped).toBe(true);
  expect(loaded.collisions).toBe(0);

  expect(() => loaded.restore({ ...migrated, velocity: { x: 193, y: 0 } })).toThrow(
    'Invalid velocity',
  );
  expect(() => loaded.restore({ ...migrated, flightTuning: 99 })).toThrow('Invalid flight tuning');
  expect(() => loaded.restore({ ...previous, velocity: { x: 385, y: 0 } })).toThrow(
    'Invalid velocity',
  );
});

test('boost checkpoints from the faster tuning retain fuel within the current boosted cap', () => {
  const systems = new ShipSystems(createStarterHome());
  expect(systems.installAuxiliaryBoostDrive()).toBe(true);
  const feed = systems.driveFuelFeed;
  if (!feed) throw new Error('Missing fuel feed');
  feed.fill('driveFuel', 1);
  feed.setConnected(true);
  systems.requestBoost(true);
  const previous = systems.snapshot();
  delete previous.flightTuning;
  previous.velocity = { x: 384 * 2.1, y: 0 };
  const loaded = new ShipSystems(createStarterHome());
  loaded.restore(previous);
  expect(loaded.speed).toBeCloseTo(compactMaximumSpeed * 2.1);
  expect(loaded.snapshot().propulsion).toEqual(previous.propulsion);
});

test('swept contact stops the compact hull at its faster electric and boost limits', () => {
  for (const speed of [compactMaximumSpeed, compactMaximumSpeed * 2.1]) {
    const systems = new ShipSystems(createStarterHome(false), true);
    if (speed > compactMaximumSpeed) expect(systems.installAuxiliaryBoostDrive()).toBe(true);
    const asteroid = systems.target('asteroid');
    if (!asteroid) throw new Error('Missing starter asteroid');
    const right = Math.max(...systems.hull.map((part) => part.x + part.width));
    const contactX = asteroid.position.x - asteroid.radius - right;
    systems.restore({
      ...systems.snapshot(),
      position: { x: contactX - 2, y: asteroid.position.y },
      velocity: { x: speed, y: 0 },
    });
    systems.tick(1, false);
    expect(systems.collisions).toBe(1);
    expect(systems.position.x).toBeLessThanOrEqual(contactX);
    expect(systems.speed).toBe(0);
    expect(systems.furnaceDamaged).toBe(true);
  }
});

test('doubling compact ship mass with cargo halves acceleration until a second drive is added', () => {
  const empty = new ShipSystems(createStarterHome());
  const cargo = new Inventory({ ironOre: empty.propulsion.mass, ironBar: 0 });
  const loaded = new ShipSystems(createStarterHome(), false, () => cargo.totalUnits);
  const twoDrives = new ShipSystems(createStarterHome(), false, () => cargo.totalUnits);
  expect(twoDrives.installAuxiliaryElectricDrive()).toBe(true);
  expect(twoDrives.installAuxiliaryElectricDrive()).toBe(false);
  expect(loaded.propulsion.mass).toBe(empty.propulsion.mass * 2);
  expect(empty.propulsion.acceleration).toBe(compactAcceleration);
  expect(twoDrives.propulsion.acceleration).toBe(compactAcceleration);
  const unloadedSpeed = fly(empty, 0.5);
  expect(empty.installAuxiliaryElectricDrive()).toBe(false);
  expect(fly(loaded, 0.5)).toBeCloseTo(unloadedSpeed / 2);
  expect(fly(twoDrives, 0.5)).toBeCloseTo(unloadedSpeed);
  expect(twoDrives.propulsion.maximumSpeed).toBe(compactMaximumSpeed);

  const material = 'ironOre';
  expect(cargo.reserve('move-load', material, cargo.totalUnits)).toBe(true);
  expect(loaded.propulsion.acceleration).toBe(compactAcceleration / 2);
  expect(cargo.withdraw('move-load', material, cargo.totalUnits)).toBe(true);
  expect(loaded.propulsion.acceleration).toBe(compactAcceleration);
});

test('keeps the compact auxiliary electric drive across reload and rejects it on legacy hulls', () => {
  const systems = new ShipSystems(createStarterHome());
  const fresh = systems.snapshot();
  expect(fresh).not.toHaveProperty('propulsion');
  expect(systems.lockEva()).toBe(true);
  expect(systems.installAuxiliaryElectricDrive()).toBe(false);
  systems.unlockEva();
  expect(systems.installAuxiliaryElectricDrive()).toBe(true);
  fly(systems, 0.2);
  const saved = systems.snapshot();
  expect(saved.propulsion).toEqual({ auxiliaryElectricDrive: true });

  const restored = new ShipSystems(createStarterHome());
  restored.restore(saved);
  expect(restored.snapshot()).toEqual(saved);
  expect(restored.propulsion.electricDrives).toBe(2);
  expect(() =>
    restored.restore({ ...saved, propulsion: { auxiliaryElectricDrive: false } })).toThrow('Invalid propulsion configuration');
  expect(restored.snapshot()).toEqual(saved);
  restored.restore(fresh);
  expect(restored.propulsion.electricDrives).toBe(1);

  const legacy = new ShipSystems(createHome(), false, () => 500);
  expect(legacy.installAuxiliaryElectricDrive()).toBe(false);
  expect(legacy.propulsion.acceleration).toBe(acceleration);
  expect(() => legacy.restore(saved)).toThrow('Invalid propulsion configuration');
});

function remainingFuel(systems: ShipSystems): number {
  const feed = systems.driveFuelFeed?.snapshot();
  if (!feed) throw new Error('Expected installed fuel equipment');
  return feed.tank + feed.machine;
}

test('thirty seconds of additional thrust spend one connected Drive Fuel across a checkpoint', () => {
  const world = createStarterHome();
  const heavyCargo = () => world.floorTiles.length * 19;
  const systems = new ShipSystems(world, false, heavyCargo);
  systems.restore({ ...systems.snapshot(), position: { x: 10000, y: 10000 } });
  expect(systems.requestBoost(true)).toBe(false);
  expect(systems.installAuxiliaryBoostDrive()).toBe(true);
  const feed = systems.driveFuelFeed;
  if (!feed) throw new Error('Missing boost fuel feed');
  expect(feed.fill('driveFuel', 1)).toBe(1);
  expect(systems.requestBoost(true)).toBe(true);
  expect(systems.propulsion.maximumSpeed).toBeCloseTo(compactMaximumSpeed * 1.4);

  feed.setConnected(true);
  systems.tick(1, false);
  expect(remainingFuel(systems)).toBeCloseTo(1);
  expect(fly(systems, 10)).toBeCloseTo(80);
  const checkpoint = systems.snapshot();
  expect(remainingFuel(systems)).toBeCloseTo(2 / 3, 6);

  const resumed = new ShipSystems(createStarterHome(), false, heavyCargo);
  resumed.restore(checkpoint);
  expect(resumed.snapshot()).toEqual(checkpoint);
  expect(remainingFuel(resumed)).toBeCloseTo(2 / 3, 6);
  expect(fly(resumed, 20)).toBeCloseTo(240, 3);
  expect(remainingFuel(resumed)).toBeCloseTo(0, 6);
  expect(resumed.propulsion.maximumSpeed).toBeCloseTo(compactMaximumSpeed * 1.4);
});

test('a fueled boost drive raises top speed and loss of its pipe returns gradually to electric speed', () => {
  const systems = new ShipSystems(createStarterHome());
  systems.restore({ ...systems.snapshot(), position: { x: 10000, y: 10000 } });
  expect(systems.installAuxiliaryBoostDrive()).toBe(true);
  expect(systems.installAuxiliaryElectricDrive()).toBe(false);
  const feed = systems.driveFuelFeed;
  if (!feed) throw new Error('Missing boost fuel feed');
  expect(feed.fill('driveFuel', 1)).toBe(1);
  feed.setConnected(true);
  expect(systems.requestBoost(true)).toBe(true);
  expect(fly(systems, 3)).toBeCloseTo(compactMaximumSpeed * 2.1);
  expect(remainingFuel(systems)).toBeGreaterThan(0);

  expect(systems.setKey('KeyW', false)).toBe(true);
  feed.setConnected(false);
  const lastSpeed = systems.speed;
  const remaining = remainingFuel(systems);
  systems.tick(0.25, true);
  expect(systems.speed).toBeLessThan(lastSpeed);
  expect(systems.speed).toBeGreaterThan(compactMaximumSpeed * 1.4);
  expect(remainingFuel(systems)).toBe(remaining);

  const resumed = new ShipSystems(createStarterHome());
  resumed.restore(systems.snapshot());
  resumed.tick(1.5, true);
  expect(resumed.speed).toBeCloseTo(compactMaximumSpeed * 1.4);
  expect(remainingFuel(resumed)).toBe(remaining);
});
