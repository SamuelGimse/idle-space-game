import {
  ok,
} from 'node:assert/strict';

import {
  expect,
  test,
} from 'vitest';

import {
  megaStructuresInBounds,
} from '../src/sim/megaStructures.ts';
import {
  chartedCompactSector,
  cometContainsSeeds,
  generateSector,
  sectorSize,
  type SpaceKind,
  Universe,
} from '../src/sim/universe.ts';

test('asteroids are far apart and planets and wrecks are rare, independent of discovery order', () => {
  const size = 40;
  const sectors = Array.from({ length: size * size }, (_, index) =>
    generateSector(8 + (index % size), 8 + Math.floor(index / size)));
  const objects = sectors.flat();
  const asteroids = objects.filter(({ kind }) => kind === 'asteroid');
  const wrecks = objects.filter(({ kind }) => kind === 'wreck');
  const planets = objects.filter(({ kind }) => kind === 'planet');
  const giantWrecks = wrecks.filter(({ radius }) => radius >= 440);
  const giantPlanets = planets.filter(({ radius }) => radius >= 7200);
  expect(asteroids.length).toBeGreaterThan(size * size * 0.85);
  expect(asteroids.length).toBeLessThan(size * size);
  expect(wrecks.length).toBeGreaterThan(35);
  expect(wrecks.length).toBeLessThanOrEqual(65);
  expect(giantWrecks.length).toBeGreaterThan(5);
  expect(giantWrecks.length).toBeLessThan(wrecks.length / 2);
  expect(giantWrecks.every(({ name }) => name.startsWith('Massive derelict '))).toBe(true);
  expect(planets).toHaveLength(25);
  expect(giantPlanets.length).toBeGreaterThan(2);
  expect(giantPlanets.length).toBeLessThan(planets.length / 2);
  expect(
    sectors.every(
      (sector) =>
        !sector.some(({ kind }) => kind === 'planet') ||
        !sector.some(({ kind }) => kind === 'wreck'),
    ),
  ).toBe(true);
  expect(planets.every(({ radius }) => radius >= 2420)).toBe(true);
  expect(asteroids.every(({ radius }) => radius < 80)).toBe(true);
  const first = asteroids[0];
  const next = asteroids[1];
  expect((next?.position.x ?? 0) - (first?.position.x ?? 0)).toBeGreaterThanOrEqual(
    sectorSize - 1100,
  );
});

test('the enlarged bodies cross sector boundaries without intersecting other objects', () => {
  const universe = new Universe();
  const giant = universe.target('sector:4:20:planet');
  ok(giant);
  expect(giant.radius).toBeGreaterThan(2 * sectorSize);
  const limb = { x: giant.position.x + giant.radius - 10, y: giant.position.y };
  expect(universe.around(limb, 2)).toContainEqual(giant);
  const worlds = Array.from({ length: 17 * 17 }, (_, index) =>
    generateSector((index % 17) - 8, Math.floor(index / 17) - 8)).flat();
  for (const planet of worlds.filter(({ kind }) => kind === 'planet')) {
    for (const neighbor of worlds.filter(({ id }) => id !== planet.id)) {
      const distance = Math.hypot(
        planet.position.x - neighbor.position.x,
        planet.position.y - neighbor.position.y,
      );
      const clearance =
        planet.radius +
        (planet.orbit?.radius ?? 0) +
        neighbor.radius +
        (neighbor.orbit?.radius ?? 0);
      expect(distance, `${planet.id} and ${neighbor.id}`).toBeGreaterThan(clearance);
    }
  }
});

test('a charted legacy asteroid stays reachable where a new giant would otherwise spawn', () => {
  const asteroidId = 'sector:4:20:asteroid';
  const planetId = 'sector:4:20:planet';
  const universe = new Universe();
  expect(universe.target(asteroidId)).toBeUndefined();
  expect(universe.target(planetId)?.name).toBe('Giant planet 4:20');
  const { retainedTargets, ...original } = universe.snapshot();
  expect(retainedTargets).toEqual([]);
  universe.restore({
    ...original,
    discovered: [...original.discovered, asteroidId],
    extracted: [[asteroidId, 1]],
  });
  const reloaded = new Universe();
  reloaded.restore(universe.snapshot());
  const asteroid = reloaded.target(asteroidId);
  ok(asteroid);
  expect(reloaded.around(asteroid.position, 2)).toContainEqual(asteroid);
  expect(reloaded.remaining(asteroidId)).toBe(asteroid.stock - 1);
  expect(reloaded.target(planetId)).toBeUndefined();
});

test('previously charted objects retain their positions, collision sizes and depletion across reload', () => {
  const wreck = 'sector:0:0:wreck';
  const planet = 'sector:0:0:planet';
  const fresh = new Universe();
  expect(fresh.target(wreck)?.radius).toBe(104);
  expect(fresh.target(planet)?.radius).toBeGreaterThan(2000);

  const { retainedTargets, ...originalSave } = fresh.snapshot();
  expect(retainedTargets).toEqual([]);
  const oldSave = {
    ...originalSave,
    discovered: [...originalSave.discovered, wreck, planet],
    extracted: [
      [wreck, 1],
      [planet, 2],
    ] as const,
  };
  fresh.restore(oldSave);
  expect(fresh.target(wreck)).toMatchObject({ radius: 48, position: { x: 3120, y: 780 } });
  const oldPlanet = fresh.target(planet);
  expect(oldPlanet?.radius).toBeLessThan(220);
  expect(fresh.remaining(wreck)).toBe(1);
  expect(fresh.remaining(planet)).toBe(18);
  expect(fresh.around({ x: 2900, y: 2900 }, 450).filter(({ id }) => id === planet)).toEqual([
    oldPlanet,
  ]);
  expect(fresh.around({ x: 3120, y: 780 }, 50).map(({ id }) => id)).toContain(wreck);

  const reloaded = new Universe();
  reloaded.restore(fresh.snapshot());
  expect(reloaded.target(planet)).toEqual(oldPlanet);
  expect(reloaded.snapshot()).toEqual(fresh.snapshot());
});

test('compact asteroid fields leave multi-sector gaps and previously charted copper is retained', () => {
  const size = 32;
  const sectors = Array.from({ length: size * size }, (_, index) =>
    generateSector(8 + (index % size), 8 + Math.floor(index / size), true));
  const rocks = sectors.flat().filter(({ kind }) => kind === 'asteroid');
  expect(rocks.length).toBeGreaterThan(size * size * 0.08);
  expect(rocks.length).toBeLessThan((size * size) / 6);
  for (const [index, rock] of rocks.entries()) {
    for (const other of rocks.slice(index + 1)) {
      expect(
        Math.hypot(rock.position.x - other.position.x, rock.position.y - other.position.y),
      ).toBeGreaterThan(4700);
    }
  }
  const original = 'sector:0:0:mineral';
  const fresh = new Universe(true);
  expect(fresh.target(original)).toBeUndefined();
  expect(fresh.target('sector:1:0:mineral')).toBeUndefined();
  const snapshot = fresh.snapshot();
  fresh.restore({
    ...snapshot,
    discovered: [...snapshot.discovered, original],
    extracted: [[original, 1]],
  });
  const charted = fresh.target(original);
  ok(charted);
  expect(fresh.remaining(original)).toBe(charted.stock - 1);
  const reloaded = new Universe(true);
  reloaded.restore(fresh.snapshot());
  expect(reloaded.target(original)).toEqual(charted);
  expect(reloaded.around(charted.position, 5)).toContainEqual(charted);
});

test('outer sectors have more empty space and standard planet tracks are two stellar cells apart', () => {
  const span = 64;
  const coordinates = Array.from({ length: span ** 2 }, (_, index) => ({
    x: (index % span) - span / 2,
    y: Math.floor(index / span) - span / 2,
  }));
  const original = coordinates.map(({ x, y }) => chartedCompactSector(x, y));
  const wider = coordinates.map(({ x, y }) => generateSector(x, y, true));
  const count = (sectors: typeof wider, kind: SpaceKind) =>
    sectors.flat().filter((body) => body.kind === kind).length;

  expect(count(wider, 'planet')).toBe((count(original, 'planet') - 1) / 4);
  expect(wider.filter((sector) => sector.length === 0).length).toBeGreaterThan(span ** 2 * 0.8);
  for (const kind of ['asteroid', 'wreck', 'comet'] as const) {
    expect(count(wider, kind)).toBeLessThan(count(original, kind) * 0.65);
    expect(count(wider, kind)).toBeGreaterThan(count(original, kind) * 0.35);
  }
  const outerPlanets = wider
    .flat()
    .filter(({ kind, id }) => kind === 'planet' && id !== 'sector:0:0:planet');
  for (const [index, first] of outerPlanets.entries()) {
    for (const second of outerPlanets.slice(index + 1)) {
      expect(
        Math.hypot(first.position.x - second.position.x, first.position.y - second.position.y),
      ).toBeGreaterThanOrEqual(15 * sectorSize);
    }
  }
  const rocks = wider.flat().filter(({ kind }) => kind === 'asteroid');
  const iron = rocks.filter(({ ore }) => !ore || ore === 'ironOre');
  expect(iron.length).toBeGreaterThan(rocks.length / 2);
  expect(rocks.some(({ ore }) => ore === 'copperOre')).toBe(true);
  expect(rocks.some(({ ore }) => ore === 'titaniumOre')).toBe(true);
});

test('deep planetary layers remain accessible to deep equipment independently of the magnet level', () => {
  const universe = new Universe(true);
  const id = 'sector:3:-4:outerPlanet';
  const planet = universe.target(id);
  ok(planet);
  for (let unit = 0; unit < planet.stock; unit++) expect(universe.consume(id)).toBe(true);
  expect(universe.consume(id)).toBe(false);
  expect(universe.consume(id, true)).toBe(true);
  const state = universe.snapshot();
  expect(state.collectorLevel).toBe(1);
  expect(state.deepLayers).toEqual([id]);
  const restored = new Universe(true);
  restored.restore(state);
  expect(restored.remaining(id)).toBe(0);
  expect(restored.remaining(id, true)).toBe(planet.deepStock - 1);
  expect(() => restored.restore({ ...state, deepLayers: ['asteroid'] })).toThrow();
  expect(() => restored.restore({ ...state, deepLayers: [id, id] })).toThrow();
});

test('fresh compact flight preserves Svale and iron and adds predictable industry samples', () => {
  const fresh = new Universe(true);
  const startingArea = {
    x: -sectorSize,
    y: -sectorSize,
    width: sectorSize * 3,
    height: sectorSize * 3,
  };
  expect(fresh.inBounds(startingArea).map(({ id }) => id)).toEqual([
    'wreck',
    'asteroid',
    'industry:starter:iron-field',
    'industry:starter:silicates',
    'industry:starter:ice',
    'industry:starter:copper',
  ]);
  expect(fresh.target('asteroid')?.name).toBe('Iron asteroid');
  expect(fresh.target('sector:-2:2:mineral')?.ore).toBe('copperOre');
  expect(fresh.target('sector:0:2:mineral')?.ore).toBe('titaniumOre');
  expect(fresh.target('sector:3:-4:outerPlanet')?.kind).toBe('planet');
  const seedComet = fresh.target('sector:-4:-2:biomeComet');
  ok(seedComet);
  expect(cometContainsSeeds(seedComet.id)).toBe(true);
});

test('an older compact checkpoint keeps charted starter bodies and active references', () => {
  const oldPlanet = 'sector:0:0:planet';
  const oldComet = 'sector:0:0:comet';
  const oldCopper = 'sector:1:0:mineral';
  const oldTitanium = 'sector:0:-1:mineral';
  const previous = new Universe();
  const fresh = new Universe(true);
  const snapshot = fresh.snapshot();
  fresh.restore(
    {
      ...snapshot,
      discovered: [...snapshot.discovered, oldPlanet, oldComet, oldCopper],
      extracted: [
        [oldPlanet, 2],
        [oldCopper, 1],
      ],
    },
    [oldTitanium],
  );
  const planet = fresh.target(oldPlanet);
  ok(planet);
  expect(planet).toEqual(previous.target(oldPlanet));
  expect(fresh.target(oldComet)).toEqual(previous.target(oldComet));
  expect(fresh.target(oldCopper)).toEqual(
    chartedCompactSector(1, 0).find(({ id }) => id === oldCopper),
  );
  expect(fresh.target(oldTitanium)).toEqual(
    chartedCompactSector(0, -1).find(({ id }) => id === oldTitanium),
  );
  expect(fresh.remaining(oldPlanet)).toBe(18);
  expect(fresh.remaining(oldCopper)).toBe((fresh.target(oldCopper)?.stock ?? 0) - 1);
  expect(fresh.target(oldCopper)?.ore).toBe('copperOre');
  expect(fresh.target(oldTitanium)?.ore).toBe('titaniumOre');
  expect(fresh.isKnown(oldTitanium)).toBe(false);
  const limb = { x: planet.position.x + planet.radius - 5, y: planet.position.y };
  expect(fresh.around(limb, 6)).toContainEqual(planet);
  const resumed = new Universe(true);
  resumed.restore(fresh.snapshot(), [oldTitanium]);
  for (const id of [oldPlanet, oldComet, oldCopper, oldTitanium]) {
    expect(resumed.target(id)).toEqual(fresh.target(id));
    expect(resumed.remaining(id)).toEqual(fresh.remaining(id));
  }
});

test('an enlarged giant has a discoverable limb and keeps nearby docking points clear', () => {
  const fresh = new Universe(true);
  const old = new Universe().target('sector:-28:12:planet');
  const giant = fresh.target('sector:-28:12:outerPlanet');
  ok(old && giant);
  expect(giant.radius).toBe(Math.floor(old.radius * 1.65));
  expect(giant.position).toEqual(old.position);
  expect(giant.planetBiome).toBe(old.planetBiome);
  const wing = { x: giant.position.x + giant.radius - 5, y: giant.position.y };
  expect(fresh.around(wing, 6)).toContainEqual(giant);
  const stations = megaStructuresInBounds({
    x: giant.position.x - giant.radius - 1000,
    y: giant.position.y - giant.radius - 1000,
    width: 2 * (giant.radius + 1000),
    height: 2 * (giant.radius + 1000),
  });
  expect(stations.length).toBeGreaterThan(0);
  for (const dock of stations.flatMap(({ docks }) => docks)) {
    for (const point of [dock.position, dock.approach])
      expect(Math.hypot(point.x - giant.position.x, point.y - giant.position.y)).toBeGreaterThan(
        giant.radius + 900,
      );
  }
});

test('enlargement keeps the previous giant near a ship saved before the layout change', () => {
  const fresh = new Universe(true);
  const giant = fresh.target('sector:-28:12:outerPlanet');
  const old = new Universe().target('sector:-28:12:planet');
  ok(giant && old);
  const parked = { x: giant.position.x + giant.radius - 300, y: giant.position.y };
  const { outerPlanetLayout, ...previous } = fresh.snapshot();
  expect(outerPlanetLayout).toBe(true);
  fresh.restore(previous, [], parked);
  expect(fresh.target(old.id)).toEqual(old);
  expect(fresh.target(giant.id)).toBeUndefined();
  const loaded = new Universe(true);
  loaded.restore(fresh.snapshot(), [], parked);
  expect(loaded.target(old.id)).toEqual(old);
  expect(loaded.target(giant.id)).toBeUndefined();
});

test('charted compact giants, comets and a mining target survive the spacing update', () => {
  const giant = 'sector:4:20:planet';
  const comet = 'sector:-1:-32:biomeComet';
  const rock = 'sector:-4:-28:mineral';
  const fresh = new Universe(true);
  const previousLayout = new Universe();
  const oldGiant = previousLayout.target(giant);
  ok(oldGiant);
  expect(fresh.target(giant)).toBeUndefined();
  expect(fresh.target(comet)).toBeUndefined();
  expect(fresh.target(rock)).toBeUndefined();
  const save = fresh.snapshot();
  fresh.restore(
    {
      ...save,
      discovered: [...save.discovered, giant, comet],
      extracted: [
        [giant, 6],
        [comet, 1],
      ],
    },
    [rock],
  );
  expect(fresh.target(giant)).toEqual(oldGiant);
  expect(fresh.target(comet)?.position).toBeDefined();
  expect(fresh.target(rock)?.ore).toBe('titaniumOre');
  expect(fresh.isKnown(rock)).toBe(false);
  expect(fresh.remaining(giant)).toBe(14);
  expect(fresh.remaining(comet)).toBe(0);
  const limb = { x: oldGiant.position.x + oldGiant.radius - 5, y: oldGiant.position.y };
  expect(fresh.around(limb, 2)).toContainEqual(oldGiant);
  expect(fresh.around(oldGiant.position, 500).filter(({ id }) => id === giant)).toEqual([oldGiant]);
  const reloaded = new Universe(true);
  reloaded.restore(fresh.snapshot(), [rock]);
  expect(reloaded.snapshot()).toEqual(fresh.snapshot());
  expect(reloaded.target(rock)).toEqual(fresh.target(rock));
  expect(reloaded.target(comet)).toEqual(fresh.target(comet));
});
