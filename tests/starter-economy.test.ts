import {
  expect,
  test,
} from 'vitest';

import {
  createModularHome,
  createStarterHome,
} from '../src/content/home.ts';
import {
  restorationRecipe,
} from '../src/content/restorationCatalog.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  MiningCannon,
} from '../src/sim/miningCannon.ts';
import {
  RoomRestoration,
} from '../src/sim/roomRestoration.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  isRichAsteroid,
  richDepositClearance,
  Universe,
} from '../src/sim/universe.ts';

function until(session: CrewSession, done: () => boolean): void {
  for (let step = 0; step < 6000 && !done(); step++) {
    if (session.director.phase !== 'work') session.director.setClock(420);
    session.tick(0.1);
  }
  expect(done(), session.status).toBe(true);
}

test('the recovered starter scrap restores Workshop and Pip before any iron mining or smelting', () => {
  let session = new CrewSession(createStarterHome());
  session.director.setClock(420);
  expect(session.requestRestoration('storage')).toBe(true);
  until(session, () => session.cargoRestored);
  expect(session.recoverRoomScrap()).toBe(true);
  expect(session.scrap.total).toBe(5);
  expect(session.requestRestoration('makerLab')).toBe(true);
  until(session, () => session.workshopRestored);
  expect(session.requestRestoration('pip')).toBe(true);
  until(session, () => (session.restoration.readout('pip').progress ?? 0) > 0);
  const midway = session.snapshot();
  session = new CrewSession(createStarterHome());
  session.restore(midway);
  expect(session.snapshot()).toEqual(midway);
  until(session, () => session.restoration.robotInstalled);
  expect(session.scrap.total).toBe(0);
  expect(session.ironBars.total).toBe(0);
  expect(session.ironOre.total).toBe(0);
  expect(session.roomReadout('smelter').locked).toBe(true);
});

test.each(['salvagePlate', 'salvagePart'] as const)(
  'physical %s crafting uses scrap, survives loading and delivers once',
  (id) => {
    let session = new CrewSession(createStarterHome(false), undefined, 0);
    const saved = session.snapshot();
    saved.production.stock = { ironOre: 0, ironBar: 0, scrap: 2 };
    session.restore(saved);
    session.director.setClock(420);
    const material = id === 'salvagePlate' ? 'metalPlate' : 'mechanicalPart';
    expect(session.requestCraft(id)).toBe(true);
    until(session, () =>
      session.snapshot().production.orders.some((order) => order.progressSeconds > 0));
    expect(session.materialStock[material]?.total).toBe(0);
    const midway = session.snapshot();
    session = new CrewSession(createStarterHome(false), undefined, 0);
    session.restore(midway);
    until(session, () => session.materialStock[material]?.total === 1);
    expect(session.scrap.total).toBe(0);
    expect(session.ironBars.total).toBe(0);
    expect(session.requestCraft(id)).toBe(false);
    expect(
      new CrewSession(createModularHome(false)).craftingRecipes.some((recipe) => recipe.id === id),
    ).toBe(false);
  },
);

test.each([false, true])(
  'an older Workshop order keeps its iron load, collected=%s',
  (collected) => {
    const world = createStarterHome();
    world.lockedRooms?.delete('storage');
    world.lockedRooms?.delete('collection');
    world.lockedRooms?.delete('smelter');
    const inventory = new Inventory({ ironOre: 0, ironBar: collected ? 0 : 2 });
    const restoration = new RoomRestoration(world, inventory);
    const saved = {
      ...restoration.snapshot(),
      orders: [{ roomId: 'makerLab' as const, progress: collected ? 4 : 0, collected }],
    };
    restoration.restore(saved);
    expect(restoration.snapshot()).toEqual(saved);
    expect(restoration.readout('makerLab').material).toBe('Iron bar');
    expect(inventory.view('ironBar').reserved).toBe(collected ? 0 : 2);
    expect(restorationRecipe('makerLab', true)?.material).toBe('scrap');
    expect(restorationRecipe('greenhouse', true)?.material).toBe('silicates');
    expect(restorationRecipe('makerLab')?.material).toBe('ironBar');
  },
);

test('fresh compact rich deposits stay outside the starting neighbourhood and have substantial health', () => {
  const universe = new Universe(true);
  universe.beginQuietStart();
  const bodies = universe.around({ x: 0, y: 0 }, richDepositClearance);
  expect(
    bodies
      .filter(isRichAsteroid)
      .every(
        (body) =>
          Math.hypot(body.position.x, body.position.y) - body.radius >= richDepositClearance,
      ),
  ).toBe(true);
  const cannon = new MiningCannon(universe, new Inventory({ ironOre: 0, ironBar: 0 }), true);
  expect(cannon.health('asteroid')).toBe(4);
  for (const id of ['industry:starter:iron-field', 'industry:starter:copper']) {
    const target = universe.target(id);
    expect(target).toBeDefined();
    if (!target) throw new Error('Missing deposit');
    expect(Math.hypot(target.position.x, target.position.y) - target.radius).toBeGreaterThan(
      richDepositClearance,
    );
    expect(cannon.health(id)).toBe(target.stock * 2);
  }
  const loaded = new Universe(true);
  loaded.restore(universe.snapshot());
  expect(loaded.target('industry:starter:iron-field')).toEqual(
    universe.target('industry:starter:iron-field'),
  );
});

test('existing quiet expeditions keep their nearby rich deposits and remaining stock', () => {
  const universe = new Universe(true);
  universe.beginQuietStart();
  const old = universe.snapshot();
  delete (old as { distantRichDeposits?: true }).distantRichDeposits;
  universe.restore({ ...old, extracted: [['industry:starter:iron-field', 3]] });
  expect(universe.target('industry:starter:iron-field')?.position).toEqual({ x: -5600, y: -2700 });
  expect(universe.remaining('industry:starter:iron-field')).toBe(37);
  const loaded = new Universe(true);
  loaded.restore(universe.snapshot());
  expect(loaded.snapshot()).toEqual(universe.snapshot());
});
