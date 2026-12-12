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
  maximumSpeed,
  ShipSystems,
} from '../src/sim/flight.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';

function fly(systems: ShipSystems, seconds: number): number {
  systems.manualRequested = true;
  expect(systems.setKey('KeyW', true)).toBe(true);
  systems.tick(seconds, true);
  return systems.speed;
}

test('doubling compact ship mass with cargo halves acceleration until a second drive is added', () => {
  const empty = new ShipSystems(createStarterHome());
  const cargo = new Inventory({ ironOre: empty.propulsion.mass, ironBar: 0 });
  const loaded = new ShipSystems(createStarterHome(), false, () => cargo.totalUnits);
  const twoDrives = new ShipSystems(createStarterHome(), false, () => cargo.totalUnits);
  expect(twoDrives.installAuxiliaryElectricDrive()).toBe(true);
  expect(twoDrives.installAuxiliaryElectricDrive()).toBe(false);
  expect(loaded.propulsion.mass).toBe(empty.propulsion.mass * 2);
  expect(empty.propulsion.acceleration).toBe(acceleration);
  expect(twoDrives.propulsion.acceleration).toBe(acceleration);
  const unloadedSpeed = fly(empty, 0.5);
  expect(empty.installAuxiliaryElectricDrive()).toBe(false);
  expect(fly(loaded, 0.5)).toBeCloseTo(unloadedSpeed / 2);
  expect(fly(twoDrives, 0.5)).toBeCloseTo(unloadedSpeed);
  expect(twoDrives.propulsion.maximumSpeed).toBe(maximumSpeed);

  const material = 'ironOre';
  expect(cargo.reserve('move-load', material, cargo.totalUnits)).toBe(true);
  expect(loaded.propulsion.acceleration).toBe(acceleration / 2);
  expect(cargo.withdraw('move-load', material, cargo.totalUnits)).toBe(true);
  expect(loaded.propulsion.acceleration).toBe(acceleration);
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
  expect(systems.requestBoost(true)).toBe(false);
  expect(systems.installAuxiliaryBoostDrive()).toBe(true);
  const feed = systems.driveFuelFeed;
  if (!feed) throw new Error('Missing boost fuel feed');
  expect(feed.fill('driveFuel', 1)).toBe(1);
  expect(systems.requestBoost(true)).toBe(true);
  expect(systems.propulsion.maximumSpeed).toBeCloseTo(maximumSpeed * 1.4);

  feed.setConnected(true);
  systems.tick(1, false);
  expect(remainingFuel(systems)).toBeCloseTo(1);
  expect(fly(systems, 10)).toBeCloseTo(40);
  const checkpoint = systems.snapshot();
  expect(remainingFuel(systems)).toBeCloseTo(2 / 3, 6);

  const resumed = new ShipSystems(createStarterHome(), false, heavyCargo);
  resumed.restore(checkpoint);
  expect(resumed.snapshot()).toEqual(checkpoint);
  expect(remainingFuel(resumed)).toBeCloseTo(2 / 3, 6);
  expect(fly(resumed, 20)).toBeCloseTo(120, 3);
  expect(remainingFuel(resumed)).toBeCloseTo(0, 6);
  expect(resumed.propulsion.maximumSpeed).toBeCloseTo(maximumSpeed * 1.4);
});

test('a fueled boost drive raises top speed and loss of its pipe returns gradually to electric speed', () => {
  const systems = new ShipSystems(createStarterHome());
  expect(systems.installAuxiliaryBoostDrive()).toBe(true);
  expect(systems.installAuxiliaryElectricDrive()).toBe(false);
  const feed = systems.driveFuelFeed;
  if (!feed) throw new Error('Missing boost fuel feed');
  expect(feed.fill('driveFuel', 1)).toBe(1);
  feed.setConnected(true);
  expect(systems.requestBoost(true)).toBe(true);
  expect(fly(systems, 3)).toBeCloseTo(maximumSpeed * 2.1);
  expect(remainingFuel(systems)).toBeGreaterThan(0);

  expect(systems.setKey('KeyW', false)).toBe(true);
  feed.setConnected(false);
  const lastSpeed = systems.speed;
  const remaining = remainingFuel(systems);
  systems.tick(0.25, true);
  expect(systems.speed).toBeLessThan(lastSpeed);
  expect(systems.speed).toBeGreaterThan(maximumSpeed * 1.4);
  expect(remainingFuel(systems)).toBe(remaining);

  const resumed = new ShipSystems(createStarterHome());
  resumed.restore(systems.snapshot());
  resumed.tick(1.5, true);
  expect(resumed.speed).toBeCloseTo(maximumSpeed * 1.4);
  expect(remainingFuel(resumed)).toBe(remaining);
});
