import {
  expect,
  it,
} from 'vitest';

import {
  createModularHome,
  createStarterHome,
  stationFor,
} from '../src/content/home.ts';
import {
  type InstallationKind,
  installationRecipes,
  smeltIron,
} from '../src/content/recipes.ts';
import type {
  BuildKind,
} from '../src/sim/buildQueue.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

function advanceUntil(session: CrewSession, complete: () => boolean): void {
  for (let step = 0; step < 420 / simulationStep && !complete(); step++) {
    session.tick(simulationStep);
  }
  expect(complete(), session.status).toBe(true);
}

function build(session: CrewSession, kind: BuildKind): void {
  expect(session.requestBuild(kind)).toBe(true);
  const order = session.snapshot().construction.orders.find((row) => row.kind === kind);
  if (!order) throw new Error('Missing build order');
  const placement = session.suggestBlueprint(order.id);
  if (!placement) throw new Error('Missing build placement');
  expect(session.placeBlueprint(order.id, placement)).toBe(true);
  advanceUntil(session, () => !session.buildRows.some((row) => row.id === order.id));
}

function installationOrder(session: CrewSession, kind: InstallationKind) {
  const recipe = installationRecipes[kind];
  return session.snapshot().production.orders.find((order) => order.recipeId === recipe.id);
}

it('pays and installs each basic robot upgrade at a built Robot Bay exactly once', () => {
  const world = createStarterHome(false);
  let session = new CrewSession(world, undefined, 5);
  session.director.setClock(420);
  expect(session.requestUpgrade('processor')).toBe(false);
  expect(session.requestUpgrade('builderTool')).toBe(false);
  expect(session.builderAssignment).toBeNull();

  // Start with ore and produce every component consumed by this installation sequence.
  for (let index = 1; index <= 5; index++) {
    expect(session.requestSmeltIron()).toBe(true);
    advanceUntil(session, () => session.ironBars.total === index);
  }
  expect(session.snapshot().crewXp?.crafting).toBeCloseTo(5 * smeltIron.durationSeconds * 0.1);
  expect(session.recoverRoomScrap()).toBe(true);
  expect(session.requestRestoration('pip')).toBe(true);
  advanceUntil(session, () => session.botAvailable);
  expect(session.robotCapacity).toEqual({ active: 1, maximum: 1 });
  expect(session.snapshot().crewXp?.robotics).toBeCloseTo(60);
  build(session, 'corridor-straight');
  expect(session.requestCraft('formRod')).toBe(true);
  advanceUntil(session, () => session.components.metalRod.total === 1);
  expect(session.requestUpgrade('builderTool')).toBe(false);
  build(session, 'robotBay');
  expect(session.components.metalRod.total).toBe(0);
  expect(session.requestUpgrade('processor')).toBe(false);
  expect(session.requestUpgrade('builderTool')).toBe(false);

  expect(session.requestCraft('craftPart')).toBe(true);
  advanceUntil(session, () => session.components.mechanicalPart.total === 1);
  expect(session.requestCraft('formRod')).toBe(true);
  advanceUntil(session, () => session.components.metalRod.total === 1);

  expect(session.requestUpgrade('processor')).toBe(true);
  expect(session.requestUpgrade('processor')).toBe(false);
  expect(session.components.mechanicalPart.reserved).toBe(1);
  expect(installationOrder(session, 'processor')?.status).toBe('reserved');
  expect(session.requestUpgrade('builderTool')).toBe(true);
  expect(session.components.metalRod.reserved).toBe(1);
  expect(installationOrder(session, 'builderTool')?.status).toBe('reserved');
  expect(session.robotCapacity?.maximum).toBe(1);
  expect(session.builderAssignment).toBeNull();

  advanceUntil(session, () => (installationOrder(session, 'processor')?.progressSeconds ?? 0) >= 1);
  expect(stationFor('bayRobotDock', world)?.tiles).toContainEqual(session.travel.position);
  expect(session.components.mechanicalPart.total).toBe(0);
  const installing = session.snapshot();
  session = new CrewSession(createStarterHome(false));
  session.restore(installing);
  expect(session.snapshot()).toEqual(installing);

  advanceUntil(session, () => session.robotCapacity?.maximum === 4);
  expect(installationOrder(session, 'processor')?.status).toBe('completed');
  advanceUntil(session, () => session.builderAssignment !== null);
  expect(installationOrder(session, 'builderTool')?.status).toBe('completed');
  expect(session.components.mechanicalPart.total).toBe(0);
  expect(session.components.metalRod.total).toBe(0);
  expect(session.requestUpgrade('processor')).toBe(false);
  expect(session.requestUpgrade('builderTool')).toBe(false);
  expect(session.setBuilderAssignment(true)).toBe(true);
  const engineeringBefore = session.snapshot().crewXp?.engineering ?? 0;
  expect(engineeringBefore).toBeCloseTo(180 + simulationStep);
  expect(session.snapshot().crewXp?.robotics).toBeCloseTo(
    60 +
      installationRecipes.processor.durationSeconds +
      installationRecipes.builderTool.durationSeconds,
  );

  session.director.setClock(420);
  const previouslyFinished = session.director.finished;
  expect(session.director.enqueue('tools')).toBe(true);
  expect(session.requestBuild('corridor-straight')).toBe(true);
  const corridor = session.buildRows[0];
  if (!corridor) throw new Error('Missing Pip construction site');
  const placement = session.suggestBlueprint(corridor.id);
  if (!placement) throw new Error('Missing Pip construction placement');
  expect(session.placeBlueprint(corridor.id, placement)).toBe(true);
  advanceUntil(session, () => session.botCargo === 'ironBar');
  expect(session.callumCargo).toBeNull();
  expect(session.setBuilderAssignment(false)).toBe(false);
  advanceUntil(
    session,
    () => session.buildRows.length === 0 && session.director.finished > previouslyFinished,
  );
  expect(session.snapshot().construction.completed?.some((order) => order.id === corridor.id)).toBe(
    true,
  );
  expect(session.ironBars.total).toBe(0);

  const finished = session.snapshot();
  expect(finished.crewXp?.engineering).toBeCloseTo(engineeringBefore + simulationStep * 0.1, 8);
  const invalid = structuredClone(finished);
  delete invalid.robotProcessor;
  expect(() => session.restore(invalid)).toThrow('Invalid saved equipment installation');
  expect(session.snapshot()).toEqual(finished);
  const restored = new CrewSession(createStarterHome(false));
  restored.restore(finished);
  expect(restored.robotCapacity).toEqual({ active: 1, maximum: 4 });
  expect(restored.builderAssignment?.assigned).toBe(true);
  expect(restored.snapshot()).toEqual(finished);
}, 30_000);

it('leaves the new robot installations out of the original modular deck', () => {
  const session = new CrewSession(createModularHome(false));
  expect(session.upgradeOptions.some((option) => option.id === 'processor')).toBe(false);
  expect(session.upgradeOptions.some((option) => option.id === 'builderTool')).toBe(false);
  expect(session.requestUpgrade('processor')).toBe(false);
  expect(session.requestUpgrade('builderTool')).toBe(false);
});
