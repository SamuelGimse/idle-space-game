import {
  expect,
  test,
} from 'vitest';

import {
  FluidFeed,
  fluidTankCapacity,
} from '../src/sim/fluidFeed.ts';

test('a disconnected refinery waits, then receives a bounded conserved input when connected', () => {
  // R69 requires two units of Cloud Gas. The feed rate is a test fixture.
  const feed = new FluidFeed('cloudGas', 2, 0.5);
  expect(feed.fill('coolant', 1)).toBe(0);
  expect(feed.fill('cloudGas', 60)).toBe(fluidTankCapacity);
  expect(feed.fill('cloudGas', 1)).toBe(0);
  expect(feed.tick(10)).toBe(0);
  expect(feed.consume(2)).toBe(false);
  expect(feed.snapshot()).toEqual({
    fluid: 'cloudGas',
    connected: false,
    tank: fluidTankCapacity,
    machine: 0,
  });

  feed.setConnected(true);
  expect(feed.tick(3)).toBe(1.5);
  expect(feed.consume(2)).toBe(false);
  expect(feed.tick(10)).toBe(0.5);
  expect(feed.tick(10)).toBe(0);
  expect(feed.snapshot().tank + feed.snapshot().machine).toBe(fluidTankCapacity);

  feed.setConnected(false);
  const disconnected = feed.snapshot();
  expect(feed.tick(10)).toBe(0);
  expect(feed.consume(2)).toBe(false);
  expect(feed.snapshot()).toEqual(disconnected);
  feed.setConnected(true);
  expect(feed.consume(2)).toBe(true);
  expect(feed.snapshot().tank + feed.snapshot().machine).toBe(fluidTankCapacity - 2);
});

test('a checkpoint preserves partial transfer, capacities and pipe state without partial restores', () => {
  const feed = new FluidFeed('driveFuel', 1, 0.25);
  expect(feed.fill('driveFuel', 1)).toBe(1);
  feed.setConnected(true);
  expect(feed.tick(1)).toBe(0.25);
  const saved = feed.snapshot();
  const resumed = new FluidFeed('driveFuel', 1, 0.25);
  resumed.restore(saved);
  expect(resumed.snapshot()).toEqual(saved);
  expect(() => resumed.restore({ ...saved, fluid: 'cloudGas' })).toThrow(/Invalid fluid feed/);
  expect(() => resumed.restore({ ...saved, tank: 41 })).toThrow(/Invalid fluid feed/);
  expect(() => resumed.restore({ ...saved, machine: 2 })).toThrow(/Invalid fluid feed/);
  expect(() => resumed.restore({ ...saved, machine: NaN })).toThrow(/Invalid fluid feed/);
  expect(resumed.snapshot()).toEqual(saved);
  expect(resumed.tick(3)).toBe(0.75);
  expect(resumed.tick(3)).toBe(0);
  expect(resumed.consume(1)).toBe(true);
  expect(resumed.consume(1)).toBe(false);
  expect(resumed.snapshot()).toEqual({ fluid: 'driveFuel', connected: true, tank: 0, machine: 0 });
});
