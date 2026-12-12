import {
  expect,
  it,
} from 'vitest';

import {
  createHome,
  createModularHome,
  createStarterHome,
} from '../src/content/home.ts';
import {
  type EllieGame,
  ellieGames,
} from '../src/sim/elliePlay.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  isWalkable,
  tileKey,
} from '../src/sim/ship.ts';

function until(session: CrewSession, predicate: () => boolean): void {
  for (let step = 0; step < 4800; step++) {
    if (predicate()) return;
    session.tick(0.1);
  }
  expect(predicate(), session.childStatus).toBe(true);
}

it.each([
  ['compact', createStarterHome],
  ['modular', createModularHome],
  ['legacy', createHome],
] as const)('cycles through every free-time game in the %s ship', (_, createShip) => {
  const ship = createShip();
  const session = new CrewSession(ship);
  const seen = new Set<EllieGame>();
  const loopTiles = new Set<string>();
  const total = Object.keys(ellieGames).length;
  session.director.setClock(9 * 60);
  until(session, () => {
    const play = session.ellie.play;
    if (play) {
      seen.add(play.id);
      const tile = session.ellie.travel.position;
      expect(isWalkable(ship, tile)).toBe(true);
      if (play.id === 'run-circle') loopTiles.add(tileKey(tile));
    }
    return seen.size === total;
  });
  expect(loopTiles.size).toBe(4);
});

it('resumes a saved mid-lap game and accepts a checkpoint before free-time plays existed', () => {
  const session = new CrewSession(createStarterHome());
  const before = session.snapshot();
  expect(before.ellie.play).toBeUndefined();
  const reloaded = new CrewSession(createStarterHome());
  reloaded.restore(before);
  expect(reloaded.snapshot()).toEqual(before);

  session.director.setClock(9 * 60);
  expect(session.ellie.startPlay('fly')).toBe(true);
  until(
    session,
    () => (session.ellie.play?.elapsed ?? 0) > 1 && session.ellie.travel.reservedTiles.length === 2,
  );
  const saved = session.snapshot();
  expect(saved.ellie.play?.id).toBe('fly');
  expect(saved.ellie.travel.stepEnd).not.toBeNull();
  reloaded.restore(saved);
  expect(reloaded.snapshot()).toEqual(saved);
  session.tick(0.5);
  reloaded.tick(0.5);
  expect(reloaded.ellie.snapshot()).toEqual(session.ellie.snapshot());
});

it('interrupts bunk play for a meal, play with Dad and bedtime', () => {
  const session = new CrewSession(createStarterHome(), undefined, 1, true);
  session.director.setClock(10 * 60);
  expect(session.ellie.startPlay('jump-bunk')).toBe(true);
  until(session, () => session.ellie.play?.id === 'jump-bunk');
  session.director.setClock(7 * 60);
  expect(session.ellie.play).toBeUndefined();
  expect(session.snapshot().food?.meals?.order).toBeTruthy();
  until(session, () => session.foodReadout.meal?.consumed.ellie === 1);

  session.director.setClock(10 * 60);
  expect(session.ellie.startPlay('sing')).toBe(true);
  until(session, () => session.ellie.play?.id === 'sing');
  session.director.setClock(12 * 60 + 30);
  expect(session.ellie.play).toBeUndefined();
  expect(session.ellie.goal).toBe('ellie');

  session.director.setClock(10 * 60);
  expect(session.ellie.startPlay('dance')).toBe(true);
  until(session, () => session.ellie.play?.id === 'dance');
  session.director.setClock(0);
  expect(session.ellie.play).toBeUndefined();
  expect(session.ellie.goal).toBe('bunk');
  until(session, () => session.director.childSleeping);
});
