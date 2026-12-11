import {
  expect,
  test,
} from 'vitest';

import {
  position,
  tile,
} from '../src/render/deck.ts';
import {
  bedAreas,
  pickArea,
} from '../src/render/selection.ts';
import {
  type Fixture,
} from '../src/sim/ship.ts';

const bed: Fixture = { id: 'bed', x: 1, y: 0, width: 2, height: 3 };
const areas = bedAreas(bed, { x: 114, y: 34 });
const viewport = { width: 656, height: 288 };
const fullSize = { left: 0, top: 0, ...viewport };

test('bed selection and reading lamp are separate commands', () => {
  expect(pickArea(areas, { x: 114, y: 34 }, fullSize, viewport)?.action).toBe('bed');
  const hit = pickArea(areas, { x: 127, y: 48 }, fullSize, viewport);
  expect(hit?.action).toBe('select');
  if (hit?.action === 'select') {
    expect(hit.fixture).toBe(bed);
  }
});

test('pointer coordinates follow the displayed canvas at fractional scales', () => {
  for (const scale of [0.64, 1, 2.35, 4]) {
    const display = {
      left: 7.25,
      top: 106.75,
      width: viewport.width * scale,
      height: viewport.height * scale,
    };
    const point = { x: display.left + 127 * scale, y: display.top + 48 * scale };
    expect(pickArea(areas, point, display, viewport)?.action).toBe('select');
  }
});

test('a moved bed uses its own footprint without stealing adjacent clicks', () => {
  const other = { ...bed, x: 5, y: 4 };
  const { x, y } = position(other);
  const moved = bedAreas(other, { x: x + 10, y: y + 18 });
  const select = (u: number, v: number) => pickArea(moved, { x: u, y: v }, fullSize, viewport);
  expect(select(127, 48)).toBeUndefined();
  expect(select(x + 14, y + 18)?.action).toBe('bed');
  expect(select(x + 20, y + 18)).toMatchObject({ action: 'select', fixture: other });
  expect(select(x + other.width * tile, y)).toBeUndefined();
  expect(select(x, y + other.height * tile)).toBeUndefined();
  expect(select(x - 0.1, y)).toBeUndefined();
  expect(select(x, y - 0.1)).toBeUndefined();
});
