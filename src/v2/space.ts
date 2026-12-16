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
const cache = new Map<string, Body[]>();
export function sector(x: number, y: number) {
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
  ) {
    list.push({
      kind,
      id: key + '/' + list.length,
      x: x * span + dx,
      y: y * span + dy,
      stock,
      radius,
      name,
    });
  }
  if (home) {
    add('iron', 347, -82, 18, 49, 'Iron');
    add('copper', -375, 164, 12, 39, 'Copper');
    add('iron', -246, -235, 16, 32, 'Iron');
    add('iron', 278, 266, 16, 44, 'Iron');
    add('planet', -429, -160, 3, 64, 'Svale');
    add('survey', 389, 275, 1, 25, 'Signal anomaly');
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
        90,
        (biome.planetTypes[Math.floor(rand(45) * biome.planetTypes.length)] ?? 'ice') + ' world',
      );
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
  if (cache.size > 256) cache.clear();
  cache.set(key, list);
  return list;
}
export function vicinity(p: Point) {
  const c = cell(p);
  const result: Body[] = [];
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) result.push(...sector(c.x + i, c.y + j));
  return result;
}
