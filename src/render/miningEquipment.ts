import type {
  FloorTile,
  Rectangle,
} from '../sim/ship.ts';
import {
  paintCelCannon,
} from './celArt.ts';
import type {
  EquipmentArt,
} from './crew.ts';
import {
  block,
  type Surface,
} from './pixels.ts';
import {
  paintRewardFittings,
} from './rewardDetails.ts';

const barrelCell = 32;
const neutralFrame = 4;
type CannonIndicator = {
  readonly enabled: boolean;
  readonly damaged: boolean;
  readonly recharge: number;
  readonly reducedEffects: boolean;
};
const lampColors = {
  amber: { halo: '#ffad5554', light: '#ffb85a', core: '#ffe2a5' },
  green: { halo: '#87f67155', light: '#93f984', core: '#e7ffc9' },
  red: { halo: '#ff616953', light: '#ff727a', core: '#ffd4c0' },
} as const;

function paintLamp(c: Surface, x: number, y: number, state: keyof typeof lampColors): void {
  const { halo, light, core } = lampColors[state];
  block(c, x - 1, y - 1, 8, 6, halo);
  block(c, x, y, 6, 4, light);
  block(c, x + 1, y, 4, 1, core);
}

function paintRechargeLamp(c: Surface, progress: number, reducedEffects: boolean): void {
  if (progress >= 1) {
    paintLamp(c, 7, -19, 'green');
    return;
  }
  const red = Math.round(255 - 108 * progress);
  const green = Math.round(148 + 101 * progress);
  const blue = Math.round(57 + 75 * progress);
  const phase = progress * (1 + 7 * progress);
  const bright = reducedEffects || progress >= 0.97 || phase % 1 < 0.72;
  const light = `rgb(${red} ${green} ${blue})`;
  block(c, 7, -19, 6, 4, '#362a29');
  if (bright) {
    block(c, 6, -20, 8, 6, `rgb(${red} ${green} ${blue} / 0.3)`);
    block(c, 7, -19, 6, 4, light);
    block(c, 8, -19, 4, 1, '#fff0c4');
  }
}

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

function paintHorseshoeMagnet(c: Surface, active: boolean): void {
  block(c, -8, -15, 16, 10, '#241d2a');
  block(c, -6, -17, 12, 9, '#843f48');
  block(c, -8, -15, 5, 11, '#ab5250');
  block(c, 3, -15, 5, 11, '#ab5250');
  block(c, -6, -17, 12, 2, '#d17664');
  block(c, -7, -9, 4, 5, '#bbcacc');
  block(c, 3, -9, 4, 5, '#bbcacc');
  block(c, -5, -5, 2, 1, active ? '#abf1ca' : '#6b808c');
  block(c, 3, -5, 2, 1, active ? '#abf1ca' : '#6b808c');
  block(c, 6, -15, 3, 2, '#c28a65');
  block(c, 8, -14, 3, 9, '#704856');
  block(c, 9, -12, 1, 7, '#c4785a');
  block(c, 8, -5, 2, 5, '#6a8c9a');
}

export function paintMagneticReceiver(
  c: Surface,
  art: EquipmentArt,
  state: {
    readonly active: boolean;
    readonly northFacing: boolean;
    readonly enabled: boolean;
    readonly signal: 'red' | 'green' | null;
    readonly scale?: number;
    readonly early?: boolean;
  },
): void {
  if (state.northFacing) {
    const size = state.scale ?? 1;
    c.save();
    c.translate(Math.round(16 * (1 - size)), 1);
    c.scale(size, size);
    if (state.early) {
      c.translate(16, 19);
      paintHorseshoeMagnet(c, state.active);
      paintLamp(c, -11, -5, state.enabled ? 'green' : 'red');
      if (state.signal) paintLamp(c, 6, -5, state.signal);
      c.restore();
      return;
    }
    block(c, 1, 3, 30, 12, '#151f28');
    block(c, 2, 2, 28, 12, '#42535a');
    block(c, 3, 3, 26, 3, '#82948b');
    block(c, 5, 1, 5, 9, '#a58b69');
    block(c, 22, 1, 5, 9, '#a58b69');
    block(c, 10, 5, 12, 4, state.active ? '#89dcb4' : '#293742');
    block(c, 10, 10, 12, 2, '#304247');
    if (state.signal) paintLamp(c, 3, 10, state.signal);
    else block(c, 3, 10, 6, 4, '#244b3d');
    paintLamp(c, 23, 10, state.enabled ? 'green' : 'red');
    c.restore();
    return;
  }
  c.drawImage(texture(art, 'magnetFloor'), 0, 0, 24, 32, 0, 0, 24, 32);
  if (state.signal === 'red') paintLamp(c, 3, 4, state.signal);
  if (state.active) {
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
  scale = 1,
): Rectangle {
  return kind === 'cannon'
    ? compact
      ? {
        x: mount.x - Math.max(16, 24 * scale),
        y: mount.y - 18,
        width: Math.max(22, 32 * scale),
        height: 36,
      }
      : { x: mount.x - 17, y: mount.y - 24, width: 34, height: 32 }
    : {
      x: mount.x - Math.max(9, 12 * scale),
      y: mount.y - (compact ? 0 : 24),
      width: Math.max(18, 24 * scale),
      height: Math.max(15, 24 * scale),
    };
}

function paintExteriorCannon(
  c: Surface,
  art: EquipmentArt,
  cannon: FloorTile,
  zoom: number,
  velocity: FloorTile | undefined,
  status?: CannonIndicator,
  level = 1,
): void {
  const bow = status !== undefined;
  const damaged = status?.damaged ?? false;
  if (paintCelCannon(c, art, cannon, zoom, damaged ? undefined : velocity)) {
    if (status) {
      c.save();
      c.translate(cannon.x, cannon.y);
      c.scale(zoom, zoom);
      if (damaged || !status.enabled) paintLamp(c, -23, 4, 'red');
      else {
        c.translate(-25, 22);
        paintRechargeLamp(c, status.recharge, status.reducedEffects);
      }
      c.restore();
    }
    return;
  }
  c.save();
  c.translate(Math.round(cannon.x), Math.round(cannon.y));
  c.scale(zoom, zoom);
  if (bow) c.rotate(-Math.PI / 2);
  c.drawImage(texture(art, 'cannonBase'), -17, -24);
  const frame = bow ? neutralFrame : cannonAimFrame(velocity);
  c.save();
  if (bow && velocity && !damaged) c.rotate(Math.atan2(velocity.y, velocity.x));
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
  c.translate(-12, -25);
  paintRewardFittings(c, 24, 24, level);
  c.restore();
  if (damaged) {
    block(c, -9, -21, 6, 2, '#e99b5c');
    block(c, -5, -19, 2, 4, '#713b34');
    block(c, -3, -16, 4, 2, '#f2b275');
    block(c, 1, -14, 2, 4, '#713b34');
    block(c, 3, -11, 4, 2, '#e99b5c');
  }
  if (status) {
    if (status.enabled && !damaged) paintRechargeLamp(c, status.recharge, status.reducedEffects);
    else paintLamp(c, 7, -19, 'red');
    if (damaged) paintLamp(c, -13, -19, 'amber');
  }
  c.restore();
}

export function paintBowMiningCannon(
  c: Surface,
  art: EquipmentArt,
  mount: FloorTile,
  zoom: number,
  velocity: FloorTile | undefined,
  status: CannonIndicator,
  port: boolean,
  scale: number,
  level = 1,
): void {
  c.save();
  c.translate(Math.round(mount.x), Math.round(mount.y));
  c.scale(zoom, port ? zoom : -zoom);
  const length = Math.round(15 * scale);
  const back = -Math.round(22 * scale);
  block(c, back, 6, length, 10, '#1e2331');
  block(c, back + 1, 7, length - 2, 7, '#657c88');
  block(c, back + 2, 11, length - 4, 2, '#a3b2ad');
  block(c, back + 3, 13, 2, 1, '#caa47c');
  c.restore();
  paintExteriorCannon(c, art, mount, zoom * scale, velocity, status, level);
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
  magnet?: {
    readonly enabled: boolean;
    readonly signal: 'red' | 'green' | null;
    readonly scale: number;
    readonly early: boolean;
    readonly level?: number;
  },
): void {
  if (!magnet) paintExteriorCannon(c, art, cannon, zoom, velocity);
  c.save();
  c.translate(Math.round(collector.x), Math.round(collector.y));
  c.scale(zoom, zoom);
  if (magnet) {
    c.rotate(Math.PI);
    c.scale(magnet.scale, magnet.scale);
  }
  if (magnet?.early) paintHorseshoeMagnet(c, active);
  else c.drawImage(texture(art, 'magnetPort'), -12, -24);
  if (active) {
    block(c, -5, -3, 10, 2, '#7ac9b0');
    block(c, -3, -2, 6, 1, '#c3f6d0');
  }
  if (magnet) {
    c.save();
    c.translate(-12, -26);
    paintRewardFittings(c, 24, 20, magnet.level ?? 1);
    c.restore();
    const y = magnet.early ? -9 : -13;
    paintLamp(c, -9, y, magnet.enabled ? 'green' : 'red');
    if (magnet.signal) paintLamp(c, 3, y, magnet.signal);
  }
  c.restore();
}
