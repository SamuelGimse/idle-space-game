import type {
  FloorTile,
  Rectangle,
} from '../sim/ship.ts';

type Size = { width: number; height: number };
type DisplayBox = Size & { left: number; top: number };
const zoomLevels = [1, 2, 3, 4, 5, 6, 8] as const;
const overviewLevels = [1 / 32, 1 / 16, 1 / 8, 1 / 4, 1 / 2, 3 / 4] as const;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** One projection for the renderer, pointer picking and camera controls. */
export class ShipCamera {
  private world: Size;
  private viewport: Size;
  private scale = 1;
  private left = 0;
  private top = 0;
  private fitted = true;

  constructor(world: Size, viewport: Size) {
    this.world = { ...world };
    this.viewport = { ...viewport };
    this.reset();
  }

  get zoom(): number {
    return this.scale;
  }

  get exteriorView(): boolean {
    return this.scale < this.fitScale - 1e-8;
  }

  get atFit(): boolean {
    return this.fitted;
  }

  get display(): DisplayBox {
    return {
      left: this.left,
      top: this.top,
      width: this.world.width * this.scale,
      height: this.world.height * this.scale,
    };
  }

  private get fitScale(): number {
    return Math.min(
      this.viewport.width / this.world.width,
      this.viewport.height / this.world.height,
      4,
    );
  }

  get canZoomIn(): boolean {
    return this.scale < 8;
  }

  get canZoomOut(): boolean {
    return this.scale > this.fitScale * overviewLevels[0] + 1e-8;
  }

  get zoomLabel(): string {
    if (this.fitted) return 'Fit';
    if (this.scale < this.fitScale) {
      return `${Math.round((this.scale / this.fitScale) * 1000) / 10}% Fit`;
    }
    return `${this.scale}×`;
  }

  toWorld(point: FloorTile): FloorTile {
    return { x: (point.x - this.left) / this.scale, y: (point.y - this.top) / this.scale };
  }

  toViewport(point: FloorTile): FloorTile {
    return { x: point.x * this.scale + this.left, y: point.y * this.scale + this.top };
  }

  get visibleRegion(): Rectangle {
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

  get center(): FloorTile {
    return { x: this.viewport.width / 2, y: this.viewport.height / 2 };
  }

  reset(): void {
    this.fitted = true;
    this.scale = this.fitScale;
    this.centerOn({ x: this.world.width / 2, y: this.world.height / 2 });
  }

  resizeWorld(world: Size): void {
    if (world.width === this.world.width && world.height === this.world.height) return;
    const focus = this.toWorld(this.center);
    const ratio = this.scale / this.fitScale;
    this.world = { ...world };
    if (this.fitted) this.reset();
    else {
      if (ratio < 1) this.scale = ratio * this.fitScale;
      this.centerOn(focus);
    }
  }

  resize(viewport: Size): void {
    if (viewport.width <= 0 || viewport.height <= 0) return;
    if (viewport.width === this.viewport.width && viewport.height === this.viewport.height) return;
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
    } else if (this.scale <= this.fitScale) {
      this.reset();
      return;
    }
    this.centerOn(focus);
  }

  zoomBy(direction: number, anchor: FloorTile = this.center): void {
    if (!direction) return;
    const fit = this.fitScale;
    const levels = [
      ...overviewLevels.map((level) => fit * level),
      fit,
      ...zoomLevels.filter((level) => level > fit),
    ];
    const target =
      direction > 0
        ? levels.find((level) => level > this.scale + 1e-8)
        : [...levels].reverse().find((level) => level < this.scale - 1e-8);
    if (target === undefined) return;
    const focus = this.toWorld(anchor);
    this.scale = target;
    this.fitted = target === this.fitScale;
    this.left = anchor.x - focus.x * target;
    this.top = anchor.y - focus.y * target;
    this.constrain();
  }

  pan(dx: number, dy: number): void {
    this.left += dx;
    this.top += dy;
    this.constrain();
  }

  private centerOn(point: FloorTile): void {
    this.left = this.center.x - point.x * this.scale;
    this.top = this.center.y - point.y * this.scale;
    this.constrain();
  }

  private constrain(): void {
    const { width, height } = this.display;
    this.left = this.offset(this.left, width, this.viewport.width);
    this.top = this.offset(this.top, height, this.viewport.height);
  }

  private offset(offset: number, content: number, viewport: number): number {
    const bounded =
      content <= viewport ? (viewport - content) / 2 : clamp(offset, viewport - content, 0);
    // Integer zooms keep source pixels aligned to the viewport pixel grid.
    return Number.isInteger(this.scale) ? Math.round(bounded) : bounded;
  }
}

export function screenPoint(point: FloorTile, display: DisplayBox, viewport: Size): FloorTile {
  return {
    x: ((point.x - display.left) * viewport.width) / display.width,
    y: ((point.y - display.top) * viewport.height) / display.height,
  };
}
