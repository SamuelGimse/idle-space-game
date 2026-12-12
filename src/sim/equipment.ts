import type {
  Ship,
} from './ship.ts';

export const computer = {
  maxLevel: 5,
  baseCapacity: 3,
  slotsPerLevel: 2,
  baseSprite: 'shipComputer',
} as const;

export function computerCapacity(level: number): number {
  if (!Number.isSafeInteger(level) || level < 1 || level > computer.maxLevel) {
    throw new Error('Invalid computer level');
  }
  return computer.baseCapacity + computer.slotsPerLevel * (level - 1);
}

export function computerSprite(level: number): string {
  computerCapacity(level);
  return `${computer.baseSprite}L${level}`;
}

/** Terminal unlocks are derived from actual restoration progress, not the UI. */
export function terminalAvailable(ship: Ship, id: string): boolean {
  if (ship.layoutId !== 'home-v4') return true;
  if (id === 'desk') return !ship.lockedRooms?.has('storage');
  if (id === 'constructionPc') return !ship.lockedRooms?.has('makerLab');
  return true;
}
