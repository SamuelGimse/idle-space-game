import {
  ok,
} from 'node:assert/strict';

import {
  expect,
  test,
} from 'vitest';

import {
  createModularHome,
} from '../src/content/home.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  planFlight,
} from '../src/sim/exploration.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  cometContainsSeeds,
  generateSector,
} from '../src/sim/universe.ts';

const nearComet = 'sector:0:0:comet';

function ready(): CrewSession {
  return new CrewSession(createModularHome(false), undefined, 0);
}

test('radar discovers the moving ice comet and autopilot brings it into search range', () => {
  const session = ready();
  expect(session.targetReadout(nearComet)).toBeUndefined();
  expect(session.systems.universe.upgradeRadar(session.systems.position)).toBe(true);
  expect(session.targetReadout(nearComet)?.cometSearch?.requirement).toBe('Approach the comet.');
  expect(session.searchComet(nearComet)).toBeNull();
  session.setCourse(nearComet);
  expect(session.systems.autoTarget).toBe(nearComet);
  for (let step = 0; step < 240 / simulationStep && session.systems.autoTarget; step++)
    session.tick(simulationStep);
  expect(session.systems.autoTarget).toBeNull();
  expect(session.systems.withinRange(nearComet)).toBe(true);
  expect(session.systems.stopped).toBe(true);
  expect(session.targetReadout(nearComet)?.cometSearch).toEqual({
    result: null,
    requirement: null,
  });
  expect(session.mineTarget(nearComet)).toBe(false);
  const withoutCoffin = new CrewSession(createModularHome(), undefined, 0);
  withoutCoffin.systems.universe.observe(nearComet);
  expect(withoutCoffin.targetReadout(nearComet)?.cometSearch?.requirement).toMatch(
    /Storage Coffin/,
  );
  expect(withoutCoffin.searchComet(nearComet)).toBeNull();
});

test.each(['seeds', 'empty'] as const)(
  'comet search result %s is stable and can only be collected once',
  (result) => {
    const comets = Array.from({ length: 144 }, (_, index) =>
      generateSector(4 + (index % 12), 4 + Math.floor(index / 12)))
      .flat()
      .filter(({ kind }) => kind === 'comet');
    const comet = comets.find((target) => cometContainsSeeds(target.id) === (result === 'seeds'));
    ok(comet);
    const { id } = comet;
    const session = ready();
    const target = session.systems.target(id);
    ok(target);
    session.systems.universe.observe(id);
    const position = planFlight(
      { x: target.position.x - 1400, y: target.position.y },
      id,
      session.systems.hull,
      [target],
    ).at(-1);
    ok(position);
    const saved = session.snapshot();
    const beforeSearch = { ...saved, systems: { ...saved.systems, position } };
    session.restore(beforeSearch);
    expect(session.searchComet(id)).toBe(result);
    expect(session.frozenSeeds.total).toBe(result === 'seeds' ? 1 : 0);
    expect(session.systems.universe.remaining(id)).toBe(0);
    expect(session.searchComet(id)).toBeNull();
    const copy = ready();
    copy.restore(session.snapshot());
    expect(copy.targetReadout(id)?.cometSearch).toEqual({ result, requirement: null });
    expect(copy.searchComet(id)).toBeNull();
    expect(copy.frozenSeeds).toEqual(session.frozenSeeds);
    copy.restore(beforeSearch);
    expect(copy.searchComet(id)).toBe(result);
  },
);
