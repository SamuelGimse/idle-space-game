import {
  bridgeEquipment,
  bridgeLayout,
  equipment,
  roomPair,
} from '../content/roomPair.ts';
import {
  type RestActivity,
} from './activity.ts';
import type {
  Actor,
} from './actor.ts';
import {
  buildShip,
  type FloorTile,
  isWalkable,
  type Ship,
} from './ship.ts';

export type GameState = Ship & {
  readonly astronaut: Actor & {
    readonly name: 'Callum';
    position: FloorTile;
    activity: RestActivity | null;
  };
};

export function createWorld(ship: Ship, startTile: FloorTile): GameState {
  if (!isWalkable(ship, startTile)) {
    throw new Error('Start tile is not walkable');
  }
  return {
    ...ship,
    astronaut: {
      id: 'callum',
      speed: 3,
      name: 'Callum',
      position: { ...startTile },
      activity: null,
    },
  };
}

export function createTestWorld(): GameState {
  const ship = buildShip([{ id: 'origin', x: 0, y: 0, width: 1, height: 1 }]);
  return createWorld(ship, { x: 0, y: 0 });
}

export function createRoomPair(): GameState {
  return createWorld(buildShip(roomPair, equipment), { x: 21, y: 5 });
}

export function createBridgeWorld(): GameState {
  return createWorld(buildShip(bridgeLayout, bridgeEquipment), { x: 26, y: 4 });
}
