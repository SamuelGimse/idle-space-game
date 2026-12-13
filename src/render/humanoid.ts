import type {
  EquipmentArt,
} from './crew.ts';
import type {
  Facing,
} from './crewMotion.ts';
import type {
  Surface,
} from './pixels.ts';

export function paintHumanoid(
  c: Surface,
  art: EquipmentArt,
  x: number,
  y: number,
  direction: Facing,
  damaged: boolean,
  moving: boolean,
  time: number,
): void {
  const image = art[`humanoid:${direction}:${damaged ? 'damaged' : 'idle'}`];
  if (!image) return;
  const left = Math.round(x) - 16;
  const top = Math.round(y) - 36;
  if (!moving || damaged) {
    c.drawImage(image, left, top);
    return;
  }
  const step = Math.sin(time * 10) >= 0 ? 1 : -1;
  // Move the two legs independently on the native grid, keeping the feet on the route.
  c.drawImage(image, 0, 0, 32, 23, left, top - (step > 0 ? 1 : 0), 32, 23);
  c.drawImage(image, 0, 22, 16, 14, left, top + 22 + step, 16, 14);
  c.drawImage(image, 16, 22, 16, 14, left + 16, top + 22 - step, 16, 14);
}
