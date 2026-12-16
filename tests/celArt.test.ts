import {
  afterEach,
  expect,
  test,
  vi,
} from 'vitest';

import {
  celAtlasCells,
  celSceneCacheScale,
  paintCelActor,
  paintCelCannon,
  paintCelFixture,
} from '../src/render/celArt.ts';
import type {
  EquipmentArt,
} from '../src/render/crew.ts';
import type {
  Surface,
} from '../src/render/pixels.ts';
import type {
  Fixture,
} from '../src/sim/ship.ts';

afterEach(() => vi.unstubAllGlobals());

test('expanding the ship bounds full-scene illustration cache memory', () => {
  expect(celSceneCacheScale(712, 544)).toBe(3);
  expect(celSceneCacheScale(1600, 900)).toBe(1);
  for (const [w, h] of [
    [712, 544],
    [1200, 800],
    [1800, 1800],
  ] as const)
    expect(w * h * celSceneCacheScale(w, h) ** 2).toBeLessThanOrEqual(4_000_000);
});

function recorder() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    rotate: vi.fn(),
    drawImage: vi.fn(),
  };
}

test('additional furnaces retain their identity and unrelated exhibits keep their original art', () => {
  const c = recorder();
  const image = { width: 280, height: 240 } as HTMLCanvasElement;
  const art: EquipmentArt = { celActive: image, 'celDeck:7': image };
  const furnace: Fixture = {
    id: 'machine:extra-furnace',
    x: 0,
    y: 0,
    width: 3,
    height: 3,
    machine: { name: 'Furnace 2', approach: { x: 0, y: 1 }, installed: true, level: 1, health: 1 },
  };
  expect(paintCelFixture(c as unknown as Surface, furnace, art)).toBe(true);
  expect(c.drawImage.mock.lastCall?.[0]).toBe(image);
  const exhibit: Fixture = {
    ...furnace,
    machine: {
      approach: { x: 0, y: 1 },
      installed: true,
      level: 1,
      health: 1,
      name: 'Ancient exhibit',
      exhibit: { kind: 'relic', name: 'Relic', appearance: 1, rarity: 'rare' },
    },
  };
  c.drawImage.mockClear();
  expect(paintCelFixture(c as unknown as Surface, exhibit, art)).toBe(false);
  expect(c.drawImage).not.toHaveBeenCalled();
});

test('odd-sized generated sheets trim all sixteen cells without reading outside the image', () => {
  const draw = vi.fn();
  vi.stubGlobal('document', {
    createElement: () => {
      const canvas = { width: 0, height: 0, getContext: () => ({ canvas, drawImage: draw }) };
      return canvas;
    },
  });
  const read = vi.fn((x: number, y: number, width: number, height: number) => {
    expect(x + width).toBeLessThanOrEqual(1254);
    expect(y + height).toBeLessThanOrEqual(1254);
    const data = new Uint8ClampedArray(width * height * 4);
    for (let index = 0; index < 16; index++) {
      const cellX = Math.min(940, Math.round(((index % 4) * 1254) / 4));
      const cellY = Math.min(940, Math.round((Math.floor(index / 4) * 1254) / 4));
      data[((cellY + 20) * width + cellX + 10) * 4 + 3] = 255;
      data[((cellY + 40) * width + cellX + 30) * 4 + 3] = 255;
    }
    return { data };
  });
  const image = {
    width: 1254,
    height: 1254,
    getContext: () => ({ getImageData: read }),
  } as unknown as HTMLCanvasElement;
  const cells = celAtlasCells(image, 'test');
  expect(cells).toHaveLength(16);
  expect(new Set(cells.map(([id]) => id)).size).toBe(16);
  expect(cells.every(([, cell]) => cell.width === 21 && cell.height === 21)).toBe(true);
  expect(draw).toHaveBeenCalledTimes(16);
  expect(read).toHaveBeenCalledTimes(1);
});

test('illustrated cannon aiming retains the real projectile origin at every heading', () => {
  const c = recorder();
  const sprite = { width: 300, height: 280 } as HTMLCanvasElement;
  const art: EquipmentArt = { celActive: sprite, 'celDeck:13': sprite };
  for (const [velocity, angle] of [
    [{ x: 0, y: -1 }, -Math.PI / 2],
    [{ x: -1, y: 0 }, Math.PI],
    [{ x: 1, y: 1 }, Math.PI / 4],
  ] as const) {
    expect(paintCelCannon(c as unknown as Surface, art, { x: 123, y: 456 }, 2, velocity)).toBe(
      true,
    );
    expect(c.translate).toHaveBeenLastCalledWith(123, 456);
    expect(c.rotate).toHaveBeenLastCalledWith(angle);
    // Barrel tip is x=0 in muzzle-local coordinates.
    expect(c.drawImage).toHaveBeenLastCalledWith(sprite, -31, -14, 31, 28);
  }
});

test('actor feet remain anchored while direction and animation frames change', () => {
  const c = recorder();
  const sprite = { width: 80, height: 200 } as HTMLCanvasElement;
  const art: EquipmentArt = { celActive: sprite };
  for (let i = 0; i < 16; i++) art[`celCrew:${i}`] = sprite;
  for (const direction of ['north', 'east', 'south', 'west'] as const) {
    for (let frame = 0; frame < 8; frame++) {
      expect(
        paintCelActor(c as unknown as Surface, art, 100, 200, { direction, moving: true, frame }),
      ).toBe(true);
      const args = c.drawImage.mock.lastCall;
      expect(args?.[1] + args?.[3] / 2).toBe(100);
      expect(args?.[2] + args?.[4]).toBe(200);
    }
  }
  expect(
    paintCelActor(c as unknown as Surface, {}, 100, 200, {
      direction: 'south',
      moving: false,
      frame: 0,
    }),
  ).toBe(false);
});
