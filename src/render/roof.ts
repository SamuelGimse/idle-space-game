import {
  type Rectangle,
  type Room,
  roundedBowRight,
  type Ship,
  tileKey,
} from '../sim/ship.ts';
import {
  collisionParts,
  shipAnchorFor,
} from '../sim/shipGeometry.ts';
import {
  celEnabled,
  celSprite,
} from './celArt.ts';
import type {
  EquipmentArt,
} from './crew.ts';
import {
  position,
  tile,
} from './deck.ts';
import {
  block,
  generator,
  type Surface,
} from './pixels.ts';

const ink = '#191a24';
const brass = '#b18b65';

/** Native-pixel roof footprint, including partitions and open doorways, never empty space. */
export function roofCoverage(ship: Ship): Rectangle[] {
  const bow = ship.rooms.find((room) => room.roundedBow);
  const cells = new Map(
    [...ship.floorTiles, ...ship.walls, ...ship.doors.flatMap((door) => door.tiles)]
      .filter(
        (point) =>
          !bow ||
          point.x < bow.x ||
          point.x > bow.x + bow.width + 1 ||
          point.y < bow.y - 1 ||
          point.y > bow.y + bow.height,
      )
      .map((point) => [tileKey(point), point]),
  );
  const rows = new Map<number, number[]>();
  for (const point of cells.values()) {
    const row = rows.get(point.y) ?? [];
    row.push(point.x);
    rows.set(point.y, row);
  }
  const coverage: Rectangle[] = [];
  for (const [y, columns] of rows) {
    columns.sort((a, b) => a - b);
    let start = columns[0];
    if (start === undefined) continue;
    let end = start;
    for (const x of columns.slice(1)) {
      if (x === end + 1) end = x;
      else {
        coverage.push({
          ...position({ x: start, y }),
          width: (end - start + 1) * tile,
          height: tile,
        });
        start = end = x;
      }
    }
    coverage.push({ ...position({ x: start, y }), width: (end - start + 1) * tile, height: tile });
  }
  if (bow) {
    const at = position(bow);
    for (let row = -tile; row < (bow.height + 1) * tile; row++)
      coverage.push({ x: at.x, y: at.y + row, width: roundedBowRight(bow, row), height: 1 });
  }
  // Reuse the physical source-art silhouette to retain the chamfered hull corners.
  // Intersecting with deck coverage excludes the engines and solar arrays.
  const anchor = shipAnchorFor(ship);
  const silhouette = collisionParts(ship);
  return coverage.flatMap((bounds) =>
    silhouette.flatMap((part) => {
      const x = Math.max(bounds.x, part.x + anchor.x);
      const y = Math.max(bounds.y, part.y + anchor.y);
      const right = Math.min(bounds.x + bounds.width, part.x + anchor.x + part.width);
      const bottom = Math.min(bounds.y + bounds.height, part.y + anchor.y + part.height);
      return right > x && bottom > y ? [{ x, y, width: right - x, height: bottom - y }] : [];
    }));
}

function serviceHatch(c: Surface, x: number, y: number): void {
  block(c, x, y, 24, 18, ink);
  block(c, x + 1, y + 1, 22, 15, brass);
  block(c, x + 2, y + 3, 20, 12, '#514c49');
  block(c, x + 9, y + 7, 7, 3, '#252b32');
  block(c, x + 9, y + 7, 7, 1, '#b1b7a9');
  for (const dx of [3, 20]) for (const dy of [3, 13]) block(c, x + dx, y + dy, 1, 1, '#d0b796');
}

function vent(c: Surface, x: number, y: number, width: number): void {
  block(c, x, y, width, 16, ink);
  block(c, x + 1, y + 1, width - 2, 14, '#8b8270');
  block(c, x + 2, y + 2, width - 4, 12, '#30343c');
  for (let dx = 4; dx < width - 3; dx += 4) {
    block(c, x + dx, y + 3, 2, 10, '#151e28');
    block(c, x + dx, y + 3, 1, 10, '#62646a');
  }
}

function panel(c: Surface, room: Room): void {
  const at = position(room);
  const x = at.x - 7;
  const y = at.y - 7;
  const width = room.width * tile + 14;
  const height = room.height * tile + 14;
  const corridor = !!room.corridor || room.id.includes('corridor');
  const living = room.id === 'cabin' || room.id === 'kitchen';
  block(c, x, y, width, height, ink);
  block(c, x + 1, y + 1, width - 2, height - 3, '#96826d');
  block(
    c,
    x + 3,
    y + 3,
    width - 6,
    height - 7,
    corridor ? '#3a424a' : living ? '#66635e' : '#555d63',
  );
  block(c, x + 4, y + 4, width - 8, 2, '#90918a');
  block(c, x + 4, y + 6, 2, height - 13, '#777a77');
  block(c, x + 4, y + height - 9, width - 8, 5, '#35363e');
  // Broad plates keep their form at survey zoom; source-pixel fasteners stay quiet.
  for (let dx = 30; dx < width - 10; dx += 32) {
    block(c, x + dx, y + 6, 1, height - 13, '#42424e');
    block(c, x + dx + 1, y + 7, 1, height - 15, '#78727a');
  }
  for (const dx of [5, width - 7])
    for (const dy of [5, height - 9]) block(c, x + dx, y + dy, 2, 2, '#c2ad8d');
  if (corridor) {
    const center = y + Math.floor(height / 2);
    block(c, x + 6, center - 3, width - 12, 7, '#222c36');
    block(c, x + 8, center - 2, width - 16, 1, '#a37d57');
    for (let dx = 14; dx < width - 10; dx += 32) block(c, x + dx, center, 4, 1, '#9ac7b5');
    return;
  }
  if (width >= 60 && height >= 50) {
    block(c, x + 9, y + 10, width - 18, 2, '#393f47');
    block(c, x + 10, y + 12, width - 20, 1, '#73797a');
    serviceHatch(c, x + 12, y + 13);
    vent(c, x + width - 38, y + height - 28, 25);
    block(c, x + 12, y + height - 16, 17, 2, brass);
    block(c, x + 12, y + height - 12, 9, 1, '#989b94');
    block(c, x + width - 14, y + 16, 3, 13, '#b08a61');
    block(c, x + width - 14, y + 31, 3, 4, '#3a4147');
    const random = generator(room.x * 7919 + room.y * 104729);
    for (let mark = 0; mark < 8; mark++) {
      const dx = 10 + Math.floor(random() * (width - 22));
      const dy = 16 + Math.floor(random() * (height - 30));
      block(c, x + dx, y + dy, 2 + Math.floor(random() * 4), 1, mark % 2 ? '#737575' : '#454b53');
    }
  }
  if (room.id === 'engine') {
    for (let dy = 36; dy < height - 12; dy += 24) vent(c, x + 10, y + dy, width - 20);
  }
}

function canopy(c: Surface, room: Room): void {
  const at = position(room);
  const height = room.height * tile;
  for (let row = -tile + 3; row < height + tile - 3; row++) {
    const edge = room.roundedBow ? roundedBowRight(room, row) : room.width * tile;
    const rib = (row + tile) % 36 < 3;
    const width = Math.min(27, edge - 4);
    block(c, at.x + edge - width - 3, at.y + row, width, 1, ink);
    block(c, at.x + edge - width - 2, at.y + row, width - 3, 1, rib ? '#87928d' : '#294b59');
    if (!rib) {
      block(c, at.x + edge - width, at.y + row, 2, 1, '#648c96');
      if ((row + tile) % 36 < 15)
        block(
          c,
          at.x + edge - width + 5 + Math.floor(((row + tile) % 36) / 4),
          at.y + row,
          3,
          1,
          '#83a7a5',
        );
    }
    block(c, at.x + edge - 4, at.y + row, 2, 1, brass);
    block(c, at.x + edge - 2, at.y + row, 2, 1, ink);
  }
}

/** Cached independently of interior lights; both render backends use these source pixels. */
export function paintRoof(c: Surface, ship: Ship, art?: EquipmentArt): void {
  const coverage = roofCoverage(ship);
  c.save();
  c.beginPath();
  for (const bounds of coverage) c.rect(bounds.x, bounds.y, bounds.width, bounds.height);
  c.clip();
  for (const bounds of coverage)
    block(c, bounds.x, bounds.y, bounds.width, bounds.height, '#37323b');
  for (const room of ship.rooms) {
    panel(c, room);
    if (art && celEnabled(art)) {
      const at = position(room),
        w = room.width * tile,
        h = room.height * tile;
      celSprite(c, art, 'celDeck:0', at.x, at.y, w, h);
      c.fillStyle = '#151a2550';
      c.fillRect(at.x, at.y, w, h);
      if (w >= 60 && h >= 60) {
        serviceHatch(c, at.x + 8, at.y + 10);
        vent(c, at.x + w - 35, at.y + h - 24, 26);
      }
    }
  }
  for (const room of ship.rooms) if (room.id === 'cockpit') canopy(c, room);
  c.restore();
}
