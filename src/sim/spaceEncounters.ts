import type {
  FloorTile,
  Rectangle,
} from './ship.ts';
import {
  biomeAt,
  type BiomeId,
} from './spaceBiomes.ts';
import {
  hashCoordinates,
  outerSpacePopulation,
  sectorCoordinateLimit,
  sectorSize,
  universeSeed,
  visibleSpaceCells,
} from './spaceCoordinates.ts';

export type EncounterId =
  | 'observer'
  | 'ghostSignal'
  | 'silentFleet'
  | 'echo'
  | 'impossiblePlanet'
  | 'sleepingGiant'
  | 'transmission'
  | 'movingStars'
  | 'beacon'
  | 'door';

export type SurveyMethod = 'observe' | 'scan' | 'probe' | 'eva';

type EncounterProfile = {
  readonly name: string;
  readonly radius: number;
  readonly groupSize: number;
  readonly description: string;
  readonly evidence: Readonly<Partial<Record<SurveyMethod, string>>>;
  readonly departure?: { readonly method: SurveyMethod; readonly duration: number };
};

export const encounterCatalog: Readonly<Record<EncounterId, EncounterProfile>> = {
  observer: {
    name: 'The Observer',
    radius: 41,
    groupSize: 1,
    description: 'A dark object keeps its distance. It changes course after the ship does.',
    departure: { method: 'probe', duration: 90 },
    evidence: {
      observe: 'Two mismatched lights swivel toward the bow whenever the ship changes course.',
      scan: 'The object keeps its range during a turn. Radar finds no exhaust, heat or radio.',
      probe: 'The probe finds a clear path, but its return film shows the ship from behind.',
    },
  },
  ghostSignal: {
    name: 'Ghost Signal',
    radius: 0,
    groupSize: 1,
    description: 'A human-sounding distress carrier comes from a patch of visually empty sky.',
    evidence: {
      scan: 'Someone asks for the hatch to be held open. The call repeats after nineteen seconds with the last word missing.',
      probe:
        'There is no transmitter. The wavefront points west-northwest toward a repeating beacon.',
    },
  },
  silentFleet: {
    name: 'Silent Fleet',
    radius: 2650,
    groupSize: 238,
    description: 'Hundreds of abandoned ships drift together with identical heading and velocity.',
    evidence: {
      observe: 'Large passenger ships form a loose wake behind rows of small escort craft.',
      scan: 'All vessels stopped radiating heat at the same instant. Their registry plates name the Pilgrim Convoy.',
      probe:
        'Each navigation computer points to a different sky, but the bearing is identical in every ship.',
      eva: 'A passenger manifest ends with an instruction to leave the engines running after arrival.',
    },
  },
  echo: {
    name: 'The Echo',
    radius: 0,
    groupSize: 1,
    description:
      'Radar follows a return with the same dimensions and thrust pattern as Callum’s ship.',
    departure: { method: 'scan', duration: 220 },
    evidence: {
      scan: 'The return reproduces the ship’s manoeuvres with its bow pointed the other way.',
      probe:
        'The echo copies the launch, then shows a second probe returning to an airlock that is already open.',
    },
  },
  impossiblePlanet: {
    name: 'Impossible Planet',
    radius: 1340,
    groupSize: 1,
    description: 'Hard edges come round the limb of a planet without ever meeting.',
    evidence: {
      observe: 'At least five sides go behind the horizon. Six come back into view.',
      scan: 'Radar maps a surface that encloses less volume than the probe’s surveyed atmosphere.',
      probe:
        'A closed circuit around an illuminated ridge returns the probe to the same ridge with its serial number reversed.',
    },
  },
  sleepingGiant: {
    name: 'Sleeping Giant',
    radius: 1030,
    groupSize: 1,
    description: 'A porous asteroid drifts through open space. Its shadow changes shape slowly.',
    departure: { method: 'probe', duration: 200 },
    evidence: {
      observe: 'Tiny plumes leave the surface at intervals that grow shorter as the object warms.',
      scan: 'The plumes are breathing vents. The return is saturated by a slow pulse from inside.',
      probe:
        'The surface opens to drink in scattered dust, then turns one enormous eye toward the probe.',
    },
  },
  transmission: {
    name: 'The Transmission',
    radius: 0,
    groupSize: 1,
    description:
      'A narrow carrier folds back on itself. Separate passes are needed to recover the message.',
    evidence: {
      scan: 'A packet of paired tones contains a repeating pause. The archive has split it from the carrier.',
      probe: 'An unpowered crystal relays the signal a fraction of a second before it receives it.',
    },
  },
  movingStars: {
    name: 'Moving Stars',
    radius: 9280,
    groupSize: 1,
    description: 'A smooth shadow advances across the starfield while nearby stars remain steady.',
    departure: { method: 'observe', duration: 170 },
    evidence: {
      observe:
        'The dark edge moves against parallax, then rolls over and hides an entire star cluster.',
      scan: 'The gravimeter records a weight on both sides of the shadow and nothing inside it.',
      probe:
        'The probe’s recording shows additional stars appearing for a moment inside the passing shadow.',
    },
  },
  beacon: {
    name: 'The Beacon',
    radius: 122,
    groupSize: 1,
    description: 'An old tower turns a narrow beam into the dark at precisely spaced intervals.',
    evidence: {
      observe: 'Reflected flashes travel down the body of the tower before the main beam fires.',
      scan: 'The carrier shares the distress signal’s nineteen-second interval. The time stamps are older than the hull.',
      probe:
        'Heat comes from a lattice of moving mirrors. The tower keeps time without an electrical supply.',
      eva: 'Behind an access plate, a Pilgrim technician scratched: “The light is for the ones coming back.”',
    },
  },
  door: {
    name: 'The Door',
    radius: 1910,
    groupSize: 1,
    description: 'A frame with no hinges or power source stands alone in open space.',
    evidence: {
      observe:
        'A rectangular gap opens onto the same stars on both sides. No frame member joins around the back.',
      scan: 'Both faces carry marks in the same direction. No maker’s signature matches the Ancient Gateway.',
      probe:
        'A probe passes through cleanly. Its memory records a second Callum asking for a course home.',
      eva: 'There is a warm handprint on the sill. It has five fingers and a thumb.',
    },
  },
};

const introductorySites = [
  { type: 'ghostSignal', anchor: { x: 840, y: -920 } },
  { type: 'observer', anchor: { x: -7200, y: -7600 }, legacy: { x: -300, y: -2100 } },
  { type: 'beacon', anchor: { x: -6900, y: -3180 }, legacy: { x: -2950, y: -1550 } },
  { type: 'sleepingGiant', anchor: { x: 10500, y: -1880 }, legacy: { x: 5300, y: -1840 } },
  { type: 'transmission', anchor: { x: -810, y: -7400 } },
  { type: 'impossiblePlanet', anchor: { x: 13250, y: -5600 } },
  { type: 'silentFleet', anchor: { x: -19500, y: -11150 } },
  { type: 'echo', anchor: { x: 29250, y: -12600 } },
  { type: 'door', anchor: { x: 35500, y: -21000 } },
  { type: 'movingStars', anchor: { x: -49000, y: -36000 } },
] satisfies readonly { type: EncounterId; anchor: FloorTile; legacy?: FloorTile }[];

const transmissions = [
  'The carrier contains an unanswered roll call from the Pilgrim Convoy.',
  'Two intervals encode the same bearing. The second packet is signed by the Choral Fold.',
  'The last interval is a reply, dated long before the roll call. Three parts now align in the archive.',
] as const;

export function transmissionFragment(index: number): string | undefined {
  return transmissions[index];
}

const encountersByBiome: Readonly<Record<BiomeId, readonly EncounterId[]>> = {
  theEmpty: ['ghostSignal', 'echo'],
  ironFields: ['ghostSignal', 'beacon'],
  frozenExpanse: ['silentFleet', 'ghostSignal'],
  violetNebula: ['ghostSignal', 'transmission'],
  theGraveyard: ['silentFleet', 'beacon'],
  emeraldClouds: ['sleepingGiant', 'transmission'],
  crimsonAbyss: ['impossiblePlanet', 'ghostSignal'],
  ancientTerritory: ['beacon', 'transmission', 'door'],
  livingSpace: ['sleepingGiant', 'transmission'],
  theSilence: ['movingStars', 'echo', 'door'],
  fracturedReality: ['impossiblePlanet', 'echo', 'door', 'movingStars'],
  goldenExpanse: ['beacon', 'ghostSignal'],
};

export type EncounterSite = {
  readonly id: string;
  readonly type: EncounterId;
  readonly anchor: FloorTile;
  readonly seed: number;
  readonly chartedOnly?: true;
};

export type EncounterState =
  | 'searching'
  | 'tracking'
  | 'drifting'
  | 'dormant'
  | 'stirring'
  | 'transmitting'
  | 'awake'
  | 'departing';

export type EncounterContact = EncounterSite & {
  readonly kind: 'encounter';
  readonly name: string;
  readonly position: FloorTile;
  readonly radius: number;
  readonly heading: number;
  readonly visible: boolean;
  readonly state: EncounterState;
  readonly groupSize: number;
  readonly phase: number;
};

const tau = Math.PI * 2;
const regionWidth = 9;
const cachedEncounterSites = new Map<string, EncounterSite | undefined>();
const siteMargin = 17_000;
const regionSpan = regionWidth * sectorSize;

function isEncounter(type: string): type is EncounterId {
  return Object.hasOwn(encounterCatalog, type);
}

function makeSite(type: EncounterId, anchor: FloorTile, seed: number): EncounterSite {
  const x = Math.floor(anchor.x / sectorSize);
  const y = Math.floor(anchor.y / sectorSize);
  return { id: `encounter:${type}:${x}:${y}`, type, anchor, seed };
}

const fixedSites = introductorySites.flatMap<EncounterSite>(({ type, anchor, legacy }, index) => {
  const seed = hashCoordinates(index, 0, universeSeed + 781);
  const site = makeSite(type, anchor, seed);
  // The original sites remain addressable for archived findings and their existing EVA routes.
  return legacy ? [site, { ...makeSite(type, legacy, seed), chartedOnly: true }] : [site];
});
const fixedById = new Map(fixedSites.map((site) => [site.id, site]));

function generateEncounter(regionX: number, regionY: number): EncounterSite | undefined {
  if (Math.abs(regionX) <= 1 && Math.abs(regionY) <= 1) return;
  const seed = hashCoordinates(regionX, regionY, universeSeed + 3701);
  const x = regionX * regionWidth + (seed % regionWidth);
  const y = regionY * regionWidth + ((seed >>> 9) % regionWidth);
  if (Math.abs(x) > sectorCoordinateLimit || Math.abs(y) > sectorCoordinateLimit) return;
  const anchor = {
    x: x * sectorSize + 1050 + ((seed >>> 2) % 1950),
    y: y * sectorSize + 1050 + ((seed >>> 14) % 1950),
  };
  const biome = biomeAt(anchor).primary.id;
  const threshold = biome === 'theSilence' ? 2 : biome === 'theEmpty' ? 4 : 7;
  const roll = hashCoordinates(x, y, universeSeed + 3702);
  if (roll % 10 >= threshold) return;
  const choices = encountersByBiome[biome];
  const type = choices[(roll >>> 8) % choices.length];
  if (!type) return;
  const site = makeSite(type, anchor, seed);
  return outerSpacePopulation(x, y, 654, 0.75) ? site : { ...site, chartedOnly: true };
}

function regionSite(x: number, y: number): EncounterSite | undefined {
  const key = String(x) + ':' + String(y);
  if (!cachedEncounterSites.has(key)) {
    if (cachedEncounterSites.size >= 96) {
      const oldest = cachedEncounterSites.keys().next().value;
      if (oldest !== undefined) cachedEncounterSites.delete(oldest);
    }
    cachedEncounterSites.set(key, generateEncounter(x, y));
  }
  return cachedEncounterSites.get(key);
}

export function encounterSite(id: string): EncounterSite | undefined {
  const fixed = fixedById.get(id);
  if (fixed) return fixed;
  const match = /^encounter:([a-zA-Z]+):(-?\d+):(-?\d+)$/.exec(id);
  const type = match?.[1];
  if (!type || !isEncounter(type)) return;
  const x = Number(match[2]);
  const y = Number(match[3]);
  if (Math.abs(x) > sectorCoordinateLimit || Math.abs(y) > sectorCoordinateLimit) return;
  const site = regionSite(Math.floor(x / regionWidth), Math.floor(y / regionWidth));
  return site?.id === id ? site : undefined;
}

export function encounterSites(bounds: Rectangle): readonly EncounterSite[] {
  const near = (point: FloorTile) =>
    point.x >= bounds.x - siteMargin &&
    point.y >= bounds.y - siteMargin &&
    point.x <= bounds.x + bounds.width + siteMargin &&
    point.y <= bounds.y + bounds.height + siteMargin;
  const sites = fixedSites.filter(({ anchor }) => near(anchor));
  for (const { x, y } of visibleSpaceCells(bounds, regionSpan, siteMargin)) {
    const site = regionSite(x, y);
    if (site && near(site.anchor)) sites.push(site);
  }
  return sites;
}

export function encounterContact(
  site: EncounterSite,
  time: number,
  ship: { position: FloorTile; velocity: FloorTile; heading?: number },
  findings: readonly SurveyMethod[],
  departure?: number,
): EncounterContact {
  const { anchor, type, seed } = site;
  const profile = encounterCatalog[type];
  const speed = Math.hypot(ship.velocity.x, ship.velocity.y);
  const direction = ship.heading ?? (speed > 1 ? Math.atan2(ship.velocity.y, ship.velocity.x) : 0);
  const bearing = (seed % 360) * (Math.PI / 180);
  const phase = (((time / 184 + seed / 4294967296) % 1) + 1) % 1;
  const theta = phase * tau;
  const shipDistance = Math.hypot(ship.position.x - anchor.x, ship.position.y - anchor.y);
  let position = { ...anchor };
  let heading = bearing;
  let state: EncounterState = 'dormant';
  let visible = true;

  switch (type) {
    case 'ghostSignal':
    case 'transmission':
      visible = false;
      state = 'transmitting';
      break;
    case 'observer': {
      const tracking = shipDistance < 3800;
      if (tracking) {
        const approach = Math.min(1, (3800 - shipDistance) / 1250);
        const angle = direction + Math.PI + Math.sin(theta) * 0.34;
        const onceFollowed = 820 + Math.sin(theta * 2) * 50;
        position = {
          x: anchor.x + approach * (ship.position.x + Math.cos(angle) * onceFollowed - anchor.x),
          y: anchor.y + approach * (ship.position.y + Math.sin(angle) * onceFollowed - anchor.y),
        };
        heading = Math.atan2(ship.position.y - position.y, ship.position.x - position.x);
      }
      state = tracking ? 'tracking' : 'searching';
      break;
    }
    case 'echo': {
      const approach = Math.max(0, Math.min(1, (5200 - shipDistance) / 1750));
      const echo = {
        x: ship.position.x + 870 - ship.velocity.x * 1.4,
        y: ship.position.y + 780 - ship.velocity.y * 1.4,
      };
      position = {
        x: anchor.x + (echo.x - anchor.x) * approach,
        y: anchor.y + (echo.y - anchor.y) * approach,
      };
      heading = direction + Math.PI;
      visible = false;
      state = 'tracking';
      break;
    }
    case 'silentFleet': {
      // A long shared drift rather than separate jitter for the individual wrecks.
      const drift = Math.sin(time / 1260 + bearing) * 1320;
      position = {
        x: anchor.x + Math.cos(bearing) * drift,
        y: anchor.y + Math.sin(bearing) * drift,
      };
      if (Math.cos(time / 1260 + bearing) < 0) heading += Math.PI;
      state = 'drifting';
      break;
    }
    case 'movingStars': {
      const drift = Math.sin(time / 770 + bearing) * 6550;
      position = {
        x: anchor.x + Math.cos(bearing) * drift,
        y: anchor.y + Math.sin(bearing) * drift,
      };
      heading = bearing + Math.PI / 2;
      state = 'drifting';
      break;
    }
    case 'sleepingGiant':
      heading = bearing + Math.sin(theta) * 0.13;
      position = { x: anchor.x + Math.sin(theta) * 112, y: anchor.y + Math.cos(theta) * 98 };
      state = findings.includes('probe')
        ? 'awake'
        : findings.includes('scan')
          ? 'stirring'
          : 'dormant';
      break;
    case 'beacon':
      state = 'transmitting';
      break;
    case 'impossiblePlanet':
      heading += Math.sin(theta) * 0.4;
      break;
    case 'door':
      break;
  }

  if (departure !== undefined && profile.departure) {
    const leaving = Math.max(0, 1 - (departure - time) / profile.departure.duration);
    const drift =
      leaving ** 2 * (type === 'movingStars' ? 4200 : type === 'sleepingGiant' ? 2600 : 1800);
    position = {
      x: position.x + Math.cos(bearing) * drift,
      y: position.y + Math.sin(bearing) * drift,
    };
    visible = visible && time < departure;
    if (leaving > 0.42) state = 'departing';
  }

  return {
    ...site,
    kind: 'encounter',
    name: type === 'sleepingGiant' && !findings.includes('scan') ? 'Porous asteroid' : profile.name,
    position,
    radius: profile.radius,
    heading,
    visible,
    state,
    groupSize: profile.groupSize,
    phase,
  };
}
