import {
  expect,
  test,
} from 'vitest';

import {
  EvaMotionView,
} from '../src/render/evaMotion.ts';

test('interpolates positions and retains the same moving pose across repeated simulation samples', () => {
  const view = new EvaMotionView();
  const first = { position: { x: 40, y: 20 }, time: 1, working: false };
  view.frame(1000, 1 / 60, first, true);
  const second = { position: { x: 41, y: 20 }, time: 1 + 1 / 30, working: false };
  const start = view.frame(1033, 1 / 60, second, true);
  const halfway = view.frame(1049, 1 / 60, second, true);
  expect(start.position.x).toBe(40);
  expect(halfway.position.x).toBeGreaterThan(40);
  expect(halfway.position.x).toBeLessThan(41);
  expect(halfway.pose).toEqual(start.pose);
  expect(halfway.pose.moving).toBe(true);
  expect(halfway.bank).toBeGreaterThan(start.bank);
  const stopped = view.frame(
    1066,
    1 / 60,
    { ...second, time: 1 + 2 / 30, working: true, workFacing: 'west' },
    false,
  );
  expect(stopped.pose.direction).toBe('west');
  expect(stopped.pose.moving).toBe(false);
});
