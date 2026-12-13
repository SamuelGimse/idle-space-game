import type {
  FloorTile,
  Rectangle,
} from '../sim/ship.ts';

type Size = { width: number; height: number };
type DisplayBox = Size & { left: number; top: number };
type WheelZoom = { anchor: FloorTile; focus: FloorTile; target: number };
const surveyLimit = 32_768;
const wheelSensitivity = 0.0032;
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
  private surveying = false;
  private wheelZoom: WheelZoom | null = null;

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
    return `${Number(this.scale.toFixed(2))}×`;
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
    const x = clamp(Math.floor(start.x), 0, this.world.width);
    const y = clamp(Math.floor(start.y), 0, this.world.height);
    return {
      x,
      y,
      width: clamp(Math.ceil(end.x), x, this.world.width) - x,
      height: clamp(Math.ceil(end.y), y, this.world.height) - y,
    };
  }

  get center(): FloorTile {
    return { x: this.viewport.width / 2, y: this.viewport.height / 2 };
  }

  reset(): void {
    this.fitted = true;
    this.surveying = false;
    this.wheelZoom = null;
    this.scale = this.fitScale;
    this.centerOn({ x: this.world.width / 2, y: this.world.height / 2 });
  }

  resizeWorld(world: Size): void {
    if (world.width === this.world.width && world.height === this.world.height) return;
    const focus = this.toWorld(this.center);
    const ratio = this.scale / this.fitScale;
    this.wheelZoom = null;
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
    this.wheelZoom = null;
    this.viewport = { ...viewport };
    if (this.fitted) {
      this.reset();
      return;
    }
    if (overviewRatio < 1) {
      this.scale = this.fitScale * overviewRatio;
    } else if (!this.surveying && this.scale <= this.fitScale) {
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
    this.wheelZoom = null;
    this.zoomAt(target, anchor, this.toWorld(anchor));
    this.fitted = target === this.fitScale && !this.surveying;
  }

  scrollBy(delta: number, anchor: FloorTile): void {
    if (!Number.isFinite(delta) || !delta) return;
    const start = this.wheelZoom?.target ?? this.scale;
    const target = clamp(
      start * Math.exp(-clamp(delta, -240, 240) * wheelSensitivity),
      this.fitScale * overviewLevels[0],
      8,
    );
    if (target === this.scale) {
      this.wheelZoom = null;
      return;
    }
    this.fitted = false;
    this.wheelZoom = { anchor, focus: this.toWorld(anchor), target };
  }

  advanceZoom(seconds: number): boolean {
    const zoom = this.wheelZoom;
    if (!zoom || seconds <= 0) return false;
    const next = zoom.target + (this.scale - zoom.target) * Math.exp(-19 * seconds);
    const done = Math.abs(next - zoom.target) <= zoom.target * 0.001;
    this.zoomAt(done ? zoom.target : next, zoom.anchor, zoom.focus);
    if (done) this.wheelZoom = null;
    return true;
  }

  private zoomAt(scale: number, anchor: FloorTile, focus: FloorTile): void {
    this.scale = scale;
    if (this.exteriorView) this.surveying = true;
    this.left = anchor.x - focus.x * scale;
    this.top = anchor.y - focus.y * scale;
    this.constrain();
  }

  revealExterior(point: FloorTile): boolean {
    const projected = this.toViewport(point);
    const marginX = Math.min(110, this.viewport.width / 4);
    const marginY = Math.min(145, this.viewport.height / 4);
    const dx = clamp(projected.x, marginX, this.viewport.width - marginX) - projected.x;
    const dy = clamp(projected.y, marginY, this.viewport.height - marginY) - projected.y;
    if (!dx && !dy) return false;
    this.fitted = false;
    this.surveying = true;
    this.pan(dx, dy);
    return true;
  }

  pan(dx: number, dy: number): void {
    this.wheelZoom = null;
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
    if (this.surveying) {
      const limit = surveyLimit * this.scale;
      const centerLeft = (this.viewport.width - width) / 2;
      const centerTop = (this.viewport.height - height) / 2;
      this.left = clamp(this.left, centerLeft - limit, centerLeft + limit);
      this.top = clamp(this.top, centerTop - limit, centerTop + limit);
      return;
    }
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
