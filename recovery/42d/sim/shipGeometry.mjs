import { hullArtRows, sternArtParts, } from '@game/sim/hullArtRows.ts';
import { composeHull, } from '@game/sim/hullLayout.ts';
export const sourceTileSize = 16;
export const deckOrigin = { x: 88, y: 48 };
export const homeSceneSize = { width: 656, height: 352 };
// Fixed reference point. Canvas resize and blueprint previews never move the ship in space.
export const shipAnchor = { x: homeSceneSize.width / 2, y: homeSceneSize.height / 2 };
export const modularSolarPosition = { x: 184, y: 408 };
export function shipAnchorFor(ship) {
    return ship.layoutId === 'home-v4' ? { x: 648, y: 256 } : shipAnchor;
}
export function tilePosition(point) {
    return { x: deckOrigin.x + point.x * sourceTileSize, y: deckOrigin.y + point.y * sourceTileSize };
}
const cache = new WeakMap();
function mergeSpans(spans) {
    const result = [];
    for (const span of spans.sort((a, b) => a.start - b.start)) {
        const last = result.at(-1);
        if (last && span.start <= last.end)
            last.end = Math.max(last.end, span.end);
        else
            result.push({ ...span });
    }
    return result;
}
function subtractSpan(spans, start, end) {
    return spans.flatMap((span) => {
        if (span.end <= start || span.start >= end)
            return [span];
        const remaining = [];
        if (span.start < start)
            remaining.push({ start: span.start, end: start });
        if (span.end > end)
            remaining.push({ start: end, end: span.end });
        return remaining;
    });
}
/** Union of occupied hull pixels in fixed ship-relative coordinates, not a bounding circle. */
export function collisionParts(ship) {
    const cached = cache.get(ship);
    if (cached?.rooms === ship.rooms)
        return cached.parts;
    const anchor = shipAnchorFor(ship);
    const rows = new Map();
    function add(rectangle) {
        for (let y = rectangle.y; y < rectangle.y + rectangle.height; y++) {
            const spans = rows.get(y) ?? [];
            spans.push({ start: rectangle.x, end: rectangle.x + rectangle.width });
            rows.set(y, spans);
        }
    }
    function addTile(point) {
        add({ ...tilePosition(point), width: sourceTileSize, height: sourceTileSize });
    }
    function addArt(id, point) {
        const spans = hullArtRows[id];
        if (!spans)
            throw new Error('Missing collision silhouette: ' + id);
        for (const [index, span] of spans.entries()) {
            if (span[1] > span[0])
                add({ x: point.x + span[0], y: point.y + index, width: span[1] - span[0], height: 1 });
        }
    }
    for (const room of ship.rooms) {
        add({ ...tilePosition(room), width: room.width * sourceTileSize, height: room.height * sourceTileSize });
    }
    const hull = composeHull(ship);
    for (const piece of hull.pieces)
        addTile(piece.tile);
    for (const corner of hull.corners)
        addArt(corner.sprite, tilePosition(corner.origin));
    for (const door of ship.doors)
        for (const point of door.tiles)
            addTile(point);
    const cockpit = ship.rooms.find((room) => room.id === 'cockpit');
    if (cockpit) {
        const position = tilePosition(cockpit);
        // Same cleared region and glass silhouette as paintBridge.
        for (let y = position.y - 16; y < position.y + 96; y++) {
            rows.set(y, subtractSpan(rows.get(y) ?? [], position.x + 112, position.x + 136));
        }
        addArt('cockpitWindowEast', { x: position.x + 112, y: position.y - 16 });
    }
    const engine = ship.rooms.find((room) => room.id === 'engine');
    if (engine) {
        const position = tilePosition(engine);
        for (const part of sternArtParts) {
            if (ship.layoutId === 'home-v4' && (part.y < 0 || part.y >= 80))
                continue;
            add({ ...part, x: position.x + part.x, y: position.y + part.y });
        }
        if (ship.layoutId === 'home-v4') {
            for (const part of sternArtParts) {
                if (part.y >= 88)
                    add({ ...part, x: modularSolarPosition.x + part.x, y: modularSolarPosition.y + part.y - 88 });
            }
        }
    }
    // Merge identical scanline runs vertically to keep swept collision checks small.
    const parts = [];
    const active = new Map();
    for (const y of [...rows.keys()].sort((a, b) => a - b)) {
        const next = new Map();
        for (const span of mergeSpans(rows.get(y) ?? [])) {
            const key = `${span.start}:${span.end}`;
            const index = active.get(key);
            const previous = index === undefined ? undefined : parts[index];
            if (previous && previous.y + previous.height === y - anchor.y && index !== undefined) {
                parts[index] = { ...previous, height: previous.height + 1 };
                next.set(key, index);
            }
            else {
                next.set(key, parts.length);
                parts.push({ x: span.start - anchor.x, y: y - anchor.y, width: span.end - span.start, height: 1 });
            }
        }
        active.clear();
        for (const [key, index] of next)
            active.set(key, index);
    }
    cache.set(ship, { rooms: ship.rooms, parts });
    return parts;
}
export function distanceToHull(point, parts) {
    let minimum = Infinity;
    for (const part of parts) {
        const dx = Math.max(part.x - point.x, 0, point.x - part.x - part.width);
        const dy = Math.max(part.y - point.y, 0, point.y - part.y - part.height);
        minimum = Math.min(minimum, Math.hypot(dx, dy));
    }
    return minimum;
}
