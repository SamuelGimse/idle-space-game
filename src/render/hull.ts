import {
  type Door,
  type FloorTile,
  type Room,
  type Ship,
} from '../sim/ship.ts';
import type {
  EquipmentArt,
} from './crew.ts';
import {
  position,
} from './deck.ts';
import {
  composeHull,
  type HullPiece,
} from './hullLayout.ts';
import {
  block,
  type Surface,
} from './pixels.ts';

const ink = '#100d16';

function sprite(c: Surface, art: EquipmentArt, id: string, x: number, y: number) {
  const image = art[id];
  if (!image) throw new Error('Missing hull art ' + id);
  c.drawImage(image, x, y);
}

// An interior partition shares a beam and has a copper track on each side.
function partition(c: Surface, art: EquipmentArt, vertical: boolean, seam: boolean) {
  const suffix = seam ? '' : 'Long';
  const first = art[`wallL1${vertical ? 'E' : 'S'}${suffix}`];
  const second = art[`wallL1${vertical ? 'W' : 'N'}${suffix}`];
  if (!first || !second) throw new Error('Missing partition art');
  c.drawImage(
    first,
    0,
    0,
    vertical ? 8 : 16,
    vertical ? 16 : 8,
    0,
    0,
    vertical ? 8 : 16,
    vertical ? 16 : 8,
  );
  c.drawImage(
    second,
    vertical ? 8 : 0,
    vertical ? 0 : 8,
    vertical ? 8 : 16,
    vertical ? 16 : 8,
    vertical ? 8 : 0,
    vertical ? 0 : 8,
    vertical ? 8 : 16,
    vertical ? 16 : 8,
  );
  if (vertical) {
    block(c, 6, 0, 4, 16, '#533932');
    block(c, 6, 0, 1, 16, '#977456');
    block(c, 9, 0, 1, 16, '#312229');
    if (seam) block(c, 6, 9, 4, 1, ink);
  } else {
    block(c, 0, 6, 16, 4, '#533932');
    block(c, 0, 6, 16, 1, '#977456');
    block(c, 0, 9, 16, 1, '#312229');
    if (seam) block(c, 9, 6, 1, 4, ink);
  }
}

function paintRun(c: Surface, art: EquipmentArt, piece: HullPiece) {
  if (piece.shared) {
    partition(c, art, piece.side === 'E' || piece.side === 'W', piece.seam);
  } else {
    sprite(c, art, `wallL1${piece.side}${piece.seam ? '' : 'Long'}`, 0, 0);
  }
}

// One joined plate at a T or cross, rather than stacking complete tile sprites.
function paintJoint(c: Surface, piece: HullPiece) {
  const { N: north, E: east, S: south, W: west } = piece.links;
  block(c, 0, 0, 16, 16, '#1d141b');
  if (west) block(c, 0, 5, 8, 6, '#654737');
  if (east) block(c, 8, 5, 8, 6, '#654737');
  if (north) block(c, 5, 0, 6, 8, '#654737');
  if (south) block(c, 5, 8, 6, 8, '#654737');
  // Continuous pipe channels meet behind the central mounting plate.
  for (const y of [3, 12]) {
    if (west) {
      block(c, 0, y - 1, 8, 3, '#753925');
      block(c, 0, y, 8, 1, '#ca7438');
    }
    if (east) {
      block(c, 8, y - 1, 8, 3, '#753925');
      block(c, 8, y, 8, 1, '#ca7438');
    }
  }
  for (const x of [3, 12]) {
    if (north) {
      block(c, x - 1, 0, 3, 8, '#753925');
      block(c, x, 0, 1, 8, '#ca7438');
    }
    if (south) {
      block(c, x - 1, 8, 3, 8, '#753925');
      block(c, x, 8, 1, 8, '#ca7438');
    }
  }
  block(c, 4, 4, 8, 8, '#51362d');
  block(c, 5, 5, 6, 5, '#8b6a52');
  block(c, 5, 5, 6, 1, '#b48a64');
  block(c, 5, 10, 6, 1, '#37252a');
  block(c, 6, 7, 1, 1, ink);
  block(c, 9, 8, 1, 1, ink);
}

export function railCenters(room: Room) {
  if (room.corridor) return [];
  if (room.roundedBow) return [12, 40];
  if (room.id === 'cockpit') return [9, 103];
  if (room.id === 'cabin' || room.id === 'kitchen') return [24, room.width * 16 - 24];
  if (room.id === 'storage') return [12, 99];
  if (room.id === 'engine' || room.id === 'smelter') return [room.width * 8];
  return [room.width * 4, room.width * 12];
}

export function paintHull(c: Surface, world: Ship, art: EquipmentArt) {
  const layout = composeHull(world);
  for (const piece of layout.pieces) {
    const { x, y } = position(piece.tile);
    c.save();
    c.translate(x, y);
    if (piece.kind === 'joint') paintJoint(c, piece);
    else paintRun(c, art, piece);
    c.restore();
  }
  for (const corner of layout.corners) {
    const { x, y } = position(corner.origin);
    sprite(c, art, corner.sprite, x, y);
  }
  for (const room of world.rooms) {
    const pos = position(room);
    for (const dx of railCenters(room)) {
      block(c, pos.x + dx - 9, pos.y - 10, 18, 9, ink);
      block(c, pos.x + dx - 8, pos.y - 9, 16, 7, '#473333');
      block(c, pos.x + dx - 7, pos.y - 7, 14, 3, '#83563a');
    }
  }
}

// Door direction is inferred from adjacent rooms, not room names.
export function doorAxis(door: Door, rooms: readonly Room[]): 'H' | 'V' {
  const first = rooms.find((room) => room.id === door.roomIds[0]);
  const second = rooms.find((room) => room.id === door.roomIds[1]);
  if (!first || !second) throw new Error('Missing door room');
  return first.x + first.width + 1 === second.x ? 'V' : 'H';
}

export function doorFrame(
  c: Surface,
  door: Door,
  closure: number,
  rooms: readonly Room[],
  art: EquipmentArt,
) {
  const axis = doorAxis(door, rooms);
  const frame = 5 - Math.round(Math.min(1, Math.max(0, closure)) * 5);
  const id = `doorL1${axis}${frame}`;
  for (const pt of door.tiles) {
    const { x, y } = position(pt);
    sprite(c, art, id, x, y);
    sprite(c, art, id + 'Emit', x, y);
  }
}

export function actorFeet(point: FloorTile) {
  const { x, y } = position(point);
  return { x: Math.round(x) + 8, y: Math.round(y) + 14 };
}
