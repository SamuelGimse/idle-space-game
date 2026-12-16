import type {
  Fixture,
  FloorTile,
  Room,
  Ship,
} from '../sim/ship.ts';
import {
  roundedBowRight,
} from '../sim/ship.ts';
import type {
  EquipmentArt,
} from './crew.ts';
import type {
  ActorPose,
} from './crewMotion.ts';
import {
  position,
  tile,
} from './deck.ts';
import {
  composeHull,
} from './hullLayout.ts';
import {
  layer,
  type Surface,
} from './pixels.ts';

const ink = '#17171d';
export const celCacheScale = 3;

/** Keep each full-ship art cache below roughly four million source pixels as rooms expand. */
export function celSceneCacheScale(width: number, height: number): number {
  return Math.min(celCacheScale, Math.max(1, Math.floor(Math.sqrt(4_000_000 / (width * height)))));
}

/** Preserve the original atlases; the illustrated skin is selected per scene. */
export function celEnabled(art: EquipmentArt): boolean {
  return !!art.celActive;
}

/** Trim transparent gutters at load time, never bake a ship or actor into a backdrop. */
export function celAtlasCells(
  image: HTMLCanvasElement,
  prefix: string,
): [string, HTMLCanvasElement][] {
  const size = Math.ceil(image.width / 4);
  if (image.width !== image.height || size < 16)
    throw new Error('Cel atlas must have four equal square cells per row');
  const source = image.getContext('2d');
  if (!source) throw new Error('Cel atlas cannot be read');
  // One full-sheet read avoids sixteen synchronous GPU readbacks per atlas.
  const { data } = source.getImageData(0, 0, image.width, image.height);
  const result: [string, HTMLCanvasElement][] = [];
  for (let index = 0; index < 16; index++) {
    const x = Math.min(image.width - size, Math.round(((index % 4) * image.width) / 4));
    const y = Math.min(image.height - size, Math.round((Math.floor(index / 4) * image.height) / 4));
    let left = size,
      top = size,
      right = 0,
      bottom = 0;
    for (let py = 0; py < size; py++)
      for (let px = 0; px < size; px++) {
        if ((data[((y + py) * image.width + x + px) * 4 + 3] ?? 0) < 40) continue;
        left = Math.min(left, px);
        top = Math.min(top, py);
        right = Math.max(right, px + 1);
        bottom = Math.max(bottom, py + 1);
      }
    if (right <= left || bottom <= top) throw new Error('Empty cel atlas cell ' + index);
    const c = layer(right - left, bottom - top);
    c.drawImage(
      image,
      x + left,
      y + top,
      right - left,
      bottom - top,
      0,
      0,
      right - left,
      bottom - top,
    );
    result.push([`${prefix}:${index}`, c.canvas]);
  }
  return result;
}

export function celSprite(
  c: Surface,
  art: EquipmentArt,
  key: string,
  x: number,
  y: number,
  w: number,
  h: number,
): boolean {
  const sprite = art[key];
  if (!celEnabled(art) || !sprite) return false;
  c.save();
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(sprite, x, y, w, h);
  c.restore();
  return true;
}

export function paintCelFloor(c: Surface, room: Room, art: EquipmentArt): void {
  const w = room.width * tile,
    h = room.height * tile;
  const id =
    room.id === 'engine'
      ? 1
      : room.id === 'cabin'
        ? 2
        : ['smelter', 'makerLab'].includes(room.id)
          ? 3
          : 0;
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  c.fillStyle = '#343d43';
  c.fillRect(0, 0, w, h);
  if (room.id === 'cabin') celSprite(c, art, 'celDeck:2', 0, 0, w, h);
  else
    for (let y = 0; y < h; y += 80)
      for (let x = 0; x < w; x += 80) celSprite(c, art, `celDeck:${id}`, x, y, 80, 80);
  // Broad contact shadow planes, copper thresholds and wear follow real room dimensions.
  c.fillStyle = '#0b101530';
  c.fillRect(0, 0, w, 7);
  c.fillRect(0, 0, 5, h);
  c.fillStyle = '#b580472e';
  c.fillRect(5, h - 5, w - 5, 4);
  c.restore();
}

export function paintCelRoomLights(c: Surface, room: Room, art: EquipmentArt, on: boolean): void {
  const width = room.width * tile;
  if (!on) return;
  const positions = room.id.includes('corridor') ? [24, width / 2, width - 24] : [width / 2];
  for (const x of positions) {
    celSprite(c, art, 'celStructure:8', x - 10, -7, 20, 6);
    c.save();
    c.globalCompositeOperation = 'lighter';
    const light = c.createRadialGradient(x, 1, 1, x, 1, 28);
    light.addColorStop(0, '#ffbe622f');
    light.addColorStop(0.55, '#ffa13b12');
    light.addColorStop(1, '#ffac4600');
    c.fillStyle = light;
    c.fillRect(Math.max(0, x - 28), 0, Math.min(56, width), Math.min(28, room.height * tile));
    c.restore();
  }
}

function plate(c: Surface, x: number, y: number, w: number, h: number, dark = false): void {
  c.fillStyle = ink;
  c.fillRect(x, y, w, h);
  c.fillStyle = dark ? '#3c3e45' : '#686267';
  c.fillRect(x + 1.2, y + 1.2, w - 2.4, h - 2.4);
  c.fillStyle = '#b49a7c';
  c.fillRect(x + 2, y + 1.2, w - 4, 1.2);
  c.fillStyle = '#292b32';
  c.fillRect(x + 2, y + h - 4, w - 3, 2.5);
  c.fillStyle = '#d49a54';
  c.fillRect(x + 2.5, y + 2.5, Math.min(4, w - 5), 0.8);
  c.fillStyle = ink;
  for (const dx of [3.5, w - 3.5])
    for (const dy of [4, h - 5]) {
      c.beginPath();
      c.arc(x + dx, y + dy, 1, 0, Math.PI * 2);
      c.fill();
    }
}

export function paintCelHull(c: Surface, ship: Ship, art: EquipmentArt): void {
  const layout = composeHull(ship);
  for (const piece of layout.pieces) {
    const at = position(piece.tile);
    const vertical = piece.side === 'E' || piece.side === 'W';
    plate(c, at.x, at.y, 16, 16, vertical);
    c.fillStyle = '#c08a51';
    if (vertical) c.fillRect(at.x + 3, at.y, 1.3, 16);
    else c.fillRect(at.x, at.y + 3, 16, 1.3);
    if (piece.shared) {
      c.fillStyle = '#151a20';
      if (vertical) c.fillRect(at.x + 8, at.y, 3, 16);
      else c.fillRect(at.x, at.y + 8, 16, 3);
    }
    // The near hull has a deep panelled face, as in the reference cutaway.
    if (piece.side === 'S' && !piece.shared) {
      plate(c, at.x, at.y + 12, 16, 12, true);
      if (piece.seam) {
        c.fillStyle = '#151c23';
        for (let y = 16; y < 21; y += 2) c.fillRect(at.x + 4, at.y + y, 8, 0.8);
      }
    }
  }
  for (const corner of layout.corners) {
    const at = position(corner.origin);
    const east = corner.sprite.endsWith('NE') || corner.sprite.endsWith('SE');
    const south = corner.sprite.endsWith('SW') || corner.sprite.endsWith('SE');
    c.save();
    c.translate(at.x + (east ? 32 : 0), at.y + (south ? 32 : 0));
    c.scale(east ? -1 : 1, south ? -1 : 1);
    celSprite(c, art, 'celStructure:3', 0, 0, 32, 32);
    c.restore();
  }
  const runs = new Map<string, typeof layout.pieces>();
  for (const piece of layout.pieces.filter((entry) => entry.kind === 'run')) {
    const vertical = piece.side === 'E' || piece.side === 'W';
    const key = `${piece.side}:${piece.shared}:${vertical ? piece.tile.x : piece.tile.y}`;
    const run = runs.get(key) ?? [];
    run.push(piece);
    runs.set(key, run);
  }
  for (const pieces of runs.values()) {
    const first = pieces[0];
    if (!first) continue;
    const vertical = first.side === 'E' || first.side === 'W';
    pieces.sort((a, b) => (vertical ? a.tile.y - b.tile.y : a.tile.x - b.tile.x));
    let start = 0;
    for (let i = 1; i <= pieces.length; i++) {
      const before = pieces[i - 1],
        next = pieces[i];
      if (
        !before ||
        (next && (vertical ? next.tile.y === before.tile.y + 1 : next.tile.x === before.tile.x + 1))
      )
        continue;
      const from = pieces[start];
      if (!from) continue;
      const at = position(from.tile),
        length = (i - start) * tile;
      for (let offset = 0; offset < length; offset += 80) {
        const extent = Math.min(80, length - offset);
        const south = first.side === 'S' && !first.shared;
        celSprite(
          c,
          art,
          `celStructure:${vertical ? 2 : south ? 1 : 0}`,
          at.x + (vertical ? 0 : offset),
          at.y + (vertical ? offset : 0),
          vertical ? 16 : extent,
          vertical ? extent : south ? 25 : 16,
        );
      }
      start = i;
    }
  }
}

/** Faceted panoramic panes use the collision model's curved bow, not a rectangular overlay. */
export function paintCelBridge(c: Surface, room: Room, art: EquipmentArt): void {
  const h = room.height * tile;
  const outer = (row: number) => roundedBowRight(room, row);
  c.clearRect(0, -16, (room.width + 2) * tile, h + 32);
  c.save();
  c.beginPath();
  c.moveTo(0, 0);
  for (let y = 0; y <= h; y += 4) c.lineTo(outer(y) - 22, y);
  c.lineTo(0, h);
  c.closePath();
  c.clip();
  paintCelFloor(c, room, art);
  c.restore();
  const cuts = [-16, 8, 48, 91, 134, 177, h + 16];
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i] ?? 0,
      b = cuts[i + 1] ?? h;
    const ax = outer(a),
      bx = outer(b);
    c.beginPath();
    c.moveTo(ax - 22, a);
    c.lineTo(ax, a);
    c.lineTo(bx, b);
    c.lineTo(bx - 22, b);
    c.closePath();
    const glass = c.createLinearGradient(ax - 22, a, bx, b);
    glass.addColorStop(0, '#143846');
    glass.addColorStop(0.45, '#16647a');
    glass.addColorStop(0.76, '#68e7ed');
    glass.addColorStop(1, '#163441');
    c.fillStyle = glass;
    c.fill();
    c.save();
    c.clip();
    const length = Math.hypot(bx - ax, b - a);
    c.translate((ax + bx) / 2 - 11, (a + b) / 2);
    c.rotate(Math.atan2(b - a, bx - ax));
    celSprite(c, art, 'celStructure:4', -length / 2 - 2, -12, length + 4, 24);
    c.restore();
    c.strokeStyle = ink;
    c.lineWidth = 2.2;
    c.stroke();
    c.beginPath();
    c.moveTo(ax - 3, a + 3);
    c.lineTo(bx - 3, b - 3);
    c.strokeStyle = '#8df9f3';
    c.lineWidth = 1;
    c.stroke();
    c.beginPath();
    c.moveTo(ax - 17, a + 4);
    c.lineTo(bx - 9, b - 5);
    c.strokeStyle = '#8af2f24d';
    c.lineWidth = 3;
    c.stroke();
  }
  // Upper and lower shoulder glazing, with amber metal sills.
  for (const y of [-14, h + 1]) {
    const w = outer(y) - 22;
    c.fillStyle = '#155060';
    c.strokeStyle = ink;
    c.lineWidth = 2;
    c.beginPath();
    c.rect(1, y, Math.max(1, w - 1), 12);
    c.fill();
    c.stroke();
    c.strokeStyle = '#6adfdf';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(3, y + 2);
    c.lineTo(w - 2, y + 2);
    c.stroke();
    for (let x = 24; x < w; x += 26) {
      c.fillStyle = '#202d35';
      c.fillRect(x, y, 2, 12);
    }
  }
}

const fixtures: Readonly<Record<string, readonly [string, number]>> = {
  reactor: ['celDeck', 4],
  console: ['celDeck', 5],
  coffin: ['celDeck', 6],
  furnace: ['celDeck', 7],
  probeCradle: ['celDeck', 8],
  bed: ['celDeck', 9],
  bunk: ['celDeck', 9],
  makerBench: ['celDeck', 10],
  craftBench: ['celDeck', 10],
  locker: ['celDeck', 12],
  foodFridge: ['celDeck', 12],
  desk: ['celFurniture', 0],
  constructionPc: ['celFurniture', 0],
  pilotSeat: ['celFurniture', 1],
  childPilotSeat: ['celFurniture', 2],
  chest: ['celFurniture', 3],
  garden: ['celFurniture', 4],
  sink: ['celFurniture', 5],
  foodCultivator: ['celFurniture', 6],
  evaLocker: ['celFurniture', 7],
  warpFuelTank: ['celFurniture', 8],
  batteryBank: ['celFurniture', 9],
  labBench: ['celFurniture', 10],
  sheetPress: ['celFurniture', 11],
  rodMachine: ['celFurniture', 12],
  nightstand: ['celFurniture', 13],
  armchair: ['celFurniture', 14],
  robotDock: ['celStructure', 11],
  robotDockTwo: ['celStructure', 11],
  television: ['celFurniture', 15],
  stereo: ['celFurniture', 15],
};

export function paintCelFixture(c: Surface, item: Fixture, art: EquipmentArt): boolean {
  const name = item.machine?.name ?? '';
  const entry =
    fixtures[item.id] ??
    (item.machine?.exhibit
      ? undefined
      : name.startsWith('Furnace')
        ? (['celDeck', 7] as const)
        : name.startsWith('Sheet Press')
          ? (['celFurniture', 11] as const)
          : name.startsWith('Rod')
            ? (['celFurniture', 12] as const)
            : undefined);
  if (!entry || !celEnabled(art)) return false;
  const w = item.width * tile,
    h = item.height * tile;
  return celSprite(
    c,
    art,
    `${entry[0]}:${entry[1]}`,
    -1,
    -Math.min(7, h / 4),
    w + 2,
    h + Math.min(7, h / 4),
  );
}

export function paintCelActor(
  c: Surface,
  art: EquipmentArt,
  x: number,
  y: number,
  pose: ActorPose,
): boolean {
  const row = { north: 0, east: 1, south: 2, west: 3 }[pose.direction];
  const column = pose.moving ? ([1, 2, 3, 2][pose.frame % 4] ?? 1) : 0;
  const key = `celCrew:${row * 4 + column}`;
  const image = art[key];
  if (!celEnabled(art) || !image) return false;
  const h = 33,
    w = (image.width / image.height) * h;
  return celSprite(c, art, key, x - w / 2, y - h, w, h);
}

export function paintCelCannon(
  c: Surface,
  art: EquipmentArt,
  muzzle: FloorTile,
  zoom: number,
  velocity?: FloorTile,
): boolean {
  if (!celEnabled(art)) return false;
  c.save();
  c.translate(muzzle.x, muzzle.y);
  c.scale(zoom, zoom);
  // The illustrated barrels end at the real projectile origin after aiming.
  c.rotate(velocity ? Math.atan2(velocity.y, velocity.x) : 0);
  celSprite(c, art, 'celDeck:13', -31, -14, 31, 28);
  c.restore();
  return true;
}
