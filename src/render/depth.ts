import type {
  Rectangle,
} from '../sim/ship.ts';

export type DrawItem = {
  readonly depth: number;
  readonly bounds: Rectangle;
  readonly paint: () => void;
};

export function depthOrder<T extends { depth: number }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.depth - b.depth);
}

export function intersects(first: Rectangle, second: Rectangle): boolean {
  return (
    first.x < second.x + second.width &&
    first.x + first.width > second.x &&
    first.y < second.y + second.height &&
    first.y + first.height > second.y
  );
}
