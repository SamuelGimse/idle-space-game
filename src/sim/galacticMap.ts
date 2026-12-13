import {
  type FloorTile,
} from './ship.ts';
import {
  biomeAt,
  regionSectorSpans,
} from './spaceBiomes.ts';
import {
  sectorSize,
} from './universe.ts';

export const chartScales = [
  { span: regionSectorSpans.sector, label: 'Sector' },
  { span: regionSectorSpans.region, label: 'Region' },
  { span: regionSectorSpans.stellar, label: 'Stellar' },
  { span: regionSectorSpans.galactic, label: 'Galactic' },
  { span: regionSectorSpans.deep, label: 'Deep space' },
] as const;

export type ChartMarkers = Readonly<{
  ship: FloorTile;
  waypoint: FloorTile | null;
  signals: readonly {
    position: FloorTile;
    color: string;
    anomaly?: { id: string; name: string };
  }[];
}>;

export function sectorCentre(sector: FloorTile): FloorTile {
  return { x: (sector.x + 0.5) * sectorSize, y: (sector.y + 0.5) * sectorSize };
}

export function containingSector(point: FloorTile): FloorTile {
  return { x: Math.floor(point.x / sectorSize), y: Math.floor(point.y / sectorSize) };
}

export function chartCells(
  center: FloorTile,
  span: number,
  hasSurveyed: (x: number, y: number, span: number) => boolean,
) {
  const cells = [];
  for (let row = -3; row <= 3; row++) {
    for (let column = -5; column <= 5; column++) {
      const sector = { x: center.x + column * span, y: center.y + row * span };
      const biome = biomeAt(sectorCentre(sector));
      cells.push({
        sector,
        column: column + 5,
        row: row + 3,
        visited: hasSurveyed(sector.x, sector.y, span),
        biome: biome.primary.name,
        color: biome.primary.palette.tint,
      });
    }
  }
  return cells;
}

export function chartPoint(position: FloorTile, center: FloorTile, span: number): FloorTile {
  const sector = sectorCentre(center);
  return {
    x: 5.5 + (position.x - sector.x) / (span * sectorSize),
    y: 3.5 + (position.y - sector.y) / (span * sectorSize),
  };
}
