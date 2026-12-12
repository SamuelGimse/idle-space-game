import type {
  FloorTile,
  Rectangle,
} from '../sim/ship.ts';
import type {
  EquipmentArt,
} from './crew.ts';
import {
  block,
  type Surface,
} from './pixels.ts';

const barrelCell = 32;
const neutralFrame = 4;

function texture(art: EquipmentArt, id: string): HTMLCanvasElement {
  const image = art[id];
  if (!image) throw new Error('Missing mining texture: ' + id);
  return image;
}

/** Nine pre-rasterized directions around the real, fixed simulation muzzle. */
export function cannonAimFrame(velocity?: FloorTile): number {
  if (!velocity || (!velocity.x && !velocity.y)) return neutralFrame;
  const offset = Math.atan2(velocity.y, velocity.x) - Math.PI / 2;
  return Math.max(0, Math.min(8, Math.round(offset / (Math.PI / 12)) + neutralFrame));
}

export function paintCannonMount(c: Surface, bounds: Rectangle, art: EquipmentArt): void {
  c.drawImage(texture(art, 'cannonConsole'), bounds.x, bounds.y);
}

export function paintMagneticReceiver(c: Surface, art: EquipmentArt, active: boolean): void {
  c.drawImage(texture(art, 'magnetFloor'), 0, 0, 24, 32, 0, 0, 24, 32);
  if (active) {
    block(c, 9, 5, 5, 1, '#c3f6d0');
    block(c, 8, 12, 1, 15, '#7ac9b0');
    block(c, 15, 12, 1, 15, '#7ac9b0');
  }
}

/** Draw the recessed floor pole shoe below actors and exactly up to the south wall. */
export function paintMagnetFloor(
  c: Surface,
  bounds: Rectangle,
  art: EquipmentArt,
  active: boolean,
): void {
  if (bounds.height <= 0) return;
  c.drawImage(
    texture(art, 'magnetFloor'),
    0,
    32,
    24,
    16,
    bounds.x,
    bounds.y,
    bounds.width,
    bounds.height,
  );
  if (active) block(c, bounds.x + 8, bounds.y + bounds.height - 2, 8, 2, '#7ac9b0');
}

export function miningExteriorBounds(
  mount: FloorTile,
  kind: 'cannon' | 'collector',
): Rectangle {
  return kind === 'cannon'
    ? { x: mount.x - 17, y: mount.y - 24, width: 34, height: 32 }
    : { x: mount.x - 12, y: mount.y - 24, width: 24, height: 24 };
}

/** Muzzle and wall mouth stay at simulation coordinates. No runtime sprite rotation. */
export function paintMiningExterior(
  c: Surface,
  art: EquipmentArt,
  cannon: FloorTile,
  collector: FloorTile,
  zoom: number,
  velocity: FloorTile | undefined,
  active: boolean,
): void {
  c.save();
  c.translate(Math.round(cannon.x), Math.round(cannon.y));
  c.scale(zoom, zoom);
  c.drawImage(texture(art, 'cannonBase'), -17, -24);
  const frame = cannonAimFrame(velocity);
  c.drawImage(
    texture(art, 'cannonBarrels'),
    (frame % 3) * barrelCell,
    Math.floor(frame / 3) * barrelCell,
    barrelCell,
    barrelCell,
    -16,
    -16,
    barrelCell,
    barrelCell,
  );
  c.restore();
  c.save();
  c.translate(Math.round(collector.x), Math.round(collector.y));
  c.scale(zoom, zoom);
  c.drawImage(texture(art, 'magnetPort'), -12, -24);
  if (active) {
    block(c, -5, -3, 10, 2, '#7ac9b0');
    block(c, -3, -2, 6, 1, '#c3f6d0');
  }
  c.restore();
}
