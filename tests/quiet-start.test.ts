import {
  expect,
  it,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  DeepSpace,
  type SurveyContext,
} from '../src/sim/deepSpace.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  sectorSize,
} from '../src/sim/spaceCoordinates.ts';
import {
  faunaSite,
} from '../src/sim/spaceFauna.ts';
import {
  Universe,
} from '../src/sim/universe.ts';

it('starts compact expeditions with the good coffin and a clear exterior, without free resources or rooms', () => {
  const session = new CrewSession(createStarterHome());
  const snapshot = session.snapshot();
  expect(snapshot.exploration).toMatchObject({
    expedition: true,
    coffinFound: true,
    starterCoffin: true,
    wreckSalvaged: false,
  });
  expect(session.storageReady).toBe(true);
  expect(session.cargoRestored).toBe(false);
  expect(session.workPcAvailable).toBe(false);
  expect(snapshot.restoration?.locked).toContain('storage');
  expect(Object.values(snapshot.production.stock).every((amount) => amount === 0)).toBe(true);
  expect(session.systems.universe.around({ x: 0, y: 0 }, 3000)).toEqual([]);
  expect(session.deepSpace?.contacts({ x: -3000, y: -3000, width: 6000, height: 6000 })).toEqual(
    [],
  );
  expect(session.systems.target('asteroid')?.position.x).toBeGreaterThan(3000);
  expect(session.systems.universe.remaining('wreck')).toBe(1);
});

it('round trips the new start without consuming the wreck or awarding the coffin twice', () => {
  const session = new CrewSession(createStarterHome());
  const saved = session.snapshot();
  const loaded = new CrewSession(createStarterHome());
  loaded.restore(saved);
  expect(loaded.snapshot()).toEqual(saved);
  expect(loaded.systems.target('wreck')).toEqual(session.systems.target('wreck'));
  expect(loaded.systems.universe.remaining('wreck')).toBe(1);
  expect(loaded.systems.universe.snapshot().quietStart).toBe(true);
});

it('allows later Svale salvage as ordinary cargo without another coffin', () => {
  const session = new CrewSession(createStarterHome(false));
  session.systems.universe.beginQuietStart();
  session.exploration.begin(true);
  session.systems.universe.observe('wreck');
  session.director.setClock(540);
  expect(session.setCourse('wreck')).toBe(true);
  const until = (done: () => boolean) => {
    for (let step = 0; step < 10000 && !done(); step++) session.tick(0.1);
    expect(done(), session.status).toBe(true);
  };
  until(() => session.canStartEva && session.targetReadout('wreck')?.canSalvage === true);
  expect(session.requestEvaSalvage('wreck')).toBe(true);
  until(() => session.evaReadout?.holdingCargo === true);
  expect(session.evaVisuals?.cargo).toBe('ore');
  until(() => !session.eva?.active);
  expect(session.exploration.coffinFound).toBe(true);
  expect(session.systems.universe.remaining('wreck')).toBe(0);
  const stock = session.snapshot().production.stock;
  expect(stock.ironOre).toBeGreaterThanOrEqual(1);
  expect(session.requestEvaSalvage('wreck')).toBe(false);
  expect(session.snapshot().production.stock).toEqual(stock);
}, 10000);

it('keeps an older compact checkpoint and its active course on the original terrain', () => {
  const session = new CrewSession(createStarterHome());
  const old = session.snapshot();
  old.systems.universe = new Universe(true).snapshot();
  old.exploration = {
    expedition: true,
    coffinFound: false,
    wreckSalvaged: false,
    asteroidOre: 8,
    mining: false,
    miningSeconds: 0,
    miningTarget: null,
  };
  session.restore(old);
  expect(session.exploration.coffinFound).toBe(false);
  expect(session.systems.target('wreck')?.position).toEqual({ x: 1100, y: -120 });
  expect(session.systems.target('asteroid')?.position).toEqual({ x: 1900, y: 700 });
  expect(session.setCourse('wreck')).toBe(true);
  const underway = session.snapshot();
  const loaded = new CrewSession(createStarterHome());
  loaded.restore(underway);
  expect(loaded.snapshot()).toEqual(underway);
  expect(loaded.systems.universe.snapshot().quietStart).toBeUndefined();
});

it('rejects a corrupt new-start marker without replacing the active save', () => {
  const session = new CrewSession(createStarterHome());
  const before = session.snapshot();
  const corrupt = JSON.parse(JSON.stringify(before)) as typeof before;
  if (!corrupt.systems.universe) throw new Error('Missing universe fixture');
  Object.assign(corrupt.systems.universe, { quietStart: false });
  expect(() => session.restore(corrupt)).toThrow('Invalid universe save');
  expect(session.snapshot()).toEqual(before);
});

const context: SurveyContext = {
  position: { x: 0, y: 0 },
  velocity: { x: 0, y: 0 },
  time: 0,
  radarRange: 1800,
  rareLife: true,
};

it('leaves almost all surveyed sectors without aliens, with stable repeated results', () => {
  const archive = new DeepSpace();
  const bounds = {
    x: 16 * sectorSize,
    y: 16 * sectorSize,
    width: 128 * sectorSize,
    height: 128 * sectorSize,
  };
  const rare = archive.contacts(bounds, context);
  const previous = archive.contacts(bounds, { ...context, rareLife: false });
  const animals = rare.filter(({ kind }) => kind === 'fauna');
  expect(animals.length).toBeGreaterThan(0);
  expect(animals.length).toBeLessThan(128 * 128 * 0.005);
  expect(rare.length).toBeLessThan(previous.length / 5);
  expect(archive.contacts(bounds, context)).toEqual(rare);
}, 10000);

it('preserves a recorded starter species while uncharted starter life stays absent', () => {
  const id = 'fauna:lanternSwarm:-1:-1';
  const site = faunaSite(id);
  if (!site) throw new Error('Missing historical wildlife fixture');
  const bounds = { x: -3000, y: -3000, width: 6000, height: 6000 };
  const previous = new DeepSpace();
  expect(previous.observe(id, { ...context, rareLife: false, position: site.anchor })).toBe(true);
  const loaded = new DeepSpace();
  expect(loaded.contacts(bounds, context)).toEqual([]);
  loaded.restore(previous.snapshot());
  expect(loaded.contacts(bounds, context).some((contact) => contact.id === id)).toBe(true);
  expect(loaded.entries).toEqual(previous.entries);
});
