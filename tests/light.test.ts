import {
  expect,
  test,
} from 'vitest';

import {
  buildLighting,
  type Light,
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
