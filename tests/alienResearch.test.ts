import {
  expect,
  test,
} from 'vitest';

import {
  createStarterHome,
  stationFor,
} from '../src/content/home.ts';
import {
  simulationStep,
} from '../src/sim/clock.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';
import {
  faunaSite,
} from '../src/sim/spaceFauna.ts';

function until(session: CrewSession, ready: () => boolean, seconds = 260): void {
  for (let step = 0; step < seconds / simulationStep && !ready(); step++)
    session.tick(simulationStep);
  expect(ready(), session.status).toBe(true);
}

test('Alien Research Lab is built physically, analyzes saved samples and enforces active slots', () => {
  const world = createStarterHome(false);
  const session = new CrewSession(world);
  const initial = session.snapshot();
  session.restore({
    ...initial,
    production: { ...initial.production, stock: { ironOre: 0, ironBar: 1, metalPlate: 3 } },
  });
  session.director.setClock(420);
  const build = (kind: 'corridor-straight' | 'alienResearchLab') => {
    expect(session.requestBuild(kind)).toBe(true);
    const order = session.buildRows.find((row) => !row.placed);
    if (!order) throw new Error('Missing construction order');
    const placement = session.suggestBlueprint(order.id);
    if (!placement) throw new Error('Missing lab site');
    expect(session.placeBlueprint(order.id, placement)).toBe(true);
    until(session, () => session.builtSections.some(({ id }) => id === order.id));
  };
  expect(session.alienReadout.labBuilt).toBe(false);
  build('corridor-straight');
  build('alienResearchLab');
  expect(world.rooms.some(({ moduleKind }) => moduleKind === 'alienResearchLab')).toBe(true);
  expect(session.alienReadout.labBuilt).toBe(true);
  const bench = stationFor('alienResearchBench', world);
  expect(bench).toBeDefined();
  const archive = session.deepSpace?.archive;
  if (!archive) throw new Error('Missing archive');
  for (const id of ['fauna:crystalCrawler:0:0', 'fauna:hullParasite:-1:0']) {
    const site = faunaSite(id);
    if (!site) throw new Error('Missing fixture fauna');
    expect(
      archive.scan(id, {
        position: site.anchor,
        time: 0,
        velocity: { x: 0, y: 0 },
        radarRange: 1800,
      }),
    ).toBe(true);
    expect(archive.recordSample(id)).toBe(true);
  }
  const first = 'sample|fauna:crystalCrawler:0:0';
  const second = 'sample|fauna:hullParasite:-1:0';
  expect(session.toggleAlienSample(first)).toBe(false);
  expect(session.researchAlienSample(first)).toBe(true);
  until(session, () => (session.alienReadout.current?.progress ?? 0) > 1);
  expect(bench?.tiles).toContainEqual(session.travel.position);
  const inLab = session.snapshot();
  session.restore(inLab);
  expect(session.snapshot()).toEqual(inLab);
  until(session, () => session.alienReadout.current === null);
  expect(session.snapshot().crewXp?.alienResearch).toBeCloseTo(60);
  const engineering =
    session.crewProgress.skills.find(({ skill }) => skill === 'engineering')?.speed ?? 0;
  expect(session.toggleAlienSample(first)).toBe(true);
  expect(
    session.crewProgress.skills.find(({ skill }) => skill === 'engineering')?.speed,
  ).toBeCloseTo(engineering + 0.02);
  expect(session.researchAlienSample(first)).toBe(false);
  expect(session.researchAlienSample(second)).toBe(true);
  until(session, () => session.alienReadout.current === null);
  expect(session.snapshot().crewXp?.alienResearch).toBeCloseTo(120);
  expect(session.alienReadout.slots).toBe(1);
  expect(session.toggleAlienSample(second)).toBe(false);
  const research = session.snapshot();
  const xp = research.crewXp;
  if (!xp) throw new Error('Missing crew experience');
  for (const [level, slots] of [
    [8, 2],
    [15, 3],
  ] as const) {
    session.restore({
      ...research,
      crewXp: { ...xp, alienResearch: 30 * (level - 1) * (level + 2) },
    });
    expect(session.alienReadout.slots).toBe(slots);
  }
  expect(session.toggleAlienSample(second)).toBe(true);
  const equipped = session.snapshot();
  session.restore(equipped);
  expect(session.alienReadout.used).toBe(2);
  expect(session.toggleAlienSample(first)).toBe(true);
  expect(
    session.crewProgress.skills.find(({ skill }) => skill === 'engineering')?.speed,
  ).toBeCloseTo(engineering);
  const before = session.snapshot();
  expect(() =>
    session.restore({
      ...before,
      alienResearch: { analyzed: [first], active: [first, first], order: null },
    })).toThrow('Invalid alien research');
  expect(session.snapshot()).toEqual(before);
}, 30_000);
