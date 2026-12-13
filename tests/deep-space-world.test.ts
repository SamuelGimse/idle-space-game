import {
  describe,
  expect,
  test,
} from 'vitest';

import {
  firstRuinId,
  legacyRuinId,
  megaChambers,
  megaDock,
  megaStructure,
  megaStructureParts,
  megaStructureProfiles,
} from '../src/sim/megaStructures.ts';
import {
  biomeAt,
  planetEnvironment,
  regionAddress,
  spaceBiomes,
  stellarObjectsInBounds,
} from '../src/sim/spaceBiomes.ts';
import {
  clearGeneratedSpace,
  generateSector,
  sectorSize,
  Universe,
} from '../src/sim/universe.ts';

describe('deep space world generation', () => {
  test('all twelve biomes appear and the first neighboring regions are within reach', () => {
    const found = new Set();
    for (let y = -14; y <= 14; y++) {
      for (let x = -14; x <= 14; x++) {
        found.add(biomeAt({ x: x * sectorSize * 6, y: y * sectorSize * 6 }).primary.id);
      }
    }
    expect(found).toEqual(new Set(Object.keys(spaceBiomes)));
    expect(biomeAt({ x: 0, y: 0 }).primary.id).toBe('ironFields');
    expect(biomeAt({ x: 0, y: -6800 }).primary.id).toBe('ancientTerritory');
    expect(biomeAt({ x: -7600, y: 0 }).primary.id).toBe('frozenExpanse');
    expect(biomeAt({ x: 7600, y: 0 }).primary.id).toBe('violetNebula');
    expect(spaceBiomes.theSilence.starDensity).toBe(0);
    expect(spaceBiomes.theSilence.ambience.volume).toBe(0);
  });

  test('adjacent coordinates blend visual and audio layers through a change of region', () => {
    const before = biomeAt({ x: 350, y: -4199 });
    const after = biomeAt({ x: 350, y: -4201 });
    expect(before.primary.id).not.toBe(after.primary.id);
    expect(before.secondary.id).toBe(after.primary.id);
    expect(before.blend).toBeCloseTo(0.5, 4);
    expect(before.layers.reduce((sum, layer) => sum + layer.weight, 0)).toBeCloseTo(1, 10);
    for (const channel of ['background', 'tint', 'light', 'stars'] as const) {
      const rgb = (color: string) =>
        [1, 3, 5].map((index) => Number.parseInt(color.slice(index, index + 2), 16));
      const earlier = rgb(before.palette[channel]);
      const later = rgb(after.palette[channel]);
      expect(
        earlier.every((component, index) => Math.abs(component - (later[index] ?? 0)) <= 1),
      ).toBe(true);
    }
    expect(before.starDensity).toBeCloseTo(after.starDensity, 5);
    expect(before.ambience.volume).toBeCloseTo(after.ambience.volume, 5);
  });

  test('large and negative addresses produce stable independent region levels', () => {
    expect(regionAddress({ x: -1, y: 0 })).toEqual({
      sector: { x: -1, y: 0 },
      region: { x: -1, y: 0 },
      stellar: { x: -1, y: 0 },
      galactic: { x: -1, y: 0 },
      deep: { x: -1, y: 0 },
    });
    const position = { x: -689000.5 * sectorSize, y: 997522.1 * sectorSize };
    expect(regionAddress(position).sector).toEqual({ x: -689001, y: 997522 });
    expect(biomeAt(position)).toEqual(biomeAt({ ...position }));
    expect(generateSector(997522, -689001, true)).toEqual(generateSector(997522, -689001, true));
  });

  test('all eight planet surfaces have real field samples, and an old save retains the same planet', () => {
    const environments = new Set();
    for (let y = -13; y < 14; y++) {
      for (let x = -13; x < 14; x++) {
        const world = generateSector(x * 8 + 3, y * 8 + 3).find(({ kind }) => kind === 'planet');
        if (!world) continue;
        const observation = planetEnvironment(world.id);
        expect(observation.id).toBe(world.planetBiome);
        expect(observation.samples).toHaveLength(3);
        expect(observation.ecosystem.length).toBeGreaterThan(30);
        environments.add(observation.id);
      }
    }
    expect(environments.size).toBe(8);

    const universe = new Universe(true);
    const id = 'sector:0:0:planet';
    const oldSave = universe.snapshot();
    universe.restore({ ...oldSave, discovered: [...oldSave.discovered, id], extracted: [[id, 5]] });
    expect(universe.remaining(id)).toBe(15);
    expect(universe.target(id)?.planetBiome).toBe('ocean');
    const reloaded = new Universe(true);
    reloaded.restore(universe.snapshot());
    expect(reloaded.target(id)).toEqual(universe.target(id));
    expect(reloaded.snapshot()).toEqual(universe.snapshot());
  });

  test('metal pockets, wreck deposits and glacial comets are additional stable resources', () => {
    const collected = new Map();
    for (let y = -30; y <= 30; y++) {
      for (let x = -30; x <= 30; x++) {
        for (const target of generateSector(x, y, true)) {
          if (target.id.includes(':biome')) collected.set(target.kind, target);
        }
      }
    }
    expect([...collected.keys()].sort()).toEqual(['asteroid', 'comet', 'wreck']);
    const universe = new Universe(true);
    for (const target of collected.values()) {
      universe.observe(target.id);
      expect(universe.consume(target.id)).toBe(true);
    }
    const resumed = new Universe(true);
    resumed.restore(universe.snapshot());
    for (const target of collected.values()) {
      expect(resumed.target(target.id)).toEqual(universe.target(target.id));
      expect(resumed.remaining(target.id)).toBe(target.stock - 1);
    }
  });

  test('stellar landmarks stay spatial, bounded and repeatable', () => {
    const bounds = { x: -14500, y: 9600, width: 600, height: 1100 };
    const local = stellarObjectsInBounds(bounds);
    expect(local).toContainEqual(
      expect.objectContaining({
        id: 'star:-1:0',
        kind: 'star',
        position: { x: -14200, y: 10300 },
      }),
    );
    expect(stellarObjectsInBounds(bounds)).toEqual(local);
    expect(stellarObjectsInBounds({ x: 1e15, y: 1e15, width: 1, height: 1 })).toEqual([]);
  });
});

describe('megastructure streaming', () => {
  test('every architecture has exterior berths and different evidence in its chambers', () => {
    const kinds = new Set();
    for (let x = -40; x < 40; x++) {
      const structure = megaStructure(['mega', x, 5].join(':'));
      if (!structure || kinds.has(structure.kind)) continue;
      kinds.add(structure.kind);
      expect(structure.docks.length).toBeGreaterThan(1);
      if (['orbitalRing', 'hollowPlanet', 'worldEngine'].includes(structure.kind)) {
        expect(
          new Universe(true).around(structure.position, 2).find((site) => site.kind === 'planet'),
        ).toBeDefined();
      }
      for (const dock of structure.docks) {
        expect(clearGeneratedSpace(dock.position, 660)).toBe(true);
        expect(megaDock(structure.id, dock.id)).toEqual(dock);
        const rooms = megaChambers(structure.id, dock.id);
        expect(rooms).toHaveLength(3);
        expect(rooms.some(({ artifact }) => artifact?.name)).toBe(true);
        expect(rooms.some(({ signal }) => !!signal)).toBe(true);
        expect(rooms.some(({ wreck }) => !!wreck)).toBe(true);
      }
    }
    expect(kinds).toEqual(new Set(Object.keys(megaStructureProfiles)));
  });

  test('the Annex begins outside the starter sectors and keeps the original berth for old charts', () => {
    const starter = {
      x: -sectorSize,
      y: -sectorSize,
      width: 3 * sectorSize,
      height: 3 * sectorSize,
    };
    expect(megaStructureParts(starter)).toEqual([]);
    const dock = megaDock(firstRuinId, 'dock-1');
    if (!dock) throw new Error('The relocated Annex is missing its first berth');
    expect(dock.position.y).toBeLessThan(-sectorSize);
    expect(clearGeneratedSpace(dock.position, 660)).toBe(true);
    expect(dock.approach.x).toBeCloseTo(dock.position.x - 320);
    expect(dock.approach.y).toBeCloseTo(dock.position.y);
    const rooms = megaChambers(firstRuinId, 'dock-1');
    expect(rooms[0]?.artifact?.name).toBe('Witness plate');
    expect(
      rooms.every(
        (room) =>
          Math.hypot(room.position.x - dock.approach.x, room.position.y - dock.approach.y) < 560,
      ),
    ).toBe(true);
    const bounds = { x: dock.position.x - 70, y: dock.position.y - 120, width: 330, height: 280 };
    const visible = megaStructureParts(bounds);
    expect(visible.some(({ role }) => role === 'dock')).toBe(true);
    expect(visible.some(({ role }) => role === 'wreck')).toBe(true);
    expect(visible).toEqual(megaStructureParts(bounds));

    expect(megaDock(legacyRuinId, 'dock-1')?.position).toEqual({ x: 1870, y: -2230 });
    const legacy = megaStructureParts({ x: 1800, y: -2350, width: 330, height: 280 }, true);
    expect(
      legacy.some(({ role, structureId }) => role === 'dock' && structureId === legacyRuinId),
    ).toBe(true);
  });

  test('a multi-hour station streams a far terminal independently of its center', () => {
    const station = megaStructure('mega:long:2:0');
    expect(station?.kind).toBe('infiniteStation');
    expect(station?.docks).toHaveLength(11);
    const end = station?.docks.at(-1);
    expect(end).toBeDefined();
    if (!station || !end) throw new Error('Missing outer terminus');
    const parts = megaStructureParts({
      x: end.position.x - 300,
      y: end.position.y - 300,
      width: 600,
      height: 600,
    }).filter(({ structureId }) => structureId === station.id);
    expect(parts.length).toBeGreaterThan(2);
    expect(parts.length).toBeLessThan(50);
    expect(parts.map(({ id }) => id)).toContain([station.id, end.id].join(':'));
    expect(
      Math.hypot(end.position.x - station.position.x, end.position.y - station.position.y),
    ).toBeGreaterThan(300000);
    const start = station.docks[0];
    expect(
      start &&
        Math.hypot(end.position.x - start.position.x, end.position.y - start.position.y) /
          96 /
          3600,
    ).toBeGreaterThan(1.9);
  });
});
