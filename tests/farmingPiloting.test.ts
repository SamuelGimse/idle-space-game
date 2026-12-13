import {
  expect,
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  cultureSeconds,
  DomesticFood,
} from '../src/sim/domesticFood.ts';
import {
  PilotingExperience,
} from '../src/sim/pilotingExperience.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

test('Farming credits powered cultivation and a physical harvest exactly once across saves', () => {
  const session = new CrewSession(createStarterHome(false));
  session.director.setClock(420);
  session.food.tick(40, true);
  expect(session.snapshot().crewXp?.farming).toBeCloseTo(4);
  session.food.tick(500, true);
  expect(session.snapshot().crewXp?.farming).toBeCloseTo(4);
  session.food.toggle();
  expect(session.director.enqueue('garden')).toBe(true);
  for (let step = 0; step < 1800 && !session.food.carryingHarvest; step++)
    session.tick(simulationStep);
  expect(session.food.carryingHarvest).toBe(true);
  expect(session.snapshot().crewXp?.farming).toBeCloseTo(11);
  const carried = session.snapshot();
  const restored = new CrewSession(createStarterHome(false));
  restored.restore(carried);
  for (let step = 0; step < 1800 && restored.food.carryingHarvest; step++)
    restored.tick(simulationStep);
  expect(restored.food.carryingHarvest).toBe(false);
  expect(restored.snapshot().crewXp?.farming).toBeCloseTo(11);
  expect(restored.director.plantsReady).toBe(false);
});

test('cultivation work is independent of machine speed and stops at full capacity', () => {
  for (const level of [1, 25]) {
    let work = 0;
    const food = new DomesticFood(
      createStarterHome(false),
      false,
      () => level,
      (value) => {
        work += value;
      },
    );
    food.tick(500, false);
    expect(work).toBe(0);
    food.tick(500, true);
    const stored = food.snapshot().cultured - 2;
    expect(work).toBe(stored * cultureSeconds);
    food.tick(500, true);
    expect(work).toBe(stored * cultureSeconds);
  }
});

test('Piloting remembers new cells including negative coordinates and resumed routes', () => {
  const routes = new PilotingExperience();
  expect(routes.visit({ x: 100, y: 100 })).toBe(0);
  const reward = routes.visit({ x: 520, y: 100 });
  expect(reward).toBeGreaterThan(0);
  expect(routes.visit({ x: 100, y: 100 })).toBe(0);
  expect(routes.visit({ x: 520, y: 100 })).toBe(0);
  const restored = new PilotingExperience();
  restored.restore(routes.snapshot(), { x: 520, y: 100 });
  expect(restored.visit({ x: 520, y: 100 })).toBe(0);
  expect(restored.visit({ x: -10, y: 100 })).toBe(reward);
  expect(() => restored.restore(['0,0', '-0,0'], { x: 0, y: 0 })).toThrow(
    'Invalid piloting routes',
  );
});

test('manual flying and autopilot award their own Piloting XP at the intended rates', () => {
  for (const manual of [false, true]) {
    const session = new CrewSession(createStarterHome(false));
    session.director.setClock(420);
    if (manual) {
      session.toggleManualFlight();
      for (let step = 0; step < 1800 && !session.manualFlightReady; step++)
        session.tick(simulationStep);
      expect(session.manualFlightReady).toBe(true);
      session.systems.setKey('KeyW', true);
    } else expect(session.setCruise({ heading: 0, speed: 96, obstacles: 'avoid' })).toBe(true);
    session.tick(12);
    const saved = session.snapshot();
    expect(saved.crewXp?.piloting).toBeGreaterThan(0);
    const cells = (saved.pilotingRoutes?.length ?? 1) - 1;
    expect(saved.crewXp?.piloting).toBeCloseTo(cells * (512 / 96) * (manual ? 1 : 0.1));
    const loaded = new CrewSession(createStarterHome(false));
    loaded.restore(saved);
    expect(loaded.snapshot().crewXp).toEqual(saved.crewXp);
    expect(loaded.snapshot().pilotingRoutes).toEqual(saved.pilotingRoutes);
  }
});
