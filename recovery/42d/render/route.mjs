import { isWalkable, } from '@game/sim/ship.ts';
import { position, tile, } from '@game/render/deck.ts';
import { block, } from '@game/render/pixels.ts';
function mark(c, point, tint) {
    const { x, y } = position(point);
    block(c, x, y, tile, tile, tint + '24');
    block(c, x, y, tile, 1, tint + '82');
    block(c, x, y, 1, tile, tint + '82');
}
export function paintGrid(c, world) {
    for (const point of world.floorTiles) {
        mark(c, point, isWalkable(world, point) ? '#68e2c5' : '#ff8954');
    }
    for (const door of world.doors) {
        for (const point of door.tiles)
            mark(c, point, door.open ? '#67b9ff' : '#ff433a');
    }
}
function destination(c, goal) {
    const { x, y } = position(goal);
    for (const dx of [-1, 1]) {
        for (const dy of [-1, 1]) {
            block(c, x + 8 + 5 * dx - 1, y + 8 + 6 * dy, 3, 1, '#ffde84');
            block(c, x + 8 + 6 * dx, y + 8 + 5 * dy - 1, 1, 3, '#ffde84');
        }
    }
    block(c, x + 7, y + 7, 3, 3, '#fff0a3');
}
export function paintRoute(c, world, route, time) {
    if (!route) {
        for (const door of world.doors) {
            const center = door.tiles[Math.floor(door.tiles.length / 2)];
            if (door.open || !center)
                continue;
            const { x, y } = position(center);
            block(c, x + 1, y + 1, 14, 14, '#3c1015');
            for (let k = -4; k <= 4; k++) {
                block(c, x + 7 + k, y + 7 + k, 2, 2, '#ff7553');
                block(c, x + 7 + k, y + 7 - k, 2, 2, '#ff7553');
            }
        }
        return;
    }
    const phase = Math.floor(time * 9);
    for (let i = 1; i < route.length; i++) {
        const from = route[i - 1];
        const to = route[i];
        if (!from || !to)
            continue;
        const { x, y } = position(from);
        for (let j = 0; j < 4; j++) {
            if (i === 1 && j === 0)
                continue;
            const u = x + 7 + 4 * j * (to.x - from.x);
            const v = y + 7 + 4 * j * (to.y - from.y);
            block(c, u - 1, v - 1, 4, 4, '#291c15c4');
            block(c, u, v, 2, 2, (4 * i + j + 30 - (phase % 10)) % 10 < 3 ? '#fffcc2' : '#f6ad42');
        }
    }
    const goal = route.at(-1);
    if (goal)
        destination(c, goal);
}
