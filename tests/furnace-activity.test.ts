import {
  expect,
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  recipeFor,
} from '../src/content/recipes.ts';
import {
  productionStatusLabel,
} from '../src/sim/production.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

function funded() {
  const session = new CrewSession(createStarterHome(false));
  const saved = session.snapshot();
  saved.production.stock = { ironOre: 8, ironBar: 20, copperBar: 20 };
  session.restore(saved);
  session.director.setClock(420);
  return session;
}
function until(session: CrewSession, ready: () => boolean) {
  for (let step = 0; step < 6000 && !ready(); step++) session.tick(0.1);
  expect(ready(), session.status).toBe(true);
}

test('compact manual and Auto iron expose the same catalogue recipe without a duplicate legacy choice', () => {
  const session = funded();
  const manual = session.smeltingChoices.filter((recipe) => recipe.inputMaterial === 'ironOre');
  const automatic = session.industry
    .automaticRecipesFor('furnace')
    .filter((recipe) => recipe.input.material === 'ironOre');
  expect(manual.map((recipe) => recipe.id)).toEqual(['R06']);
  expect(automatic.map((recipe) => recipe.id)).toEqual(['R06']);
  expect(manual[0]?.seconds).toBe('10.0');
  expect(recipeFor('smeltIron').durationSeconds).toBe(12);
  expect(session.setIndustryAutomatic('furnace', 'smeltIron')).toBe(true);
  expect(session.industry.machine('furnace')?.autoRecipeId).toBe('R06');
});

test('catalogue iron lights the native furnace only while its particular job is powered', () => {
  const session = funded();
  const before = session.snapshot();
  if (!before.restoration) throw new Error('Missing restoration');
  before.restoration.locked = ['makerLab'];
  before.doors = before.doors.map((door) => ({
    ...door,
    open: session.travel.ship.doors
      .find((entry) => entry.id === door.id)
      ?.roomIds.includes('makerLab')
      ? false
      : door.open,
  }));
  session.restore(before);
  expect(session.workshopRestored).toBe(false);
  expect(session.requestSmelting('R06')).toBe(true);
  until(session, () => session.furnaceWorking);
  const job = session.snapshot().production.orders.find((order) => order.recipeId === 'R06');
  if (!job) throw new Error('Missing catalogue iron');
  expect(productionStatusLabel(job)).toBe('Smelting');
  expect(session.workingFurnaces).toEqual(['furnace']);
  expect(session.furnaceReadout.state).toBe('Smelting');
  expect(session.furnaceReadout.supplied).toBe(60);
  session.restore(session.snapshot());
  expect(session.furnaceWorking).toBe(true);
  expect(session.setProductionPaused(job.id, true)).toBe(true);
  expect(session.furnaceWorking).toBe(false);
  expect(session.workingFurnaces).toEqual([]);
  expect(session.setProductionPaused(job.id, false)).toBe(true);
  session.systems.restore({ ...session.systems.snapshot(), solarEnabled: false, batteryCharge: 0 });
  session.tick(0.1);
  expect(session.furnaceWorking).toBe(false);
  expect(session.furnaceReadout.state).toBe('Waiting for power');
  session.systems.solarEnabled = true;
  until(session, () => session.materialStock.ironBar.total === 21);
  expect(session.furnaceWorking).toBe(false);
});

test('a saved paid legacy iron batch keeps its duration and lights after reload', () => {
  const session = funded();
  expect(session.requestSmeltIron()).toBe(true);
  until(session, () => session.furnaceWorking);
  const saved = session.snapshot();
  const job = saved.production.orders.find((order) => order.recipeId === 'smeltIron');
  if (!job) throw new Error('Missing saved legacy iron');
  const furnace = saved.industry?.machines.find((machine) => machine.id === 'furnace');
  if (!furnace) throw new Error('Missing saved furnace');
  furnace.autoRecipeId = 'smeltIron';
  session.restore(saved);
  expect(session.snapshot().production.orders).toEqual(saved.production.orders);
  expect(session.furnaceWorking).toBe(true);
  expect(session.furnaceReadout.idleAutomatic?.recipeId).toBe('R06');
  until(session, () => session.industry.machine('furnace')?.autoRecipeId === 'R06');
  expect(session.snapshot().production.orders.find((order) => order.id === job.id)?.recipeId).toBe(
    'smeltIron',
  );
});

test('an independent furnace heats without falsely lighting the idle native furnace', () => {
  const session = funded();
  expect(session.shipRooms.some((room) => session.requestIndustryRecipe('R02', room.id))).toBe(
    true,
  );
  const unit = session.industry
    .snapshot()
    .machines.find((machine) => machine.id.startsWith('machine:'));
  if (!unit) throw new Error('Missing paid furnace');
  until(session, () => session.industry.machine(unit.id)?.installed === true);
  expect(session.requestIndustryRecipe('R06', unit.roomId, unit.id)).toBe(true);
  until(session, () => session.workingFurnaces.includes(unit.id));
  expect(session.furnaceWorking).toBe(false);
  expect(session.workingFurnaces).toEqual([unit.id]);
  const job = session
    .snapshot()
    .production.orders.find((order) => order.stationId === unit.id && order.recipeId === 'R06');
  if (!job) throw new Error('Missing independent batch');
  expect(session.setProductionPaused(job.id, true)).toBe(true);
  expect(session.workingFurnaces).toEqual([]);
});

test('canonical iron retains the native smelter batch capacity after a portable reload', () => {
  const session = funded();
  const saved = session.snapshot();
  if (!saved.equipmentLevels) throw new Error('Missing smelter level');
  saved.equipmentLevels.smelter = 10;
  session.restore(saved);
  expect(session.smeltingChoices.find((recipe) => recipe.id === 'R06')?.batch).toBe(2);
  expect(session.requestSmelting('R06')).toBe(true);
  until(session, () => session.furnaceWorking);
  const active = session.snapshot();
  expect(active.production.orders.find((order) => order.recipeId === 'R06')?.batch).toBe(2);
  session.restore(active);
  const before = session.furnaceReadout.progress;
  session.tick(1);
  expect(session.furnaceReadout.progress - before).toBeGreaterThan(0.1);
  until(session, () => session.materialStock.ironBar.total === 22);
});
