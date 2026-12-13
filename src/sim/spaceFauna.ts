import type {
  FloorTile,
  Rectangle,
} from './ship.ts';
import {
  biomeAt,
} from './spaceBiomes.ts';
import {
  hashCoordinates,
  outerSpacePopulation,
  sectorCoordinateLimit,
  sectorSize,
  universeSeed,
  visibleSpaceCells,
} from './spaceCoordinates.ts';
import type {
  SurveyMethod,
} from './spaceEncounters.ts';
import {
  chartedCompactSector,
  type SpaceTarget,
  spaceTargets,
} from './universe.ts';

export type FaunaId =
  | 'jellyfish'
  | 'voidRay'
  | 'crystalCrawler'
  | 'starWhale'
  | 'lanternSwarm'
  | 'hullParasite'
  | 'nebulaSerpent'
  | 'leviathan';

type FaunaProfile = {
  readonly name: string;
  readonly radius: number;
  readonly herd: readonly [number, number];
  readonly roam: number;
  readonly cycle: number;
  readonly light: 'drawn' | 'wary' | 'indifferent';
  readonly description: string;
  readonly reaction: string;
  readonly sample: { readonly name: string; readonly detail: string };
  readonly evidence: Readonly<Partial<Record<SurveyMethod, string>>>;
};

export const faunaCatalog: Readonly<Record<FaunaId, FaunaProfile>> = {
  jellyfish: {
    name: 'Space Jellyfish',
    radius: 66,
    herd: [4, 10],
    roam: 525,
    cycle: 180,
    light: 'wary',
    description:
      'A group of translucent bells drifts from cloud to cloud, trailing combs of light.',
    reaction: 'Ellie counts the bells at the glass. “That one forgot its tail.”',
    sample: {
      name: 'Jellyfish bell gel',
      detail:
        'A fleck of bell gel keeps pulsing in step with the group, even inside the sealed vial.',
    },
    evidence: {
      observe:
        'The group alternates between drifting with its bells closed and spreading them to filter dust.',
      scan: 'Each bell shares charge with its neighbours. The group senses a sudden rise in hull light before turning.',
      probe:
        'The combs sift charged particles from the clouds. An older bell intercepts the glare while the others feed behind it.',
    },
  },
  voidRay: {
    name: 'Void Rays',
    radius: 124,
    herd: [1, 3],
    roam: 640,
    cycle: 215,
    light: 'indifferent',
    description: 'Broad fins and long streamers turn slowly in the ship’s wake.',
    reaction: 'Ellie holds her arms out and leans with the ray until it passes the window.',
    sample: {
      name: 'Void ray fin filament',
      detail: 'The filament curls toward the ship’s artificial gravity one strand at a time.',
    },
    evidence: {
      observe:
        'The rays ride shallow gravity gradients. One makes a wide circuit to look back at the ship.',
      scan: 'The long fins are ribbed with conductive fibres that shear dust into slow arcs.',
      probe: 'A ray closes its fins to sleep at the bottom of a drift and wakes before the turn.',
    },
  },
  crystalCrawler: {
    name: 'Crystal Crawlers',
    radius: 28,
    herd: [6, 15],
    roam: 30,
    cycle: 95,
    light: 'wary',
    description: 'Jointed glints march along an asteroid face and disappear behind its chips.',
    reaction: 'Ellie follows one with her finger. “It’s taking the shiny bits home.”',
    sample: {
      name: 'Crystal crawler plate grains',
      detail:
        'The living grains keep aligning with the crystal seams of the asteroid they came from.',
    },
    evidence: {
      observe:
        'Small bodies crawl over a real asteroid face, pausing at breaks in the rock to feed.',
      scan: 'They wear fresh crystal grains under their plates. The empty shells are pressed into the face behind them.',
      probe:
        'The youngest crawlers pass flakes to older ones seeking a sheltered seam on the dark face.',
    },
  },
  starWhale: {
    name: 'Star Whales',
    radius: 412,
    herd: [1, 2],
    roam: 1200,
    cycle: 435,
    light: 'indifferent',
    description: 'Enormous backs rise out of the dark in slow, deliberate crossings.',
    reaction: 'Ellie stops talking until the last flank has passed. “Can we go where it’s going?”',
    sample: {
      name: 'Star whale keel fluid',
      detail: 'Charged bubbles line up in the vial at the same interval as the whale’s low call.',
    },
    evidence: {
      observe:
        'One whale rolls before a crossing and the rest follow. Their route predates the nearby wrecks.',
      scan: 'Their translucent keels concentrate charged gas in long pockets beneath the skin.',
      probe:
        'A heartlike pulse travels down the migration line. Animals beyond scanner range reply in sequence.',
    },
  },
  lanternSwarm: {
    name: 'Lantern Swarms',
    radius: 78,
    herd: [25, 54],
    roam: 165,
    cycle: 108,
    light: 'drawn',
    description: 'Dozens of tiny flashes fold into a tight knot and open as the light changes.',
    reaction: 'Ellie presses both palms to the glass. “Look, it’s got little lights like us.”',
    sample: {
      name: 'Lantern swarm glow fluid',
      detail: 'The sealed sample flashes twice whenever the swarm answers across the dark.',
    },
    evidence: {
      observe:
        'A loose cloud of pinpricks draws close when lit and circles before breaking into smaller knots.',
      scan: 'Different individuals flash in pairs. The pauses carry further than the light itself.',
      probe:
        'The adults lead each knot to a warmer dust pocket and the smallest lanterns feed first.',
    },
  },
  hullParasite: {
    name: 'Hull Parasites',
    radius: 15,
    herd: [2, 6],
    roam: 130,
    cycle: 134,
    light: 'drawn',
    description:
      'Tiny segmented shapes steer toward warm metal and grip it with their hooked feet.',
    reaction: 'Ellie spots a cluster near the rim of the window. “It’s trying to climb in.”',
    sample: {
      name: 'Hull parasite seam residue',
      detail: 'An iridescent thread from the parasite’s foot brightens beside warm ship metal.',
    },
    evidence: {
      observe: 'The parasites cluster around seams and unfold only while the metal stays warm.',
      scan: 'They collect condensate from the surface. Sharp acceleration makes their grip release.',
      eva: 'Callum frees the cluster without damaging the hull. They drift away and curl into bright beads.',
    },
  },
  nebulaSerpent: {
    name: 'Nebula Serpents',
    radius: 248,
    herd: [1, 3],
    roam: 960,
    cycle: 255,
    light: 'wary',
    description:
      'A string of dark coils slips through the cloud, lit briefly where it passes the bright edges.',
    reaction: 'Ellie whispers “There’s more behind it” as the last coil comes into view.',
    sample: {
      name: 'Nebula serpent scale dust',
      detail:
        'Each dark grain scatters the colors of the cloud in the same order as the serpent’s feeding trail.',
    },
    evidence: {
      observe:
        'Each animal threads a route through the gas and folds back along the same trail to feed.',
      scan: 'The folds disperse light like the gas itself. Strong nearby lights scatter the loose group.',
      probe: 'Old feeding trails contain dormant eggs that open only when the cloud thickens.',
    },
  },
  leviathan: {
    name: 'Leviathans',
    radius: 14800,
    herd: [1, 1],
    roam: 3700,
    cycle: 1800,
    light: 'indifferent',
    description: 'A living contour bigger than any nearby world moves almost too slowly to notice.',
    reaction:
      'Ellie falls quiet. After a while she asks if it can see the ship from all the way over there.',
    sample: {
      name: 'Leviathan living skin',
      detail:
        'Microscopic bands in the vial repeat the cadence of the currents that cross the leviathan’s flank.',
    },
    evidence: {
      observe:
        'The limb changes shape. Light from the far edge arrives seconds after the near edge has moved.',
      scan: 'Currents beneath the skin move in long bands. The oldest scars match the spacing of entire planetary orbits.',
      probe:
        'The probe follows a scar until its battery turns it back. The same low pulse continues beyond the end of the recording.',
    },
  },
};

export type FaunaState = 'feeding' | 'resting' | 'migrating' | 'observing' | 'fleeing' | 'attached';

export type FaunaSite = {
  readonly id: string;
  readonly type: FaunaId;
  readonly anchor: FloorTile;
  readonly seed: number;
  readonly rock?: SpaceTarget;
  readonly chartedOnly?: true;
};

export type FaunaContact = FaunaSite & {
  readonly kind: 'fauna';
  readonly name: string;
  readonly position: FloorTile;
  readonly radius: number;
  readonly heading: number;
  readonly visible: boolean;
  readonly state: FaunaState;
  readonly groupSize: number;
  readonly phase: number;
  readonly sampling?: true;
};

export type FaunaSampleWork = {
  readonly kind: 'sample';
  readonly targetId: string;
  readonly time: number;
  readonly lights: boolean;
  readonly attached: boolean;
};

export function validFaunaSample(work: FaunaSampleWork): boolean {
  return (
    Number.isFinite(work.time) &&
    work.time >= 0 &&
    typeof work.lights === 'boolean' &&
    typeof work.attached === 'boolean'
  );
}

export type FaunaContext = {
  readonly position: FloorTile;
  readonly velocity: FloorTile;
  readonly heading?: number;
  readonly time: number;
  readonly lights?: boolean;
  readonly rocks?: readonly SpaceTarget[];
  readonly rockAvailable?: (id: string) => boolean;
  readonly hullOffset?: FloorTile;
  readonly sample?: FaunaSampleWork;
};

const tau = Math.PI * 2;
export const faunaArtRadius = 58;
const regionWidth = 4;
const regionSpan = sectorSize * regionWidth;
const margin = 20_000;
const cachedSites = new Map<string, FaunaSite | undefined>();

const starterRock = spaceTargets.find(({ id }) => id === 'asteroid');
const fixedSites = [
  makeSite('lanternSwarm', { x: -425, y: -510 }, universeSeed + 185),
  makeSite('voidRay', { x: -2110, y: -955 }, universeSeed + 539),
  ...(starterRock
    ? [makeSite('crystalCrawler', starterRock.position, universeSeed + 954, starterRock)]
    : []),
  makeSite('jellyfish', { x: 4775, y: -4010 }, universeSeed + 644),
  makeSite('hullParasite', { x: -995, y: 1530 }, universeSeed + 957),
  makeSite('nebulaSerpent', { x: 8650, y: -9840 }, universeSeed + 714),
  makeSite('starWhale', { x: -13910, y: -8495 }, universeSeed + 183),
  makeSite('leviathan', { x: -248850, y: 119990 }, universeSeed + 514),
];
const fixedById = new Map(fixedSites.map((site) => [site.id, site]));

function makeSite(type: FaunaId, anchor: FloorTile, seed: number, rock?: SpaceTarget): FaunaSite {
  const x = Math.floor(anchor.x / sectorSize);
  const y = Math.floor(anchor.y / sectorSize);
  return { id: `fauna:${type}:${x}:${y}`, type, anchor, seed, ...(rock ? { rock } : {}) };
}

function generateFauna(regionX: number, regionY: number): FaunaSite | undefined {
  // The starter ecology has deliberate habitats clear of the Svale route.
  if (Math.abs(regionX) <= 1 && Math.abs(regionY) <= 1) return;
  const seed = hashCoordinates(regionX, regionY, universeSeed + 540);
  const x = regionX * regionWidth + (seed % regionWidth);
  const y = regionY * regionWidth + ((seed >>> 7) % regionWidth);
  if (Math.abs(x) > sectorCoordinateLimit || Math.abs(y) > sectorCoordinateLimit) return;
  const anchor = { x: (x + 0.52) * sectorSize, y: (y + 0.48) * sectorSize };
  const { primary, secondary, blend } = biomeAt(anchor);
  const choice = hashCoordinates(x, y, universeSeed + 542);
  const profile = (choice % 100) / 100 < blend ? secondary : primary;
  const availability = profile.fauna;
  if (availability.length === 0) return;
  const type = availability[(choice >>> 12) % availability.length];
  if (!type || (type === 'leviathan' ? choice % 111 !== 0 : choice % 5 >= 3)) return;
  // Keep previously charted habitats on their original asteroid.
  const rock =
    type === 'crystalCrawler'
      ? chartedCompactSector(x, y).find(({ kind }) => kind === 'asteroid')
      : undefined;
  if (type === 'crystalCrawler' && !rock) return;
  const site = makeSite(type, rock?.position ?? anchor, seed, rock);
  return outerSpacePopulation(x, y, 655, 0.77) ? site : { ...site, chartedOnly: true };
}

function regionFauna(x: number, y: number): FaunaSite | undefined {
  const key = `${x}:${y}`;
  if (!cachedSites.has(key)) {
    if (cachedSites.size >= 256) {
      const oldest = cachedSites.keys().next().value;
      if (oldest !== undefined) cachedSites.delete(oldest);
    }
    cachedSites.set(key, generateFauna(x, y));
  }
  return cachedSites.get(key);
}

export function faunaSite(id: string): FaunaSite | undefined {
  const fixed = fixedById.get(id);
  if (fixed) return fixed;
  const match = /^fauna:([a-zA-Z]+):(-?\d+):(-?\d+)$/.exec(id);
  const type = match?.[1];
  if (!type || !Object.hasOwn(faunaCatalog, type)) return;
  const x = Number(match[2]);
  const y = Number(match[3]);
  if (Math.abs(x) > sectorCoordinateLimit || Math.abs(y) > sectorCoordinateLimit) return;
  const site = regionFauna(Math.floor(x / regionWidth), Math.floor(y / regionWidth));
  return site?.id === id ? site : undefined;
}

export function faunaSites(bounds: Rectangle): readonly FaunaSite[] {
  const near = (point: FloorTile) =>
    point.x >= bounds.x - margin &&
    point.y >= bounds.y - margin &&
    point.x <= bounds.x + bounds.width + margin &&
    point.y <= bounds.y + bounds.height + margin;
  const sites = fixedSites.filter(({ anchor }) => near(anchor));
  for (const { x, y } of visibleSpaceCells(bounds, regionSpan, margin)) {
    const site = regionFauna(x, y);
    if (site && near(site.anchor)) sites.push(site);
  }
  return sites;
}

export function faunaContact(
  site: FaunaSite,
  context: FaunaContext,
  attached = false,
): FaunaContact {
  const { type, anchor, seed, rock } = site;
  const { position: ship } = context;
  const sample = context.sample?.targetId === site.id ? context.sample : undefined;
  const lights = sample?.lights ?? context.lights ?? true;
  const time = sample?.time ?? context.time;
  const onHull = sample?.attached ?? attached;
  const profile = faunaCatalog[type];
  const phaseSeed = (hashCoordinates(seed, 82, universeSeed) % 10000) / 10000;
  const phase = (time / profile.cycle + phaseSeed) % 1;
  const angle = phase * tau;
  // Each leg has a calm stretch for rest and feeding, then covers ground on the far side.
  const path = angle - 0.63 * Math.sin(angle - Math.PI / 3);
  const direction = ((seed >>> 7) % 360) * (Math.PI / 180);
  const drift = profile.roam + (rock?.radius ?? 0);
  const x = drift * Math.cos(path);
  const y = drift * (rock ? 1 : 0.56) * Math.sin(path + 0.1 * Math.sin(path * 3));
  let position = {
    x: anchor.x + x * Math.cos(direction) - y * Math.sin(direction),
    y: anchor.y + x * Math.sin(direction) + y * Math.cos(direction),
  };
  let heading = Math.atan2(Math.cos(path) * 0.56, -Math.sin(path)) + direction;
  let state: FaunaState = phase < 0.19 ? 'resting' : phase < 0.46 ? 'feeding' : 'migrating';
  const radius = Math.round(profile.radius * (0.85 + (seed % 30) / 100));
  const dx = ship.x - position.x;
  const dy = ship.y - position.y;
  const distance = Math.max(1, Math.hypot(dx, dy));
  const speed = sample ? 0 : Math.hypot(context.velocity.x, context.velocity.y);
  const responseDistance = radius + (type === 'leviathan' ? 1700 : 460);
  if (onHull) {
    const offset = context.hullOffset ?? { x: 112, y: -46 };
    position = { x: ship.x + offset.x, y: ship.y + offset.y };
    heading = context.heading ?? 0;
    state = 'attached';
  } else if (distance < responseDistance && !rock) {
    const approach = (1 - distance / responseDistance) ** 2;
    const fleeing = profile.light === 'wary' && (lights || speed > 65);
    const drawn = profile.light === 'drawn' && lights;
    const movement = fleeing ? -190 : drawn ? 164 : 35;
    position = {
      x: position.x + (dx / distance) * movement * approach,
      y: position.y + (dy / distance) * movement * approach,
    };
    heading = Math.atan2(dy, dx) + (fleeing ? Math.PI : 0);
    state = fleeing ? 'fleeing' : 'observing';
  }

  return {
    ...site,
    kind: 'fauna',
    name: profile.name,
    position,
    radius,
    heading,
    visible:
      !!sample ||
      !rock ||
      (context.rockAvailable?.(rock.id) ??
        (!context.rocks || context.rocks.some(({ id }) => id === rock.id))),
    state: sample && !onHull ? 'observing' : state,
    ...(sample ? { sampling: true as const } : {}),
    groupSize: profile.herd[0] + (seed % (profile.herd[1] - profile.herd[0] + 1)),
    phase,
  };
}

export function serpentSection(part: number, time: number, large: boolean) {
  const offset = part / (large ? 30 : 24);
  return {
    x: 46 - offset * (large ? 94 : 88),
    y: Math.sin(time * 0.87 - offset * (large ? 9.4 : 8.8)) * (5 + offset * (large ? 9 : 17)),
    girth: 1 + (1 - offset) ** 0.58 * (large ? 15 : 7),
  };
}

const sampleBody: Record<
  Exclude<FaunaId, 'nebulaSerpent' | 'leviathan'>,
  readonly [number, number]
> = {
  jellyfish: [10, 9],
  voidRay: [32, 12],
  crystalCrawler: [9, 5],
  starWhale: [39, 14],
  lanternSwarm: [1, 1],
  hullParasite: [8, 5],
};

/** A skin point on a held specimen, in the same pose used by the exterior renderer. */
export function faunaSamplePoint(contact: FaunaContact, ship: FloorTile): FloorTile {
  const scale = contact.radius / faunaArtRadius;
  const cos = Math.cos(contact.heading);
  const sin = Math.sin(contact.heading);
  const x = (ship.x - contact.position.x) / scale;
  const y = (ship.y - contact.position.y) / scale;
  const observer = { x: x * cos + y * sin, y: -x * sin + y * cos };
  const edge = (x: number, y: number, width: number, height: number) => {
    const angle = Math.atan2((observer.y - y) / height, (observer.x - x) / width);
    return { x: x + width * Math.cos(angle), y: y + height * Math.sin(angle) };
  };
  let point: FloorTile;
  if (contact.type === 'leviathan' || contact.type === 'nebulaSerpent') {
    const large = contact.type === 'leviathan';
    let nearest = Infinity;
    point = { x: 0, y: 0 };
    for (let part = 0; part <= (large ? 30 : 24); part++) {
      const { x, y, girth } = serpentSection(part, contact.phase * tau, large);
      const candidate = edge(x, y, girth, girth * 0.9);
      const distance = Math.hypot(observer.x - candidate.x, observer.y - candidate.y);
      if (distance >= nearest) continue;
      point = candidate;
      nearest = distance;
    }
  } else {
    const [width, height] = sampleBody[contact.type];
    point = edge(0, 0, width, height);
  }
  return {
    x: contact.position.x + scale * (point.x * cos - point.y * sin),
    y: contact.position.y + scale * (point.x * sin + point.y * cos),
  };
}
