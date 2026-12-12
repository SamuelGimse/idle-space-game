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
  CrewSession,
} from '../src/sim/session.ts';

function expedition(): CrewSession {
  return new CrewSession(createModularHome(), undefined, 0);
}

test('the fixed signal is readable in flight and survives a checkpoint without changing the course', () => {
  const original = expedition();
  original.setCourse('wreck');
  const before = original.snapshot();
  expect(original.systems.autoTarget).toBe('wreck');
  expect(original.readSvaleLog('inspection')).toBe(false);
  expect(original.readSvaleLog('logbook')).toBe(false);
  expect(original.readSvaleLog('signal')).toBe(true);
  expect(original.readSvaleLog('signal')).toBe(true);
  const saved = original.snapshot();
  expect(saved).toEqual({
    ...before,
    exploration: { ...before.exploration, svaleRead: ['signal'] },
  });

  const resumed = expedition();
  resumed.restore(saved);
  expect(resumed.systems.autoTarget).toBe('wreck');
  expect(resumed.svaleLog?.find(({ id }) => id === 'signal')?.read).toBe(true);
  for (let frame = 0; frame < 100 / simulationStep && resumed.systems.autoTarget; frame++)
    resumed.tick(simulationStep);
  expect(resumed.systems.withinRange('wreck')).toBe(true);
  expect(resumed.systems.stopped).toBe(true);
  expect(resumed.readSvaleLog('inspection')).toBe(true);
  expect(resumed.readSvaleLog('logbook')).toBe(false);
  expect(resumed.exploration.coffinFound).toBe(false);
  expect(resumed.systems.universe.remaining('wreck')).toBe(1);

  const near = resumed.snapshot();
  for (let x = 1; x <= 300; x++) resumed.systems.universe.target('sector:' + x + ':12:asteroid');
  expect(
    resumed.targetReadout('wreck')?.svaleLog?.find(({ id }) => id === 'inspection')?.read,
  ).toBe(true);
  resumed.restore({
    ...near,
    systems: { ...near.systems, position: { x: -84_000, y: -48_000 } },
  });
  expect(resumed.systems.withinRange('wreck')).toBe(false);
  expect(
    resumed.targetReadout('wreck')?.svaleLog?.find(({ id }) => id === 'inspection')?.read,
  ).toBe(true);
  expect(resumed.snapshot().exploration.svaleRead).toEqual(['signal', 'inspection']);
});

test('a malformed archive read cannot modify a live session without a coffin delivery', () => {
  const session = expedition();
  const saved = session.snapshot();
  expect(() =>
    session.restore({
      ...saved,
      exploration: { ...saved.exploration, svaleRead: ['logbook'] },
    })).toThrow(/Invalid Svale log/);
  expect(() =>
    session.restore({
      ...saved,
      exploration: { ...saved.exploration, svaleRead: ['signal', 'signal'] },
    })).toThrow(/Invalid Svale log/);
  expect(session.snapshot()).toEqual(saved);
});
