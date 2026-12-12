import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  createModularHome,
  stationFor,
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
  expect(
    predicate(),
    JSON.stringify({
      time: session.director.clock,
      meal: session.snapshot().food?.meals,
      callum: session.snapshot().callum,
      ellie: session.snapshot().ellie,
    }),
  ).toBe(true);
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

function withFood(tomatoes: number, cultured: number, enabled = false): CrewSession {
  const session = experimental();
  const saved = session.snapshot();
  if (!saved.food) throw new Error('Missing food');
  Object.assign(saved.food, { tomatoes, cultured, enabled });
  session.restore(saved);
  return session;
}

function meal(session: CrewSession) {
  return session.snapshot().food?.meals;
}

function reload(session: CrewSession): CrewSession {
  const saved = session.snapshot();
  const restored = experimental();
  restored.restore(saved);
  expect(restored.snapshot()).toEqual(saved);
  return restored;
}

describe('42e real actor acceptance', () => {
  it('uses tomato first and reloads collection, carry and actual eating phases', () => {
    let session = withFood(1, 1);
    until(session, () => meal(session)?.order?.target === 'foodFridge');
    session = reload(session);
    until(session, () => meal(session)?.order?.target === 'foodCultivator');
    expect(meal(session)?.order?.plates).toEqual([{ recipient: 'ellie', source: 'tomato' }]);
    expect(session.foodReadout.meal?.consumed).toEqual({ ellie: 0, callum: 0 });
    session = reload(session);
    until(session, () => meal(session)?.order?.target === 'diningChair');
    expect(meal(session)?.order?.plates).toEqual([
      { recipient: 'ellie', source: 'tomato' },
      { recipient: 'callum', source: 'cultured' },
    ]);
    session = reload(session);
    until(session, () => (meal(session)?.order?.progress ?? 0) >= 2);
    const chair = stationFor('diningChair', session.travel.ship);
    const stool = stationFor('childStool', session.ellie.travel.ship);
    expect(chair?.tiles).toContainEqual(session.travel.position);
    expect(stool?.tiles).toContainEqual(session.ellie.travel.position);
    expect(session.travel.position).not.toEqual(session.ellie.travel.position);
    expect(session.foodReadout.meal?.ellieBonus).toBe(1);
    session = reload(session);
    until(session, () => meal(session)?.consumed.callum === 1);
    expect(meal(session)?.consumed).toEqual({ ellie: 1, callum: 1 });
    expect(session.foodReadout.meal?.ellieBonusPercent).toBe(10);
    expect(session.foodReadout.meal?.callumBonusPercent).toBe(5);
    expect(session.foodReadout.tomatoes).toBe(0);
    expect(session.foodReadout.cultured).toBe(0);
    expect(meal(session)?.order).toBeNull();
    session.director.setClock(420);
    for (let step = 0; step < 300; step++) session.tick(1 / 30);
    expect(meal(session)?.consumed).toEqual({ ellie: 1, callum: 1 });
  });

  it('keeps return capacity while holding a full tray and refunds on family interruption', () => {
    let session = withFood(0, 4, true);
    until(session, () => session.foodReadout.meal?.heldCultured === 2);
    expect(session.foodReadout.cultured).toBe(2);
    expect(session.foodReadout.state).toBe('Tray full');
    expect(session.foodReadout.demand).toBe(0);
    session = reload(session);
    session.director.setClock(750);
    expect(meal(session)?.order).toBeNull();
    expect(session.foodReadout.cultured).toBe(4);
    expect(meal(session)?.consumed).toEqual({ ellie: 0, callum: 0 });
    expect(session.director.phase).toBe('play-break');
    expect(reload(session).foodReadout.cultured).toBe(4);
  });

  it('blocked galley prevents a meal until a real route opens', () => {
    const session = withFood(1, 1);
    const door = session.travel.ship.doors.find((entry) => entry.roomIds.includes('kitchen'));
    if (!door) throw new Error('Missing galley door');
    expect(session.toggleDoor(door)).toBe(true);
    for (let step = 0; step < 180; step++) session.tick(1 / 30);
    expect(meal(session)?.order).toBeNull();
    expect(session.foodReadout.tomatoes).toBe(1);
    expect(session.foodReadout.cultured).toBe(1);
    expect(session.toggleDoor(door)).toBe(true);
    until(session, () => meal(session)?.consumed.ellie === 1);
    expect(meal(session)?.consumed.callum).toBe(1);
  });

  it('preserves the suspended manual order and does not interrupt manual flight', () => {
    let session = withFood(0, 0);
    expect(session.director.enqueue('coffee')).toBe(true);
    until(session, () => session.director.activeOrder !== null && session.director.progress > 0.1);
    const saved = session.snapshot();
    const active = saved.director.activeJob?.order;
    if (!saved.food || !active) throw new Error('Missing active order');
    // Labelled stock-boundary fixture: introduce a single available portion.
    saved.food.cultured = 1;
    session.restore(saved);
    until(session, () => session.foodReadout.meal?.heldCultured === 1);
    expect(session.director.queue).toContainEqual(active);
    session = reload(session);
    session.toggleManualFlight();
    session.tick(1 / 30);
    expect(meal(session)?.order).toBeNull();
    expect(session.foodReadout.cultured).toBe(1);
    for (let step = 0; step < 120; step++) session.tick(1 / 30);
    expect(meal(session)?.order).toBeNull();
    expect(session.director.queue).toContainEqual(active);
    session.toggleManualFlight();
    until(session, () => meal(session)?.consumed.ellie === 1);
    until(session, () => session.director.finished === 1);
    expect(meal(session)?.consumed.callum).toBe(0);
  });

  it('replaces bonuses on a later meal, then expires them by elapsed simulation time', () => {
    let session = withFood(2, 2);
    until(session, () => meal(session)?.consumed.callum === 1);
    expect(session.foodReadout.meal?.callumBonus).toBe(1.1);
    session.director.setClock(660);
    until(session, () => meal(session)?.consumed.callum === 2);
    expect(session.foodReadout.meal?.callumBonus).toBe(1.05);
    expect(session.foodReadout.meal?.ellieBonus).toBe(1.05);
    session = reload(session);
    session.director.setClock(0);
    const untilMinute = meal(session)?.bonuses.callum?.until ?? 0;
    until(session, () => session.director.elapsedMinutes >= untilMinute);
    expect(session.foodReadout.meal?.callumBonusPercent).toBe(0);
    expect(session.foodReadout.meal?.ellieBonusPercent).toBe(0);
    expect(meal(session)?.consumed).toEqual({ ellie: 2, callum: 2 });
  });

  it('rejects mismatched meal destinations and fabricated bonus history atomically', () => {
    const session = withFood(0, 1);
    until(session, () => session.foodReadout.meal?.heldCultured === 1);
    const original = session.snapshot();
    const wrongTarget = structuredClone(original);
    if (!wrongTarget.callum.order) throw new Error('Missing meal route');
    Object.assign(wrongTarget.callum.order, { id: 'coffee' });
    expect(() => session.restore(wrongTarget)).toThrow('Invalid saved meal actor destination');
    const forged = structuredClone(original);
    if (!forged.food?.meals) throw new Error('Missing meal save');
    forged.food.meals.bonuses.callum = { source: 'tomato', until: 10000 };
    expect(() => session.restore(forged)).toThrow('Invalid saved meal history');
    expect(session.snapshot()).toEqual(original);
  });
});
