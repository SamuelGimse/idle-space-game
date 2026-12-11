const zoomLevels = [1, 2, 3, 4, 5, 6, 8];
const overviewLevels = [1 / 32, 1 / 16, 1 / 8, 1 / 4, 1 / 2, 3 / 4];
function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}
/** One projection for the renderer, pointer picking and camera controls. */
export class ShipCamera {
    world;
    viewport;
    scale = 1;
    left = 0;
    top = 0;
    fitted = true;
    constructor(world, viewport) {
        this.world = { ...world };
        this.viewport = { ...viewport };
        this.reset();
    }
    get zoom() {
        return this.scale;
    }
    get exteriorView() {
        return this.scale < this.fitScale - 1e-8;
    }
    get atFit() {
        return this.fitted;
    }
    get display() {
        return {
            left: this.left,
            top: this.top,
            width: this.world.width * this.scale,
            height: this.world.height * this.scale,
        };
    }
    get fitScale() {
        return Math.min(this.viewport.width / this.world.width, this.viewport.height / this.world.height, 4);
    }
    get canZoomIn() {
        return this.scale < 8;
    }
    get canZoomOut() {
        return this.scale > this.fitScale * overviewLevels[0] + 1e-8;
    }
    get zoomLabel() {
        if (this.fitted)
            return 'Fit';
        if (this.scale < this.fitScale) {
            return `${Math.round(this.scale / this.fitScale * 1000) / 10}% Fit`;
        }
        return `${this.scale}×`;
    }
    toWorld(point) {
        return { x: (point.x - this.left) / this.scale, y: (point.y - this.top) / this.scale };
    }
    toViewport(point) {
        return { x: point.x * this.scale + this.left, y: point.y * this.scale + this.top };
    }
    get visibleRegion() {
        const start = this.toWorld({ x: 0, y: 0 });
        const end = this.toWorld({ x: this.viewport.width, y: this.viewport.height });
        const x = Math.max(0, Math.floor(start.x));
        const y = Math.max(0, Math.floor(start.y));
        return {
            x,
            y,
            width: Math.min(this.world.width, Math.ceil(end.x)) - x,
            height: Math.min(this.world.height, Math.ceil(end.y)) - y,
        };
    }
    get center() {
        return { x: this.viewport.width / 2, y: this.viewport.height / 2 };
    }
    reset() {
        this.fitted = true;
        this.scale = this.fitScale;
        this.centerOn({ x: this.world.width / 2, y: this.world.height / 2 });
    }
    resizeWorld(world) {
        if (world.width === this.world.width && world.height === this.world.height)
            return;
        const focus = this.toWorld(this.center);
        const ratio = this.scale / this.fitScale;
        this.world = { ...world };
        if (this.fitted)
            this.reset();
        else {
            if (ratio < 1)
                this.scale = ratio * this.fitScale;
            this.centerOn(focus);
        }
    }
    resize(viewport) {
        if (viewport.width <= 0 || viewport.height <= 0)
            return;
        if (viewport.width === this.viewport.width && viewport.height === this.viewport.height)
            return;
        const focus = this.toWorld(this.center);
        const previousFit = this.fitScale;
        const overviewRatio = this.scale / previousFit;
        this.viewport = { ...viewport };
        if (this.fitted) {
            this.reset();
            return;
        }
        if (overviewRatio < 1) {
            this.scale = this.fitScale * overviewRatio;
        }
        else if (this.scale <= this.fitScale) {
            this.reset();
            return;
        }
        this.centerOn(focus);
    }
    zoomBy(direction, anchor = this.center) {
        if (!direction)
            return;
        const fit = this.fitScale;
        const levels = [
            ...overviewLevels.map((level) => fit * level),
            fit,
            ...zoomLevels.filter((level) => level > fit),
        ];
        const target = direction > 0
            ? levels.find((level) => level > this.scale + 1e-8)
            : [...levels].reverse().find((level) => level < this.scale - 1e-8);
        if (target === undefined)
            return;
        const focus = this.toWorld(anchor);
        this.scale = target;
        this.fitted = target === this.fitScale;
        this.left = anchor.x - focus.x * target;
        this.top = anchor.y - focus.y * target;
        this.constrain();
    }
    pan(dx, dy) {
        this.left += dx;
        this.top += dy;
        this.constrain();
    }
    centerOn(point) {
        this.left = this.center.x - point.x * this.scale;
        this.top = this.center.y - point.y * this.scale;
        this.constrain();
    }
    constrain() {
        const { width, height } = this.display;
        this.left = this.offset(this.left, width, this.viewport.width);
        this.top = this.offset(this.top, height, this.viewport.height);
    }
    offset(offset, content, viewport) {
        const bounded = content <= viewport
            ? (viewport - content) / 2
            : clamp(offset, viewport - content, 0);
        // Integer zooms keep source pixels aligned to the viewport pixel grid.
        return Number.isInteger(this.scale) ? Math.round(bounded) : bounded;
    }
}
export function screenPoint(point, display, viewport) {
    return {
        x: (point.x - display.left) * viewport.width / display.width,
        y: (point.y - display.top) * viewport.height / display.height,
    };
}
