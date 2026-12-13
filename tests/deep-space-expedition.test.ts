import {
  expect,
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  planFlight,
} from '../src/sim/exploration.ts';
import {
  firstRuinId,
  legacyRuinId,
  megaDock,
  megaStructure,
} from '../src/sim/megaStructures.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  faunaCatalog,
  faunaSite,
} from '../src/sim/spaceFauna.ts';
import {
  Universe,
} from '../src/sim/universe.ts';

const surveyPlanet = 'sector:3:-4:outerPlanet';

function fresh(locked = true): CrewSession {
  const session = new CrewSession(createStarterHome(locked), undefined, 0);
  session.director.setClock(420);
  return session;
}

function explorer(session: CrewSession) {
  if (!session.deepSpace) throw new Error('The compact starter must support exploration');
  return session.deepSpace;
}

function waitFor(session: CrewSession, condition: () => boolean, limit = 240): void {
  for (let frame = 0; frame < limit / simulationStep; frame++) {
    if (condition()) return;
    session.tick(simulationStep);
  }
  expect(
    condition(),
    [
      session.status,
      session.navigationSummary,
      session.evaReadout?.phase,
      session.probeReadout?.status,
    ].join(' · '),
  ).toBe(true);
}

test('plots to a charted anomaly outside radar range and resumes its exact approach after reload', () => {
  const anomaly = 'encounter:ghostSignal:0:-1';
  const session = fresh();
  const start = { x: -4150, y: 950 };
  const launched = session.snapshot();
  const atDistance = { ...launched.systems, position: start };
  session.systems.restore(atDistance);
  expect(session.setSurveyCourse({ contact: anomaly })).toBe(false);

  session.restore(launched);
  const space = explorer(session);
  expect(space.observeContact(anomaly, 'scan')).toBe(true);
  const signal = space.archive.entry(anomaly);
  if (!signal) throw new Error('Missing Ghost Signal archive position');
  session.systems.restore(atDistance);
  expect(space.nearby.some(({ contact }) => contact.id === anomaly)).toBe(false);
  expect(session.setSurveyCourse({ contact: anomaly })).toBe(true);

  const waypoint = session.systems.cruiseCourse?.waypoint;
  if (!waypoint) throw new Error('Missing anomaly waypoint');
  expect(Math.hypot(waypoint.x - signal.position.x, waypoint.y - signal.position.y)).toBeCloseTo(
    320,
  );
  const loaded = fresh();
  loaded.restore(session.snapshot());
  waitFor(loaded, () => loaded.systems.stopped);
  expect(loaded.systems.position.x).toBeCloseTo(waypoint.x);
  expect(loaded.systems.position.y).toBeCloseTo(waypoint.y);
  expect(loaded.systems.collisions).toBe(0);
});

test('steers the fresh compact ship to a surveyed sector and resumes the same waypoint after reload', () => {
  const session = fresh();
  const sector = { x: 0, y: -1 };
  expect(explorer(session).archive.hasSurveyed(sector.x, sector.y)).toBe(false);
  expect(session.setSurveyCourse({ sector })).toBe(true);
  const waypoint = session.systems.cruiseCourse?.waypoint;
  expect(waypoint).toBeDefined();
  session.tick(4);
  expect(session.systems.speed).toBeGreaterThan(0);
  const loaded = fresh();
  loaded.restore(session.snapshot());
  expect(loaded.systems.cruiseCourse?.waypoint).toEqual(waypoint);
  expect(loaded.systems.position).toEqual(session.systems.position);
  waitFor(loaded, () => !loaded.systems.cruiseCourse && loaded.systems.stopped);
  expect(loaded.systems.position.x).toBeCloseTo(waypoint?.x ?? 0, 3);
  expect(loaded.systems.position.y).toBeCloseTo(waypoint?.y ?? 0, 3);
  expect(explorer(loaded).archive.hasSurveyed(sector.x, sector.y)).toBe(true);
  expect(loaded.systems.collisions).toBe(0);
});

test('first ruin requires a scan, docking, a tethered excursion, and physical return before archiving an artifact', () => {
  let session = fresh();
  expect(session.requestRestoration('storage')).toBe(true);
  waitFor(session, () => session.cargoRestored);
  expect(explorer(session).scanStructure(firstRuinId)).toBe(false);
  expect(session.setSurveyCourse({ sector: { x: 0, y: -2 } })).toBe(true);
  waitFor(session, () => !session.systems.cruiseCourse && session.systems.stopped);
  expect(explorer(session).scanStructure(firstRuinId)).toBe(true);
  const dock = explorer(session).structure(firstRuinId)?.docks[0];
  const access = dock?.chambers[0];
  const next = dock?.chambers[1];
  if (!dock || !access || !next) throw new Error('The first ruin is missing its entry chambers');
  expect(access.accessible).toBe(true);
  expect(next.accessible).toBe(false);
  expect(session.requestSurveyEva(access.id)).toBe(false);
  expect(session.setSurveyCourse({ structure: firstRuinId, dock: dock.id })).toBe(true);
  waitFor(session, () => !session.systems.cruiseCourse && session.systems.stopped);
  expect(explorer(session).structure(firstRuinId)?.docks[0]?.docked).toBe(true);

  session.director.setClock(420);
  waitFor(session, () => session.canStartEva);
  expect(session.requestSurveyEva(next.id)).toBe(false);
  expect(session.requestSurveyEva(access.id)).toBe(true);
  waitFor(session, () => session.evaReadout?.phase === 'outbound' && !!session.evaVisuals?.outside);
  expect(session.setSurveyCourse({ sector: { x: 0, y: 0 } })).toBe(false);
  expect(explorer(session).finding(access.id)).toBe(false);
  const checkpoint = session.snapshot();
  const loaded = fresh();
  loaded.restore(checkpoint);
  expect(loaded.snapshot().eva).toEqual(checkpoint.eva);
  session = loaded;
  session.recallEva();
  waitFor(session, () => !session.evaReadout?.active);
  expect(explorer(session).finding(access.id)).toBe(false);
  expect(explorer(session).archive.progress.artifacts).toBe(0);
  expect(session.systems.evaLocked).toBe(false);

  session.director.setClock(420);
  waitFor(session, () => session.canStartEva);
  expect(session.requestSurveyEva(access.id)).toBe(true);
  waitFor(session, () => session.evaReadout?.phase === 'work');
  expect(session.evaVisuals?.working).toBe(true);
  expect(explorer(session).finding(access.id)).toBe(false);
  waitFor(session, () => session.evaReadout?.phase === 'inbound');
  expect(explorer(session).finding(access.id)).toBe(false);
  waitFor(session, () => !session.evaReadout?.active);
  expect(explorer(session).finding(access.id, 'eva')).toBe(true);
  expect(explorer(session).archive.entry('artifact|' + access.id)?.name).toBe('Witness plate');
  expect(explorer(session).structure(firstRuinId)?.docks[0]?.chambers[1]?.accessible).toBe(true);
  expect(session.requestSurveyEva(access.id)).toBe(false);
  const restored = fresh();
  restored.restore(session.snapshot());
  expect(explorer(restored).archive.entries).toEqual(explorer(session).archive.entries);
  expect(explorer(restored).archive.progress.artifacts).toBe(1);
}, 30_000);

test('resumes an EVA at the original Annex on a previously charted save', () => {
  const session = fresh(false);
  const structure = megaStructure(legacyRuinId);
  const dock = megaDock(legacyRuinId, 'dock-1');
  if (!structure || !dock) throw new Error('The original Annex is missing');
  expect(explorer(session).structure(legacyRuinId)).toBeUndefined();
  const save = session.snapshot();
  session.restore({
    ...save,
    systems: { ...save.systems, position: dock.approach },
    deepSpace: {
      version: 1,
      charted: [],
      entries: [
        {
          id: structure.id,
          name: structure.name,
          kind: 'structure',
          position: structure.position,
          findings: [{ method: 'scan', detail: structure.description }],
        },
      ],
    },
  });
  expect(explorer(session).nearbyStructures.map(({ id }) => id)).toContain(legacyRuinId);
  expect(explorer(session).structure(firstRuinId)).toBeUndefined();
  const chamber = explorer(session).structure(legacyRuinId)?.docks[0]?.chambers[0];
  if (!chamber) throw new Error('The original chamber is missing');
  session.director.setClock(420);
  waitFor(session, () => session.canStartEva);
  expect(session.requestSurveyEva(chamber.id)).toBe(true);
  waitFor(session, () => session.evaReadout?.phase === 'outbound');
  const restored = fresh(false);
  restored.restore(session.snapshot());
  expect(restored.evaReadout?.phase).toBe('outbound');
  expect(explorer(restored).legacyRuinCharted).toBe(true);
  restored.recallEva();
  waitFor(restored, () => !restored.evaReadout?.active);
  expect(explorer(restored).finding(chamber.id)).toBe(false);
});

test('Callum collects a wildlife sample at the end of a tether route and logs it only on return', () => {
  const session = fresh();
  const animal = 'fauna:lanternSwarm:-1:-1';
  expect(session.requestRestoration('storage')).toBe(true);
  waitFor(session, () => session.cargoRestored);
  expect(session.faunaSampleRequirement(animal)).toBe('Scan the wildlife first');
  expect(explorer(session).observeContact(animal, 'scan')).toBe(true);
  expect(session.requestFaunaSample(animal)).toBe(false);
  expect(session.setSurveyCourse({ contact: animal })).toBe(true);
  waitFor(session, () => session.systems.stopped);
  session.director.setClock(540);
  waitFor(session, () => session.faunaSampleRequirement(animal) === null);
  expect(session.requestFaunaSample(animal)).toBe(true);
  expect(session.systems.evaLocked).toBe(true);
  waitFor(session, () => (session.evaReadout?.cableLength ?? 0) > 40);

  const checkpoint = session.snapshot();
  const copy = fresh();
  copy.restore(checkpoint);
  expect(copy.snapshot().eva).toEqual(checkpoint.eva);
  const position = explorer(copy).archive.contact(animal, explorer(copy).context)?.position;
  expect(position).toBeDefined();

  session.recallEva();
  waitFor(session, () => !session.evaReadout?.active);
  expect(explorer(session).archive.sample(animal)).toBeUndefined();
  expect(session.systems.evaLocked).toBe(false);

  waitFor(copy, () => copy.evaReadout?.phase === 'work');
  const visual = copy.evaVisuals;
  expect(visual?.working && visual.sampling).toBe(true);
  if (!visual?.position || !visual.workPoint) throw new Error('Missing syringe contact');
  expect(
    Math.hypot(visual.position.x - visual.workPoint.x, visual.position.y - visual.workPoint.y),
  ).toBeCloseTo(18);
  expect(explorer(copy).archive.contact(animal, explorer(copy).context)?.position).toEqual(
    position,
  );

  waitFor(copy, () => copy.evaVisuals?.cargo === 'sample');
  expect(explorer(copy).archive.sample(animal)).toBeUndefined();
  const returnTrip = fresh();
  returnTrip.restore(copy.snapshot());
  waitFor(returnTrip, () => !returnTrip.evaReadout?.active);
  const sample = explorer(returnTrip).archive.sample(animal);
  expect(sample).toMatchObject({ kind: 'sample', name: 'Lantern swarm glow fluid' });
  expect(returnTrip.requestFaunaSample(animal)).toBe(false);
  expect(returnTrip.systems.evaLocked).toBe(false);

  const returnedSave = returnTrip.snapshot();
  copy.restore(returnedSave);
  expect(explorer(copy).archive.sample(animal)).toEqual(sample);
  expect(explorer(copy).archive.entries.filter(({ kind }) => kind === 'sample')).toHaveLength(1);
}, 30_000);

test('a chart from the previous compact edition keeps an active orbit and a studied habitat', () => {
  const session = fresh(false);
  const planetId = 'sector:4:20:planet';
  const planet = new Universe().target(planetId);
  const crawler = faunaSite('fauna:crystalCrawler:-4:-28');
  if (!planet || !crawler?.rock) throw new Error('Missing previous compact world fixture');
  const approach = planFlight(
    { x: planet.position.x - planet.radius - 900, y: planet.position.y },
    planetId,
    session.systems.hull,
    [planet],
  ).at(-1);
  if (!approach) throw new Error('Missing giant approach');
  expect(session.systems.target(planetId)).toBeUndefined();
  expect(session.systems.target(crawler.rock.id)).toBeUndefined();

  const saved = session.snapshot();
  const sighting = {
    id: crawler.id,
    name: faunaCatalog.crystalCrawler.name,
    kind: 'fauna' as const,
    position: crawler.anchor,
    findings: [{ method: 'observe' as const, detail: 'A colony on this asteroid.' }],
  };
  session.restore({
    ...saved,
    systems: {
      ...saved.systems,
      position: approach,
      orbitTarget: planetId,
      universe: {
        ...saved.systems.universe,
        discovered: [...saved.systems.universe.discovered, planetId],
      },
    },
    deepSpace: { version: 1, charted: [[-28, -4, -4]], entries: [sighting] },
  });
  const resumed = fresh(false);
  resumed.restore(session.snapshot());
  expect(resumed.systems.orbitTarget).toBe(planetId);
  expect(resumed.systems.position).toEqual(approach);
  expect(resumed.systems.target(planetId)).toEqual(planet);
  expect(resumed.systems.target(crawler.rock.id)).toEqual(crawler.rock);
  expect(explorer(resumed).archive.entry(crawler.id)).toEqual(sighting);
});

test('the orbital science probe charts a planet after physical return without consuming or transferring ore', () => {
  const session = fresh(false);
  const systems = session.systems;
  const target = systems.target(surveyPlanet);
  if (!target) throw new Error('The outer planet does not exist');
  systems.universe.observe(surveyPlanet);
  const approach = planFlight(
    { x: target.position.x - target.radius - 900, y: target.position.y },
    surveyPlanet,
    systems.hull,
    [target],
  ).at(-1);
  if (!approach) throw new Error('No unobstructed planet approach');
  systems.restore({ ...systems.snapshot(), position: approach });
  const sourceOre = systems.universe.remaining(surveyPlanet);
  const shipOre = session.ironOre.total;
  expect(session.launchSurveyProbe(surveyPlanet)).toBe(false);
  expect(explorer(session).recordPlanet(surveyPlanet, 'scan')).toBe(true);
  expect(session.launchSurveyProbe(surveyPlanet)).toBe(false);
  expect(session.enterOrbit(surveyPlanet)).toBe(true);
  session.director.setClock(540);
  expect(session.surveyProbeRequirement(surveyPlanet)).toBeNull();
  expect(session.launchSurveyProbe(surveyPlanet)).toBe(true);
  waitFor(session, () => session.probeReadout?.flight !== null && !!session.probePosition);
  expect(session.probeReadout?.surveying).toBe(true);
  expect(explorer(session).finding(surveyPlanet, 'probe')).toBe(false);
  const active = session.snapshot();
  const resumed = fresh(false);
  resumed.restore(active);
  expect(resumed.snapshot().probe).toEqual(active.probe);
  waitFor(resumed, () => !resumed.probeReadout?.active);
  expect(explorer(resumed).finding(surveyPlanet, 'probe')).toBe(true);
  expect(explorer(resumed).archive.entry(surveyPlanet)?.findings.at(-1)?.detail).toContain(
    'Samples returned',
  );
  expect(resumed.systems.universe.remaining(surveyPlanet)).toBe(sourceOre);
  expect(resumed.ironOre.total).toBe(shipOre);
  expect(resumed.systems.orbitTarget).toBe(surveyPlanet);
  expect(resumed.launchSurveyProbe(surveyPlanet)).toBe(false);
});

test('accepts a published pre-survey save and rejects an invalid archive transactionally', () => {
  const session = fresh();
  const old = session.snapshot();
  delete old.deepSpace;
  const continued = fresh();
  continued.restore(old);
  expect(explorer(continued).archive.entries).toEqual([]);
  expect(continued.systems.snapshot()).toEqual(old.systems);
  expect(explorer(continued).observeContact('encounter:ghostSignal:0:-1', 'scan')).toBe(true);
  const saved = continued.snapshot();
  expect(() =>
    continued.restore({
      ...saved,
      deepSpace: { version: 1, entries: [], charted: [[0, 10, 4]] },
    })).toThrow('Invalid chart order');
  expect(continued.snapshot()).toEqual(saved);
});
