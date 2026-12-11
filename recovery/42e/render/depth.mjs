export function depthOrder(items) {
    return [...items].sort((a, b) => a.depth - b.depth);
}
export function intersects(first, second) {
    return first.x < second.x + second.width && first.x + first.width > second.x &&
        first.y < second.y + second.height && first.y + first.height > second.y;
}
