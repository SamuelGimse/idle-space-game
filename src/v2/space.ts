import {
  biomeProfileAt,
} from '../sim/spaceBiomes.ts';
import {
  sectorSize,
  spaceFraction,
} from '../sim/spaceCoordinates.ts';

export type Point = { x: number; y: number };
export type Ore = 'iron' | 'copper' | 'titanium';
export type Body = Point & {
  id: string;
  kind: Ore | 'wreck' | 'planet' | 'survey';
  name: string;
  stock: number;
  radius: number;
};
export const span = sectorSize / 4;
export function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
export function cell(p: Point) {
  return { x: Math.floor(p.x / span + 0.5), y: Math.floor(p.y / span + 0.5) };
}
export function profile(x: number, y: number) {
  return biomeProfileAt({ x: x * sectorSize, y: y * sectorSize });
}
export function isOre(kind: Body['kind']): kind is Ore {
  return kind === 'iron' || kind === 'copper' || kind === 'titanium';
}
type Sector = { bodies: Body[]; retired: Body | undefined };
const cache = new Map<string, Sector>();
export function sector(x: number, y: number) {
  return region(x, y).bodies;
}
// Keep a subset of the old survey sites so saved coordinates and IDs stay valid.
// Only the rarest signal in a five-sector neighbourhood can appear.
function surveySite(x: number, y: number) {
  const score = spaceFraction(x, y, 8146);
  if (Math.max(Math.abs(x), Math.abs(y)) <= 3 || score >= 0.006) return false;
  for (let j = -5; j <= 5; j++)
    for (let i = -5; i <= 5; i++) {
      if (spaceFraction(x + i, y + j, 8146) < score) return false;
    }
  return true;
}
function region(x: number, y: number) {
  const key = x + ',' + y;
  const cached = cache.get(key);
  if (cached) return cached;
  const home = x === 0 && y === 0;
  const biome = profile(x, y);
  const rand = (i: number) => spaceFraction(x, y, 8100 + i);
  const list: Body[] = [];
  function add(
    kind: Body['kind'],
    dx: number,
    dy: number,
    stock: number,
    radius: number,
    name: string,
    index = list.length,
  ) {
    list.push({
      kind,
      id: key + '/' + index,
      x: x * span + dx,
      y: y * span + dy,
      stock,
      radius,
      name,
    });
  }
  if (home) {
    add('iron', 341, 105, 18, 49, 'Iron');
    add('copper', -330, -241, 12, 39, 'Copper');
    // Keep the starting planet and survey IDs after retiring asteroids 2 and 3.
    add('planet', -515, -148, 3, 437, 'Svale', 4);
    add('survey', 105, -388, 1, 25, 'Signal anomaly', 5);
  } else {
    const { ironOre, copperOre, titaniumOre } = biome.resources;
    const count = 4 + Math.floor(rand(0) * 6);
    for (let i = 1; i <= count; i++) {
      const roll = rand(i) * (ironOre + copperOre + titaniumOre);
      const ore = roll < ironOre ? 'iron' : roll < ironOre + copperOre ? 'copper' : 'titanium';
      const size = 24 + rand(30 + i) * 28;
      add(
        ore,
        (rand(i + 10) - 0.5) * 855,
        (rand(i + 20) - 0.5) * 855,
        Math.floor(size * 0.55),
        size,
        ore[0]?.toUpperCase() + ore.slice(1),
      );
    }
    if (rand(41) < 0.023)
      add('wreck', (rand(42) - 0.5) * 800, (rand(43) - 0.5) * 800, 1, 46, 'Derelict');
    if (rand(44) < 0.22)
      add(
        'planet',
        350,
        -320,
        3,
        340 + rand(53) * 190,
        (biome.planetTypes[Math.floor(rand(45) * biome.planetTypes.length)] ?? 'ice') + ' world',
      );
    // Reconstruct the old save's candidate here. surveySite below controls new sightings.
    if (rand(46) < 0.38)
      add(
        'survey',
        -320,
        320,
        1,
        29,
        rand(47) < 0.34
          ? 'Ancient ruins'
          : rand(47) < 0.64
            ? 'Signal anomaly'
            : (biome.fauna[0]?.replace(/([A-Z])/g, ' $1') ?? 'Space fauna'),
      );
  }
  // Assign legacy ids before thinning the field. Removed rocks cannot shift a
  // previous save's depleted stock or completed survey to another contact.
  const sparse: Body[] = [];
  let retired: Body | undefined;
  const budget = home ? 2 : rand(55) < 0.32 ? 0 : rand(56) < 0.52 ? 1 : 2;
  for (const body of list) {
    if (isOre(body.kind)) {
      if (sparse.length >= budget) continue;
      if (!home && (Math.abs(body.x - x * span) > 320 || Math.abs(body.y - y * span) > 320))
        continue;
      if (sparse.some((other) => distance(body, other) < 380)) continue;
    } else if (body.kind === 'planet' && !home && !planetSite(x, y)) continue;
    if (body.kind === 'survey' && !surveySite(x, y)) {
      retired = body;
      continue;
    }
    sparse.push(body);
  }
  if (cache.size > 256) cache.clear();
  const entry = { bodies: sparse, retired };
  cache.set(key, entry);
  return entry;
}
// Keep only the strongest candidate within three sectors in every direction.
function planetSite(x: number, y: number) {
  if (Math.max(Math.abs(x), Math.abs(y)) < 4) return false;
  const score = spaceFraction(x, y, 8144);
  for (let j = -3; j <= 3; j++)
    for (let i = -3; i <= 3; i++) {
      if (spaceFraction(x + i, y + j, 8144) < score) return false;
    }
  return true;
}
export function vicinity(p: Point, depth = 1, knownSurvey?: (id: string) => boolean) {
  const c = cell(p);
  const result: Body[] = [];
  for (let j = -depth; j <= depth; j++)
    for (let i = -depth; i <= depth; i++) {
      const { bodies, retired } = region(c.x + i, c.y + j);
      result.push(...bodies);
      if (retired && knownSurvey?.(retired.id)) result.push(retired);
    }
  return result;
}
