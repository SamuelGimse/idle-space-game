import { bridgeEquipment, bridgeLayout, equipment, roomPair, } from '@game/content/roomPair.ts';
import { buildShip, isWalkable, } from '@game/sim/ship.ts';
export function createWorld(ship, startTile) {
    if (!isWalkable(ship, startTile)) {
        throw new Error('Start tile is not walkable');
    }
    return {
        ...ship,
        astronaut: { id: 'callum', speed: 3, name: 'Callum', position: { ...startTile }, activity: null },
    };
}
export function createTestWorld() {
    const ship = buildShip([{ id: 'origin', x: 0, y: 0, width: 1, height: 1 }]);
    return createWorld(ship, { x: 0, y: 0 });
}
export function createRoomPair() {
    return createWorld(buildShip(roomPair, equipment), { x: 21, y: 5 });
}
export function createBridgeWorld() {
    return createWorld(buildShip(bridgeLayout, bridgeEquipment), { x: 26, y: 4 });
}
