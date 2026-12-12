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

export function paintMagneticReceiver(
  c: Surface,
  art: EquipmentArt,
  active: boolean,
  northFacing = false,
  ready = false,
): void {
  if (northFacing) {
    block(c, 1, 3, 30, 12, '#151f28');
    block(c, 2, 2, 28, 12, '#42535a');
    block(c, 3, 3, 26, 3, '#82948b');
    block(c, 5, 1, 5, 9, '#a58b69');
    block(c, 22, 1, 5, 9, '#a58b69');
    block(c, 10, 5, 12, 4, active ? '#89dcb4' : '#293742');
    block(c, 10, 10, 12, 2, '#304247');
    block(c, 3, 10, 4, 3, ready ? '#9aeb89' : '#244b3d');
    if (ready) block(c, 4, 10, 2, 1, '#e1ffaa');
    block(c, 25, 11, 3, 2, '#b8a681');
    return;
  }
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
  compact = false,
): Rectangle {
  return kind === 'cannon'
    ? compact
      ? { x: mount.x - 24, y: mount.y - 17, width: 32, height: 34 }
      : { x: mount.x - 17, y: mount.y - 24, width: 34, height: 32 }
    : { x: mount.x - 12, y: mount.y - (compact ? 0 : 24), width: 24, height: 24 };
}

function paintExteriorCannon(
  c: Surface,
  art: EquipmentArt,
  cannon: FloorTile,
  zoom: number,
  velocity: FloorTile | undefined,
  bow: boolean,
  damaged: boolean,
): void {
  c.save();
  c.translate(Math.round(cannon.x), Math.round(cannon.y));
  c.scale(zoom, zoom);
  if (bow) c.rotate(-Math.PI / 2);
  c.drawImage(texture(art, 'cannonBase'), -17, -24);
  const aim = bow && velocity ? { x: -velocity.y, y: velocity.x } : velocity;
  const frame = cannonAimFrame(damaged ? undefined : aim);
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
  if (damaged) {
    block(c, -9, -21, 6, 2, '#e99b5c');
    block(c, -5, -19, 2, 4, '#713b34');
    block(c, -3, -16, 4, 2, '#f2b275');
    block(c, 1, -14, 2, 4, '#713b34');
    block(c, 3, -11, 4, 2, '#e99b5c');
  }
  c.restore();
}

export function paintBowMiningCannon(
  c: Surface,
  art: EquipmentArt,
  mount: FloorTile,
  zoom: number,
  velocity: FloorTile | undefined,
  damaged: boolean,
): void {
  paintExteriorCannon(c, art, mount, zoom, velocity, true, damaged);
}

/** Muzzle and wall mouth stay at simulation coordinates. */
export function paintMiningExterior(
  c: Surface,
  art: EquipmentArt,
  cannon: FloorTile,
  collector: FloorTile,
  zoom: number,
  velocity: FloorTile | undefined,
  active: boolean,
  northFacing = false,
): void {
  if (!northFacing) paintExteriorCannon(c, art, cannon, zoom, velocity, false, false);
  c.save();
  c.translate(Math.round(collector.x), Math.round(collector.y));
  c.scale(zoom, zoom);
  if (northFacing) c.rotate(Math.PI);
  c.drawImage(texture(art, 'magnetPort'), -12, -24);
  if (active) {
    block(c, -5, -3, 10, 2, '#7ac9b0');
    block(c, -3, -2, 6, 1, '#c3f6d0');
  }
  c.restore();
}
