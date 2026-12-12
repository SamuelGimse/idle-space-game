import type {
  FloorTile,
} from '../sim/ship.ts';
import type {
  Facing,
} from './crewMotion.ts';
import {
  block,
  halo,
  type Surface,
} from './pixels.ts';

const toolOffsets: Record<Facing, FloorTile> = {
  north: { x: 7, y: -20 },
  south: { x: 7, y: -13 },
  west: { x: -7, y: -16 },
  east: { x: 7, y: -16 },
};

const sparks = [
  { horizontal: 13, rise: 10, delay: 0 },
  { horizontal: 7, rise: 14, delay: 0.16 },
  { horizontal: 16, rise: 4, delay: 0.33 },
  { horizontal: 3, rise: 8, delay: 0.61 },
] as const;

export function paintWeld(
  c: Surface,
  feet: FloorTile,
  facing: Facing,
  time: number,
  reducedEffects: boolean,
): void {
  const offset = toolOffsets[facing];
  const side = Math.sign(offset.x);
  const tipX = feet.x + offset.x + side * 5;
  const tipY = feet.y + offset.y + (reducedEffects ? 0 : Math.round(Math.sin(time * 8)));
  if (!reducedEffects) halo(c, tipX, tipY, 17, '#87c5e5', 0.23);
  const handle = Math.min(tipX, tipX - side * 7);
  block(c, handle, tipY - 2, 7, 4, '#201c29');
  block(c, handle + 1, tipY - 1, 5, 2, '#7f8589');
  block(c, tipX - 2, tipY, 5, 1, '#75c4eb');
  block(c, tipX, tipY - 1, 1, 3, '#d9f8ff');
  if (reducedEffects) return;
  for (const spark of sparks) {
    const age = (time / 0.58 + spark.delay) % 1;
    const x = tipX + side * (2 + spark.horizontal * age);
    const y = tipY - spark.rise * age + 14 * age * age;
    block(c, x, y, age < 0.6 ? 2 : 1, 1, age < 0.58 ? '#ffcb7d' : '#ba6839');
  }
}

export function paintWorkProgress(c: Surface, head: FloorTile, zoom: number, progress: number) {
  const width = Math.round(Math.min(62, Math.max(26, 28 * zoom)));
  const x = head.x - width / 2;
  const y = head.y - 10;
  block(c, x, y, width, 6, '#211820');
  block(c, x + 1, y + 1, width - 2, 4, '#634d46');
  const filled = Math.round((width - 2) * Math.max(0, Math.min(1, progress)));
  if (filled > 0) block(c, x + 1, y + 1, filled, 4, '#e9ae65');
}
