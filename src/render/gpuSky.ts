/**
 * A small textured-quad backend for the existing deterministic sky painter.
 * The rest of the scene remains Canvas 2D until individual passes are migrated.
 */
export type SkyPainter = Pick<
  CanvasRenderingContext2D,
  'fillStyle' | 'globalAlpha' | 'imageSmoothingEnabled' | 'fillRect' | 'save' | 'restore'
> & {
  drawImage(image: HTMLCanvasElement, x: number, y: number, width: number, height: number): void;
};

type Color = readonly [number, number, number, number];
type PaintState = Pick<SkyPainter, 'fillStyle' | 'globalAlpha' | 'imageSmoothingEnabled'>;

const vertexSource = `#version 300 es
layout(location = 0) in vec2 position;
layout(location = 1) in vec2 uv;
layout(location = 2) in vec4 tint;
uniform vec2 viewport;
out vec2 texCoord;
out vec4 color;
void main() {
  gl_Position = vec4(position / viewport * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
  texCoord = uv;
  color = tint;
}`;

const fragmentSource = `#version 300 es
precision highp float;
uniform sampler2D image;
in vec2 texCoord;
in vec4 color;
out vec4 outputColor;
void main() {
  outputColor = texture(image, texCoord) * color;
}`;

const textureLimit = 48;
const vertexStride = 8;

function requireResource<T>(resource: T | null): T {
  if (resource === null) throw new Error('WebGL resource unavailable');
  return resource;
}

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = requireResource(gl.createShader(type));
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(message ?? 'WebGL shader failed');
  }
  return shader;
}

function createProgram(gl: WebGL2RenderingContext): WebGLProgram {
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = requireResource(gl.createProgram());
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(message ?? 'WebGL program failed');
  }
  return program;
}

function texture(gl: WebGL2RenderingContext): WebGLTexture {
  const result = requireResource(gl.createTexture());
  gl.bindTexture(gl.TEXTURE_2D, result);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  return result;
}

function premultipliedColor(value: SkyPainter['fillStyle'], alpha: number): Color {
  if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value))
    throw new Error('Unsupported sky color');
  const rgb = Number.parseInt(value.slice(1), 16);
  return [
    (((rgb >>> 16) & 255) / 255) * alpha,
    (((rgb >>> 8) & 255) / 255) * alpha,
    ((rgb & 255) / 255) * alpha,
    alpha,
  ];
}

export class GpuSky implements SkyPainter {
  fillStyle: SkyPainter['fillStyle'] = '#000000';
  globalAlpha = 1;
  imageSmoothingEnabled = false;
  private readonly program: WebGLProgram;
  private readonly buffer: WebGLBuffer;
  private readonly array: WebGLVertexArrayObject;
  private readonly white: WebGLTexture;
  private readonly viewport: WebGLUniformLocation;
  private readonly maxWidth: number;
  private readonly maxHeight: number;
  private readonly textures = new Map<HTMLCanvasElement, WebGLTexture>();
  private readonly states: PaintState[] = [];
  private readonly vertices: number[] = [];
  private activeTexture: WebGLTexture;
  private smooth = false;
  private disposed = false;

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly gl: WebGL2RenderingContext,
  ) {
    this.program = createProgram(gl);
    this.buffer = requireResource(gl.createBuffer());
    this.array = requireResource(gl.createVertexArray());
    this.viewport = requireResource(gl.getUniformLocation(this.program, 'viewport'));
    const limits = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array;
    this.maxWidth = limits[0] ?? 0;
    this.maxHeight = limits[1] ?? 0;
    gl.useProgram(this.program);
    gl.bindVertexArray(this.array);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    for (const [index, size, offset] of [
      [0, 2, 0],
      [1, 2, 2],
      [2, 4, 4],
    ] as const) {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, size, gl.FLOAT, false, vertexStride * 4, offset * 4);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    this.white = texture(gl);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([255, 255, 255, 255]),
    );
    this.activeTexture = this.white;
  }

  static create(search: string): GpuSky | undefined {
    const settings = new URLSearchParams(search);
    const renderer = settings.get('renderer');
    if (renderer !== 'webgl2' && renderer !== 'auto') return undefined;
    const canvas = document.createElement('canvas');
    let gl: WebGL2RenderingContext | null = null;
    try {
      gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
      });
      return gl ? new GpuSky(canvas, gl) : undefined;
    } catch {
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      return undefined;
    }
  }

  save(): void {
    this.states.push({
      fillStyle: this.fillStyle,
      globalAlpha: this.globalAlpha,
      imageSmoothingEnabled: this.imageSmoothingEnabled,
    });
  }

  restore(): void {
    const state = this.states.pop();
    if (!state) return;
    this.fillStyle = state.fillStyle;
    this.globalAlpha = state.globalAlpha;
    this.imageSmoothingEnabled = state.imageSmoothingEnabled;
  }

  private flush(): void {
    if (!this.vertices.length) return;
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.activeTexture);
    const filter = this.smooth ? gl.LINEAR : gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.vertices), gl.STREAM_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, this.vertices.length / vertexStride);
    this.vertices.length = 0;
  }

  private quad(
    image: WebGLTexture,
    smooth: boolean,
    x: number,
    y: number,
    width: number,
    height: number,
    color: Color,
  ): void {
    if (this.activeTexture !== image || this.smooth !== smooth || this.vertices.length >= 49152) {
      this.flush();
      this.activeTexture = image;
      this.smooth = smooth;
    }
    const right = x + width;
    const bottom = y + height;
    this.vertices.push(
      x,
      y,
      0,
      0,
      ...color,
      right,
      y,
      1,
      0,
      ...color,
      x,
      bottom,
      0,
      1,
      ...color,
      x,
      bottom,
      0,
      1,
      ...color,
      right,
      y,
      1,
      0,
      ...color,
      right,
      bottom,
      1,
      1,
      ...color,
    );
  }

  fillRect(x: number, y: number, width: number, height: number): void {
    this.quad(
      this.white,
      false,
      x,
      y,
      width,
      height,
      premultipliedColor(this.fillStyle, this.globalAlpha),
    );
  }

  drawImage(image: HTMLCanvasElement, x: number, y: number, width: number, height: number): void {
    let cached = this.textures.get(image);
    if (!cached) {
      this.flush();
      const gl = this.gl;
      if (this.textures.size >= textureLimit) {
        const oldest = this.textures.keys().next().value;
        if (oldest) {
          const stale = this.textures.get(oldest);
          if (stale) gl.deleteTexture(stale);
          this.textures.delete(oldest);
        }
      }
      cached = texture(gl);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      this.textures.set(image, cached);
    }
    const alpha = this.globalAlpha;
    this.quad(cached, this.imageSmoothingEnabled, x, y, width, height, [alpha, alpha, alpha, alpha]);
  }

  /** Returns false on failure so the caller can repaint the same frame with Canvas 2D. */
  paint(target: CanvasRenderingContext2D, draw: (painter: SkyPainter) => void): boolean {
    const gl = this.gl;
    if (this.disposed || gl.isContextLost()) return false;
    const { width, height } = target.canvas;
    if (width < 1 || height < 1 || width > this.maxWidth || height > this.maxHeight) return false;
    try {
      if (this.canvas.width !== width) this.canvas.width = width;
      if (this.canvas.height !== height) this.canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(this.viewport, width, height);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      this.fillStyle = '#000000';
      this.globalAlpha = 1;
      this.imageSmoothingEnabled = false;
      this.states.length = 0;
      draw(this);
      this.flush();
      if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) return false;
      target.drawImage(this.canvas, 0, 0);
      return true;
    } catch {
      return false;
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    const gl = this.gl;
    for (const image of this.textures.values()) gl.deleteTexture(image);
    this.textures.clear();
    this.vertices.length = 0;
    this.states.length = 0;
    gl.deleteTexture(this.white);
    gl.deleteBuffer(this.buffer);
    gl.deleteVertexArray(this.array);
    gl.deleteProgram(this.program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
