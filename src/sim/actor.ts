import type {
  FloorTile,
} from './ship.ts';

export type Actor = {
  readonly id: string;
  readonly name: string;
  readonly speed: number;
  position: FloorTile;
};
