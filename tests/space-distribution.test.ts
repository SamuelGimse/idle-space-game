import {
  expect,
  test,
} from 'vitest';

import {
  generateSector,
  sectorSize,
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
  expect(asteroids).toHaveLength(size * size);
  expect(wrecks.length).toBeGreaterThan(35);
  expect(wrecks.length).toBeLessThanOrEqual(65);
  expect(planets).toHaveLength(25);
  expect(
    sectors.every(
      (sector) =>
        !sector.some(({ kind }) => kind === 'planet') ||
        !sector.some(({ kind }) => kind === 'wreck'),
    ),
  ).toBe(true);
  expect(planets.every(({ radius }) => radius >= 720)).toBe(true);
  expect(asteroids.every(({ radius }) => radius < 80)).toBe(true);
  const first = asteroids[0];
  const next = asteroids[1];
  expect((next?.position.x ?? 0) - (first?.position.x ?? 0)).toBeGreaterThanOrEqual(
    sectorSize - 1100,
  );
});

test('previously charted objects retain their positions, collision sizes and depletion across reload', () => {
  const wreck = 'sector:0:0:wreck';
  const planet = 'sector:0:0:planet';
  const fresh = new Universe();
  expect(fresh.target(wreck)?.radius).toBe(104);
  expect(fresh.target(planet)?.radius).toBeGreaterThan(700);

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
