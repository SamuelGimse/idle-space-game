import {
  type MiningImpact,
  miningImpactLifetime,
} from '../sim/miningCannon.ts';
import type {
  FloorTile,
} from '../sim/ship.ts';
import {
  largestWreckRadius,
  type SpaceTarget,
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
  spaceSpriteSize,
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
    image: makeSpaceSprite(
      target.kind === 'comet' ? 'comet' : wreck ? 'wreck' : 'asteroid',
      shape,
      seed,
      starter,
    ),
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

export function spaceObjectExtent(target: SpaceTarget, radius: number): number {
  if (target.kind === 'comet') return radius * 3;
  return target.kind === 'planet' ? radius : radius * 1.55;
}

/** Pad the physical query so larger artwork and loose debris do not pop at viewport edges. */
export function spaceObjectPadding(zoom: number): number {
  return Math.max(largestWreckRadius, (3 * overviewRadius(zoom)) / zoom);
}

export function paintTargetHealth(
  c: Surface,
  target: SpaceTarget,
  point: FloorTile,
  radius: number,
  remaining: number,
): void {
  const width = Math.round(Math.max(34, Math.min(78, radius * 1.15)));
  const left = Math.round(point.x - width / 2);
  const top = Math.round(point.y - radius - 9);
  block(c, left - 1, top - 1, width + 2, 7, '#101820');
  block(c, left, top, width, 5, '#806454');
  block(c, left + 1, top + 1, width - 2, 3, '#251d21');
  const filled = Math.round((width - 2) * remaining);
  if (filled > 0)
    block(c, left + 1, top + 1, filled, 3, target.kind === 'comet' ? '#88dfe7' : '#f2b176');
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
    const size = wreck
      ? Math.max(pixel / 2, index % 3 === 0 ? 1.3 : 0.75)
      : Math.max(pixel, index % 3 === 0 ? 3 : 1);
    c.globalAlpha = 0.36 + 0.32 * (0.5 + Math.sin(phase * twoPi) * 0.5);
    c.fillStyle = color;
    c.fillRect(x, y, wide ? size * 2 : size, size);
    if (wide) {
      c.fillStyle = '#8b6957';
      c.fillRect(x + size, y - size * 0.65, size, size * 0.65);
    }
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

function paintCometTail(
  c: Surface,
  art: SpaceSprite,
  time: number,
  pixel: number,
  reduced: boolean,
) {
  const ion = c.createLinearGradient(-135, 0, 0, 0);
  ion.addColorStop(0, '#2c5c8200');
  ion.addColorStop(0.5, '#3b829456');
  ion.addColorStop(1, '#9dd4e19c');
  c.fillStyle = ion;
  c.beginPath();
  c.moveTo(-135, 17);
  c.quadraticCurveTo(-90, -15, -34, -17);
  c.lineTo(1, -11);
  c.lineTo(-17, 15);
  c.quadraticCurveTo(-67, 18, -135, 17);
  c.fill();
  c.fillStyle = '#7ebdcb64';
  c.beginPath();
  c.moveTo(-111, 11);
  c.lineTo(-30, -6);
  c.lineTo(-13, 8);
  c.lineTo(-77, 10);
  c.closePath();
  c.fill();
  if (reduced) return;
  for (const [index, particle] of art.particles.entries()) {
    const age = (time / 3 + particle.phase) % 1;
    c.globalAlpha = 0.7 * (1 - age);
    block(
      c,
      -27 - age * 98,
      Math.sin(particle.angle) * (4 + age * 24),
      Math.max(pixel, 4 - age * 3),
      pixel,
      index % 3 === 0 ? '#d5ede9' : '#7cb7cc',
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
  c.translate(point.x, point.y);
  c.rotate(art.angle);
  c.scale(scale, scale);
  if (target.kind === 'comet') paintCometTail(c, art, time, pixel, reducedEffects);
  else if (!reducedEffects) paintDrift(c, art, target.kind === 'wreck', time, pixel);
  c.drawImage(art.image, -spaceSpriteCenter, -spaceSpriteCenter, spaceSpriteSize, spaceSpriteSize);
  if (!reducedEffects && art.beacon && !salvaged)
    paintBreach(c, art.beacon, time, pixel, art.phase);
  c.restore();
}

export function paintFrozenSeed(c: Surface, point: FloorTile, size: number): void {
  const pixel = Math.max(1, Math.round(size / 6));
  const x = Math.round(point.x) - 3 * pixel;
  const y = Math.round(point.y) - 3 * pixel;
  block(c, x + pixel, y, 4 * pixel, 6 * pixel, '#8ed6e6');
  block(c, x, y + pixel, 6 * pixel, 4 * pixel, '#8ed6e6');
  block(c, x + pixel, y + pixel, 4 * pixel, 4 * pixel, '#375d79');
  block(c, x + 2 * pixel, y + 2 * pixel, 2 * pixel, 2 * pixel, '#bcdb9b');
  block(c, x + pixel, y + pixel, 2 * pixel, pixel, '#e0faf3');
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
  const colors: readonly [string, string, string] = impact.ice
    ? ['#e3faff', '#a5d9e9', '#5893b5']
    : ['#ffe2b1', '#cd946a', '#88776d'];
  c.save();
  if (age < 0.45)
    halo(
      c,
      point.x,
      point.y,
      (7 + age * 20) * scale,
      impact.ice ? '#83cee8' : '#e7af77',
      0.4 * (1 - age),
    );
  for (let i = 0; i < count; i++) {
    const angle = random() * twoPi;
    const distance = (3 + random() * (impact.shattered ? 46 : 21)) * (1 - (1 - age) ** 2) * scale;
    const x = point.x + Math.cos(angle) * distance;
    const y = point.y + Math.sin(angle) * distance;
    c.globalAlpha = (1 - age) * (0.35 + random() * 0.65);
    const size = Math.max(1, scale * (i % 3 === 0 ? 2 : 1));
    const color = i % 4 === 0 ? colors[0] : i % 2 === 0 ? colors[1] : colors[2];
    block(c, x, y, size, size, color);
  }
  c.restore();
}
