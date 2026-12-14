import type {
  Rectangle,
} from '../sim/ship.ts';
import {
  GpuDevice,
  GpuFailure,
  type GpuPaint,
  type GpuTarget,
} from './gpuDevice.ts';
import {
  GpuGradient,
  GpuPath,
  identity,
  inverse,
  type Matrix,
  multiply,
  type Point,
  transform,
} from './gpuMath.ts';
import type {
  Surface,
} from './pixels.ts';

type Style = string | CanvasGradient | CanvasPattern;
type State = {
  matrix: Matrix;
  fill: Style;
  stroke: Style;
  alpha: number;
  blend: GlobalCompositeOperation;
  smooth: boolean;
  quality: ImageSmoothingQuality;
  width: number;
  cap: CanvasLineCap;
  join: CanvasLineJoin;
  miter: number;
  dash: number[];
  dashOffset: number;
  font: string;
  align: CanvasTextAlign;
  baseline: CanvasTextBaseline;
  filter: string;
  clips: readonly GpuPath[];
};
function initial(): State {
  return {
    matrix: identity,
    fill: '#000000',
    stroke: '#000000',
    alpha: 1,
    blend: 'source-over',
    smooth: false,
    quality: 'low',
    width: 1,
    cap: 'butt',
    join: 'miter',
    miter: 10,
    dash: [],
    dashOffset: 0,
    font: '10px sans-serif',
    align: 'start',
    baseline: 'alphabetic',
    filter: 'none',
    clips: [],
  };
}
const textCache = new Map<
  string,
  { canvas: HTMLCanvasElement; metrics: TextMetrics; left: number; top: number }
>();
let measure: CanvasRenderingContext2D | null = null;

/** Canvas-compatible geometry, submitted directly to the scene's WebGL context. */
export class GpuCanvas implements Surface {
  private state = initial();
  private readonly stack: State[] = [];
  private path = new GpuPath();
  constructor(
    readonly device: GpuDevice,
    readonly target: GpuTarget,
  ) {}
  get canvas(): HTMLCanvasElement {
    return this.target.canvas;
  }
  get fillStyle(): Style {
    return this.state.fill;
  }
  set fillStyle(value: Style) {
    this.state.fill = value;
  }
  get strokeStyle(): Style {
    return this.state.stroke;
  }
  set strokeStyle(value: Style) {
    this.state.stroke = value;
  }
  get globalAlpha(): number {
    return this.state.alpha;
  }
  set globalAlpha(value: number) {
    if (value >= 0 && value <= 1) this.state.alpha = value;
  }
  get globalCompositeOperation(): GlobalCompositeOperation {
    return this.state.blend;
  }
  set globalCompositeOperation(value: GlobalCompositeOperation) {
    this.state.blend = value;
  }
  get imageSmoothingEnabled(): boolean {
    return this.state.smooth;
  }
  set imageSmoothingEnabled(value: boolean) {
    this.state.smooth = value;
  }
  get imageSmoothingQuality(): ImageSmoothingQuality {
    return this.state.quality;
  }
  set imageSmoothingQuality(value: ImageSmoothingQuality) {
    this.state.quality = value;
  }
  get lineWidth(): number {
    return this.state.width;
  }
  set lineWidth(value: number) {
    if (value > 0 && Number.isFinite(value)) this.state.width = value;
  }
  get lineCap(): CanvasLineCap {
    return this.state.cap;
  }
  set lineCap(value: CanvasLineCap) {
    this.state.cap = value;
  }
  get lineJoin(): CanvasLineJoin {
    return this.state.join;
  }
  set lineJoin(value: CanvasLineJoin) {
    this.state.join = value;
  }
  get miterLimit(): number {
    return this.state.miter;
  }
  set miterLimit(value: number) {
    if (value > 0) this.state.miter = value;
  }
  get lineDashOffset(): number {
    return this.state.dashOffset;
  }
  set lineDashOffset(value: number) {
    this.state.dashOffset = value;
  }
  get font(): string {
    return this.state.font;
  }
  set font(value: string) {
    this.state.font = value;
  }
  get textAlign(): CanvasTextAlign {
    return this.state.align;
  }
  set textAlign(value: CanvasTextAlign) {
    this.state.align = value;
  }
  get textBaseline(): CanvasTextBaseline {
    return this.state.baseline;
  }
  set textBaseline(value: CanvasTextBaseline) {
    this.state.baseline = value;
  }
  get filter(): string {
    return this.state.filter;
  }
  set filter(value: string) {
    this.state.filter = value;
  }
  private paint(): GpuPaint {
    return {
      alpha: this.state.alpha,
      blend: this.state.blend,
      smooth: this.state.smooth,
      filter: this.state.filter,
      clips: this.state.clips,
    };
  }
  save(): void {
    this.stack.push({ ...this.state, dash: [...this.state.dash] });
  }
  restore(): void {
    const state = this.stack.pop();
    if (state) this.state = state;
  }
  reset(): void {
    this.state = initial();
    this.stack.length = 0;
    this.beginPath();
  }
  translate(x: number, y: number): void {
    this.transform(1, 0, 0, 1, x, y);
  }
  scale(x: number, y: number): void {
    this.transform(x, 0, 0, y, 0, 0);
  }
  rotate(angle: number): void {
    this.transform(Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0);
  }
  transform(a: number, b: number, c: number, d: number, e: number, f: number): void {
    this.state.matrix = multiply(this.state.matrix, [a, b, c, d, e, f]);
  }
  setTransform(a?: number | DOMMatrix2DInit, b = 0, c = 0, d = 1, e = 0, f = 0): void {
    this.state.matrix =
      typeof a === 'number'
        ? [a, b, c, d, e, f]
        : [
          a?.a ?? a?.m11 ?? 1,
          a?.b ?? a?.m12 ?? 0,
          a?.c ?? a?.m21 ?? 0,
          a?.d ?? a?.m22 ?? 1,
          a?.e ?? a?.m41 ?? 0,
          a?.f ?? a?.m42 ?? 0,
        ];
  }
  resetTransform(): void {
    this.state.matrix = identity;
  }
  getTransform(): DOMMatrix {
    return new DOMMatrix([...this.state.matrix]);
  }
  fillRect(x: number, y: number, width: number, height: number): void {
    if (width && height)
      this.device.rect(
        this.target,
        this.state.matrix,
        { x, y, width, height },
        this.fillStyle,
        this.paint(),
      );
  }
  clearRect(x: number, y: number, width: number, height: number): void {
    this.device.rect(this.target, this.state.matrix, { x, y, width, height }, '#ffffff', {
      ...this.paint(),
      alpha: 1,
      blend: 'destination-out',
      filter: 'none',
    });
  }
  strokeRect(x: number, y: number, width: number, height: number): void {
    const previous = this.path;
    this.path = new GpuPath();
    this.rect(x, y, width, height);
    this.stroke();
    this.path = previous;
  }
  drawImage(image: CanvasImageSource, ...args: number[]): void {
    const width =
      'naturalWidth' in image
        ? image.naturalWidth
        : 'videoWidth' in image
          ? image.videoWidth
          : 'width' in image
            ? Number(image.width)
            : 0;
    const height =
      'naturalHeight' in image
        ? image.naturalHeight
        : 'videoHeight' in image
          ? image.videoHeight
          : 'height' in image
            ? Number(image.height)
            : 0;
    let source: Rectangle = { x: 0, y: 0, width, height };
    let destination: Rectangle;
    if (args.length === 2) destination = { x: args[0] ?? 0, y: args[1] ?? 0, width, height };
    else if (args.length === 4)
      destination = { x: args[0] ?? 0, y: args[1] ?? 0, width: args[2] ?? 0, height: args[3] ?? 0 };
    else if (args.length === 8) {
      source = { x: args[0] ?? 0, y: args[1] ?? 0, width: args[2] ?? 0, height: args[3] ?? 0 };
      destination = { x: args[4] ?? 0, y: args[5] ?? 0, width: args[6] ?? 0, height: args[7] ?? 0 };
    } else throw new TypeError('Invalid drawImage arguments');
    const normalize = (bounds: Rectangle): Rectangle => ({
      x: bounds.x + Math.min(0, bounds.width),
      y: bounds.y + Math.min(0, bounds.height),
      width: Math.abs(bounds.width),
      height: Math.abs(bounds.height),
    });
    source = normalize(source);
    destination = normalize(destination);
    if (source.width && source.height && destination.width && destination.height) {
      this.device.image(this.target, image, source, destination, this.state.matrix, this.paint());
    }
  }
  beginPath(): void {
    this.path = new GpuPath();
  }
  closePath(): void {
    this.path.close();
  }
  moveTo(x: number, y: number): void {
    this.path.move(transform(this.state.matrix, x, y));
  }
  lineTo(x: number, y: number): void {
    this.path.line(transform(this.state.matrix, x, y));
  }
  rect(x: number, y: number, width: number, height: number): void {
    this.moveTo(x, y);
    this.lineTo(x + width, y);
    this.lineTo(x + width, y + height);
    this.lineTo(x, y + height);
    this.closePath();
  }
  arc(
    x: number,
    y: number,
    radius: number,
    start: number,
    end: number,
    anticlockwise = false,
  ): void {
    this.ellipse(x, y, radius, radius, 0, start, end, anticlockwise);
  }
  ellipse(
    x: number,
    y: number,
    rx: number,
    ry: number,
    rotation: number,
    start: number,
    end: number,
    anticlockwise = false,
  ): void {
    if (rx < 0 || ry < 0) throw new DOMException('Negative arc radius', 'IndexSizeError');
    this.path.ellipse(this.state.matrix, x, y, rx, ry, rotation, start, end, anticlockwise);
  }
  quadraticCurveTo(cx: number, cy: number, x: number, y: number): void {
    this.path.curve(this.state.matrix, [cx, cy], { x, y });
  }
  bezierCurveTo(cx: number, cy: number, cx2: number, cy2: number, x: number, y: number): void {
    this.path.curve(this.state.matrix, [cx, cy], { x, y }, { x: cx2, y: cy2 });
  }
  fill(pathOrRule?: Path2D | CanvasFillRule, rule?: CanvasFillRule): void {
    if (typeof pathOrRule === 'object') throw new GpuFailure('External paths are unavailable');
    this.device.fill(
      this.target,
      this.path.copy(pathOrRule ?? rule ?? 'nonzero'),
      this.fillStyle,
      this.paint(),
    );
  }
  clip(pathOrRule?: Path2D | CanvasFillRule, rule?: CanvasFillRule): void {
    if (typeof pathOrRule === 'object') throw new GpuFailure('External paths are unavailable');
    this.state.clips = [...this.state.clips, this.path.copy(pathOrRule ?? rule ?? 'nonzero')];
  }
  setLineDash(segments: number[]): void {
    if (segments.some((value) => !Number.isFinite(value) || value < 0)) return;
    this.state.dash = segments.length % 2 ? [...segments, ...segments] : [...segments];
  }
  getLineDash(): number[] {
    return [...this.state.dash];
  }
  stroke(external?: Path2D): void {
    if (external) throw new GpuFailure('External paths are unavailable');
    const shape = new GpuPath(),
      half = this.lineWidth / 2,
      matrix = this.state.matrix;
    const local = inverse(matrix);
    const polygon = (points: Point[]) => {
      let area = 0;
      for (let i = 0; i < points.length; i++) {
        const a = points[i],
          b = points[(i + 1) % points.length];
        if (a && b) area += a.x * b.y - a.y * b.x;
      }
      if (area < 0) points.reverse();
      shape.contours.push(points.map((point) => transform(matrix, point.x, point.y)));
    };
    const disk = (point: Point) => {
      const diskPath = new GpuPath();
      diskPath.ellipse(identity, point.x, point.y, half, half, 0, 0, Math.PI * 2, false);
      const points = diskPath.contours[0];
      if (points) polygon(points);
    };
    const segment = (a: Point, b: Point, cap: CanvasLineCap) => {
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      if (!length) return;
      const dx = (b.x - a.x) / length,
        dy = (b.y - a.y) / length;
      const extension = cap === 'square' ? half : 0;
      polygon([
        { x: a.x - dx * extension - dy * half, y: a.y - dy * extension + dx * half },
        { x: a.x - dx * extension + dy * half, y: a.y - dy * extension - dx * half },
        { x: b.x + dx * extension + dy * half, y: b.y + dy * extension - dx * half },
        { x: b.x + dx * extension - dy * half, y: b.y + dy * extension + dx * half },
      ]);
      if (cap === 'round') {
        disk(a);
        disk(b);
      }
    };
    const dash = this.state.dash,
      total = dash.reduce((sum, value) => sum + value, 0);
    for (const contour of this.path.contours) {
      const points = contour.map((point) => transform(local, point.x, point.y));
      let cursor = ((this.lineDashOffset % (total || 1)) + (total || 1)) % (total || 1),
        dashIndex = 0;
      while (total && cursor >= (dash[dashIndex] ?? 0)) {
        cursor -= dash[dashIndex] ?? 0;
        dashIndex = (dashIndex + 1) % dash.length;
      }
      for (let at = 1; at < points.length; at++) {
        const a = points[at - 1],
          b = points[at];
        if (!a || !b) continue;
        if (total) {
          const length = Math.hypot(b.x - a.x, b.y - a.y);
          let offset = 0;
          while (offset < length) {
            const take = Math.min(length - offset, (dash[dashIndex] ?? 0) - cursor);
            if (take > 0 && dashIndex % 2 === 0)
              segment(
                {
                  x: a.x + ((b.x - a.x) * offset) / length,
                  y: a.y + ((b.y - a.y) * offset) / length,
                },
                {
                  x: a.x + ((b.x - a.x) * (offset + take)) / length,
                  y: a.y + ((b.y - a.y) * (offset + take)) / length,
                },
                this.lineCap,
              );
            offset += take;
            cursor += take;
            if (cursor >= (dash[dashIndex] ?? 0)) {
              cursor = 0;
              dashIndex = (dashIndex + 1) % dash.length;
            }
          }
        } else {
          segment(a, b, this.lineCap);
          const next = points[at + 1];
          if (next) {
            if (this.lineJoin === 'round') disk(b);
            else {
              const first = Math.atan2(b.y - a.y, b.x - a.x),
                second = Math.atan2(next.y - b.y, next.x - b.x);
              for (const sign of [-1, 1]) {
                const u = {
                  x: b.x - Math.sin(first) * half * sign,
                  y: b.y + Math.cos(first) * half * sign,
                };
                const v = {
                  x: b.x - Math.sin(second) * half * sign,
                  y: b.y + Math.cos(second) * half * sign,
                };
                const angle = (first + second) / 2,
                  reach = (half * sign) / Math.cos((second - first) / 2);
                const miter = {
                  x: b.x - Math.sin(angle) * reach,
                  y: b.y + Math.cos(angle) * reach,
                };
                polygon(
                  this.lineJoin === 'miter' && Math.abs(reach) <= half * this.miterLimit
                    ? [u, miter, v, b]
                    : [u, v, b],
                );
              }
            }
          }
        }
      }
    }
    this.device.fill(this.target, shape, this.strokeStyle, this.paint());
  }
  createLinearGradient(x0: number, y0: number, x1: number, y1: number): CanvasGradient {
    return new GpuGradient('linear', [x0, y0, x1, y1], this.state.matrix);
  }
  createRadialGradient(
    x0: number,
    y0: number,
    r0: number,
    x1: number,
    y1: number,
    r1: number,
  ): CanvasGradient {
    return new GpuGradient('radial', [x0, y0, r0, x1, y1, r1], this.state.matrix);
  }
  measureText(text: string): TextMetrics {
    measure ??= document.createElement('canvas').getContext('2d');
    if (!measure) throw new GpuFailure('Text rasterizer unavailable');
    measure.font = this.font;
    return measure.measureText(text);
  }
  fillText(text: string, x: number, y: number, maxWidth?: number): void {
    measure ??= document.createElement('canvas').getContext('2d');
    if (typeof this.fillStyle !== 'string') throw new GpuFailure('Unsupported text gradient');
    const key = `${this.font}|${this.fillStyle}|${text}`;
    let entry = textCache.get(key);
    if (!entry) {
      if (!measure) throw new GpuFailure('Text rasterizer unavailable');
      measure.font = this.font;
      const metrics = measure.measureText(text);
      const left = Math.ceil(Math.max(0, metrics.actualBoundingBoxLeft)) + 2;
      const top = Math.ceil(metrics.actualBoundingBoxAscent) + 2;
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(Math.max(metrics.width, metrics.actualBoundingBoxRight)) + left + 2;
      canvas.height = top + Math.ceil(metrics.actualBoundingBoxDescent) + 2;
      const context = canvas.getContext('2d');
      if (!context) throw new GpuFailure('Text rasterizer unavailable');
      context.font = this.font;
      context.fillStyle = this.fillStyle;
      context.fillText(text, left, top);
      entry = { canvas, metrics, left, top };
      if (textCache.size >= 256) textCache.clear();
      textCache.set(key, entry);
    }
    const { metrics, left, top, canvas } = entry;
    const scale = maxWidth !== undefined && metrics.width > maxWidth ? maxWidth / metrics.width : 1;
    const align =
      this.textAlign === 'center'
        ? metrics.width / 2
        : this.textAlign === 'right' || this.textAlign === 'end'
          ? metrics.width
          : 0;
    const baseline =
      this.textBaseline === 'top'
        ? metrics.actualBoundingBoxAscent
        : this.textBaseline === 'middle'
          ? (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2
          : this.textBaseline === 'bottom' || this.textBaseline === 'ideographic'
            ? -metrics.actualBoundingBoxDescent
            : 0;
    this.drawImage(
      canvas,
      x - (left + align) * scale,
      y - top + baseline,
      canvas.width * scale,
      canvas.height,
    );
  }
  createImageData(
    widthOrImage: number | ImageData,
    height?: number,
    settings?: ImageDataSettings,
  ): ImageData {
    return typeof widthOrImage === 'number'
      ? new ImageData(widthOrImage, height ?? 1, settings)
      : new ImageData(widthOrImage.width, widthOrImage.height);
  }
  getImageData(): ImageData {
    throw new GpuFailure('Scene pixel readback is unavailable');
  }
  putImageData(): void {
    throw new GpuFailure('Scene pixel writes are unavailable');
  }
}
