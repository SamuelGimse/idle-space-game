import {
  Frustum,
  Matrix4,
  PerspectiveCamera,
  Scene,
} from 'three';
import {
  expect,
  it,
} from 'vitest';

import {
  bossName,
  chooseFaction,
  type Faction,
  factions,
  followRoute,
  roles,
  roster,
} from '../src/v2/factions.ts';
import {
  restore,
  survivalGame,
  tick,
} from '../src/v2/game.ts';
import {
  distance,
} from '../src/v2/space.ts';
import {
  type Enemy,
  newRun,
} from '../src/v2/survival.ts';
import {
  enemyView,
} from '../src/v2/survivalView.ts';

const stop = { turn: 0, throttle: 0, brake: true };
function encounter(faction: Faction) {
  const g = survivalGame();
  const r = g.survival;
  if (!r) throw Error('Missing run');
  r.seed = 82;
  expect(chooseFaction(r, faction)).toBe(true);
  r.time = 630;
  r.nextBoss = 660;
  r.reload = 100;
  for (let i = 0; i < 2; i++) {
    r.spawn = 0;
    tick(g, stop, 1 / 30);
  }
  return { g, r };
}

it.each(factions)(
  'locks %s for a whole run, including both bosses and reinforcements',
  (faction) => {
    const { g, r } = encounter(faction);
    expect(r.enemies).toHaveLength(20);
    expect(new Set(r.enemies.map((e) => e.kind))).toEqual(new Set(roles));
    expect(r.enemies.filter((e) => e.kind === 'wander')).toHaveLength(2);
    expect(r.enemies.filter((e) => e.kind === 'pattern')).toHaveLength(2);
    for (const other of factions) expect(chooseFaction(r, other)).toBe(false);
    r.spawn = 100;
    r.time = 659.99;
    tick(g, stop, 1 / 30);
    r.time = 719.99;
    tick(g, stop, 1 / 30);
    const brood = r.enemies.find((e) => e.kind === 'brood');
    if (!brood) throw Error('Expected summoner');
    Object.assign(brood, { x: 350, y: 0, cool: 0 });
    tick(g, stop, 1 / 30);
    expect(r.enemies).toHaveLength(28);
    const saved = restore(JSON.stringify(g)).survival;
    expect(saved?.faction).toBe(faction);
    expect(saved?.enemies).toEqual(r.enemies);
    expect(bossName(faction, 'warden')).toBe(roster[faction][6]);
    expect(bossName(faction, 'brood')).toBe(roster[faction][7]);
    const next = newRun(saved);
    expect(next.enemies).toHaveLength(0);
    expect(chooseFaction(next, faction === 'Vael' ? 'Kaar' : 'Vael')).toBe(true);
  },
);

it('draws only the active six designs and their boss parts even when the scene is reused', () => {
  const scene = new Scene();
  const view = enemyView(scene);
  const camera = new PerspectiveCamera(65, 1, 3, 5000);
  camera.position.z = 1800;
  camera.updateMatrixWorld();
  const frustum = new Frustum().setFromProjectionMatrix(
    new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  );
  for (const faction of factions) {
    const { g, r } = encounter(faction);
    for (const kind of ['warden', 'brood'] as const) {
      const first = r.enemies[0];
      if (!first) throw Error('Expected pack');
      r.enemies.push({ ...first, kind, id: ++r.serial });
    }
    view.update(r, g.position, g.bays, frustum);
    expect(new Set(scene.children.map((m) => m.name))).toEqual(
      new Set(roster[faction].slice(0, 6)),
    );
  }
  view.dispose();
  expect(scene.children).toHaveLength(0);
});

it('maps old and invalid saves to one faction without resetting progress', () => {
  const { g, r } = encounter('Vael');
  for (const faction of [undefined, 'mixed']) {
    const raw = JSON.stringify({ ...g, survival: { ...r, arrivals: undefined, faction } });
    const saved = restore(raw).survival;
    expect(saved?.faction).toBe('Orra');
    expect(saved?.arrivals).toBe(r.serial);
    expect(saved?.time).toBe(r.time);
    expect(saved?.enemies).toEqual(r.enemies);
    if (saved) expect(chooseFaction(saved, 'Kaar')).toBe(false);
  }
});

it.each(factions)('preserves the %s patrol and random flight across a save', (faction) => {
  const { g, r } = encounter(faction);
  const patrol = r.enemies.find((e) => e.kind === 'pattern');
  const wander = r.enemies.find((e) => e.kind === 'wander');
  if (!patrol || !wander) throw Error('Missing patrol or wanderer');
  Object.assign(patrol, { x: 320, y: 70 });
  Object.assign(wander, { x: -330, y: 0, cool: 0 });
  r.enemies = [patrol, wander];
  r.spawn = 100;
  const heading = wander.heading;
  tick(g, stop, 1 / 30);
  expect(wander.turn).not.toBe(heading);
  expect(patrol.route).toBeDefined();
  const saved = restore(JSON.stringify(g));
  for (let i = 0; i < 160; i++) {
    tick(g, stop, 1 / 30);
    tick(saved, stop, 1 / 30);
  }
  expect(saved.survival?.enemies).toEqual(r.enemies);
});

it.each(factions)('keeps %s pattern travel continuous over a complete cycle', (faction) => {
  const { g, r } = encounter(faction);
  const e: Enemy = {
    kind: 'pattern',
    x: 0,
    y: 0,
    id: 2,
    radius: 18,
    hp: 8,
    max: 8,
    heading: 0,
    cool: 0,
    flash: 0,
    route: { x: 0, y: 0, angle: 0, phase: 0, radius: 145 },
  };
  if (faction === 'Kaar') e.x = 145;
  const start = { x: e.x, y: e.y };
  const step = (Math.PI * 2 * 145) / 240;
  for (let i = 0; i < 240; i++) {
    const travel = followRoute(g, r, e, step);
    expect(travel).toBeLessThanOrEqual(step * 1.6);
    e.x += travel * Math.cos(e.heading);
    e.y += travel * Math.sin(e.heading);
    if (faction === 'Kaar') expect(Math.hypot(e.x, e.y)).toBeCloseTo(145);
    if (faction === 'Orra' && i === 119) expect(distance(e, start)).toBeCloseTo(0);
  }
  if (faction === 'Vael') expect(e.x).toBeGreaterThan(900);
  else expect(distance(e, start)).toBeCloseTo(0);
});
