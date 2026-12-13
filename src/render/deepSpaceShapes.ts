import type {
  Surface,
} from './pixels.ts';

type Point = readonly [number, number];

function path(c: Surface, points: readonly [Point, ...Point[]]) {
  const [first, ...rest] = points;
  c.beginPath();
  c.moveTo(first[0], first[1]);
  for (const [x, y] of rest) c.lineTo(x, y);
}

export function polygon(c: Surface, color: string, points: readonly [Point, ...Point[]]): void {
  path(c, points);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

export function stroke(
  c: Surface,
  color: string,
  width: number,
  points: readonly [Point, ...Point[]],
): void {
  path(c, points);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

export function oval(
  c: Surface,
  color: string,
  x: number,
  y: number,
  rx: number,
  ry: number,
): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
}
