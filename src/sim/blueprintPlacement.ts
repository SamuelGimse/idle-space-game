import type {
  FloorTile,
} from './ship.ts';

export type BlueprintPlacement = FloorTile & {
  readonly rotation: 0 | 90 | 180 | 270;
  readonly mirrored: boolean;
  readonly lane?: 0 | 1;
};

// Preserve the legacy area and fixed render origin; expanded compact ships can grow farther east and south.
export function validPlacement(placement: BlueprintPlacement, compact = false): boolean {
  return (
    Number.isSafeInteger(placement.x) &&
    Number.isSafeInteger(placement.y) &&
    placement.x >= (compact ? -4 : 0) &&
    placement.x <= (compact ? 1024 : 96) &&
    placement.y >= -2 &&
    placement.y <= (compact ? 1024 : 32) &&
    [0, 90, 180, 270].includes(placement.rotation) &&
    typeof placement.mirrored === 'boolean' &&
    (placement.lane === undefined || placement.lane === 0 || placement.lane === 1)
  );
}
