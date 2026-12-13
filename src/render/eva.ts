import {
  evaOuterWall,
} from '../sim/evaAirlockGeometry.ts';
import type {
  EvaCargo,
  EvaVisuals,
} from '../sim/evaMission.ts';
import {
  type Door,
  type FloorTile,
  type Room,
  type Ship,
  tileKey,
} from '../sim/ship.ts';
import type {
  EquipmentArt,
} from './crew.ts';
import type {
  ActorPose,
  Facing,
} from './crewMotion.ts';
import {
  position,
  tile,
} from './deck.ts';
import {
  block,
  type Surface,
} from './pixels.ts';

export const evaCrewCellSize = 32;
export const evaTileCellSize = 16;

export const airlockCells = {
  floor: 0,
  wall: 1,
  locker: 2,
  anchor: 3,
  innerClosed: 4,
  innerOpen: 5,
  outerClosed: 6,
  outerOpen: 7,
  chamber: 8,
  threshold: 9,
  opening: 10,
  guide: 11,
  room: 12,
  damagedRoom: 13,
  alarm: 14,
  pressure: 15,
} as const;

export const evaPropCells = {
  solarSmall: 0,
  solarMedium: 1,
  solarDamaged: 2,
  solarSevere: 3,
  tool: 4,
  spark: 5,
  sparkLarge: 6,
  debris: 7,
  crate: 8,
  openCrate: 9,
  coffin: 10,
  ore: 11,
  tetherStraight: 12,
  tetherCorner: 13,
  hook: 14,
  beacon: 15,
} as const;

const idleCells: Record<Facing, number> = { east: 0, west: 1, north: 2, south: 3 };
const walkCells: Record<Facing, number> = { east: 4, west: 6, north: 8, south: 10 };

export function evaCrewFrame(pose: ActorPose, cargo: EvaCargo, working: boolean): number {
  if (pose.direction === 'east' || pose.direction === 'west') {
    if (working) return pose.direction === 'east' ? 14 : 15;
    if (cargo === 'ore') return pose.direction === 'east' ? 12 : 13;
  }
  return pose.moving ? walkCells[pose.direction] + (pose.frame % 2) : idleCells[pose.direction];
}

export function evaFacing(first: FloorTile, second: FloorTile, fallback: Facing): Facing {
  const dx = second.x - first.x;
  const dy = second.y - first.y;
  if (!dx && !dy) return fallback;
  return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : dy > 0 ? 'south' : 'north';
}

function cell(
  c: Surface,
  image: HTMLCanvasElement | undefined,
  index: number,
  size: number,
  x: number,
  y: number,
  width = size,
  height = size,
): void {
  if (!image) return;
  c.drawImage(
    image,
    (index % 4) * size,
    Math.floor(index / 4) * size,
    size,
    size,
    Math.round(x),
    Math.round(y),
    width,
    height,
  );
}

function airlock(c: Surface, art: EquipmentArt, index: number, x: number, y: number): void {
  cell(c, art.evaAirlock, index, evaTileCellSize, x, y);
}

function prop(
  c: Surface,
  art: EquipmentArt,
  index: number,
  x: number,
  y: number,
  width = evaTileCellSize,
  height = width,
): void {
  cell(c, art.evaProps, index, evaTileCellSize, x, y, width, height);
}

/** Paint only existing walkable tiles; no full-room picture can override geometry. */
export function paintEvaFloor(c: Surface, room: Room, art: EquipmentArt): void {
  const middle = Math.floor(room.width / 2);
  for (let row = 0; row < room.height; row++) {
    for (let column = 0; column < room.width; column++) {
      const index =
        column === middle && row === room.height - 1
          ? airlockCells.threshold
          : column === middle && row === Math.floor(room.height / 2)
            ? airlockCells.chamber
            : airlockCells.floor;
      airlock(c, art, index, column * tile, row * tile);
    }
  }
}

export function paintEvaLocker(c: Surface, art: EquipmentArt): void {
  airlock(c, art, airlockCells.locker, 0, 0);
  airlock(c, art, airlockCells.wall, tile, 0);
  airlock(c, art, airlockCells.anchor, tile, -tile);
}

function paintCompactHatch(
  c: Surface,
  point: FloorTile,
  open: boolean,
  outer: boolean,
  signal: string,
): void {
  const { x, y } = point;
  block(c, x, y, tile, tile, '#1a2535');
  block(c, x + 1, y, tile - 2, tile, '#5f7885');
  block(c, x + 2, y + 2, tile - 4, tile - 4, '#202d3b');
  if (open && outer) {
    c.clearRect(x + 4, y + 3, tile - 8, tile - 5);
    c.clearRect(x + 3, y + 5, tile - 6, tile - 9);
  } else if (open) {
    block(c, x + 4, y + 2, tile - 8, tile - 4, '#354c5b');
    for (const offset of [4, 8, 12]) block(c, x + 4, y + offset, tile - 8, 1, '#496471');
  } else {
    block(c, x + 3, y + 3, tile - 6, tile - 6, '#91a4a6');
    block(c, x + 4, y + 4, tile - 8, tile - 8, '#617d89');
    block(c, x + 7, y + 4, 2, 8, '#3a5265');
    block(c, x + 6, y + 6, 4, 2, '#c2c7b5');
  }
  block(c, x + 1, y + 6, 2, 4, '#243343');
  block(c, x + 13, y + 6, 2, 4, '#243343');
  block(c, x + 1, y + 7, 1, 2, signal);
  block(c, x + 14, y + 7, 1, 2, signal);
}

export function paintEvaInnerDoor(
  c: Surface,
  art: EquipmentArt,
  door: Door,
  compact: boolean,
): void {
  for (const point of door.tiles) {
    const at = position(point);
    if (compact) paintCompactHatch(c, at, door.open, false, door.open ? '#a4e3c5' : '#e7b377');
    else airlock(c, art, door.open ? airlockCells.innerOpen : airlockCells.innerClosed, at.x, at.y);
  }
}

export function paintEvaAirlock(
  c: Surface,
  art: EquipmentArt,
  ship: Ship,
  eva: EvaVisuals | undefined,
  powered: boolean,
): void {
  const wall = evaOuterWall(ship);
  if (!wall) return;
  const at = position(wall);
  const locked = ship.lockedRooms?.has('airlock') ?? false;
  const open = !locked && eva?.outerOpen === true;
  if (ship.starterDeck) {
    const cycling = (eva?.pressure ?? 1) < 1;
    const signal = !powered || locked ? '#543f4a' : cycling ? '#e7b377' : '#a4e3c5';
    paintCompactHatch(c, at, open, true, signal);
    return;
  }
  for (const offset of [-1, 1]) {
    const next = { x: wall.x + offset, y: wall.y };
    if (ship.walls.some((point) => tileKey(point) === tileKey(next))) {
      airlock(
        c,
        art,
        offset === 1 ? airlockCells.guide : airlockCells.wall,
        at.x + offset * tile,
        at.y,
      );
    }
  }
  if (open) {
    // Clear only the actual aperture. The generated planet was removed from
    // the atlas: space behind it comes from the real world renderer.
    c.save();
    c.beginPath();
    c.moveTo(at.x + 6, at.y + 4);
    c.lineTo(at.x + 11, at.y + 4);
    c.lineTo(at.x + 13, at.y + 6);
    c.lineTo(at.x + 13, at.y + 11);
    c.lineTo(at.x + 11, at.y + 13);
    c.lineTo(at.x + 6, at.y + 13);
    c.lineTo(at.x + 4, at.y + 11);
    c.lineTo(at.x + 4, at.y + 6);
    c.closePath();
    c.clip();
    c.clearRect(at.x, at.y, tile, tile);
    c.restore();
  }
  airlock(c, art, open ? airlockCells.outerOpen : airlockCells.outerClosed, at.x, at.y);
  if (!locked && powered) {
    airlock(
      c,
      art,
      (eva?.pressure ?? 1) < 1 ? airlockCells.alarm : airlockCells.pressure,
      at.x - tile,
      at.y,
    );
  }
  if (locked) {
    block(c, at.x - tile, at.y, tile * 3, tile, '#080910b5');
  }
}

/** Same pivot for all sixteen frames; the original Callum atlas is unchanged. */
export function drawEvaCrew(
  c: Surface,
  art: EquipmentArt,
  x: number,
  y: number,
  pose: ActorPose,
  cargo: EvaCargo,
  working: boolean,
  time: number,
  reducedEffects: boolean,
  sampleAngle?: number,
): void {
  const frame = evaCrewFrame(pose, cargo, working && sampleAngle === undefined);
  cell(c, art.evaCrew, frame, evaCrewCellSize, x - 16, y - 32);
  if (cargo && (cargo !== 'ore' || (frame !== 12 && frame !== 13)))
    drawEvaCargo(c, art, x, y, pose.direction, cargo);
  if (sampleAngle !== undefined) {
    c.save();
    c.translate(x, y - 17);
    c.rotate(sampleAngle);
    const reach = reducedEffects ? 8 : 6 + Math.round((Math.sin(time * 5) + 1) * 1.5);
    block(c, reach - 4, -2, 2, 4, '#b1b9b9');
    block(c, reach - 2, -1, 4, 2, '#dadae0');
    block(c, reach + 1, -3, 8, 6, '#203746');
    block(c, reach + 2, -2, 6, 4, '#d1ede1');
    block(c, reach + 5, -1, 3, 2, '#64bfab');
    block(c, reach + 9, 0, 6, 1, '#dadede');
    c.restore();
  } else if (working) {
    const east = pose.direction !== 'west';
    const spark =
      !reducedEffects && Math.floor(time * 5) % 2 === 1
        ? evaPropCells.sparkLarge
        : evaPropCells.spark;
    const horizontal = pose.direction === 'east' || pose.direction === 'west';
    if (!horizontal) prop(c, art, evaPropCells.tool, x + 3, y - 21, 10);
    prop(c, art, spark, x + (east ? 10 : -22), y - 21, 12);
  }
}

export function drawEvaCargo(
  c: Surface,
  art: EquipmentArt,
  x: number,
  y: number,
  facing: Facing,
  cargo: EvaCargo,
): void {
  if (!cargo) return;
  if (cargo === 'sample') {
    const vial = x + (facing === 'west' ? -11 : 6);
    block(c, vial, y - 19, 6, 3, '#a6c1c4');
    block(c, vial, y - 16, 6, 7, '#2d4a4e');
    block(c, vial + 1, y - 15, 4, 5, '#8be2b9');
    return;
  }
  const offset = facing === 'west' ? -21 : 5;
  prop(
    c,
    art,
    cargo === 'coffin' ? evaPropCells.coffin : evaPropCells.crate,
    x + offset,
    y - 22,
    16,
    cargo === 'coffin' ? 24 : 16,
  );
}

export function paintEvaTether(
  c: Surface,
  art: EquipmentArt,
  points: readonly FloorTile[],
  toScreen: (point: FloorTile) => FloorTile,
  zoom: number,
  driftTime?: number,
): void {
  if (points.length < 2) return;
  const projected = points.map(toScreen);
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.beginPath();
  for (const [index, point] of projected.entries()) {
    const start = projected[index - 1];
    if (!start) {
      c.moveTo(point.x, point.y);
      continue;
    }
    const length = Math.hypot(point.x - start.x, point.y - start.y);
    if (driftTime === undefined || index === 1 || length < 2) {
      c.lineTo(point.x, point.y);
      continue;
    }
    const normal = { x: -(point.y - start.y) / length, y: (point.x - start.x) / length };
    const drift = Math.min(2.2 * zoom, length * 0.085);
    for (let step = 1; step <= 6; step++) {
      const fraction = step / 6;
      const wave =
        drift *
        Math.sin(fraction * Math.PI) ** 2 *
        Math.sin(driftTime * 2 + index * 0.9 - fraction);
      c.lineTo(
        start.x + (point.x - start.x) * fraction + normal.x * wave,
        start.y + (point.y - start.y) * fraction + normal.y * wave,
      );
    }
  }
  c.lineWidth = Math.max(1, 3 * zoom);
  c.strokeStyle = '#181820';
  c.stroke();
  c.lineWidth = Math.max(1, zoom);
  c.strokeStyle = '#c7b28f';
  c.stroke();
  c.restore();
  const anchor = projected[0];
  if (anchor) {
    const size = Math.max(4, 6 * zoom);
    prop(c, art, evaPropCells.hook, anchor.x - size / 2, anchor.y - size / 2, size);
  }
}

/** Preserve the original array footprint and mounting; change only its damaged cells. */
export function paintEvaSolarDamage(c: Surface, art: EquipmentArt, x: number, y: number): void {
  block(c, x + 65, y + 27, 30, 30, '#0d1421');
  prop(c, art, evaPropCells.solarDamaged, x + 65, y + 27, 30);
  prop(c, art, evaPropCells.debris, x + 82, y + 44, 12);
}

export function paintEvaOre(
  c: Surface,
  art: EquipmentArt,
  x: number,
  y: number,
  size: number,
): void {
  prop(c, art, evaPropCells.ore, x - size / 2, y - size / 2, size);
}
