import {
  hullArtRows,
  sternArtParts,
} from './hullArtRows.ts';
import {
  composeHull,
} from './hullLayout.ts';
import {
  type FloorTile,
  type Rectangle,
  roundedBowRight,
  type Ship,
} from './ship.ts';

export const sourceTileSize = 16;
export const deckOrigin = { x: 88, y: 48 } as const;
export const homeSceneSize = { width: 656, height: 352 } as const;
// Fixed reference point. Canvas resize and blueprint previews never move the ship in space.
export const shipAnchor = { x: homeSceneSize.width / 2, y: homeSceneSize.height / 2 } as const;

export const modularSolarPosition = { x: 184, y: 408 } as const;
const starterSolarPosition = { x: 4, y: 448 } as const;
const starterShipAnchor = { x: 332, y: 336 } as const;

export function solarPositionFor(ship: Ship): FloorTile {
  return ship.starterDeck ? starterSolarPosition : modularSolarPosition;
}

export function sternOffsetFor(ship: Ship): number {
  if (!ship.starterDeck) return 0;
  const engine = ship.rooms.find((room) => room.id === 'engine');
  return engine ? (engine.height - 5) * (sourceTileSize / 2) : 0;
}

export function shipAnchorFor(ship: Ship): FloorTile {
  if (ship.starterDeck)
    return {
      ...starterShipAnchor,
      x: starterShipAnchor.x + (ship.starterRevision === 4 ? 0 : 48),
    };
  return ship.layoutId === 'home-v4' ? { x: 648, y: 256 } : shipAnchor;
}
export function tilePosition(point: FloorTile): FloorTile {
  return { x: deckOrigin.x + point.x * sourceTileSize, y: deckOrigin.y + point.y * sourceTileSize };
}

type Span = { start: number; end: number };
type CachedShape = {
  rooms: Ship['rooms'];
  exterior: Ship['exteriorEquipment'];
  parts: readonly Rectangle[];
};
const cache = new WeakMap<Ship, CachedShape>();

function mergeSpans(spans: Span[]): Span[] {
  const result: Span[] = [];
  for (const span of spans.sort((a, b) => a.start - b.start)) {
    const last = result.at(-1);
    if (last && span.start <= last.end) last.end = Math.max(last.end, span.end);
    else result.push({ ...span });
  }
  return result;
}

function subtractSpan(spans: Span[], start: number, end: number): Span[] {
  return spans.flatMap((span) => {
    if (span.end <= start || span.start >= end) return [span];
    const remaining: Span[] = [];
    if (span.start < start) remaining.push({ start: span.start, end: start });
    if (span.end > end) remaining.push({ start: end, end: span.end });
    return remaining;
  });
}

/** Union of occupied hull pixels in fixed ship-relative coordinates, not a bounding circle. */
export function collisionParts(ship: Ship): readonly Rectangle[] {
  const cached = cache.get(ship);
  if (cached?.rooms === ship.rooms && cached.exterior === ship.exteriorEquipment)
    return cached.parts;
  const anchor = shipAnchorFor(ship);
  const rows = new Map<number, Span[]>();
  function add(rectangle: Rectangle): void {
    for (let y = rectangle.y; y < rectangle.y + rectangle.height; y++) {
      const spans = rows.get(y) ?? [];
      spans.push({ start: rectangle.x, end: rectangle.x + rectangle.width });
      rows.set(y, spans);
    }
  }
  function addTile(point: FloorTile): void {
    add({ ...tilePosition(point), width: sourceTileSize, height: sourceTileSize });
  }
  function addArt(id: string, point: FloorTile): void {
    const spans = hullArtRows[id];
    if (!spans) throw new Error('Missing collision silhouette: ' + id);
    for (const [index, span] of spans.entries()) {
      if (span[1] > span[0])
        add({ x: point.x + span[0], y: point.y + index, width: span[1] - span[0], height: 1 });
    }
  }
  for (const equipment of ship.exteriorEquipment ?? []) add(equipment);
  for (const room of ship.rooms) {
    if (room.corridor) {
      for (const point of room.corridor.floor) addTile(point);
      continue;
    }
    add({
      ...tilePosition(room),
      width: room.width * sourceTileSize,
      height: room.height * sourceTileSize,
    });
  }
  const hull = composeHull(ship);
  for (const piece of hull.pieces) addTile(piece.tile);
  for (const corner of hull.corners) addArt(corner.sprite, tilePosition(corner.origin));
  for (const door of ship.doors) for (const point of door.tiles) addTile(point);
  const cockpit = ship.rooms.find((room) => room.id === 'cockpit');
  if (cockpit?.roundedBow) {
    const position = tilePosition(cockpit);
    for (let row = -16; row < cockpit.height * 16 + 16; row++) {
      const y = position.y + row;
      rows.set(
        y,
        subtractSpan(rows.get(y) ?? [], position.x, position.x + (cockpit.width + 2) * 16),
      );
      add({ x: position.x, y, width: roundedBowRight(cockpit, row), height: 1 });
    }
  } else if (cockpit) {
    const position = tilePosition(cockpit);
    // Same cleared region and glass silhouette as paintBridge.
    for (let y = position.y - 16; y < position.y + 96; y++) {
      rows.set(y, subtractSpan(rows.get(y) ?? [], position.x + 112, position.x + 136));
    }
    addArt('cockpitWindowEast', { x: position.x + 112, y: position.y - 16 });
  }
  const engine = ship.rooms.find((room) => room.id === 'engine');
  if (engine) {
    const position = tilePosition(engine);
    const sternOffset = sternOffsetFor(ship);
    for (const part of sternArtParts) {
      if (ship.layoutId === 'home-v4' && (part.y < 0 || part.y >= 80)) continue;
      add({ ...part, x: position.x + part.x, y: position.y + sternOffset + part.y });
    }
    if (ship.layoutId === 'home-v4') {
      const solar = solarPositionFor(ship);
      for (const part of sternArtParts) {
        if (part.y >= 88)
          add({
            ...part,
            x: solar.x + part.x,
            y: solar.y + part.y - 88,
          });
      }
    }
  }
  // Merge identical scanline runs vertically to keep swept collision checks small.
  const parts: Rectangle[] = [];
  const active = new Map<string, number>();
  for (const y of [...rows.keys()].sort((a, b) => a - b)) {
    const next = new Map<string, number>();
    for (const span of mergeSpans(rows.get(y) ?? [])) {
      const key = `${span.start}:${span.end}`;
      const index = active.get(key);
      const previous = index === undefined ? undefined : parts[index];
      if (previous && previous.y + previous.height === y - anchor.y && index !== undefined) {
        parts[index] = { ...previous, height: previous.height + 1 };
        next.set(key, index);
      } else {
        next.set(key, parts.length);
        parts.push({
          x: span.start - anchor.x,
          y: y - anchor.y,
          width: span.end - span.start,
          height: 1,
        });
      }
    }
    active.clear();
    for (const [key, index] of next) active.set(key, index);
  }
  cache.set(ship, { rooms: ship.rooms, exterior: ship.exteriorEquipment, parts });
  return parts;
}

/** Clockwise quarter-turns from the original east-facing bow, including fractional turns. */
export type ShipTurn = number;

export function isShipTurn(value: number): value is ShipTurn {
  return Number.isFinite(value) && value >= 0 && value < 4;
}

export function rotateShipPoint(point: FloorTile, turn: ShipTurn): FloorTile {
  switch (turn) {
    case 1:
      return { x: -point.y, y: point.x };
    case 2:
      return { x: -point.x, y: -point.y };
    case 3:
      return { x: point.y, y: -point.x };
    case 0:
      return point;
    default: {
      const angle = (turn * Math.PI) / 2;
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      return { x: point.x * cosine - point.y * sine, y: point.x * sine + point.y * cosine };
    }
  }
}

const turnedShapes = new WeakMap<readonly Rectangle[], Map<ShipTurn, readonly Rectangle[]>>();

/** Cover rotated pixels in one-pixel scanlines, preserving the gaps between modules. */
function rotatedScanlines(base: readonly Rectangle[], turn: ShipTurn): readonly Rectangle[] {
  const rows = new Map<number, Span[]>();
  const angle = (turn * Math.PI) / 2;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  for (const part of base) {
    const corners = [
      part,
      { x: part.x + part.width, y: part.y },
      { x: part.x + part.width, y: part.y + part.height },
      { x: part.x, y: part.y + part.height },
    ].map(({ x, y }) => ({ x: x * cosine - y * sine, y: x * sine + y * cosine }));
    const top = Math.floor(Math.min(...corners.map((point) => point.y)));
    const bottom = Math.ceil(Math.max(...corners.map((point) => point.y)));
    const left = new Float64Array(bottom - top).fill(Infinity);
    const right = new Float64Array(bottom - top).fill(-Infinity);
    for (const [index, first] of corners.entries()) {
      const last = corners[(index + 1) % 4];
      if (!last || first.y === last.y) continue;
      const low = Math.min(first.y, last.y);
      const high = Math.max(first.y, last.y);
      const slope = (last.x - first.x) / (last.y - first.y);
      for (let y = Math.floor(low); y < Math.ceil(high); y++) {
        const start = first.x + (Math.max(y, low) - first.y) * slope;
        const end = first.x + (Math.min(y + 1, high) - first.y) * slope;
        const row = y - top;
        left[row] = Math.min(left[row] ?? Infinity, start, end);
        right[row] = Math.max(right[row] ?? -Infinity, start, end);
      }
    }
    for (let y = top; y < bottom; y++) {
      const start = left[y - top];
      const end = right[y - top];
      if (start === undefined || end === undefined || !Number.isFinite(start)) continue;
      const spans = rows.get(y) ?? [];
      spans.push({ start: Math.floor(start), end: Math.ceil(end) });
      rows.set(y, spans);
    }
  }
  return [...rows].flatMap(([y, spans]) =>
    mergeSpans(spans).map((span) => ({
      x: span.start,
      y,
      width: span.end - span.start,
      height: 1,
    })));
}

export function orientedHull(ship: Ship, turn: ShipTurn): readonly Rectangle[] {
  const base = collisionParts(ship);
  if (turn === 0) return base;
  const headings = turnedShapes.get(base) ?? new Map<ShipTurn, readonly Rectangle[]>();
  const cached = headings.get(turn);
  if (cached) return cached;
  const shape = Number.isInteger(turn)
    ? base.map((part) => {
      const first = rotateShipPoint(part, turn);
      const last = rotateShipPoint({ x: part.x + part.width, y: part.y + part.height }, turn);
      return {
        x: Math.min(first.x, last.x),
        y: Math.min(first.y, last.y),
        width: Math.abs(last.x - first.x),
        height: Math.abs(last.y - first.y),
      };
    })
    : rotatedScanlines(base, turn);
  // Continuous steering must not retain a new hull for every simulation step.
  if (headings.size >= 32) {
    const oldest = headings.keys().next().value;
    if (oldest !== undefined) headings.delete(oldest);
  }
  headings.set(turn, shape);
  turnedShapes.set(base, headings);
  return shape;
}

// Closed slabs: contact with the clearance envelope is rejected.
export function segmentTouchesRectangle(
  start: FloorTile,
  end: FloorTile,
  rectangle: Rectangle,
): boolean {
  let entry = 0;
  let exit = 1;
  for (const axis of ['x', 'y'] as const) {
    const minimum = rectangle[axis];
    const maximum = minimum + (axis === 'x' ? rectangle.width : rectangle.height);
    const delta = end[axis] - start[axis];
    if (delta === 0) {
      if (start[axis] < minimum || start[axis] > maximum) return false;
      continue;
    }
    const first = (minimum - start[axis]) / delta;
    const second = (maximum - start[axis]) / delta;
    entry = Math.max(entry, Math.min(first, second));
    exit = Math.min(exit, Math.max(first, second));
    if (entry > exit) return false;
  }
  return true;
}

export function distanceToHull(point: FloorTile, parts: readonly Rectangle[]): number {
  let minimum = Infinity;
  for (const part of parts) {
    const dx = Math.max(part.x - point.x, 0, point.x - part.x - part.width);
    const dy = Math.max(part.y - point.y, 0, point.y - part.y - part.height);
    minimum = Math.min(minimum, Math.hypot(dx, dy));
  }
  return minimum;
}

/** Interior equipment and the walk-up point for the flush-mounted cannon. */
export function miningRoomControls(ship: Ship) {
  const room = ship.rooms.find(
    (entry) => entry.id === (ship.starterDeck ? 'storage' : 'collection'),
  );
  const receiver = ship.fixtures.find((entry) => entry.id === 'collectorIntake');
  if (!room || !receiver) return null;
  if (ship.starterDeck) {
    const collector = {
      ...tilePosition(receiver),
      width: receiver.width * sourceTileSize,
      height: receiver.height * sourceTileSize,
    };
    return {
      collector,
      collectorFloor: { ...collector, height: 0 },
      cannon: { ...collector, width: 0, height: 0 },
      approach: { x: receiver.x, y: receiver.y + receiver.height },
      southWall: collector.y,
    };
  }
  const origin = tilePosition(room);
  const approach = { x: room.x + Math.floor((room.width * 3) / 4), y: room.y + room.height - 2 };
  const cannonCenter = tilePosition(approach).x + sourceTileSize / 2;
  const southWall = origin.y + room.height * sourceTileSize;
  const receiverPosition = tilePosition(receiver);
  const collector: Rectangle = {
    ...receiverPosition,
    width: 24,
    height: southWall - receiverPosition.y,
  };
  // The final tile is a recessed, walkable pole shoe, not an extra fixture.
  const collectorFloor: Rectangle = {
    x: collector.x,
    y: receiverPosition.y + receiver.height * sourceTileSize,
    width: collector.width,
    height: collector.height - receiver.height * sourceTileSize,
  };
  const cannon: Rectangle = {
    x: cannonCenter - 15,
    y: origin.y + room.height * sourceTileSize - 12,
    width: 30,
    height: 12,
  };
  return { cannon, collector, collectorFloor, approach, southWall };
}

export const bowCannonIds = ['cannon-port', 'cannon-starboard'] as const;
export type BowCannonId = (typeof bowCannonIds)[number];

export function isBowCannonId(id: string): id is BowCannonId {
  return bowCannonIds.some((entry) => entry === id);
}

function bowCannonMounts(ship: Ship, forward: ReadonlySet<BowCannonId> | undefined) {
  const room = ship.rooms.find((entry) => entry.id === 'cockpit');
  if (!ship.starterDeck || !room) return [];
  const start = tilePosition(room);
  const anchor = shipAnchorFor(ship);
  return bowCannonIds.map((id, index) => {
    const wall = sourceTileSize + 10;
    const row = index === 0 ? -wall : room.height * sourceTileSize + wall;
    const muzzle = {
      x: start.x + (forward?.has(id) ? 6 : 4) * sourceTileSize - anchor.x,
      y: start.y + row - anchor.y,
    };
    return { id, muzzle, repair: { x: muzzle.x + 8, y: muzzle.y } };
  });
}

/** Previous compact save checkpoints can recall an EVA from the original mounts. */
export function legacyBowCannonRepairPoint(ship: Ship, id: string): FloorTile | undefined {
  const room = ship.rooms.find((entry) => entry.id === 'cockpit');
  if (!ship.starterDeck || !room || !isBowCannonId(id)) return undefined;
  const start = tilePosition(room);
  const anchor = shipAnchorFor(ship);
  const row = id === 'cannon-port' ? 32 : room.height * sourceTileSize - 32;
  return {
    x: start.x + roundedBowRight(room, row) + 30 - anchor.x,
    y: start.y + row - anchor.y,
  };
}

/** Mounts use ship-relative source pixels, shared by rendering and the simulation. */
export function miningMounts(ship: Ship, forward?: ReadonlySet<BowCannonId>) {
  const controls = miningRoomControls(ship);
  if (!controls) return null;
  const anchor = shipAnchorFor(ship);
  const y = controls.southWall + (ship.starterDeck ? -24 : 24) - anchor.y;
  const mount = (bounds: Rectangle) => ({ x: bounds.x + bounds.width / 2 - anchor.x, y });
  return {
    cannon: mount(controls.cannon),
    collector: mount(controls.collector),
    collectorRangeOrigin: ship.starterDeck ? { x: 0, y: 0 } : mount(controls.collector),
    collectorNorth: ship.starterDeck === true,
    bow: bowCannonMounts(ship, forward),
  };
}
