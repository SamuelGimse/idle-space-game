import {
  type FloorTile,
  type Room,
  roundedBowFloorWidth,
} from '../sim/ship.ts';
import {
  deckOrigin,
  homeSceneSize,
  sourceTileSize,
  tilePosition,
} from '../sim/shipGeometry.ts';
import type {
  EquipmentArt,
} from './crew.ts';
import {
  block,
  generator,
  type Surface,
} from './pixels.ts';

export const tile = sourceTileSize;
export const origin = deckOrigin.y;
export { homeSceneSize };

export function position(point: FloorTile): FloorTile {
  return tilePosition(point);
}

export function paintAt(c: Surface, point: FloorTile, draw: () => void) {
  const { x, y } = position(point);
  c.save();
  c.translate(x, y);
  draw();
  c.restore();
}

function carpet(c: Surface, centerX: number, centerY: number) {
  c.save();
  c.translate(centerX, centerY);
  block(c, -34, -18, 70, 39, '#19141c');
  for (let n = -17; n <= 17; n += 2) {
    block(c, -37, n, 74, 1, '#bc834f');
  }
  for (const [i, shade] of [
    '#421c27',
    '#be7841',
    '#78332b',
    '#5d2428',
    '#b66833',
    '#75292a',
  ].entries()) {
    block(c, -34 + i, -18 + i, 69 - 2 * i, 37 - 2 * i, shade);
  }
  for (let x = -30; x <= 30; x += 4) {
    for (const d of [-1, 1]) {
      block(c, x, 15 * d, 2, 1, '#db9954');
    }
  }
  for (const x of [-20, 0, 20]) {
    const r = x === 0 ? 13 : 7;
    for (let j = -r; j <= r; j++) {
      const half = r - Math.abs(j);
      block(c, x - half, j, 1 + 2 * half, 1, '#422329');
      for (const d of [1, -1]) {
        block(c, x + d * half, j, 1, 1, '#b96d3f');
        if (half >= 3) {
          block(c, x + d * (half - 3), j, 1, 1, '#ce8f59');
        }
      }
    }
    block(c, x - 1, -1, 3, 3, '#cc8054');
  }
  for (let y = -17; y < 18; y += 2) {
    block(c, -33, y, 67, 1, '#250e193a');
  }
  c.restore();
}

function vent(c: Surface, x: number, y: number) {
  block(c, x, y, 12, 12, '#62524a');
  block(c, x, y, 12, 11, '#1a161c');
  block(c, x + 1, y + 1, 10, 9, '#4d3e3a');
  for (let j = 0; j < 4; j++) {
    block(c, x + 2, y + 2 + j * 2, 8, 1, '#1a171c');
  }
}

function serviceFloor(c: Surface, w: number, h: number) {
  for (const x of [18, w - 30]) {
    for (const y of [18, h - 30]) {
      vent(c, x, y);
    }
  }
  c.save();
  c.translate(w / 2, h / 2);
  for (let side = 0; side < 4; side++) {
    block(c, -30, -30, 60, 3, '#271e20');
    for (let k = 0; k < 10; k++) {
      for (let d = 0; d < 3; d++) {
        block(c, -30 + 6 * k + d, -30 + d, 3, 1, k === 4 ? '#6f4330' : '#a46a35');
      }
    }
    c.rotate(Math.PI / 2);
  }
  c.restore();
}

export function paintFloor(c: Surface, room: Room, art: EquipmentArt) {
  const w = room.width * tile;
  const h = room.height * tile;
  c.save();
  if (room.corridor) {
    c.beginPath();
    for (const point of room.corridor.floor)
      c.rect((point.x - room.x) * tile, (point.y - room.y) * tile, tile, tile);
    c.clip();
  } else if (room.roundedBow) {
    c.beginPath();
    for (let row = 0; row < room.height; row++)
      c.rect(0, row * tile, roundedBowFloorWidth(room, row) * tile, tile);
    c.clip();
  }
  const random = generator(921 + room.x);
  const cabin = room.id === 'cabin';
  for (let row = 0; row < room.height; row++) {
    for (let col = 0; col < room.width; col++) {
      const variant = random();
      const id =
        variant > 0.88
          ? 'deckL1C'
          : variant > 0.65
            ? 'deckL1B'
            : variant > 0.4
              ? 'deckL1A'
              : 'deckL1';
      const image = art[id];
      if (!image) throw new Error('Missing deck plate ' + id);
      c.drawImage(image, col * tile, row * tile);
    }
  }
  if (cabin) {
    carpet(c, w / 2 + 5, h / 2 + 11);
    const playMat = art.cabinRug;
    if (playMat) c.drawImage(playMat, 24, 48);
    vent(c, 2, 52);
    vent(c, w - 29, h - 61);
  } else if (room.id === 'smelter' || room.id === 'engine') {
    serviceFloor(c, w, h);
  }
  for (let i = 0; i < 6; i++) {
    c.globalAlpha = (6 - i) / 15;
    block(c, 0, i, w, 1, '#09080d');
    block(c, 0, h - i - 1, w, 1, '#09080d');
    block(c, i, 0, 1, h, '#09080d');
    block(c, w - i - 1, 0, 1, h, '#09080d');
  }
  c.globalAlpha = 1;
  c.restore();
}
