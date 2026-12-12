import {
  expect,
  it,
} from 'vitest';

import {
  createModularHome,
  createStarterHome,
} from '../src/content/home.ts';
import {
  ShipSystems,
} from '../src/sim/flight.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

it('supplies and stores a limited reserve on a compact ship', () => {
  const systems = new ShipSystems(createStarterHome());
  expect(systems.generation).toBe(100);
  expect(systems.availablePower).toBe(140);
  systems.solarEnabled = false;

  systems.settleBattery(10, 0, 40);
  expect(systems.snapshot().batteryCharge).toBe(2000);
  expect(systems.battery).toEqual({ percent: 83, watts: -40 });
  expect(systems.availablePower).toBe(40);
  expect(systems.furnacePowered).toBe(false);

  systems.settleBattery(51, 0, 40);
  expect(systems.snapshot().batteryCharge).toBe(0);
  expect(systems.availablePower).toBe(0);
  expect(() => systems.restore({ ...systems.snapshot(), batteryCharge: -1 })).toThrow(
    'Invalid battery charge',
  );
});

it('powers the food maker during a solar outage and preserves charge across saves', () => {
  const session = new CrewSession(createStarterHome());
  session.systems.solarEnabled = false;
  session.tick(3);
  expect(session.systems.snapshot().batteryCharge).toBeCloseTo(2385);
  expect(session.foodReadout.progress).toBeCloseTo(0.15);
  expect(session.solarReadout.battery?.status).toBe('Supplying 5 W');

  const restored = new CrewSession(createStarterHome());
  restored.restore(session.snapshot());
  expect(restored.systems.snapshot()).toEqual(session.systems.snapshot());
  restored.systems.solarEnabled = true;
  restored.tick(1);
  expect(restored.systems.snapshot().batteryCharge).toBe(2400);
});

it('keeps the previous modular layout solar-only', () => {
  const systems = new ShipSystems(createModularHome());
  expect(systems.battery).toBeNull();
  expect(systems.availablePower).toBe(systems.generation);
  expect(systems.snapshot()).not.toHaveProperty('batteryCharge');
});
