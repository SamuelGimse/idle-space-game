import {
  Group,
  Mesh,
  MeshBasicMaterial,
} from 'three';
import {
  expect,
  it,
} from 'vitest';

import {
  displayRatios,
  frameClock,
} from '../src/v2/renderBudget.ts';
import {
  renderLifetime,
} from '../src/v2/renderLifetime.ts';

it.each([60, 90, 120, 144])('paces a %i Hz display without cumulative drift', (hz) => {
  const clock = frameClock();
  const frames = [];
  for (let n = 0; n < hz * 10; n++) {
    const t = (n * 1000) / hz;
    if (clock.ready(t, 30)) frames.push(t);
  }
  expect(frames).toHaveLength(300);
  for (const [index, t] of frames.entries())
    expect(Math.abs(t - (index * 1000) / 30)).toBeLessThan(1000 / hz);
});

it('skips missed frames, refreshes a still view on demand and resumes immediately', () => {
  const clock = frameClock();
  expect(clock.ready(0, 30)).toBe(true);
  expect(clock.ready(1000, 30)).toBe(true);
  expect(clock.ready(1008, 30)).toBe(false);
  expect(clock.ready(1016, 0)).toBe(true);
  expect(clock.ready(9000, 0)).toBe(false);
  clock.reset();
  expect(clock.ready(9010, 0)).toBe(true);
  expect(clock.ready(9020, 0)).toBe(false);
  expect(clock.ready(9030, 30)).toBe(true);
  expect(clock.ready(9040, Infinity)).toBe(true);
  expect(clock.ready(9048, Infinity)).toBe(true);
});

it('limits the mobile drawing buffers independently while preserving normal desktop ratios', () => {
  expect(displayRatios(false, 1920, 1080, 3)).toEqual({ world: 2, hud: 2 });
  expect(displayRatios(true, 640, 360, 3)).toEqual({ world: 1.25, hud: 1.5 });
  expect(displayRatios(true, 360, 640, 1)).toEqual({ world: 1, hud: 1 });
  const { world, hud } = displayRatios(true, 1600, 1000, 2);
  expect(world ** 2 * 1_600_000).toBeCloseTo(1_200_000);
  expect(hud ** 2 * 1_600_000).toBeCloseTo(2_000_000);
});

it('releases shared materials even after removing a model, before retiring the context', () => {
  const calls: string[] = [];
  const lifetime = renderLifetime();
  const first = new MeshBasicMaterial(),
    second = new MeshBasicMaterial();
  first.addEventListener('dispose', () => calls.push('first'));
  second.addEventListener('dispose', () => calls.push('second'));
  const scene = new Group();
  const old = new Mesh(undefined, [first, second]);
  scene.add(old);
  lifetime.rememberTree(scene);
  scene.remove(old);
  scene.add(new Mesh(undefined, second));
  lifetime.rememberTree(scene);
  expect(calls).toEqual([]);
  lifetime.finish({
    dispose: () => calls.push('renderer'),
    forceContextLoss: () => calls.push('context'),
  });
  expect(calls).toEqual(['first', 'second', 'renderer', 'context']);
});
