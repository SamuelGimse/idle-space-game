import {
  expect,
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import type {
  BuildKind,
} from '../src/sim/buildQueue.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

function until(session: CrewSession, ready: () => boolean): void {
  for (let step = 0; step < 1800 && !ready(); step++) session.tick(simulationStep);
  expect(ready(), session.status).toBe(true);
}

function place(session: CrewSession, kind: BuildKind): string {
  expect(session.requestBuild(kind)).toBe(true);
  const order = session.buildRows.find((row) => row.kind === kind && !row.placed);
  if (!order) throw new Error('Missing build order');
  const site = session.suggestBlueprint(order.id);
  if (!site) throw new Error('Missing build site for ' + kind);
  expect(session.placeBlueprint(order.id, site)).toBe(true);
  return order.id;
}

test('Engineering branches unlock from the skill itself and round-trip through a checkpoint', () => {
  const session = new CrewSession(createStarterHome(false));
  const prior = session.snapshot();
  const crewXp = { mechanics: 501, engineering: 299, crafting: 0, robotics: 0 };
  session.restore({ ...prior, crewXp });
  expect(session.crewProgress.overall.level).toBeGreaterThan(3);
  expect(session.chooseEngineeringBranch('installer')).toBe(false);
  expect(session.crewProgress.engineering.unlocked).toBe(false);
  expect(() => session.restore({ ...prior, crewXp, engineeringBranch: 'shipwright' })).toThrow(
    'Invalid engineering branch',
  );

  session.restore({ ...prior, crewXp: { ...crewXp, engineering: 300 } });
  expect(session.crewProgress.engineering).toEqual({
    branch: null,
    unlocked: true,
    requiredLevel: 3,
    level: 3,
  });
  expect(session.chooseEngineeringBranch('installer')).toBe(true);
  const saved = session.snapshot();
  expect(saved.engineeringBranch).toBe('installer');
  expect(saved.crewXp?.engineering).toBe(300);
  const restored = new CrewSession(createStarterHome());
  restored.restore(saved);
  expect(restored.crewProgress.engineering.branch).toBe('installer');
  expect(restored.chooseEngineeringBranch('shipwright')).toBe(true);
  expect(restored.chooseEngineeringBranch(null)).toBe(true);
  expect(restored.snapshot().engineeringBranch).toBeUndefined();
  restored.restore(saved);
  restored.beginExpedition();
  expect(restored.crewProgress.engineering).toEqual({
    branch: null,
    unlocked: false,
    requiredLevel: 3,
    level: 1,
  });
});

test('branches select the next eligible site and leave an existing carried load committed', () => {
  const session = new CrewSession(createStarterHome(false));
  const initial = session.snapshot();
  session.restore({
    ...initial,
    crewXp: { mechanics: 0, engineering: 300, crafting: 0, robotics: 0 },
    production: {
      ...initial.production,
      stock: { ironOre: 0, ironBar: 4, metalPlate: 3, metalRod: 1 },
    },
  });
  session.director.setClock(420);
  for (let index = 0; index < 2; index++) {
    const corridor = place(session, 'corridor-straight');
    until(session, () => session.builtSections.some((section) => section.id === corridor));
  }
  const hull = place(session, 'hullRoom');
  const module = place(session, 'robotBay');
  const newCorridor = place(session, 'corridor-straight');
  const options = session.snapshot();

  const withBranch = (branch: 'shipwright' | 'installer' | null) => {
    const restored = new CrewSession(createStarterHome(false));
    restored.restore(options);
    if (branch) expect(restored.chooseEngineeringBranch(branch)).toBe(true);
    return restored;
  };

  for (const [branch, expected] of [
    [null, hull],
    ['shipwright', newCorridor],
    ['installer', module],
  ] as const) {
    const restored = withBranch(branch);
    until(restored, () => !!restored.callumCargo);
    expect(
      restored.snapshot().construction.orders.find((order) => order.stage === 'carrying')?.id,
    ).toBe(expected);
    if (branch === 'installer') {
      expect(restored.chooseEngineeringBranch('shipwright')).toBe(true);
      until(restored, () => !restored.callumCargo);
      expect(
        restored.snapshot().construction.orders.find((order) => order.stage === 'building')?.id,
      ).toBe(module);
    }
  }

  const paused = withBranch('installer');
  expect(paused.setBuildPaused(module, true)).toBe(true);
  until(paused, () => !!paused.callumCargo);
  expect(
    paused.snapshot().construction.orders.find((order) => order.stage === 'carrying')?.id,
  ).toBe(hull);
});

test('Engineering 8 chains matching work and Engineering 15 signs off a single site', () => {
  const session = new CrewSession(createStarterHome(false));
  const fresh = session.snapshot();
  session.restore({
    ...fresh,
    production: {
      ...fresh.production,
      stock: { ironOre: 0, ironBar: 4, metalPlate: 6, metalRod: 2 },
    },
  });
  session.director.setClock(420);
  for (let i = 0; i < 2; i++) {
    const id = place(session, 'corridor-straight');
    until(session, () => session.builtSections.some((section) => section.id === id));
    until(session, () => session.snapshot().construction.inspection === undefined);
  }
  const ready = session.snapshot();
  const baseXp = ready.crewXp;
  if (!baseXp) throw new Error('Missing crew XP');
  for (const branch of ['shipwright', 'installer'] as const) {
    for (const level of [7, 8, 14, 15]) {
      const actor = new CrewSession(createStarterHome(false));
      actor.restore({
        ...ready,
        crewXp: { ...baseXp, engineering: 30 * (level - 1) * (level + 2) },
        engineeringBranch: branch,
      });
      const first = place(actor, branch === 'shipwright' ? 'hullRoom' : 'robotBay');
      const second = place(actor, branch === 'shipwright' ? 'hullRoom' : 'probeBay');
      until(actor, () => !!actor.callumCargo);
      const picked = actor.snapshot().construction.orders.find((entry) => entry.id === first);
      expect(picked?.finish).toBe(
        level < 8
          ? undefined
          : level < 15
            ? branch === 'shipwright'
              ? 'repeat'
              : 'modules'
            : 'onsite',
      );
      const carried = actor.snapshot();
      actor.restore(carried);
      expect(actor.snapshot()).toEqual(carried);
      for (let step = 0; step < 8000 && !actor.builtSections.some((s) => s.id === first); step++)
        actor.tick(simulationStep);
      expect(actor.builtSections.some((s) => s.id === first)).toBe(true);
      expect(actor.snapshot().construction.inspection).toBe(
        level < 8 ? 'module-' + first : undefined,
      );
      if (level >= 8) {
        until(actor, () => !!actor.callumCargo);
        expect(
          actor.snapshot().construction.orders.find((entry) => entry.stage === 'carrying')?.id,
        ).toBe(second);
      }
    }
    for (const level of [8, 15]) {
      const actor = new CrewSession(createStarterHome(false));
      actor.restore({
        ...ready,
        crewXp: { ...baseXp, engineering: 30 * (level - 1) * (level + 2) },
        engineeringBranch: branch,
      });
      const first = place(actor, branch === 'shipwright' ? 'hullRoom' : 'robotBay');
      until(actor, () => !!actor.callumCargo);
      expect(actor.chooseEngineeringBranch(null)).toBe(true);
      for (let step = 0; step < 8000 && !actor.builtSections.some((s) => s.id === first); step++)
        actor.tick(simulationStep);
      expect(actor.builtSections.some((s) => s.id === first)).toBe(true);
      expect(actor.snapshot().construction.inspection).toBe(
        level === 15 ? undefined : 'module-' + first,
      );
    }
  }
}, 30_000);
