import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  DeepSpace,
  type SurveyContext,
} from '../src/sim/deepSpace.ts';
import type {
  FloorTile,
} from '../src/sim/ship.ts';
import {
  encounterCatalog,
  encounterSite,
  encounterSites,
} from '../src/sim/spaceEncounters.ts';
import {
  faunaCatalog,
  faunaContact,
  faunaSite,
  faunaSites,
} from '../src/sim/spaceFauna.ts';
import {
  sectorSize,
} from '../src/sim/universe.ts';

const origin = { x: 0, y: 0 };
const ghost = 'encounter:ghostSignal:0:-1';
const observer = 'encounter:observer:-2:-2';
const beacon = 'encounter:beacon:-2:-1';
const transmission = 'encounter:transmission:-1:-2';
const echo = 'encounter:echo:7:-4';
const giant = 'encounter:sleepingGiant:2:-1';
const lantern = 'fauna:lanternSwarm:-1:-1';
const parasite = 'fauna:hullParasite:-1:0';
const crawler = 'fauna:crystalCrawler:0:0';

function context(
  position: FloorTile = origin,
  time = 0,
  extra?: Partial<SurveyContext>,
): SurveyContext {
  return {
    position,
    time,
    velocity: origin,
    radarRange: 1800,
    ...extra,
  };
}

function entryContext(id: string, time = 0, extra?: Partial<SurveyContext>): SurveyContext {
  const site = encounterSite(id) ?? faunaSite(id);
  if (!site) throw new Error('Test contact does not exist');
  return context(site.anchor, time, extra);
}

describe('deep-space encounter director', () => {
  it('registers ten distinct mysteries with deterministic local coordinates', () => {
    expect(Object.keys(encounterCatalog)).toHaveLength(10);
    const bounds = { x: -130_000, y: 67100, width: 1300, height: 1800 };
    expect(encounterSites(bounds)).toEqual(encounterSites(bounds));
    const signal = new DeepSpace().readContact(ghost, context());
    expect(signal?.contact).toMatchObject({
      name: 'Ghost Signal',
      visible: false,
      state: 'transmitting',
    });
    expect(signal?.canObserve).toBe(false);
    expect(signal?.canScan).toBe(true);
  });

  it('keeps the starter sectors quiet and restores their previously charted mysteries', () => {
    const space = new DeepSpace();
    const bounds = {
      x: -sectorSize,
      y: -sectorSize,
      width: sectorSize * 3,
      height: sectorSize * 3,
    };
    const starterEncounters = () =>
      space.contacts(bounds, context()).filter((entry) => entry.kind === 'encounter');
    expect(starterEncounters().map(({ id }) => id)).toEqual([ghost]);

    const id = 'encounter:beacon:-1:-1';
    const anchor = { x: -2950, y: -1550 };
    expect(encounterSite(id)).toMatchObject({ anchor, chartedOnly: true });
    expect(space.contact(id, context(anchor))).toBeUndefined();
    space.restore({
      version: 1,
      charted: [],
      entries: [
        {
          id,
          name: 'The Beacon',
          kind: 'encounter',
          position: anchor,
          findings: [{ method: 'scan', detail: 'The carrier was recorded before the relocation.' }],
        },
      ],
    });
    expect(starterEncounters().find((entry) => entry.id === id)?.position).toEqual(anchor);
  });

  it('only writes a new finding on an eligible in-range observation', () => {
    const space = new DeepSpace();
    expect(space.scan(ghost, context({ x: 10000, y: 20000 }))).toBe(false);
    expect(space.observe(ghost, context())).toBe(false);
    expect(space.recordContact(ghost, 'probe', context())).toBe(false);
    expect(space.scan(ghost, context())).toBe(true);
    expect(space.scan(ghost, context())).toBe(false);
    expect(space.readContact(ghost, context())?.canProbe).toBe(true);
    expect(space.recordContact(ghost, 'probe', context({ x: 9300, y: 4200 }, 80))).toBe(true);
    expect(space.recordContact(ghost, 'probe', context())).toBe(false);
    expect(space.recordContact(ghost, 'eva', context())).toBe(false);
    expect(space.entry(ghost)?.findings.map(({ method }) => method)).toEqual(['scan', 'probe']);
  });

  it('offers EVA when the hull is in range even if the ship anchor is farther away', () => {
    const space = new DeepSpace();
    const site = entryContext(beacon);
    const position = { x: site.position.x + 442, y: site.position.y };
    expect(space.scan(beacon, context(position))).toBe(true);
    expect(space.readContact(beacon, context(position))?.canEva).toBe(false);
    expect(space.readContact(beacon, context(position, 0, { evaGap: () => 110 }))?.canEva).toBe(
      true,
    );
  });

  it('leaves quiet regions empty until a formerly charted contact is restored', () => {
    const id = 'encounter:ghostSignal:-3:33';
    const oldSite = encounterSite(id);
    const radar = context(oldSite?.anchor);
    const bounds = {
      x: radar.position.x - 300,
      y: radar.position.y - 300,
      width: 600,
      height: 600,
    };
    const space = new DeepSpace();
    expect(oldSite?.chartedOnly).toBe(true);
    expect(space.contacts(bounds, radar).some((site) => site.id === id)).toBe(false);
    expect(space.scan(id, radar)).toBe(false);
    space.restore({
      version: 1,
      charted: [[33, -3, -3]],
      entries: [
        {
          id,
          name: 'Ghost Signal',
          kind: 'encounter',
          position: radar.position,
          findings: [{ method: 'scan', detail: 'An old distress signal.' }],
        },
      ],
    });
    expect(space.contacts(bounds, radar).find((site) => site.id === id)?.anchor).toEqual(
      radar.position,
    );
    expect(space.entry(id)?.findings).toHaveLength(1);
  });

  it('follows the ship as it moves, then leaves once with a permanent record', () => {
    const space = new DeepSpace();
    const first = entryContext(observer, 30);
    const second = context({ x: first.position.x + 300, y: first.position.y - 240 }, first.time);
    const lead = space.contact(observer, first);
    const followed = space.contact(observer, second);
    expect(lead?.state).toBe('tracking');
    expect(followed?.position.x).toBeCloseTo((lead?.position.x ?? 0) + 300);
    expect(followed?.position.y).toBeCloseTo((lead?.position.y ?? 0) - 240);
    expect(space.observe(observer, first)).toBe(true);
    expect(space.scan(observer, first)).toBe(true);
    expect(space.recordContact(observer, 'probe', first)).toBe(true);
    const restored = new DeepSpace();
    restored.restore(space.snapshot());
    expect(restored.contact(observer, entryContext(observer, 121))).toBeUndefined();
    expect(restored.entry(observer)?.findings).toHaveLength(3);
    expect(restored.recordContact(observer, 'probe', entryContext(observer, 150))).toBe(false);
  });

  it('mirrors the helm on radar and reveals a dormant giant through survey work', () => {
    const space = new DeepSpace();
    const original = space.contact(echo, entryContext(echo, 20, { heading: 0.6 }));
    const turning = space.contact(
      echo,
      entryContext(echo, 20, { heading: 0.8, velocity: { x: 60, y: -40 } }),
    );
    expect(original?.visible).toBe(false);
    expect(original?.heading).toBeCloseTo(0.6 + Math.PI);
    expect(turning?.heading).toBeCloseTo(0.8 + Math.PI);
    expect(turning?.position.x).toBeCloseTo((original?.position.x ?? 0) - 84);
    const site = entryContext(giant);
    expect(space.contact(giant, site)).toMatchObject({ name: 'Porous asteroid', state: 'dormant' });
    expect(space.observe(giant, site)).toBe(true);
    expect(space.entry(giant)?.name).toBe('Porous asteroid');
    expect(space.scan(giant, site)).toBe(true);
    expect(space.contact(giant, site)).toMatchObject({ name: 'Sleeping Giant', state: 'stirring' });
    expect(space.recordContact(giant, 'probe', site)).toBe(true);
    expect(space.contact(giant, site)?.state).toBe('awake');
  });

  it('retains each transmission fragment across reload and decodes once', () => {
    const initial = new DeepSpace();
    expect(initial.scan(transmission, entryContext(transmission, 22))).toBe(true);
    expect(initial.scan(transmission, entryContext(transmission, 26))).toBe(false);
    expect(initial.readContact(transmission, entryContext(transmission, 26))?.nextScanIn).toBe(8);
    expect(initial.decodeTransmission(transmission)).toBe(false);
    const resumed = new DeepSpace();
    resumed.restore(initial.snapshot());
    expect(resumed.scan(transmission, entryContext(transmission, 34))).toBe(true);
    expect(resumed.scan(transmission, entryContext(transmission, 46))).toBe(true);
    expect(resumed.scan(transmission, entryContext(transmission, 58))).toBe(false);
    expect(resumed.decodeTransmission(transmission)).toBe(true);
    expect(resumed.decodeTransmission(transmission)).toBe(false);
    const final = new DeepSpace();
    final.restore(resumed.snapshot());
    expect(final.entry(transmission)?.findings).toHaveLength(3);
    expect(final.entry(`${transmission}:decoded`)?.kind).toBe('history');
    expect(final.progress.decoded).toBe(1);
    expect(final.snapshot()).toEqual(resumed.snapshot());
  });
});

describe('local fauna ecology', () => {
  it('registers eight species and combines migration, feeding, and rest with light reactions', () => {
    expect(Object.keys(faunaCatalog)).toHaveLength(8);
    const site = faunaSite(lantern);
    if (!site) throw new Error('Lantern habitat missing');
    const states = new Set(
      Array.from(
        { length: 24 },
        (_, index) => faunaContact(site, context({ x: 4500, y: 4500 }, index * 8)).state,
      ),
    );
    expect(states).toEqual(new Set(['feeding', 'migrating', 'resting']));
    const makePass = (lights: boolean) => faunaContact(site, entryContext(lantern, 30, { lights }));
    const dim = makePass(false);
    const bright = makePass(true);
    expect(bright.state).toBe('observing');
    expect(bright.groupSize).toBeGreaterThan(20);
    const toShip = ({ position }: typeof dim) =>
      Math.hypot(position.x - site.anchor.x, position.y - site.anchor.y);
    expect(toShip(bright)).toBeLessThan(toShip(dim));
  });

  it('gives Ellie a reaction once per species and tracks the discovery', () => {
    const space = new DeepSpace();
    space.advance(1, entryContext(lantern, 1));
    const sighting = space.takeFaunaSighting();
    expect(sighting).toMatchObject({ id: lantern, name: 'Lantern Swarms' });
    expect(sighting?.reaction).toContain('Ellie');
    expect(space.takeFaunaSighting()).toBeUndefined();
    expect(space.observe(lantern, entryContext(lantern, 2))).toBe(false);
    expect(space.scan(lantern, entryContext(lantern, 2))).toBe(true);
    expect(space.progress.species).toBe(1);
    const loaded = new DeepSpace();
    loaded.restore(space.snapshot());
    loaded.advance(1, entryContext(lantern, 3));
    expect(loaded.progress.species).toBe(1);
    expect(loaded.takeFaunaSighting()).toBeUndefined();
  });

  it('keeps parasites attached on load and releases them after a throttle change', () => {
    const space = new DeepSpace();
    const near = entryContext(parasite, 10);
    const target = space.contact(parasite, near);
    if (!target) throw new Error('Parasite habitat missing');
    const ship = context(target.position, 10, { hullOffset: { x: 80, y: -30 } });
    space.advance(1, ship);
    const attached = space.contact(parasite, ship);
    expect(attached?.state).toBe('attached');
    expect(attached?.position).toEqual({ x: ship.position.x + 80, y: ship.position.y - 30 });
    const loaded = new DeepSpace();
    loaded.restore(space.snapshot());
    expect(loaded.contact(parasite, ship)).toEqual(attached);
    loaded.advance(1, { ...ship, time: 11, velocity: { x: 46, y: 0 } });
    expect(loaded.contact(parasite, ship)?.state).not.toBe('attached');
    loaded.advance(1, { ...ship, time: 12 });
    expect(loaded.contact(parasite, ship)?.state).not.toBe('attached');
  });

  it('locates crawlers on real asteroids and removes colonies from depleted rocks', () => {
    const space = new DeepSpace();
    const site = entryContext(crawler, 1);
    const target = space.contact(crawler, site);
    expect(target).toMatchObject({
      kind: 'fauna',
      type: 'crystalCrawler',
      rock: { id: 'asteroid' },
    });
    expect(space.contact(crawler, { ...site, rockAvailable: () => false })).toBeUndefined();
  });

  it('streams the same colonies in remote negative sectors without expanding planet-sized queries', () => {
    const bounds = { x: -4_000_000, y: -4_000_000, width: 10240, height: 10240 };
    expect(faunaSites(bounds)).toEqual(faunaSites(bounds));
    const all = { x: -4e8, y: -4e8, width: 8e8, height: 8e8 };
    expect(faunaSites(all).length).toBeLessThan(10);
  });
});

describe('discovery archive', () => {
  it('preserves charted positive and negative sectors with merged row spans', () => {
    const space = new DeepSpace();
    for (const x of [0, 2, 1, -1]) space.advance(1 / 30, context({ x: x * sectorSize, y: -95 }));
    expect(space.snapshot().charted).toContainEqual([-1, -1, 2]);
    const loaded = new DeepSpace();
    loaded.restore(space.snapshot());
    expect(loaded.hasSurveyed(1, -1)).toBe(true);
    expect(loaded.hasSurveyed(1, 0)).toBe(false);
    expect(loaded.hasSurveyed(-2, -1)).toBe(false);
    expect(loaded.hasSurveyIn(-64, -16, -1, 16)).toBe(true);
    expect(loaded.hasSurveyIn(-64, -16, -2, 16)).toBe(false);
    expect(loaded.hasSurveyIn(2, -1, 9, -1)).toBe(true);
  });

  it('adds unique physical survey findings and advances the archive with recovered artifacts', () => {
    const space = new DeepSpace();
    const artifact = {
      id: 'artifact|intro|receivers',
      name: 'Convoy Receiver',
      kind: 'artifact',
      position: { x: 1950, y: -2200 },
      method: 'eva',
      detail: 'A pilot’s call signs are scratched into the plate.',
    } as const;
    expect(space.progress.level).toBe(1);
    expect(space.recordSurvey(artifact)).toBe(true);
    expect(space.recordSurvey({ ...artifact, detail: 'second duplicate trophy' })).toBe(false);
    expect(space.progress).toMatchObject({ level: 2, artifacts: 1, surveys: 1 });
    expect(space.hasSurveyed(0, -1)).toBe(true);
    const loaded = new DeepSpace();
    loaded.restore(space.snapshot());
    expect(loaded.snapshot()).toEqual(space.snapshot());
  });

  it('rejects malformed archives without mutating the live save and accepts legacy absence', () => {
    const space = new DeepSpace();
    expect(space.scan(ghost, context())).toBe(true);
    const original = space.snapshot();
    expect(() =>
      space.restore({
        ...original,
        charted: [
          [0, 1, 1],
          [0, 1, 3],
        ],
      })).toThrow('Invalid chart order');
    expect(() =>
      space.restore({
        ...original,
        transmissions: [[transmission, { fragments: 3, lastScan: 0 }]],
      })).toThrow('Invalid signal survey');
    expect(space.snapshot()).toEqual(original);
    space.restore();
    expect(space.entries).toHaveLength(0);
    expect(space.hasSurveyed(0, -1)).toBe(false);
  });
});
