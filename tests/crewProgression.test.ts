import {
  expect,
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  smeltIron,
} from '../src/content/recipes.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  rankProgress,
  workSpeed,
} from '../src/sim/crewProgression.ts';
import {
  ProductionOrders,
} from '../src/sim/production.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

function until(session: CrewSession, ready: () => boolean): void {
  for (let step = 0; step < 1500 && !ready(); step++) session.tick(simulationStep);
  expect(ready(), session.status).toBe(true);
}

test('the v0.2 XP curve levels up at 120, 300 and beyond equipment levels', () => {
  expect(rankProgress(0)).toEqual({ level: 1, earned: 0, required: 120 });
  expect(rankProgress(119.99).level).toBe(1);
  expect(rankProgress(120)).toEqual({ level: 2, earned: 0, required: 180 });
  expect(rankProgress(300)).toEqual({ level: 3, earned: 0, required: 240 });
  expect(rankProgress(302_940).level).toBe(100);
  expect(workSpeed(300, 0.3)).toBeCloseTo(1.02727);
});

test('specialization choices refresh the skill readout immediately and survive reload', () => {
  const session = new CrewSession(createStarterHome());
  const saved = session.snapshot();
  const initialXp = saved.crewXp;
  if (!initialXp) throw new Error('Expected starter skill experience');
  session.restore({ ...saved, crewXp: { ...initialXp, piloting: 300 } });
  const before = session.queueRevision;
  expect(session.chooseSkillBranch('piloting', 'b')).toBe(true);
  expect(session.queueRevision).not.toBe(before);
  expect(session.crewProgress.skills.find(({ skill }) => skill === 'piloting')?.branch).toBe('b');
  const selected = session.queueRevision;
  expect(session.chooseSkillBranch('piloting', 'b')).toBe(true);
  expect(session.queueRevision).toBe(selected);
  const checkpoint = session.snapshot();
  expect(checkpoint.crewXp).toEqual({ ...initialXp, piloting: 300 });
  expect(checkpoint.production.stock).toEqual(saved.production.stock);
  const loaded = new CrewSession(createStarterHome());
  loaded.restore(checkpoint);
  expect(loaded.crewProgress.skills.find(({ skill }) => skill === 'piloting')?.branch).toBe('b');
  expect(loaded.chooseSkillBranch('piloting', 'a')).toBe(true);
  expect(loaded.queueRevision).not.toBe(selected);
});

test('welding credits only new work across pauses, reloads and old checkpoints', () => {
  const session = new CrewSession(createStarterHome());
  session.director.setClock(420);
  expect(session.requestRestoration('storage')).toBe(true);
  expect(session.cancelRestoration('storage')).toBe(true);
  expect(session.requestRestoration('storage')).toBe(true);
  expect(session.snapshot().crewXp?.mechanics).toBe(0);
  until(session, () => (session.restorationWeld?.progress ?? 0) >= 0.2);
  const inProgress = session.snapshot();
  const earned = inProgress.crewXp?.mechanics ?? 0;
  expect(earned).toBeCloseTo((session.restorationWeld?.progress ?? 0) * 10);
  expect(earned).toBeGreaterThan(0);
  expect(session.cancelRestoration('storage')).toBe(false);
  expect(session.setRestorationPaused('storage', true)).toBe(true);
  session.tick(3);
  expect(session.snapshot().crewXp?.mechanics).toBe(earned);

  const resumed = new CrewSession(createStarterHome());
  resumed.restore(inProgress);
  expect(resumed.snapshot().crewXp).toEqual(inProgress.crewXp);
  until(resumed, () => resumed.cargoRestored);
  expect(resumed.snapshot().crewXp?.mechanics).toBeCloseTo(10);
  resumed.tick(2);
  expect(resumed.snapshot().crewXp?.mechanics).toBeCloseTo(10);

  const legacy = structuredClone(inProgress);
  delete legacy.crewXp;
  resumed.restore(legacy);
  expect(resumed.snapshot().crewXp?.mechanics).toBe(0);
  until(resumed, () => resumed.cargoRestored);
  expect(resumed.snapshot().crewXp?.mechanics).toBeCloseTo(10 - earned);
});

test('experience survives a checkpoint and resets with a new expedition', () => {
  const session = new CrewSession(createStarterHome());
  const saved = session.snapshot();
  const crewXp = { mechanics: 120, engineering: 180, crafting: 0, robotics: 0 };
  session.restore({ ...saved, crewXp });
  expect(session.crewProgress.overall.level).toBe(3);
  expect(session.roomReadout('storage').seconds).toBe(9.8);
  expect(session.roomReadout('pip').seconds).toBe(60);
  expect(session.crewProgress.skills.find(({ skill }) => skill === 'mechanics')?.speed).toBeCloseTo(
    1.0175,
  );
  expect(
    session.crewProgress.skills.find(({ skill }) => skill === 'engineering')?.speed,
  ).toBeCloseTo(1.015);
  const progress = session.snapshot();
  expect(() => session.restore({ ...saved, crewXp: { ...crewXp, crafting: -1 } })).toThrow(
    'Invalid crew experience',
  );
  expect(session.snapshot()).toEqual(progress);
  session.beginExpedition();
  expect(session.crewProgress.overall.level).toBe(1);
  expect(session.crewProgress.overall.earned).toBe(0);
});

test('faster machine batches give the same work credit per processed unit', () => {
  let work = 0;
  const orders = new ProductionOrders({ ironOre: 2, ironBar: 0 }, undefined, (_, delta) => {
    work += delta;
  });
  orders.submit('smelt-batch', smeltIron.id, { batch: 2 });
  for (const station of ['coffin', 'furnace']) {
    const task = orders.nextTransport(() => true);
    if (!task) throw new Error('Missing smelter transport');
    expect(task.stationId).toBe(station);
    expect(orders.arrive(task)).toBe(true);
  }
  orders.tick(smeltIron.durationSeconds, false, 2);
  expect(work).toBe(0);
  orders.tick(smeltIron.durationSeconds / 4, true, 2);
  expect(work).toBe(smeltIron.durationSeconds);
  orders.tick(smeltIron.durationSeconds, true, 2);
  expect(work).toBe(2 * smeltIron.durationSeconds);
  orders.tick(smeltIron.durationSeconds, true, 2);
  expect(work).toBe(2 * smeltIron.durationSeconds);
});
