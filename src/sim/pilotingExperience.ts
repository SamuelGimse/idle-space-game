import {
  maximumSpeed,
} from './flight.ts';
import type {
  FloorTile,
} from './ship.ts';

export const navigationCellSize = 512;

function cellKey(position: FloorTile): string {
  return `${Math.floor(position.x / navigationCellSize)},${Math.floor(position.y / navigationCellSize)}`;
}

export class PilotingExperience {
  private visited = new Set(['0,0']);

  visit(position: FloorTile): number {
    const key = cellKey(position);
    if (this.visited.has(key)) return 0;
    this.visited.add(key);
    return navigationCellSize / maximumSpeed;
  }

  snapshot(): string[] {
    return [...this.visited];
  }

  restore(saved: string[] | undefined, position: FloorTile): void {
    if (
      saved !== undefined &&
      (!Array.isArray(saved) ||
        new Set(saved).size !== saved.length ||
        saved.some((key) => {
          if (typeof key !== 'string' || !/^-?\d{1,7},-?\d{1,7}$/.test(key)) return true;
          const [x, y] = key.split(',').map(Number);
          return (
            x === undefined ||
            y === undefined ||
            Math.abs(x) > 7_812_500 ||
            Math.abs(y) > 7_812_500 ||
            key !== `${x},${y}`
          );
        }))
    )
      throw new Error('Invalid piloting routes');
    this.visited = new Set([...(saved ?? []), cellKey(position)]);
  }
}
