import {
  type Rectangle,
} from '../sim/ship.ts';

const fieldWidth = 256;
const fieldHeight = 64;
const fieldPixelBudget = 1_048_576;

export type Light = {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly rgb: readonly [number, number, number];
  readonly pulse?: boolean;
  readonly driftPhase?: number;
};

type Occluder = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
};

function inside(box: Occluder, x: number, y: number) {
  return x >= box.left && x < box.right && y >= box.top && y < box.bottom;
}

function nearbyBlockers(source: Light, blockers: readonly Rectangle[]) {
  const boxes: Occluder[] = [];
  for (const { x, y, width, height } of blockers) {
    if (width <= 0 || height <= 0) {
      continue;
    }
    // Rays travel between pixel centres. Edges sit half a pixel to either side.
    const left = x - source.x - 0.5;
    const top = y - source.y - 0.5;
    const right = left + width;
    const bottom = top + height;
    const nearestX = Math.max(left, -right, 0);
    const nearestY = Math.max(top, -bottom, 0);
    if (nearestX ** 2 + nearestY ** 2 >= source.radius ** 2) {
      continue;
    }
    const box = { left, top, right, bottom, width, height };
    if (!inside(box, 0, 0)) {
      boxes.push(box);
    }
  }
  return boxes;
}

function lightTransmission(dx: number, dy: number, boxes: readonly Occluder[]) {
  const left = Math.min(dx, 0);
  const right = Math.max(dx, 0);
  const top = Math.min(dy, 0);
  const bottom = Math.max(dy, 0);
  let transmission = 1;
  for (const box of boxes) {
    if (right < box.left || left >= box.right || bottom < box.top || top >= box.bottom) {
      continue;
    }
    if (inside(box, dx, dy)) {
      const enterX = dx ? (dx > 0 ? box.left : box.right) / dx : 0;
      const enterY = dy ? (dy > 0 ? box.top : box.bottom) / dy : 0;
      const depth = (1 - Math.max(enterX, enterY, 0)) * Math.hypot(dx, dy);
      const face = Math.max(0, 1 - Math.max(0, depth - 1) / 5);
      transmission = Math.min(transmission, face ** 2);
      continue;
    }
    // X and Y overlap. The last separating axis is perpendicular to the ray.
    const cross = dx * (box.top + box.bottom) - dy * (box.left + box.right);
    if (Math.abs(cross) <= Math.abs(dx) * box.height + Math.abs(dy) * box.width) {
      return 0;
    }
  }
  return transmission;
}

function accumulate(
  buffer: Float32Array,
  width: number,
  height: number,
  source: Light,
  blockers: readonly Rectangle[],
) {
  const { x, y, radius, rgb } = source;
  if (radius <= 0) {
    return;
  }
  const boxes = nearbyBlockers(source, blockers);
  const firstRow = Math.max(0, Math.ceil(y - radius));
  const lastRow = Math.min(height - 1, Math.floor(y + radius));
  for (let row = firstRow; row <= lastRow; row++) {
    const dy = row - y;
    const span = Math.sqrt(radius * radius - dy * dy);
    const firstColumn = Math.max(0, Math.ceil(x - span));
    const lastColumn = Math.min(width - 1, Math.floor(x + span));
    for (let column = firstColumn; column <= lastColumn; column++) {
      const dx = column - x;
      const transmission = lightTransmission(dx, dy, boxes);
      if (transmission === 0) continue;
      const falloff = transmission * (1 - Math.hypot(dx, dy) / radius) ** 2;
      const index = (row * width + column) * 3;
      buffer[index] = (buffer[index] ?? 0) + rgb[0] * falloff;
      buffer[index + 1] = (buffer[index + 1] ?? 0) + rgb[1] * falloff;
      buffer[index + 2] = (buffer[index + 2] ?? 0) + rgb[2] * falloff;
    }
  }
}

/** Static fields are shared by CPU fallback and GPU lighting textures. */
export function bakeLightFields(
  width: number,
  height: number,
  sources: readonly Light[],
  blockers: readonly Rectangle[],
) {
  const size = width * height * 3;
  // Zero-filled fields keep channel reads in bounds even when a region has no lamps.
  const steady = new Float32Array(size);
  const pulses = new Float32Array(size);
  const drifting = sources.some((source) => source.driftPhase !== undefined);
  const driftSine = new Float32Array(drifting ? size : 0);
  const driftCosine = new Float32Array(drifting ? size : 0);
  for (const source of sources) {
    accumulate(source.pulse ? pulses : steady, width, height, source, blockers);
    if (source.driftPhase !== undefined) {
      const sine = Math.cos(source.driftPhase) * 0.045;
      const cosine = Math.sin(source.driftPhase) * 0.045;
      accumulate(
        driftSine,
        width,
        height,
        {
          ...source,
          rgb: [source.rgb[0] * sine, source.rgb[1] * sine, source.rgb[2] * sine],
        },
        blockers,
      );
      accumulate(
        driftCosine,
        width,
        height,
        {
          ...source,
          rgb: [source.rgb[0] * cosine, source.rgb[1] * cosine, source.rgb[2] * cosine],
        },
        blockers,
      );
    }
  }
  return { steady, pulses, driftSine, driftCosine, drifting };
}

// Build once per light or geometry change. Apply to fresh RGBA pixels each frame.
export function buildLighting(
  width: number,
  height: number,
  sources: readonly Light[],
  blockers: readonly Rectangle[],
) {
  const size = width * height * 3;
  const { steady, pulses, driftSine, driftCosine, drifting } = bakeLightFields(
    width,
    height,
    sources,
    blockers,
  );
  let local = new Float32Array(0);
  let lastX = -100;
  let lastY = -100;
  const clearLocal = () => {
    const left = Math.max(0, lastX - 44);
    const right = Math.min(width, lastX + 45);
    for (let y = Math.max(0, lastY - 44); y < Math.min(height, lastY + 45); y++) {
      local.fill(0, 3 * (y * width + left), 3 * (y * width + right));
    }
  };
  return (
    data: Uint8ClampedArray,
    time: number,
    ambient: number,
    torch?: { x: number; y: number },
    region: Rectangle = { x: 0, y: 0, width, height },
    reducedEffects = false,
  ): void => {
    if (
      ![region.x, region.y, region.width, region.height].every(Number.isSafeInteger) ||
      region.x < 0 ||
      region.y < 0 ||
      region.width < 1 ||
      region.height < 1 ||
      region.x + region.width > width ||
      region.y + region.height > height ||
      data.length !== region.width * region.height * 4
    ) {
      throw new Error('Invalid lighting region');
    }
    const x = torch?.x ?? -100;
    const y = torch?.y ?? -100;
    if (x !== lastX || y !== lastY) {
      clearLocal();
      if (torch && x + 42 >= 0 && y + 42 >= 0 && x - 42 < width && y - 42 < height) {
        if (!local.length) local = new Float32Array(size);
        accumulate(local, width, height, { x, y, radius: 42, rgb: [1.04, 0.91, 0.69] }, blockers);
      }
      lastX = x;
      lastY = y;
    }
    const variation = reducedEffects ? 1 : 1 + 0.04 * Math.sin(time * 2.5);
    const sine = reducedEffects ? 0 : Math.sin(time * 0.85);
    const cosine = reducedEffects ? 0 : Math.cos(time * 0.85);
    // Region validation above guarantees that every channel index is within these fields.
    const hasLocal = local.length > 0;
    const skyRed = ambient * 0.91;
    const skyGreen = ambient * 1.03;
    const skyBlue = ambient * 1.36;
    for (let row = 0; row < region.height; row++) {
      const start = 3 * ((row + region.y) * width + region.x);
      for (let column = 0; column < region.width; column++) {
        const pixel = 4 * (row * region.width + column);
        const channel = start + column * 3;
        if (data[pixel + 3] === 0) {
          continue;
        }
        const red =
          (steady[channel] as number) +
          (hasLocal ? (local[channel] as number) : 0) +
          (pulses[channel] as number) * variation +
          (drifting
            ? (driftSine[channel] as number) * sine + (driftCosine[channel] as number) * cosine
            : 0);
        const green =
          (steady[channel + 1] as number) +
          (hasLocal ? (local[channel + 1] as number) : 0) +
          (pulses[channel + 1] as number) * variation +
          (drifting
            ? (driftSine[channel + 1] as number) * sine +
              (driftCosine[channel + 1] as number) * cosine
            : 0);
        const blue =
          (steady[channel + 2] as number) +
          (hasLocal ? (local[channel + 2] as number) : 0) +
          (pulses[channel + 2] as number) * variation +
          (drifting
            ? (driftSine[channel + 2] as number) * sine +
              (driftCosine[channel + 2] as number) * cosine
            : 0);
        data[pixel] = (data[pixel] as number) * (skyRed + red * 0.67) + red * 11;
        data[pixel + 1] = (data[pixel + 1] as number) * (skyGreen + green * 0.72) + green * 9;
        data[pixel + 2] = (data[pixel + 2] as number) * (skyBlue + blue * 0.8) + blue * 10;
      }
    }
  };
}

/** Lazily keep light fields for occupied raster regions, rather than a sparse ship's full bounding box. */
export function buildRegionLighting(
  width: number,
  height: number,
  sources: readonly Light[],
  blockers: readonly Rectangle[],
): ReturnType<typeof buildLighting> {
  const regions = new Map<string, { apply: ReturnType<typeof buildLighting>; pixels: number }>();
  let cachedPixels = 0;
  return (data, time, ambient, torch, region = { x: 0, y: 0, width, height }, reduced = false) => {
    if (
      region.x < 0 ||
      region.y < 0 ||
      region.x + region.width > width ||
      region.y + region.height > height
    )
      throw new Error('Invalid lighting region');
    const cellX = Math.floor(region.x / fieldWidth) * fieldWidth;
    const cellY = Math.floor(region.y / fieldHeight) * fieldHeight;
    const field =
      region.x + region.width <= cellX + fieldWidth &&
      region.y + region.height <= cellY + fieldHeight
        ? {
          x: cellX,
          y: cellY,
          width: Math.min(fieldWidth, width - cellX),
          height: Math.min(fieldHeight, height - cellY),
        }
        : region;
    const key = `${field.x},${field.y},${field.width},${field.height}`;
    let cached = regions.get(key);
    if (!cached) {
      const relevant = sources.filter(
        (source) =>
          source.x + source.radius >= field.x &&
          source.y + source.radius >= field.y &&
          source.x - source.radius < field.x + field.width &&
          source.y - source.radius < field.y + field.height,
      );
      const apply = buildLighting(
        field.width,
        field.height,
        relevant.map((source) => ({ ...source, x: source.x - field.x, y: source.y - field.y })),
        blockers.map((blocker) => ({
          ...blocker,
          x: blocker.x - field.x,
          y: blocker.y - field.y,
        })),
      );
      const pixels = field.width * field.height;
      while (cachedPixels + pixels > fieldPixelBudget && regions.size) {
        const oldest = regions.entries().next().value;
        if (!oldest) break;
        cachedPixels -= oldest[1].pixels;
        regions.delete(oldest[0]);
      }
      cached = { apply, pixels };
      if (pixels <= fieldPixelBudget) {
        regions.set(key, cached);
        cachedPixels += pixels;
      }
    }
    cached.apply(
      data,
      time,
      ambient,
      torch ? { x: torch.x - field.x, y: torch.y - field.y } : undefined,
      { x: region.x - field.x, y: region.y - field.y, width: region.width, height: region.height },
      reduced,
    );
  };
}

/** Non-overlapping occupied cells clipped to the current view; no second multiplication on shared walls. */
export function lightingRegions(view: Rectangle, occupied: readonly Rectangle[]): Rectangle[] {
  const cells = new Set<string>();
  const size = 64;
  for (const bounds of occupied) {
    const left = Math.max(view.x, Math.floor(bounds.x));
    const top = Math.max(view.y, Math.floor(bounds.y));
    const right = Math.min(view.x + view.width, Math.ceil(bounds.x + bounds.width));
    const bottom = Math.min(view.y + view.height, Math.ceil(bounds.y + bounds.height));
    if (right <= left || bottom <= top) continue;
    for (let y = Math.floor(top / size); y < Math.ceil(bottom / size); y++)
      for (let x = Math.floor(left / size); x < Math.ceil(right / size); x++)
        cells.add(`${x},${y}`);
  }
  const ordered = [...cells]
    .map((key) => {
      const [column = 0, row = 0] = key.split(',').map(Number);
      return { column, row };
    })
    .sort((a, b) => a.row - b.row || a.column - b.column);
  const regions: Rectangle[] = [];
  for (const { column, row } of ordered) {
    const x = Math.max(view.x, column * size);
    const y = Math.max(view.y, row * size);
    const region = {
      x,
      y,
      width: Math.min(view.x + view.width, (column + 1) * size) - x,
      height: Math.min(view.y + view.height, (row + 1) * size) - y,
    };
    const previous = regions.at(-1);
    // Batch adjacent readbacks without shading empty gaps or crossing a cached field.
    if (
      previous &&
      previous.y === y &&
      previous.x + previous.width === x &&
      Math.floor(previous.x / fieldWidth) === Math.floor(x / fieldWidth)
    )
      regions[regions.length - 1] = { ...previous, width: previous.width + region.width };
    else regions.push(region);
  }
  return regions;
}
