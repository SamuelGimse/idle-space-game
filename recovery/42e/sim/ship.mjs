export function tileKey(tile) {
    return `${tile.x},${tile.y}`;
}
export function contains(bounds, tile) {
    return (tile.x >= bounds.x &&
        tile.x < bounds.x + bounds.width &&
        tile.y >= bounds.y &&
        tile.y < bounds.y + bounds.height);
}
export function tilesIn(bounds) {
    return Array.from({ length: bounds.width * bounds.height }, (_, index) => ({
        x: bounds.x + (index % bounds.width),
        y: bounds.y + Math.floor(index / bounds.width),
    }));
}
function checkRoom(room, others) {
    const { id, x, y, width, height } = room;
    const validSize = width > 0 && height > 0 && [x, y, width, height].every(Number.isSafeInteger);
    if (!validSize || !id || others.some((other) => other.id === id)) {
        throw new Error(`Invalid room: ${id}`);
    }
    const touchesFloor = others.some((other) => x <= other.x + other.width &&
        y <= other.y + other.height &&
        other.x <= x + width &&
        other.y <= y + height);
    if (touchesFloor) {
        throw new Error(`Room ${id} overlaps a floor or leaves no space for a wall`);
    }
}
function wallTiles(room) {
    const border = {
        x: room.x - 1,
        y: room.y - 1,
        width: room.width + 2,
        height: room.height + 2,
    };
    return tilesIn(border).filter((tile) => !contains(room, tile));
}
function sharedDoor(first, second, doorWidth, doorOffsets) {
    const left = first.x < second.x ? first : second;
    const right = left === first ? second : first;
    const top = first.y < second.y ? first : second;
    const bottom = top === first ? second : first;
    const vertical = left.x + left.width + 1 === right.x;
    if (!vertical && top.y + top.height + 1 !== bottom.y) {
        return undefined;
    }
    const start = vertical ? bottom.y : right.x;
    const end = vertical
        ? Math.min(top.y + top.height, bottom.y + bottom.height)
        : Math.min(left.x + left.width, right.x + right.width);
    if (end - start < doorWidth) {
        return undefined;
    }
    const roomIds = vertical ? [left.id, right.id] : [top.id, bottom.id];
    const id = JSON.stringify(roomIds);
    const offset = doorOffsets[id] ?? start + Math.floor((end - start - doorWidth) / 2);
    if (!Number.isSafeInteger(offset) || offset < start || offset + doorWidth > end) {
        throw new Error('Door offset outside shared wall: ' + id);
    }
    const tiles = Array.from({ length: doorWidth }, (_, index) => vertical ? { x: right.x - 1, y: offset + index } : { x: offset + index, y: bottom.y - 1 });
    return { id, roomIds, tiles, open: true };
}
function checkFixtures(rooms, fixtures) {
    const used = new Set();
    for (const item of fixtures) {
        if (![item.x, item.y, item.width, item.height].every(Number.isSafeInteger) ||
            item.width < 1 ||
            item.height < 1) {
            throw new Error('Invalid fixture size or position');
        }
        const end = { x: item.x + item.width - 1, y: item.y + item.height - 1 };
        if (!rooms.some((room) => contains(room, item) && contains(room, end))) {
            throw new Error('Fixture must fit within one room');
        }
        for (const tile of tilesIn(item)) {
            const key = tileKey(tile);
            if (used.has(key)) {
                throw new Error('Fixtures overlap');
            }
            used.add(key);
        }
    }
}
export function buildShip(layout, equipment = [], doorWidth = 3, doorOffsets = {}) {
    const rooms = [];
    const walls = new Map();
    const doors = [];
    for (const room of layout) {
        checkRoom(room, rooms);
        for (const tile of wallTiles(room)) {
            walls.set(tileKey(tile), tile);
        }
        for (const neighbor of rooms) {
            const modular = layout.some((entry) => entry.id === 'main-corridor');
            const pair = [neighbor.id, room.id];
            const cross = pair.some((id) => id.startsWith('cross-'));
            const spine = pair.includes('main-corridor');
            const addedModule = pair.some((id) => id.startsWith('module-'));
            // Existing rooms only connect to the spine. Expansion connects at a cross-passage end.
            if (modular && !spine && !addedModule)
                continue;
            const door = sharedDoor(neighbor, room, modular && spine && (cross || pair.includes('engine') || pair.includes('cockpit')) ? 2 : doorWidth, doorOffsets);
            if (door) {
                const passage = modular && spine && (cross || pair.includes('engine') || pair.includes('cockpit'));
                doors.push(passage ? { ...door, passage: true } : door);
            }
        }
        rooms.push({ ...room });
    }
    for (const door of doors) {
        for (const tile of door.tiles) {
            walls.delete(tileKey(tile));
        }
    }
    checkFixtures(rooms, equipment);
    const fixtures = equipment.map((item) => ({ ...item }));
    return { rooms, fixtures, floorTiles: rooms.flatMap(tilesIn), walls: [...walls.values()], doors,
        ...(layout.some((room) => room.id === 'main-corridor') ? { layoutId: 'home-v4' } : {}),
    };
}
// Geometry is immutable for a ship instance. Rebuilding the layout creates a new index.
// Door state remains live, so opening a hatch never requires rebuilding the index.
const indices = new WeakMap();
export function shipIndex(ship) {
    const cached = indices.get(ship);
    if (cached?.geometry === ship.floorTiles)
        return cached;
    const doors = new Map();
    for (const door of ship.doors) {
        for (const tile of door.tiles)
            doors.set(tileKey(tile), door);
    }
    const index = {
        geometry: ship.floorTiles,
        floor: new Set(ship.floorTiles.map(tileKey)),
        occupied: new Set(ship.fixtures.flatMap(tilesIn).map(tileKey)),
        doors,
    };
    indices.set(ship, index);
    return index;
}
export function isWalkable(ship, point) {
    if (!Number.isInteger(point.x) || !Number.isInteger(point.y))
        return false;
    const index = shipIndex(ship);
    const key = tileKey(point);
    if (ship.lockedRooms?.size) {
        if (ship.rooms.some((room) => ship.lockedRooms?.has(room.id) && contains(room, point)))
            return false;
        const door = index.doors.get(key);
        if (door?.roomIds.some((id) => ship.lockedRooms?.has(id)))
            return false;
    }
    return !index.occupied.has(key) && (index.floor.has(key) || index.doors.get(key)?.open === true);
}
