import {
  expect,
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  type InstallationKind,
  installationRecipes,
} from '../src/content/recipes.ts';
import type {
  ProductionOrder,
} from '../src/sim/production.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

test('paid drive upgrades apply instantly while repeatable fuel is refined into the saved tank', () => {
  const fresh = () => new CrewSession(createStarterHome(false), undefined, 0);
  let session = fresh();
  expect(session.requestUpgrade('electricDrive')).toBe(false);
  expect(session.requestUpgrade('boostDrive')).toBe(false);
  expect(session.requestUpgrade('basicFuel')).toBe(false);
  const seed = session.snapshot();
  session.restore({
    ...seed,
    production: {
      ...seed.production,
      stock: { ironOre: 2, ironBar: 5, mechanicalPart: 2, metalPlate: 2 },
    },
  });
  const until = (done: () => boolean) => {
    // Poll the saved order state a few times per simulation second.
    for (let step = 0; step < 12_000; step++) {
      if (step % 5 === 0 && done()) return;
      session.tick(1 / 30);
    }
    expect(done(), session.status).toBe(true);
  };
  const job = (kind: InstallationKind, checkpoint = false) => {
    session.director.setClock(420);
    expect(session.requestUpgrade(kind)).toBe(true);
    const id = installationRecipes[kind].id;
    // Keep every physical step and checkpoint, but do not clone the whole ship while
    // the production revision is unchanged. This test also runs on small CI runners.
    let observedSession: CrewSession | undefined;
    let revision = -1;
    let cached: ProductionOrder | undefined;
    const order = () => {
      if (observedSession !== session || revision !== session.productionRevision) {
        observedSession = session;
        revision = session.productionRevision;
        cached = session.snapshot().production.orders.findLast((row) => row.recipeId === id);
      }
      return cached;
    };
    if (checkpoint) {
      if (kind === 'basicFuel') until(() => order()?.status === 'smelting');
      else expect(order()?.status).toBe('completed');
      const saved = session.snapshot();
      session = fresh();
      session.restore(saved);
    }
    until(() => order()?.status === 'completed');
  };

  expect(session.requestUpgrade('boostDrive')).toBe(false);
  job('electricDrive', true);
  expect(session.systems.basicPropulsion.auxiliary).toBe('electric');
  expect(session.ironBars.total).toBe(2);
  expect(session.requestUpgrade('drivePipe')).toBe(false);
  job('boostDrive');
  expect(session.components.mechanicalPart.total).toBe(0);
  job('driveTank');
  expect(session.components.metalPlate.total).toBe(0);
  expect(session.toggleDriveBoost()).toBe(false);
  job('drivePipe');
  expect(session.ironBars.total).toBe(0);
  expect(session.systems.basicPropulsion.pipeConnected).toBe(true);
  expect(session.toggleDriveBoost()).toBe(false);
  job('basicFuel');
  job('basicFuel', true);
  expect(session.ironOre.total).toBe(0);
  expect(session.systems.basicPropulsion.fuel).toBeCloseTo(2);
  expect(session.toggleDrivePipe()).toBe(true);
  expect(session.toggleDriveBoost()).toBe(false);

  const installed = session.snapshot();
  session = fresh();
  session.restore(installed);
  expect(session.systems.basicPropulsion.pipeConnected).toBe(false);
  expect(session.systems.basicPropulsion.fuel).toBeCloseTo(2);
  expect(session.toggleDrivePipe()).toBe(true);
  expect(session.toggleDriveBoost()).toBe(true);
  session.toggleManualFlight();
  until(() => session.manualFlightReady);
  expect(session.systems.setKey('KeyW', true)).toBe(true);
  until(() => session.systems.speed > 192 * 1.4);
  expect(session.systems.basicPropulsion.fuel).toBeLessThan(2);
});
