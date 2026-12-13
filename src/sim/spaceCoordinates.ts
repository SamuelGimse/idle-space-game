import type {
  FloorTile,
  Rectangle,
} from './ship.ts';

export const sectorSize = 4096;
export const universeSeed = 20261211;
export const sectorCoordinateLimit = 1_000_000;

export function isStarterSector(x: number, y: number): boolean {
  return Math.abs(x) <= 1 && Math.abs(y) <= 1;
}

export function hashCoordinates(x: number, y: number, salt: number): number {
  const mixed =
    Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(salt | 0, 1274126177);
  const value = Math.imul(mixed ^ (mixed >>> 13), 1274126177);
  return (value ^ (value >>> 16)) >>> 0;
}

export function spaceFraction(x: number, y: number, salt: number): number {
  return hashCoordinates(x, y, universeSeed + salt) / 4294967296;
}

/** Four-sector-wide patches create quiet crossings between pockets of activity. */
export function outerSpacePopulation(x: number, y: number, salt: number, chance: number): boolean {
  return (
    spaceFraction(Math.floor(x / 4), Math.floor(y / 4), 650) >= 0.22 &&
    spaceFraction(x, y, salt) < chance
  );
}

export function spaceCell(position: FloorTile, span: number): FloorTile {
  return { x: Math.floor(position.x / span), y: Math.floor(position.y / span) };
}

export function* visibleSpaceCells(
  bounds: Rectangle,
  span: number,
  margin = 0,
): Iterable<FloorTile> {
  if (![bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite)) return;
  if (bounds.width < 0 || bounds.height < 0) return;
  const limit = sectorCoordinateLimit * sectorSize;
  const minX = Math.floor(Math.max(-limit, bounds.x - margin) / span);
  const minY = Math.floor(Math.max(-limit, bounds.y - margin) / span);
  const maxX = Math.floor(Math.min(limit, bounds.x + bounds.width + margin) / span);
  const maxY = Math.floor(Math.min(limit, bounds.y + bounds.height + margin) / span);
  if ((maxX - minX + 1) * (maxY - minY + 1) > 4096) return;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) yield { x, y };
  }
}

export function visibleSpaceCircle(
  bounds: Rectangle,
  position: FloorTile,
  radius: number,
): boolean {
  const dx = Math.max(bounds.x - position.x, position.x - (bounds.x + bounds.width), 0);
  const dy = Math.max(bounds.y - position.y, position.y - (bounds.y + bounds.height), 0);
  return dx * dx + dy * dy <= radius * radius;
}
