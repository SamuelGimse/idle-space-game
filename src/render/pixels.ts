/** Painting operations shared by the native Canvas fallback and the WebGL scene. */
export type Surface = Pick<
  CanvasRenderingContext2D,
  | 'canvas'
  | 'fillStyle'
  | 'strokeStyle'
  | 'globalAlpha'
  | 'globalCompositeOperation'
  | 'imageSmoothingEnabled'
  | 'imageSmoothingQuality'
  | 'lineWidth'
  | 'lineCap'
  | 'lineJoin'
  | 'miterLimit'
  | 'lineDashOffset'
  | 'font'
  | 'textAlign'
  | 'textBaseline'
  | 'filter'
  | 'save'
  | 'restore'
  | 'translate'
  | 'rotate'
  | 'scale'
  | 'transform'
  | 'setTransform'
  | 'resetTransform'
  | 'getTransform'
  | 'fillRect'
  | 'strokeRect'
  | 'clearRect'
  | 'drawImage'
  | 'beginPath'
  | 'closePath'
  | 'moveTo'
  | 'lineTo'
  | 'rect'
  | 'arc'
  | 'ellipse'
  | 'quadraticCurveTo'
  | 'bezierCurveTo'
  | 'fill'
  | 'stroke'
  | 'clip'
  | 'setLineDash'
  | 'getLineDash'
  | 'createLinearGradient'
  | 'createRadialGradient'
  | 'fillText'
  | 'measureText'
  | 'createImageData'
  | 'getImageData'
  | 'putImageData'
>;

export function surface(canvas: HTMLCanvasElement): Surface {
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Canvas 2D is unavailable.');
  }
  context.imageSmoothingEnabled = false;
  return context;
}

export function layer(width: number, height: number): Surface {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return surface(canvas);
}

export function block(c: Surface, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function halo(c: Surface, x: number, y: number, radius: number, hex: string, power: number) {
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

export function generator(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
