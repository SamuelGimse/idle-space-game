import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  createModularHome,
} from '../src/content/home.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

function experimental(): CrewSession {
  return new CrewSession(createModularHome(), undefined, 1, true);
}

function until(session: CrewSession, predicate: () => boolean): void {
  for (let step = 0; step < 5400; step++) {
    if (predicate()) return;
    session.tick(1 / 30);
  }
  expect(predicate()).toBe(true);
}

describe('42e experimental domestic meals', () => {
  it('reserves a physical portion for Ellie first, survives reload and consumes only once', () => {
    let session = experimental();
    const initial = session.snapshot();
    if (!initial.food) throw new Error('Missing food');
    initial.food.cultured = 1;
    initial.food.enabled = false;
    session.restore(initial);
    until(session, () => session.foodReadout.meal?.heldCultured === 1);
    expect(session.foodReadout.cultured).toBe(0);
    expect(session.foodReadout.meal?.consumed.ellie).toBe(0);
    const checkpoint = session.snapshot();
    session = experimental();
    session.restore(checkpoint);
    expect(session.snapshot()).toEqual(checkpoint);
    until(session, () => session.foodReadout.meal?.consumed.ellie === 1);
    expect(session.foodReadout.meal?.consumed.callum).toBe(0);
    expect(session.foodReadout.meal?.ellieBonus).toBe(1.05);
    session.tick(10);
    expect(session.foodReadout.meal?.consumed.ellie).toBe(1);
    expect(session.foodReadout.meal?.heldCultured).toBe(0);
  });

  it('keeps stable saves separate and defaults old food snapshots', () => {
    const stable = new CrewSession(createModularHome());
    const session = experimental();
    expect(stable.foodReadout.meal).toBeNull();
    session.restore(stable.snapshot());
    expect(session.foodReadout.meal?.consumed).toEqual({ ellie: 0, callum: 0 });
    const before = stable.snapshot();
    expect(() => stable.restore(session.snapshot())).toThrow('Experimental meal save');
    expect(stable.snapshot()).toEqual(before);
  });
});
