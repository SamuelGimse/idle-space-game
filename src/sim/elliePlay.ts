import {
  contains,
  type FloorTile,
  isWalkable,
  type Room,
  type Ship,
} from './ship.ts';

export const ellieGames = {
  football: { label: 'Kicking a football', seconds: 10 },
  draw: { label: 'Drawing with crayons', seconds: 12 },
  sing: { label: 'Singing a little song', seconds: 10 },
  dance: { label: 'Dancing', seconds: 10 },
  'run-circle': { label: 'Running in circles', seconds: 10 },
  'paper-plane': { label: 'Flying a paper plane', seconds: 10 },
  'jump-bunk': { label: 'Jumping on her bunk', seconds: 9 },
  fly: { label: 'Pretending to fly', seconds: 10 },
  bubbles: { label: 'Blowing bubbles', seconds: 10 },
  'teddy-tea': { label: 'Having tea with her teddy', seconds: 12 },
  hopscotch: { label: 'Playing hopscotch', seconds: 10 },
} as const;

export type EllieGame = keyof typeof ellieGames;
export type ElliePlayVisual = { readonly id: EllieGame; readonly elapsed: number };

// An origin marks a clear 2 × 2 patch with enough room for props or a one-way lap.
export const playLap = [
  { x: 0, y: 0, facing: 'east' },
  { x: 1, y: 0, facing: 'south' },
  { x: 1, y: 1, facing: 'west' },
  { x: 0, y: 1, facing: 'north' },
] as const;

export function isPlayFloor(ship: Ship, room: Room, origin: FloorTile): boolean {
  return playLap.every(({ x, y }) => {
    const tile = { x: origin.x + x, y: origin.y + y };
    return contains(room, tile) && isWalkable(ship, tile);
  });
}

export function playsInLaps(id: EllieGame): boolean {
  return id === 'run-circle' || id === 'fly';
}
