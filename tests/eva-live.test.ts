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
  createStarterHome,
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

test('cannon and solar repairs follow the hull in orbit and resume from a saved EVA', () => {
  const start = () => new CrewSession(createStarterHome(false), undefined, 0);
  const session = start();
  const systems = session.systems;
  const planetId = 'sector:3:-4:outerPlanet';
  const planet = systems.target(planetId);
  ok(planet);
  systems.universe.observe(planetId);
  const approach = planFlight(
    { x: planet.position.x - planet.radius - 900, y: planet.position.y },
    planetId,
    systems.hull,
    [planet],
  ).at(-1);
  ok(approach);
  systems.restore({ ...systems.snapshot(), position: approach });
  session.director.setClock(9 * 60);
  ok(session.testEvaSolarFault());
  ok(session.enterOrbit(planetId));
  session.tick(5);
  equal(session.canStartEva, false);
  equal(session.cannonRepairRequirement, null);
  equal(session.miningReadout?.repairNeedsPark, false);
  ok(session.requestEvaCannonRepair('cannon-port'));

  until(session, () => session.evaVisuals?.working === true);
  ok(systems.evaLocked);
  equal(systems.orbitTarget, planetId);
  const before = systems.position;
  const anchor = session.evaVisuals?.workPoint;
  ok(anchor);
  session.tick(0.7);
  const after = systems.position;
  const movedAnchor = session.evaVisuals?.workPoint;
  ok(movedAnchor);
  ok(Math.hypot(after.x - before.x, after.y - before.y) > 1);
  ok(Math.abs(movedAnchor.x - after.x - (anchor.x - before.x)) < 1e-8);
  ok(Math.abs(movedAnchor.y - after.y - (anchor.y - before.y)) < 1e-8);

  const checkpoint = session.snapshot();
  const restored = start();
  restored.restore(checkpoint);
  deepStrictEqual(restored.snapshot().eva, checkpoint.eva);
  restored.brakeFlight();
  restored.systems.manualRequested = true;
  equal(restored.systems.manualRequested, false);
  equal(restored.systems.orbitTarget, planetId);
  ok(restored.targetReadout(planetId)?.orbit?.requirement);
  until(restored, () => !restored.eva?.active);
  equal(restored.mining?.cannonNeedsRepair('cannon-port'), false);
  equal(restored.evaReadout?.completed, 1);
  equal(restored.systems.orbitTarget, planetId);

  ok(restored.evaReadout?.canRepair);
  ok(restored.requestEvaRepair());
  until(restored, () => !restored.eva?.active);
  equal(restored.evaReadout?.solarDamaged, false);
  equal(restored.evaReadout?.completed, 2);
  equal(restored.systems.evaLocked, false);
  equal(restored.systems.orbitTarget, planetId);
  restored.brakeFlight();
  equal(restored.systems.orbitTarget, null);
});

test('moving manual and automatic EVA requests brake, reload and begin only when stopped', () => {
  for (const manualRequested of [true, false]) {
    const start = () => new CrewSession(createStarterHome(false), undefined, 0);
    const session = start();
    session.exploration.begin();
    session.systems.universe.observe('wreck');
    const target = session.systems.target('wreck');
    ok(target);
    const approach = planFlight(
      { x: target.position.x - target.radius - 900, y: target.position.y },
      target.id,
      session.systems.hull,
      [target],
    ).at(-1);
    ok(approach);
    session.systems.restore({
      ...session.systems.snapshot(),
      position: approach,
      velocity: { x: -20, y: 0 },
      manualRequested,
    });
    session.director.setClock(9 * 60);
    if (!manualRequested) ok(session.systems.setAuto('asteroid'));
    ok(
      session.targetReadout('wreck')?.canSalvage,
      JSON.stringify({
        manualRequested,
        ready: session.canStartEva,
        exclusive: session.director.canStartExclusiveWork,
        cargo: session.callumCargo,
        gap: session.systems.gapTo('wreck'),
        target: session.targetReadout('wreck'),
      }),
    );
    ok(session.requestEvaSalvage('wreck'));
    equal(session.evaReadout?.phase, 'braking');
    equal(session.systems.manualRequested, false);
    equal(session.systems.autoTarget, null);
    ok(session.systems.evaLocked);
    equal(session.systems.speed, 20);
    equal(session.evaVisuals, null);
    equal(session.systems.setAuto('asteroid'), false);
    session.systems.manualRequested = true;
    equal(session.systems.manualRequested, false);
    session.tick(0.1);
    ok(session.systems.speed > 0 && session.systems.speed < 20);
    equal(session.evaReadout?.phase, 'braking');
    const checkpoint = session.snapshot();
    ok(checkpoint.eva?.pending);
    equal(checkpoint.eva.mission, null);
    const loaded = start();
    loaded.restore(checkpoint);
    deepStrictEqual(loaded.snapshot().eva, checkpoint.eva);
    ok(loaded.systems.evaLocked);
    until(loaded, () => loaded.evaReadout?.phase === 'suit', 10);
    equal(loaded.systems.speed, 0);
    ok(loaded.systems.stopped);
    ok(loaded.systems.evaLocked);
    until(loaded, () => loaded.evaVisuals?.outside === true);
    loaded.recallEva();
    until(loaded, () => !loaded.eva?.active);
    equal(loaded.systems.evaLocked, false);
    equal(loaded.exploration.coffinFound, false);
  }
});

test('an EVA target outside operating range cannot reserve the drive', () => {
  const session = new CrewSession(createStarterHome(false), undefined, 0);
  session.exploration.begin();
  session.systems.universe.observe('wreck');
  session.director.setClock(420);
  session.systems.manualRequested = true;
  equal(session.targetReadout('wreck')?.canSalvage, false);
  equal(session.requestEvaSalvage('wreck'), false);
  equal(session.systems.manualRequested, true);
  equal(session.systems.evaLocked, false);
});
