import {
  readFileSync,
} from 'node:fs';

import {
  describe,
  expect,
  test,
} from 'vitest';

import {
  default as manifest,
} from '../src/assets/sprites.json';
import {
  createModularHome,
} from '../src/content/home.ts';
import {
  type Facing,
} from '../src/render/crewMotion.ts';
import {
  airlockCells,
  evaCrewFrame,
  evaFacing,
  evaPropCells,
} from '../src/render/eva.ts';
import {
  evaOuterWall,
} from '../src/sim/evaAirlockGeometry.ts';

describe('EVA native art contract', () => {
  test('registers all three real indexed PNG atlases with exact native dimensions', () => {
    for (const [id, size] of [
      ['evaCrew', 128],
      ['evaAirlock', 64],
      ['evaProps', 64],
    ] as const) {
      const entry = manifest.files.find((item) => item.id === id);
      expect(entry).toBeDefined();
      if (!entry) throw new Error('Missing atlas');
      expect(entry.size).toEqual([size, size]);
      const bytes = readFileSync(new URL('../src/assets/' + entry.file, import.meta.url));
      expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
      expect(bytes.readUInt32BE(16)).toBe(size);
      expect(bytes.readUInt32BE(20)).toBe(size);
      expect(bytes[25]).toBe(3);
      expect(bytes.includes('tRNS')).toBe(true);
    }
    expect(Object.values(airlockCells)).toEqual(Array.from({ length: 16 }, (_, index) => index));
    expect(Object.values(evaPropCells)).toEqual(Array.from({ length: 16 }, (_, index) => index));
  });

  test('uses every native character frame with cardinal movement and real work/cargo states', () => {
    const directions: readonly Facing[] = ['east', 'west', 'north', 'south'];
    const frames = new Set<number>();
    for (const direction of directions) {
      frames.add(evaCrewFrame({ direction, moving: false, frame: 0 }, null, false));
      for (const frame of [0, 1, 2, 3])
        frames.add(evaCrewFrame({ direction, moving: true, frame }, null, false));
    }
    for (const direction of ['east', 'west'] as const) {
      frames.add(evaCrewFrame({ direction, moving: true, frame: 0 }, 'ore', false));
      frames.add(evaCrewFrame({ direction, moving: false, frame: 0 }, null, true));
    }
    expect([...frames].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 16 }, (_, index) => index),
    );
    expect(evaCrewFrame({ direction: 'north', moving: true, frame: 1 }, 'coffin', false)).toBe(9);
    expect(evaFacing({ x: 0, y: 0 }, { x: -3, y: 1 }, 'south')).toBe('west');
    expect(evaFacing({ x: 0, y: 0 }, { x: 0, y: -4 }, 'south')).toBe('north');
    expect(evaFacing({ x: 1, y: 1 }, { x: 1, y: 1 }, 'east')).toBe('east');
  });

  test('draws the hatch on the actual south wall, even before restoration', () => {
    const ship = createModularHome();
    const wall = evaOuterWall(ship);
    expect(wall).toEqual({ x: 28, y: 22 });
    expect(ship.walls).toContainEqual(wall);
    expect(
      ship.doors.some((door) =>
        door.tiles.some((point) => point.x === wall?.x && point.y === wall.y)),
    ).toBe(false);
  });
});
