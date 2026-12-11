import {
  expect,
  test,
} from 'vitest';

import {
  default as ellie,
} from '../src/assets/v2/ellie.json';
import {
  createHome,
} from '../src/content/home.ts';
import {
  isWalkable,
} from '../src/sim/ship.ts';
test('Callum is always the protagonist and Ellie has her own space', () => {
  const home = createHome();
  expect(home.astronaut.name).toBe('Callum');
  expect(home.daughter.name).toBe('Ellie');
  expect(isWalkable(home, home.astronaut.position)).toBe(true);
  expect(isWalkable(home, home.daughter.position)).toBe(true);
});

test('Ellie wears the star sweater with a 13px silhouette inside her shared 24 by 32 frame', () => {
  expect(ellie.id).toBe('ellie01');
  expect(ellie.anchor).toEqual([12, 32]);
  expect(ellie.rows).toHaveLength(32);
  expect(ellie.rows.every((row) => row.length === 24)).toBe(true);
  expect(ellie.rows.filter((row) => /[^.]/.test(row))).toHaveLength(13);
  expect(ellie.rows.findIndex((row) => /[^.]/.test(row))).toBe(19);
});
