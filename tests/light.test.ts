import {
  createHash,
} from 'node:crypto';

import {
  expect,
  test,
} from 'vitest';

import {
  buildLighting,
  buildRegionLighting,
  type Light,
  lightingRegions,
} from '../src/render/light.ts';
import {
  type Rectangle,
} from '../src/sim/ship.ts';

const width = 13;
const height = 9;
const lamp: Light = { x: 2, y: 4, radius: 20, rgb: [1.6, 0.85, 0.25] };
const panels = [
  { x: 6, y: 0, width: 1, height: 3 },
  { x: 6, y: 6, width: 1, height: 3 },
];
const hatch = { x: 6, y: 3, width: 1, height: 3 };

test('batched readbacks cover occupied cells once and preserve sparse gaps and viewport edges', () => {
  const regions = lightingRegions({ x: 3, y: 5, width: 550, height: 90 }, [
    { x: 0, y: 0, width: 320, height: 64 },
    { x: 512, y: 64, width: 64, height: 64 },
  ]);
  expect(regions).toEqual([
    { x: 3, y: 5, width: 253, height: 59 },
    { x: 256, y: 5, width: 64, height: 59 },
    { x: 512, y: 64, width: 41, height: 31 },
  ]);
});

test('lighting preserves baseline pixels for shadows, drift, pulses, alpha and torch changes', () => {
  const hash = createHash('sha256');
  for (const drift of [false, true]) {
    const apply = buildLighting(
      96,
      80,
      [
        {
          x: 23,
          y: 30,
          radius: 70,
          rgb: [1.6, 0.85, 0.25],
          pulse: true,
          ...(drift ? { driftPhase: 0.6 } : {}),
        },
        { x: 80, y: 40, radius: 60, rgb: [0.4, 0.6, 1.2] },
      ],
      [{ x: 50, y: 0, width: 3, height: 45 }],
    );
    const samples = [
      { time: 0, torch: { x: 24, y: 31 }, reduced: false },
      { time: 2.5, torch: { x: 85, y: 70 }, reduced: false },
      { time: 4, torch: undefined, reduced: false },
      { time: 5, torch: { x: 12, y: 13 }, reduced: true },
    ];
    for (const { time, torch, reduced } of samples) {
      const pixels = Uint8ClampedArray.from({ length: 96 * 80 * 4 }, (_, i) =>
        i % 11 === 0 ? 0 : (i * 17) % 256);
      apply(pixels, time, 0.25, torch, undefined, reduced);
      hash.update(pixels);
    }
  }
  expect(hash.digest('hex')).toBe(
    '16151a73d663c77059e8b9103cc074eac71c82f72cf34df6f520d322251422f7',
  );
});

test('sparse regional lighting matches the full field across walls, pulses and a moving torch', () => {
  const size = { width: 180, height: 100 };
  const sources: Light[] = [{ ...lamp, x: 62, y: 50, radius: 90, pulse: true, driftPhase: 0.6 }];
  const blocks = [{ x: 72, y: 10, width: 3, height: 70 }];
  const full = buildLighting(size.width, size.height, sources, blocks);
  const regional = buildRegionLighting(size.width, size.height, sources, blocks);
  const view = { x: 3, y: 4, width: 170, height: 89 };
  const regions = lightingRegions(view, [view, { x: 50, y: 40, width: 80, height: 20 }]);
  expect(regions.reduce((sum, region) => sum + region.width * region.height, 0)).toBe(
    view.width * view.height,
  );
  for (const torch of [
    { x: 62, y: 50 },
    { x: 130, y: 20 },
  ]) {
    const expected = new Uint8ClampedArray(view.width * view.height * 4).fill(100);
    full(expected, 2.5, 0.25, torch, view);
    for (const region of regions) {
      const actual = new Uint8ClampedArray(region.width * region.height * 4).fill(100);
      regional(actual, 2.5, 0.25, torch, region);
      for (let y = 0; y < region.height; y++) {
        const offset = 4 * ((region.y - view.y + y) * view.width + region.x - view.x);
        expect(actual.slice(y * region.width * 4, (y + 1) * region.width * 4)).toEqual(
          expected.slice(offset, offset + region.width * 4),
        );
      }
    }
  }
});

function sample(sources: readonly Light[], blockers: readonly Rectangle[] = [], ambient = 0.25) {
  const apply = buildLighting(width, height, sources, blockers);
  return (x: number, y: number, time = 0) => {
    const pixels = new Uint8ClampedArray(width * height * 4).fill(100);
    apply(pixels, time, ambient);
    const offset = 4 * (y * width + x);
    return Array.from(pixels.subarray(offset, offset + 4));
  };
}

test('closing the door cuts direct light to the cabin without changing ambient light', () => {
  const ambient = sample([]);
  const open = sample([lamp], panels);
  const closed = sample([lamp], [...panels, hatch]);
  expect(open(10, 4)).toEqual(sample([lamp])(10, 4));
  expect(open(10, 4)).not.toEqual(ambient(10, 4));
  expect(closed(10, 4)).toEqual(ambient(10, 4));
  expect(open(8, 0)).toEqual(ambient(8, 0));
  expect(closed(2, 4)).toEqual(open(2, 4));
});

test('a lamp can illuminate its own casing and a blocker, but not the floor behind it', () => {
  const casing = { x: 1, y: 3, width: 3, height: 3 };
  const lit = sample([lamp], [casing, hatch]);
  const clear = sample([lamp]);
  for (const x of [2, 3, 4, 5, 6]) {
    expect(lit(x, 4)).toEqual(clear(x, 4));
  }
  expect(lit(7, 4)).toEqual(sample([])(7, 4));
});

test('an off lamp has no residual glow and the blue ambient tint preserves alpha', () => {
  const inactive = sample([{ ...lamp, radius: 0 }]);
  expect(inactive(2, 4)).toEqual([23, 26, 34, 100]);
  expect(sample([], [], 0)(2, 4)).toEqual([0, 0, 0, 100]);
  expect(sample([{ ...lamp, radius: 3 }])(5, 4)).toEqual(inactive(5, 4));
});

test('only the furnace contribution varies in time, even with overlapping steady lights', () => {
  const furnace: Light = { ...lamp, pulse: true, radius: 4, rgb: [0.8, 0, 0] };
  const steady = sample([lamp]);
  const combined = sample([lamp, furnace]);
  expect(steady(3, 4, 0)).toEqual(steady(3, 4, 0.2));
  expect(combined(3, 4, 0)).not.toEqual(combined(3, 4, 0.2));
  expect(combined(3, 4, 0.2).slice(1)).toEqual(steady(3, 4).slice(1));
  expect(combined(10, 4, 0.2)).toEqual(steady(10, 4));
});

test('a horizontal wall blocks vertical rays and the light does not wrap at deck edges', () => {
  const source = { ...lamp, x: 0, y: 0, radius: 8 };
  const wall = { x: 0, y: 3, width: 5, height: 2 };
  const lit = sample([source], [wall]);
  expect(lit(0, 2)).not.toEqual(sample([])(0, 2));
  expect(lit(0, 5)).toEqual(sample([])(0, 5));
  expect(lit(12, 1)).toEqual(sample([])(12, 1));
});

test('light falls off at the face of a thick wall and never lights the back', () => {
  const wall = { x: 5, y: 0, width: 7, height: 9 };
  const lit = sample([lamp], [wall], 0.15);
  const ambient = sample([], [], 0.15);
  expect(lit(5, 4)[0]).toBeGreaterThan(lit(7, 4)[0] ?? 0);
  expect(lit(7, 4)[0]).toBeGreaterThan(ambient(7, 4)[0] ?? 0);
  expect(lit(11, 4)).toEqual(ambient(11, 4));
  expect(lit(12, 4)).toEqual(ambient(12, 4));
});
