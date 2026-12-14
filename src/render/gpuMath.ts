export type Matrix = readonly [number, number, number, number, number, number];
export type Point = { x: number; y: number };
export type Color = readonly [number, number, number, number];
export const identity: Matrix = [1, 0, 0, 1, 0, 0];

export function multiply(a: Matrix, b: Matrix): Matrix {
  return [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
  ];
}

export function transform(matrix: Matrix, x: number, y: number): Point {
  return {
    x: matrix[0] * x + matrix[2] * y + matrix[4],
    y: matrix[1] * x + matrix[3] * y + matrix[5],
  };
}

export function inverse(matrix: Matrix): Matrix {
  const [a, b, c, d, e, f] = matrix;
  const determinant = a * d - b * c;
  if (Math.abs(determinant) < 1e-14) return identity;
  return [
    d / determinant,
    -b / determinant,
    -c / determinant,
    a / determinant,
    (c * f - d * e) / determinant,
    (b * e - a * f) / determinant,
  ];
}

const colors = new Map<string, Color>();
let colorParser: CanvasRenderingContext2D | null = null;

/** Parse cached CSS colours without reading pixels from a scene canvas. */
export function color(value: string): Color {
  const cached = colors.get(value);
  if (cached) return cached;
  let normalized = value.trim().toLowerCase();
  if (!/^#[0-9a-f]{3,8}$/.test(normalized) && !/^rgba?\(/.test(normalized)) {
    if (!colorParser) colorParser = document.createElement('canvas').getContext('2d');
    if (!colorParser) throw new Error('Missing CSS colour parser');
    colorParser.fillStyle = '#000000';
    colorParser.fillStyle = normalized;
    normalized = colorParser.fillStyle;
  }
  let rgba: Color;
  if (normalized.startsWith('#')) {
    let hex = normalized.slice(1);
    if (hex.length === 3 || hex.length === 4) hex = [...hex].map((digit) => digit + digit).join('');
    const alpha = hex.length === 8 ? Number.parseInt(hex.slice(6), 16) / 255 : 1;
    rgba = [
      Number.parseInt(hex.slice(0, 2), 16) / 255,
      Number.parseInt(hex.slice(2, 4), 16) / 255,
      Number.parseInt(hex.slice(4, 6), 16) / 255,
      alpha,
    ];
  } else {
    const parts = normalized.match(/[\d.]+%?/g) ?? [];
    const channel = (index: number, fallback: number) => {
      const part = parts[index];
      return part === undefined
        ? fallback
        : Number.parseFloat(part) / (part.endsWith('%') ? 100 : index === 3 ? 1 : 255);
    };
    rgba = [channel(0, 0), channel(1, 0), channel(2, 0), channel(3, 1)];
  }
  if (colors.size >= 2048) colors.clear();
  colors.set(value, rgba);
  return rgba;
}

export type GradientKind = 'linear' | 'radial';
export class GpuGradient implements CanvasGradient {
  readonly stops: { at: number; color: Color; css: string }[] = [];
  constructor(
    readonly kind: GradientKind,
    readonly points: readonly number[],
    readonly matrix: Matrix,
  ) {}
  addColorStop(at: number, css: string): void {
    if (!Number.isFinite(at) || at < 0 || at > 1)
      throw new DOMException('Invalid gradient stop', 'IndexSizeError');
    this.stops.push({ at, color: color(css), css });
    this.stops.sort((a, b) => a.at - b.at);
  }
}

/** Curves are tessellated to a quarter viewport pixel before being batched. */
export class GpuPath {
  readonly contours: Point[][] = [];
  rule: CanvasFillRule = 'nonzero';
  private current: Point[] | undefined;
  copy(rule = this.rule): GpuPath {
    const path = new GpuPath();
    path.rule = rule;
    path.contours.push(...this.contours.map((contour) => [...contour]));
    return path;
  }
  move(point: Point): void {
    this.current = [point];
    this.contours.push(this.current);
  }
  line(point: Point): void {
    if (!this.current) this.move(point);
    else this.current.push(point);
  }
  close(): void {
    const first = this.current?.[0];
    if (first) this.current?.push(first);
  }
  get last(): Point | undefined {
    return this.current?.at(-1);
  }
  curve(matrix: Matrix, control: readonly number[], end: Point, cubic?: Point): void {
    const start = this.last;
    if (!start) {
      this.move(transform(matrix, end.x, end.y));
      return;
    }
    const local = transform(inverse(matrix), start.x, start.y);
    const cx = control[0] ?? local.x;
    const cy = control[1] ?? local.y;
    const scale = Math.max(Math.hypot(matrix[0], matrix[1]), Math.hypot(matrix[2], matrix[3]));
    const length = Math.hypot(local.x - cx, local.y - cy) + Math.hypot(end.x - cx, end.y - cy);
    const steps = Math.max(4, Math.min(256, Math.ceil(Math.sqrt(length * scale) * 3)));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps,
        u = 1 - t;
      const x = cubic
        ? u ** 3 * local.x + 3 * u * u * t * cx + 3 * u * t * t * cubic.x + t ** 3 * end.x
        : u * u * local.x + 2 * u * t * cx + t * t * end.x;
      const y = cubic
        ? u ** 3 * local.y + 3 * u * u * t * cy + 3 * u * t * t * cubic.y + t ** 3 * end.y
        : u * u * local.y + 2 * u * t * cy + t * t * end.y;
      this.line(transform(matrix, x, y));
    }
  }
  ellipse(
    matrix: Matrix,
    x: number,
    y: number,
    rx: number,
    ry: number,
    rotation: number,
    start: number,
    end: number,
    anticlockwise: boolean,
  ): void {
    const circle = Math.PI * 2;
    let angle = end - start;
    if (Math.abs(angle) >= circle) angle = anticlockwise ? -circle : circle;
    else if (anticlockwise) angle = -(((start - end) % circle) + circle) % circle;
    else angle = ((angle % circle) + circle) % circle;
    const scale = Math.max(Math.hypot(matrix[0], matrix[1]), Math.hypot(matrix[2], matrix[3]));
    const steps = Math.max(
      1,
      Math.min(2048, Math.ceil(Math.abs(angle) * Math.sqrt(Math.max(rx, ry) * scale * 2))),
    );
    const cosine = Math.cos(rotation),
      sine = Math.sin(rotation);
    for (let i = 0; i <= steps; i++) {
      const at = start + (angle * i) / steps;
      const u = Math.cos(at) * rx,
        v = Math.sin(at) * ry;
      this.line(transform(matrix, x + u * cosine - v * sine, y + u * sine + v * cosine));
    }
  }
}

export function pathBounds(
  path: GpuPath,
): { x: number; y: number; width: number; height: number } | undefined {
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  for (const contour of path.contours)
    for (const point of contour) {
      left = Math.min(left, point.x);
      top = Math.min(top, point.y);
      right = Math.max(right, point.x);
      bottom = Math.max(bottom, point.y);
    }
  return Number.isFinite(left)
    ? { x: left, y: top, width: right - left, height: bottom - top }
    : undefined;
}
