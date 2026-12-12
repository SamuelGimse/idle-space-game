import {
  deepStrictEqual,
  equal,
  ok,
  throws,
} from 'node:assert';

import {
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

function fresh() {
  return new CrewSession(createModularHome(), undefined, 0, false, true, true);
}

function until(session: CrewSession, condition: () => boolean, seconds = 300): void {
  for (let step = 0; step < seconds / simulationStep; step++) {
    if (condition()) return;
    if (!session.eva?.active && session.director.phase !== 'work') session.director.setClock(420);
    session.tick(simulationStep);
  }
  ok(condition(), 'EVA did not progress: ' + session.status + ' · ' + session.navigationSummary);
}

function restoreRoom(session: CrewSession, id: string): void {
  session.director.setClock(420);
  ok(session.requestRestoration(id), id);
  until(session, () => !session.roomReadout(id).locked);
}

test('physical EVA bootstrap, recall, checkpoint custody and solar repair', () => {
  let session = fresh();
  ok(session.eva);
  ok(session.mining);
  equal(session.exploration.coffinFound, false);
  equal(session.ironBars.total, 0);
  equal(session.requestEvaSalvage('wreck'), false);
  restoreRoom(session, 'storage');
  ok(session.recoverRoomScrap());
  restoreRoom(session, 'smelter');
  restoreRoom(session, 'collection');
  session.setCourse('asteroid');
  until(session, () => session.ironOre.total >= 1, 1080);
  session.mining.cannon.setAutomatic(false);
  session.mining.collectorEnabled = false;
  ok(session.requestSmeltIron('airlock-material'));
  until(session, () => session.ironBars.total >= 1);
  restoreRoom(session, 'airlock');
  equal(session.exploration.coffinFound, false);
  session.setCourse('wreck');
  until(session, () => session.systems.stopped && session.systems.withinRange('wreck'));
  session.director.setClock(420);
  until(session, () => session.canStartEva);
  equal(session.salvageTarget('wreck'), null);
  ok(session.requestEvaSalvage('wreck'));
  equal(session.requestEvaSalvage('wreck'), false);
  ok(session.systems.evaLocked);
  const position = session.systems.position;
  session.setCourse('asteroid');
  session.systems.setAuto('asteroid');
  session.systems.manualRequested = true;
  equal(session.systems.autoTarget, null);
  equal(session.systems.manualRequested, false);
  until(session, () => session.evaReadout?.phase === 'outbound');
  deepStrictEqual(session.systems.position, position);
  ok(session.evaVisuals?.outside);
  ok(session.evaVisuals.position);
  ok(session.evaVisuals.outerOpen);
  equal(session.evaVisuals.cargo, null);
  const outside = session.snapshot();
  const restored = fresh();
  restored.restore(outside);
  deepStrictEqual(restored.snapshot().eva, outside.eva);
  session = restored;
  session.recallEva();
  until(session, () => !session.eva?.active);
  equal(session.systems.evaLocked, false);
  equal(session.exploration.coffinFound, false);
  equal(session.systems.universe.remaining('wreck'), 1);
  session.director.setClock(420);
  until(session, () => session.canStartEva);
  ok(session.requestEvaSalvage('wreck'));
  until(session, () => session.evaVisuals?.working === true);
  ok(session.evaVisuals?.workPoint);
  equal(session.evaVisuals.cargo, null);
  session.systems.solarEnabled = false;
  equal(session.evaVisuals?.working, false);
  session.systems.solarEnabled = true;
  until(session, () => !!session.evaReadout?.holdingCargo);
  equal(session.evaVisuals?.cargo, 'coffin');
  equal(session.evaVisuals?.working, false);
  equal(session.exploration.coffinFound, false);
  equal(session.systems.universe.remaining('wreck'), 1);
  equal(session.readSvaleLog('logbook'), false);
  const cargo = session.snapshot();
  const rejected = structuredClone(cargo);
  ok(rejected.eva?.mission);
  rejected.eva.mission.crossing = 2;
  throws(() => session.restore(rejected), /Invalid active EVA mission/);
  deepStrictEqual(session.snapshot().eva, cargo.eva);
  const loaded = fresh();
  loaded.restore(cargo);
  deepStrictEqual(loaded.snapshot().eva, cargo.eva);
  session = loaded;
  session.systems.solarEnabled = false;
  until(session, () => !session.eva?.active);
  equal(session.exploration.coffinFound, true);
  equal(session.systems.universe.remaining('wreck'), 0);
  equal(session.evaReadout?.completed, 1);
  equal(session.systems.evaLocked, false);
  equal(session.requestEvaSalvage('wreck'), false);
  const delivered = session.snapshot();
  ok(session.readSvaleLog('logbook'));
  ok(session.readSvaleLog('logbook'));
  equal(session.targetReadout('wreck')?.canSetCourse, true);
  const saved = session.snapshot();
  deepStrictEqual(saved, {
    ...delivered,
    exploration: { ...delivered.exploration, svaleRead: ['logbook'] },
  });
  const archive = fresh();
  archive.restore(saved);
  equal(archive.svaleLog?.find(({ id }) => id === 'logbook')?.read, true);
  equal(archive.systems.universe.remaining('wreck'), 0);
  throws(() => new CrewSession(createModularHome()).restore(saved), /Different EVA edition/);
  throws(
    () => new CrewSession(createModularHome(), undefined, 0, false, true).restore(saved),
    /Different EVA edition/,
  );
  session.systems.solarEnabled = true;
  session.director.setClock(420);
  until(session, () => session.canStartEva);
  ok(session.testEvaSolarFault());
  equal(session.systems.generation, 0);
  ok(session.requestEvaRepair());
  until(session, () => session.evaVisuals?.working === true);
  equal(session.evaVisuals?.cargo, null);
  ok(session.evaVisuals?.workPoint);
  until(session, () => !session.eva?.active);
  equal(session.evaReadout?.solarDamaged, false);
  equal(session.systems.generation, 100);
  equal(session.evaReadout?.completed, 2);
}, 30_000);
