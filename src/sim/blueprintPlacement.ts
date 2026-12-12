import type {
  FloorTile,
} from './ship.ts';

export type BlueprintPlacement = FloorTile & {
  readonly rotation: 0 | 90 | 180 | 270;
  readonly mirrored: boolean;
  readonly lane?: 0 | 1;
};

// Temporary bounded construction area; the renderer keeps the original origin.
export function validPlacement(placement: BlueprintPlacement, compact = false): boolean {
  return (
    Number.isSafeInteger(placement.x) &&
    Number.isSafeInteger(placement.y) &&
    placement.x >= (compact ? -24 : 0) &&
    placement.x <= 96 &&
    placement.y >= (compact ? -24 : -2) &&
    placement.y <= (compact ? 64 : 32) &&
    [0, 90, 180, 270].includes(placement.rotation) &&
    typeof placement.mirrored === 'boolean' &&
    (placement.lane === undefined || placement.lane === 0 || placement.lane === 1)
  );
}
