export function surface(canvas) {
    const context = canvas.getContext('2d');
    if (!context) {
        throw new Error('Canvas 2D is unavailable.');
    }
    context.imageSmoothingEnabled = false;
    return context;
}
export function layer(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return surface(canvas);
}
export function block(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
export function halo(c, x, y, radius, hex, power) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = power;
    const gradient = c.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, hex);
    gradient.addColorStop(0.37, hex + '73');
    gradient.addColorStop(1, hex + '00');
    c.fillStyle = gradient;
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    c.restore();
}
export function generator(seed) {
    let state = seed;
    return () => {
        state = (Math.imul(1664525, state) + 1013904223) >>> 0;
        return state / 4294967296;
    };
}
