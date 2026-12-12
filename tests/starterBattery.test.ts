import {
  expect,
  it,
} from 'vitest';

import {
  createModularHome,
  createStarterHome,
} from '../src/content/home.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  ShipSystems,
} from '../src/sim/flight.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  miningMounts,
} from '../src/sim/shipGeometry.ts';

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
  expect(session.solarReadout.draw.cultivator).toBe(5);
  expect(session.solarReadout.totalDraw).toBe(5);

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

it('gives the selected system first claim during a power shortage and charges on surplus', () => {
  const world = createStarterHome(false);
  const session = new CrewSession(world);
  const initial = session.snapshot();
  session.restore({
    ...initial,
    production: { ...initial.production, stock: { ...initial.production.stock, ironOre: 1 } },
  });
  session.director.setClock(420);
  expect(session.requestSmeltIron('power-shortage')).toBe(true);
  for (let step = 0; step < 1800 && !session.furnaceReadout.ore; step++)
    session.tick(simulationStep);
  expect(session.furnaceReadout.ore).toBe(1);
  const asteroid = session.systems.target('asteroid');
  const port = miningMounts(world)?.bow[0];
  const saved = session.snapshot();
  if (!asteroid || !port || !saved.mining) throw new Error('Missing mining equipment');
  const scenario = {
    ...saved,
    systems: {
      ...saved.systems,
      batteryCharge: 0,
      position: {
        x: asteroid.position.x - port.muzzle.x - asteroid.radius - 82,
        y: asteroid.position.y - port.muzzle.y,
      },
    },
    mining: { ...saved.mining, damagedCannons: [], cannon: { ...saved.mining.cannon, level: 9 } },
  };
  session.restore(scenario);
  const originalProgress = session.furnaceReadout.progress;
  session.tick(simulationStep);
  expect(session.furnaceReadout.progress).toBeGreaterThan(originalProgress);
  expect(session.mining?.powerAllocation.cannon).toBe(0);
  expect(session.solarReadout.draw.smelter).toBe(60);
  expect(session.solarReadout.draw.cannons).toBe(0);

  session.restore(scenario);
  expect(session.togglePowerPriority()).toBe(true);
  session.tick(simulationStep);
  expect(session.mining?.powerAllocation.cannon).toBe(45);
  expect(session.solarReadout.draw.smelter).toBe(0);
  expect(session.solarReadout.draw.cannons).toBe(45);
  expect(session.systems.batteryGauges?.usage).toBeCloseTo(
    session.solarReadout.totalDraw / session.solarReadout.electricalCapacity,
  );
  expect(session.furnaceReadout.progress).toBe(originalProgress);
  expect(session.systems.snapshot().batteryCharge).toBeGreaterThan(0);
  const loaded = new CrewSession(createStarterHome(false));
  loaded.restore(session.snapshot());
  expect(loaded.solarReadout.powerPriority).toBe('Mining equipment first');
  expect(loaded.togglePowerPriority()).toBe(true);
  expect(loaded.solarReadout.powerPriority).toBe('Production equipment first');
});
