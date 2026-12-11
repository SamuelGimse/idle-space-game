import {
  type FloorTile,
  type Ship,
  tileKey,
} from './ship.ts';

export type HullSide = 'N' | 'E' | 'S' | 'W';
export type HullMask = Readonly<Record<HullSide, boolean>>;
export type HullPiece = {
  readonly tile: FloorTile;
  readonly links: HullMask;
  readonly side: HullSide;
  readonly shared: boolean;
  readonly kind: 'run' | 'joint';
  readonly seam: boolean;
};
export type HullCorner = {
  readonly tile: FloorTile;
  readonly origin: FloorTile;
  readonly sprite: string;
  readonly covered: readonly FloorTile[];
};

const offsets = {
  N: { x: 0, y: -1 },
  E: { x: 1, y: 0 },
  S: { x: 0, y: 1 },
  W: { x: -1, y: 0 },
} as const;
const sides: readonly HullSide[] = ['N', 'E', 'S', 'W'];

function neighbor(tile: FloorTile, side: HullSide): FloorTile {
  const offset = offsets[side];
  return { x: tile.x + offset.x, y: tile.y + offset.y };
}

function mask(tile: FloorTile, occupied: ReadonlySet<string>): HullMask {
  return {
    N: occupied.has(tileKey(neighbor(tile, 'N'))),
    E: occupied.has(tileKey(neighbor(tile, 'E'))),
    S: occupied.has(tileKey(neighbor(tile, 'S'))),
    W: occupied.has(tileKey(neighbor(tile, 'W'))),
  };
}

function makePiece(
  tile: FloorTile,
  walls: ReadonlySet<string>,
  floor: ReadonlySet<string>,
): HullPiece {
  const links = mask(tile, walls);
  const adjacent = mask(tile, floor);
  const horizontal = links.E || links.W;
  const vertical = links.N || links.S;
  const side =
    horizontal && !vertical
      ? adjacent.N && !adjacent.S
        ? 'S'
        : 'N'
      : adjacent.W && !adjacent.E
        ? 'E'
        : 'W';
  const shared = horizontal && !vertical ? adjacent.N && adjacent.S : adjacent.E && adjacent.W;
  return {
    tile,
    links,
    side,
    shared,
    kind: horizontal && vertical ? 'joint' : 'run',
    seam: (tile.x * 7 + tile.y * 11) % 4 === 1,
  };
}

// Corner sprites span three wall cells and may overhang the fourth (floor) cell.
// The logical wall and floor remain unchanged; only the drawing is composed here.
function cornerFor(
  piece: HullPiece,
  pieces: ReadonlyMap<string, HullPiece>,
  floor: ReadonlySet<string>,
): HullCorner | undefined {
  const connected = sides.filter((side) => piece.links[side]);
  if (
    connected.length !== 2 ||
    piece.links.N === piece.links.S ||
    piece.links.E === piece.links.W
  ) {
    return undefined;
  }
  const { tile, links } = piece;
  const horizontal: HullSide = links.E ? 'E' : 'W';
  const vertical: HullSide = links.S ? 'S' : 'N';
  const alongX = neighbor(tile, horizontal);
  const alongY = neighbor(tile, vertical);
  const xPiece = pieces.get(tileKey(alongX));
  const yPiece = pieces.get(tileKey(alongY));
  // Never obscure a door or consume a tile needed by another junction.
  if (xPiece?.kind !== 'run' || yPiece?.kind !== 'run') return undefined;
  const direction = (links.S ? 'N' : 'S') + (links.E ? 'W' : 'E');
  const diagonal = { x: alongX.x, y: alongY.y };
  const inner = !floor.has(tileKey(diagonal));
  return {
    tile,
    origin: { x: Math.min(tile.x, alongX.x), y: Math.min(tile.y, alongY.y) },
    sprite: `cornerL1${inner ? 'Inner' : ''}${direction}`,
    covered: [tile, alongX, alongY],
  };
}

export function composeHull(ship: Ship) {
  const floor = new Set(ship.floorTiles.map(tileKey));
  const occupied = new Set(
    [...ship.walls, ...ship.doors.flatMap((door) => door.tiles)].map(tileKey),
  );
  const pieces = new Map(
    ship.walls.map((tile) => [tileKey(tile), makePiece(tile, occupied, floor)]),
  );
  const corners: HullCorner[] = [];
  const claimed = new Set<string>();
  const sorted = [...pieces.values()].sort((a, b) => a.tile.y - b.tile.y || a.tile.x - b.tile.x);
  for (const piece of sorted) {
    const corner = cornerFor(piece, pieces, floor);
    if (!corner || corner.covered.some((tile) => claimed.has(tileKey(tile)))) continue;
    for (const tile of corner.covered) claimed.add(tileKey(tile));
    corners.push(corner);
  }
  return {
    pieces: sorted.filter((piece) => !claimed.has(tileKey(piece.tile))),
    corners,
  };
}
