import type {
  FloorTile,
} from '../sim/ship.ts';
import {
  layer,
  type Surface,
} from './pixels.ts';

const diameter = 256;
const fields = new Map<string, HTMLCanvasElement>();

/** Reuse the soft field texture while the receiver moves, turns or changes range. */
export function paintMagneticField(
  c: Surface,
  center: FloorTile,
  radius: number,
  fullCircle: boolean,
  inspecting: boolean,
): void {
  if (radius <= 0) return;
  const key = String(inspecting);
  let image = fields.get(key);
  if (!image) {
    const field = layer(diameter, diameter);
    const half = diameter / 2;
    const color = inspecting ? '#6dc1ab40' : '#6dc1ab24';
    const gradient = field.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, color);
    gradient.addColorStop(0.75, color);
    gradient.addColorStop(1, '#6dc1ab00');
    field.fillStyle = gradient;
    field.beginPath();
    field.arc(half, half, half, 0, 2 * Math.PI);
    field.fill();
    image = field.canvas;
    fields.set(key, image);
  }
  c.save();
  c.imageSmoothingEnabled = true;
  if (!fullCircle) {
    c.beginPath();
    c.rect(center.x - radius, center.y, radius * 2, radius);
    c.clip();
  }
  c.drawImage(image, center.x - radius, center.y - radius, radius * 2, radius * 2);
  c.restore();
}
