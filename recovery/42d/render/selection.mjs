import { contains, } from '@game/sim/ship.ts';
import { position, tile, } from '@game/render/deck.ts';
import { block, } from '@game/render/pixels.ts';
function footprint(item) {
    return { ...position(item), width: item.width * tile, height: item.height * tile };
}
// The lamp has priority only within its own small area of the bed sprite.
export function bedAreas(fixture, lamp) {
    return [
        { action: 'bed', x: lamp.x - 5, y: lamp.y - 5, width: 11, height: 11 },
        { action: 'select', fixture, ...footprint(fixture) },
    ];
}
export function pickArea(areas, point, display, canvas) {
    if (display.width <= 0 || display.height <= 0)
        return undefined;
    const local = {
        x: ((point.x - display.left) * canvas.width) / display.width,
        y: ((point.y - display.top) * canvas.height) / display.height,
    };
    return areas.find((area) => contains(area, local));
}
export function paintSelection(c, fixture, selected) {
    const { x, y, width, height } = footprint(fixture);
    const color = selected ? '#ffbc55' : '#ffedbd';
    for (const u of [-1, 1]) {
        for (const v of [-1, 1]) {
            const left = u === 1 ? x + width - 1 : x;
            const top = v === 1 ? y + height - 1 : y;
            const horizontal = left - (u === 1 ? 6 : 0);
            const vertical = top - (v === 1 ? 6 : 0);
            block(c, horizontal - 1, top - 1, 9, 3, '#190e12d4');
            block(c, left - 1, vertical - 1, 3, 9, '#190e12d4');
            block(c, horizontal, top, 7, 1, color);
            block(c, left, vertical, 1, 7, color);
            block(c, left - u, top - v, 1, 1, color);
        }
    }
}
