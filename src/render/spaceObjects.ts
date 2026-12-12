import {
  type MiningImpact,
  miningImpactLifetime,
} from '../sim/miningCannon.ts';
import type {
  FloorTile,
} from '../sim/ship.ts';
import type {
  SpaceTarget,
} from '../sim/universe.ts';
import {
  block,
  generator,
  halo,
  type Surface,
} from './pixels.ts';
import {
  makeSpaceSprite,
  rockAppearanceCount,
  spaceSpriteCenter,
  wreckAppearances,
} from './spaceObjectArt.ts';

const twoPi = Math.PI * 2;
const rocks = ['#716057', '#9a795e', '#504b4a'] as const;
const panels = ['#5c6260', '#846f5d', '#47444a'] as const;

type Particle = {
  angle: number;
  radius: number;
  phase: number;
  drift: number;
};

type SpaceSprite = {
  image: HTMLCanvasElement;
  angle: number;
  beacon: FloorTile | null;
  particles: readonly Particle[];
  phase: number;
};

const sprites = new Map<string, SpaceSprite>();

function objectSeed(id: string): number {
  let value = 2166136261;
  for (let index = 0; index < id.length; index++)
    value = Math.imul(value ^ id.charCodeAt(index), 16777619);
  return value >>> 0;
}

function appearance(target: SpaceTarget): SpaceSprite {
  const cached = sprites.get(target.id);
  if (cached) return cached;
  const seed = objectSeed(target.id);
  const random = generator(seed);
  const wreck = target.kind === 'wreck';
  const starter = target.id === 'wreck' || target.id === 'asteroid';
  const shape = starter
    ? 0
    : wreck
      ? 1 + (seed % (wreckAppearances.length - 1))
      : seed % rockAppearanceCount;
  const style: SpaceSprite = {
    image: makeSpaceSprite(wreck ? 'wreck' : 'asteroid', shape, seed, starter),
    angle: starter ? 0 : (0.5 - random()) * (wreck ? 1.75 : 4.5),
    beacon: wreck ? (wreckAppearances[shape] ?? wreckAppearances[0]).beacon : null,
    phase: random() * 4,
    particles: Array.from({ length: wreck ? 8 : 10 }, () => ({
      angle: random() * twoPi,
      radius: 44 + random() * 14,
      phase: random(),
      drift: 4 + random() * 8,
    })),
  };
  if (sprites.size >= 128) {
    const oldest = sprites.keys().next().value;
    if (oldest !== undefined) sprites.delete(oldest);
  }
  sprites.set(target.id, style);
  return style;
}

function overviewRadius(zoom: number): number {
  return Math.min(27, 9 + zoom * 65);
}

export function spaceObjectRadius(target: SpaceTarget, zoom: number): number {
  if (target.kind === 'planet') return target.radius * zoom;
  const scale = target.kind === 'wreck' && target.radius >= 80 ? 1.14 : 1.52;
  return Math.max(target.radius * zoom * scale, overviewRadius(zoom));
}

/** Pad the physical query so larger artwork and loose debris do not pop at viewport edges. */
export function spaceObjectPadding(zoom: number): number {
  return Math.max(130, (1.55 * overviewRadius(zoom)) / zoom);
}

function paintDrift(c: Surface, art: SpaceSprite, wreck: boolean, time: number, pixel: number) {
  const colors = wreck ? panels : rocks;
  for (const [index, particle] of art.particles.entries()) {
    const phase = time / (wreck ? 12 : 16) + particle.phase;
    const distance = particle.radius + Math.sin(phase * twoPi) * particle.drift;
    const spread = particle.angle + Math.sin(phase) * 0.21;
    const x = Math.cos(spread) * distance;
    const y = Math.sin(spread) * distance;
    const color = colors[index % colors.length] ?? colors[0];
    const wide = wreck && index % 4 === 0;
    const size = Math.max(pixel, index % 3 === 0 ? 3 : 1);
    c.globalAlpha = 0.36 + 0.32 * (0.5 + Math.sin(phase * twoPi) * 0.5);
    block(c, x, y, wide ? size * 2 : size, size, color);
    if (wide) block(c, x + size, y - size, size, size, color);
  }
  c.globalAlpha = 1;
}

function paintBreach(c: Surface, beacon: FloorTile, time: number, pixel: number, phase: number) {
  const x = beacon.x - spaceSpriteCenter;
  const y = beacon.y - spaceSpriteCenter;
  const pulse = (time + phase) % 4.2;
  if (pulse > 0.9) return;
  halo(c, x, y, 7 + pulse * 8, '#e7a66e', 0.36 * (1 - pulse));
  for (let spark = 0; spark < 7; spark++) {
    const age = pulse - spark * 0.069;
    if (age < 0 || age > 0.55) continue;
    const side = spark % 2 === 0 ? 1 : -1;
    c.globalAlpha = 1 - age / 0.55;
    block(
      c,
      x + (6 + spark * 4) * age,
      y + side * (5 + spark * 4) * age,
      Math.max(2, pixel),
      pixel,
      spark % 3 === 0 ? '#ffdfac' : '#d88859',
    );
  }
  c.globalAlpha = 1;
}

export function paintSpaceObject(
  c: Surface,
  target: SpaceTarget,
  point: FloorTile,
  radius: number,
  time: number,
  reducedEffects: boolean,
  salvaged: boolean,
): void {
  const art = appearance(target);
  const scale = radius / spaceSpriteCenter;
  const pixel = Math.max(1, 1 / scale);
  c.save();
  c.translate(Math.round(point.x), Math.round(point.y));
  c.rotate(art.angle);
  c.scale(scale, scale);
  if (!reducedEffects) paintDrift(c, art, target.kind === 'wreck', time, pixel);
  c.drawImage(art.image, -spaceSpriteCenter, -spaceSpriteCenter);
  if (!reducedEffects && art.beacon && !salvaged)
    paintBreach(c, art.beacon, time, pixel, art.phase);
  c.restore();
}

export function paintMiningImpact(
  c: Surface,
  impact: MiningImpact,
  point: FloorTile,
  zoom: number,
): void {
  const age = impact.age / miningImpactLifetime;
  const random = generator(impact.id + 491);
  const scale = Math.max(0.6, zoom);
  const count = impact.shattered ? 18 : 9;
  c.save();
  if (age < 0.45) halo(c, point.x, point.y, (7 + age * 20) * scale, '#e7af77', 0.4 * (1 - age));
  for (let i = 0; i < count; i++) {
    const angle = random() * twoPi;
    const distance = (3 + random() * (impact.shattered ? 46 : 21)) * (1 - (1 - age) ** 2) * scale;
    const x = point.x + Math.cos(angle) * distance;
    const y = point.y + Math.sin(angle) * distance;
    c.globalAlpha = (1 - age) * (0.35 + random() * 0.65);
    const size = Math.max(1, scale * (i % 3 === 0 ? 2 : 1));
    block(c, x, y, size, size, i % 4 === 0 ? '#ffe2b1' : i % 2 === 0 ? '#cd946a' : '#88776d');
  }
  c.restore();
}
