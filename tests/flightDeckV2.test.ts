import {
  Raycaster,
  Vector3,
} from 'three';
import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  newGame,
  order,
  tick,
} from '../src/v2/game.ts';
import {
  buildShip,
  engineMounts,
  release,
} from '../src/v2/models.ts';

describe('V2 deck and engine layout', () => {
  it('has a single floor height with no competing deck faces under the bridge or bays', () => {
    const ship = buildShip(newGame());
    ship.updateMatrixWorld(true);
    const ray = new Raycaster(new Vector3(), new Vector3(0, 0, -1), 0, 0.5);
    for (const x of [-103.8, -63.6, -30.3, 19.7, 42.7, 87.1, 99.4, 119.4, 141.5, 165.1]) {
      for (const y of [-36.1, 4.3, 39.8]) {
        ray.ray.origin.set(x, y, 1.25);
        const hits = ray.intersectObject(ship, true);
        expect(hits.map((h) => h.object.name)).toEqual(['Deck floor']);
      }
    }
    release(ship);
  });
  it('shows one central engine until the first upgrade is installed', () => {
    const g = newGame();
    expect(engineMounts(g.level.engine)).toEqual([0]);
    g.credits = 100;
    expect(order(g, 'engine', 0)).toBe(true);
    for (let i = 0; i < 360; i++) {
      expect(engineMounts(g.level.engine)).toEqual([0]);
      tick(g, { turn: 0, throttle: 0, brake: false }, 1 / 30);
    }
    tick(g, { turn: 0, throttle: 0, brake: false }, 1 / 30);
    expect(engineMounts(g.level.engine)).toEqual([-39, 39]);
  });
});

import {
  Box3,
} from 'three';

import {
  designs,
} from '../src/v2/designs.ts';
import {
  bayPoint,
} from '../src/v2/models.ts';
import {
  podPhase,
  podPort,
} from '../src/v2/pod.ts';

it('builds ten separate hulls around a dedicated internal launch room', () => {
  const g = newGame();
  const boxes = new Set<string>();
  for (const [i, d] of designs.entries()) {
    g.design = i;
    const ship = buildShip(g);
    expect(ship.getObjectByName('Outer skin')?.visible, d.name).toBe(true);
    const box = new Box3().setFromObject(ship, true);
    expect(box.containsPoint(new Vector3(podPort.x, podPort.y, 14))).toBe(true);
    boxes.add(JSON.stringify(box));
    release(ship);
  }
  expect(boxes.size).toBe(10);
  for (const i of [0, 1, 2])
    expect(Math.hypot(podPort.x - bayPoint(i).x, podPort.y - bayPoint(i).y)).toBeGreaterThan(70);
});
it('opens before ignition, closes while away, and reopens on approach', () => {
  expect(podPhase(0, 0)).toEqual({ open: 0, travel: 0, thrust: 0 });
  expect(podPhase(11.75, 12).open).toBeGreaterThan(0);
  expect(podPhase(11.75, 12).travel).toBe(0);
  expect(podPhase(11, 12)).toEqual(podPhase(1, 12));
  expect(podPhase(11, 12).thrust).toBe(1);
  expect(podPhase(6, 12).open).toBe(0);
});
