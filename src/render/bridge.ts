import {
  type Room,
  roundedBowFloorWidth,
  roundedBowRight,
} from '../sim/ship.ts';
import type {
  EquipmentArt,
} from './crew.ts';
import {
  block,
  type Surface,
} from './pixels.ts';

const ink = '#15101a';
const steel = '#604439';

function sprite(c: Surface, art: EquipmentArt, id: string, x: number, y: number): void {
  const image = art[id];
  if (!image) throw new Error('Missing cockpit art ' + id);
  c.drawImage(image, x, y);
}

function paintPanoramicFloor(c: Surface, room: Room): void {
  const height = room.height * 16;
  for (let y = 0; y < height; y++) {
    const floor = roundedBowFloorWidth(room, Math.floor(y / 16)) * 16;
    const side = y < 9 || y >= height - 9;
    if (side && y % 16 !== 8) {
      c.clearRect(2, y, floor - 4, 1);
      block(c, 2, y, floor - 4, 1, y === 8 || y === height - 9 ? '#8bbbc6' : '#28556570');
    }
    const pane = y % 16 > 1;
    if (pane) {
      c.clearRect(floor - 10, y, 8, 1);
      block(c, floor - 10, y, 8, 1, '#38677770');
      block(c, floor - 11, y, 1, 1, '#6d979f');
      if (y % 16 === 4) block(c, floor - 8, y, 4, 1, '#b0d4d0');
    }
    if ((y < height / 2 - 16 || y >= height / 2 + 16) && pane) {
      block(c, 1, y, 3, 1, '#5a8593');
      block(c, 4, y, 1, 1, '#305969');
    }
  }

  for (const top of [-16, height]) {
    for (let offset = 3; offset < 13; offset++) {
      const y = top + offset;
      const end = roundedBowRight(room, y) - 11;
      for (let x = 3; x < end; x += 16) {
        const width = Math.min(14, end - x);
        c.clearRect(x, y, width, 1);
        block(c, x, y, width, 1, offset === 3 || offset === 12 ? '#7397a1' : '#284e6475');
      }
    }
  }
}

function paintRoundedBridge(c: Surface, room: Room, panoramic: boolean): void {
  const height = room.height * 16;
  const end = (room.width + 2) * 16;
  // Draw exactly the same outline used by the collision model. The shared
  // aft partition lies west of x=0 and is retained.
  for (let row = -16; row < height + 16; row++) {
    const edge = roundedBowRight(room, row);
    const floor = roundedBowFloorWidth(room, Math.floor(row / 16)) * 16;
    c.clearRect(edge, row, end - edge, 1);
    block(c, floor, row, edge - floor, 1, ink);
    if (edge - floor > 5) block(c, floor + 2, row, edge - floor - 4, 1, '#574238');
    const glass = row >= -12 && row < height + 12 && (row + 16) % 32 > 3;
    if (glass) {
      c.clearRect(edge - 12, row, 9, 1);
      block(c, edge - 12, row, 9, 1, '#17344288');
      block(c, edge - 13, row, 1, 1, '#8e9c92');
      block(c, edge - 3, row, 1, 1, '#426a75');
    }
    block(c, edge - 2, row, 1, 1, '#a18468');
    block(c, edge - 1, row, 1, 1, ink);
  }
  if (panoramic) paintPanoramicFloor(c, room);
}

// Legacy seven by five deck remains unchanged.
export function paintBridge(c: Surface, art: EquipmentArt, room?: Room, panoramic = false): void {
  if (room?.roundedBow) {
    paintRoundedBridge(c, room, panoramic);
    return;
  }
  c.clearRect(112, -16, 24, 112);
  sprite(c, art, 'deckL1', 96, 0);
  sprite(c, art, 'deckL1A', 96, 64);
  sprite(c, art, 'wallL1NLong', 96, -16);
  sprite(c, art, 'wallL1SLong', 96, 80);
  sprite(c, art, 'cockpitWindowEast', 112, -16);

  // Panoramic panes reveal the same space canvas behind the structural hull.
  // Four forward side-wall segments on each side; the collision wall remains solid.
  for (const y of [-16, 80]) {
    c.clearRect(48, y + 3, 64, 10);
    block(c, 48, y + 3, 64, 10, '#14243344');
    block(c, 48, y + 2, 64, 1, '#a08460');
    block(c, 48, y + 13, 64, 2, '#36242b');
    for (const x of [48, 69, 90, 110]) {
      block(c, x, y + 2, 2, 13, '#52392f');
      block(c, x, y + 2, 1, 12, '#967759');
    }
  }

  // Preserve the same two-by-two seat footprint and use point on its west side.
  block(c, 46, 14, 36, 36, '#241821');
  block(c, 47, 15, 34, 34, '#804332');
  block(c, 49, 17, 30, 30, '#3b2227');
  for (const y of [18, 45]) block(c, 49, y, 30, 1, '#b37a4b');
  block(c, 14, 4, 9, 7, '#392529');
  block(c, 15, 5, 7, 5, '#c1945b');
  block(c, 16, 6, 5, 3, '#60505a');
}

export function paintBridgeFixture(c: Surface, id: string, art: EquipmentArt): void {
  if (id === 'chest') {
    sprite(c, art, 'loadCrate', 0, 0);
    return;
  }
  if (id === 'locker') {
    sprite(c, art, 'flightSideLocker', 0, -6);
    return;
  }
  if (id !== 'console') return;
  c.save();
  c.translate(-96, -16);
  // Top/front view of the east-facing control station; no rotated front-on monitors.
  block(c, 94, 16, 18, 48, ink);
  block(c, 95, 17, 16, 46, steel);
  block(c, 96, 17, 15, 1, '#b89461');
  for (const y of [19, 34, 49]) {
    block(c, 97, y, 14, 13, '#251d25');
    block(c, 98, y + 1, 12, 1, '#876b50');
    block(c, 99, y + 2, 10, 8, '#112629');
    block(c, 96, y + 10, 3, 2, '#bf965f');
  }
  block(c, 94, 37, 4, 6, '#94704e');
  block(c, 93, 38, 3, 2, '#d5b479');
  block(c, 94, 41, 3, 1, '#352227');

  c.restore();
}

export function paintBridgeDisplays(c: Surface, time: number): void {
  c.save();
  c.translate(-96, -16);
  for (const [index, y] of [19, 34, 49].entries()) {
    block(c, 99, y + 2, 10, 8, '#123d32');
    for (let x = 0; x < 8; x++) {
      const height = Math.round(2 + 2 * Math.sin(time * 2 + x * 0.8 + index));
      block(c, 100 + x, y + 7 - height, 1, 1, '#9be888');
    }
    block(c, 100, y + 8, 3, 1, '#4ea878');
    block(c, 108, y + 1, 1, 1, '#f1bd64');
  }
  c.restore();
}
