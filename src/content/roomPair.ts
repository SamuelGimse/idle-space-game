import {
  type Room,
} from '../sim/ship.ts';

export const roomPair = [
  { id: 'cabin', x: 0, y: 0, width: 13, height: 9 },
  { id: 'smelter', x: 14, y: 0, width: 9, height: 9 },
] as const satisfies readonly Room[];

export const equipment = [
  { id: 'bed', x: 1, y: 0, width: 2, height: 3 },
  { id: 'nightstand', x: 3, y: 1, width: 2, height: 2 },
  { id: 'bath', x: 9, y: 0, width: 4, height: 3 },
  { id: 'desk', x: 0, y: 6, width: 4, height: 3 },
  { id: 'garden', x: 11, y: 6, width: 2, height: 3 },
  { id: 'furnace', x: 17, y: 3, width: 3, height: 3 },
] as const;

export const bridgeLayout = [
  ...roomPair,
  { id: 'cockpit', x: 24, y: 1, width: 7, height: 7 },
] as const satisfies readonly Room[];

export const bridgeEquipment = [
  ...equipment,
  { id: 'pilotSeat', x: 28, y: 3, width: 3, height: 3 },
] as const;
