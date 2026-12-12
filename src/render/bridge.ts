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

function paintPanoramicBridge(c: Surface, room: Room): void {
  const height = room.height * 16;
  const clearWidth = (room.width + 2) * 16;
  const ribs = [12, 51, 95, 141, 185, height - 10];
  for (let row = -16; row < height + 16; row++) {
    const edge = roundedBowRight(room, row);
    const inside = row >= 0 && row < height;
    const sideEdge = row < 0 ? row + 16 : height + 15 - row;
    c.clearRect(0, row, clearWidth, 1);

    // The dashboard and glazing share the curved outline rather than the floor grid.
    if (inside) {
      block(c, 0, row, edge - 23, 1, '#333541');
      if (row === 5 || row === height - 6) block(c, 0, row, edge - 24, 1, '#55535b');
      if (row % 27 === 11) block(c, 4, row, edge - 32, 1, '#41404b');
      block(c, edge - 28, row, 3, 1, '#3a5a69');
      block(c, edge - 25, row, 5, 1, '#34617772');
      block(c, edge - 25, row, 1, 1, '#789ba0');
    }

    if (!inside) {
      const pane = sideEdge >= 4 && sideEdge <= 11;
      block(c, 0, row, edge, 1, sideEdge < 3 ? '#2e2e3f' : ink);
      if (pane) {
        c.clearRect(4, row, edge - 8, 1);
        block(c, 4, row, edge - 8, 1, sideEdge === 4 ? '#4f8ba6a2' : '#193d5d96');
        block(c, 4, row, 2, 1, '#536976');
        block(c, 41, row, 3, 1, '#354658');
      }
    }

    const rib = ribs.some((start) => row >= start && row < start + 3);
    const front = inside || (sideEdge >= 4 && sideEdge <= 11);
    if (front) {
      c.clearRect(edge - 20, row, 16, 1);
      block(c, edge - 20, row, 16, 1, rib ? '#3f5060' : '#1b436398');
      block(c, edge - 20, row, 2, 1, rib ? '#6b8592' : '#427595');
      block(c, edge - 6, row, 2, 1, '#4299bc');
      if (!rib && (row + 16) % 44 < 13) {
        const reflected = edge - 16 + Math.floor(((row + 16) % 44) / 3);
        block(c, reflected, row, 2, 1, '#78c3d186');
      }
    }
    block(c, edge - 4, row, 2, 1, '#546678');
    block(c, edge - 2, row, 2, 1, '#121625');
  }
}

function paintRoundedBridge(c: Surface, room: Room): void {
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
}

// Legacy seven by five deck remains unchanged.
export function paintBridge(c: Surface, art: EquipmentArt, room?: Room, panoramic = false): void {
  if (room?.roundedBow) {
    if (panoramic) paintPanoramicBridge(c, room);
    else paintRoundedBridge(c, room);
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
