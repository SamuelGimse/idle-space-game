import type {
  Rectangle,
} from '../sim/ship.ts';
import {
  color,
  GpuGradient,
  type GpuPath,
  type Matrix,
  pathBounds,
} from './gpuMath.ts';

export class GpuFailure extends Error {}
export function resource<T>(value: T | null): T {
  if (value === null) throw new GpuFailure('WebGL resource unavailable');
  return value;
}
export function program(
  gl: WebGL2RenderingContext,
  vertex: string,
  fragment: string,
): WebGLProgram {
  const shaders = [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const;
  const result = resource(gl.createProgram());
  for (const [kind, source] of shaders) {
    const shader = resource(gl.createShader(kind));
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      gl.deleteProgram(result);
      throw new GpuFailure(message ?? 'WebGL shader compilation failed');
    }
    gl.attachShader(result, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(result);
  if (!gl.getProgramParameter(result, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(result);
    gl.deleteProgram(result);
    throw new GpuFailure(message ?? 'WebGL shader link failed');
  }
  return result;
}

const vertexSource = `#version 300 es
layout(location=0) in vec2 position;
layout(location=1) in vec2 uv;
layout(location=2) in vec4 tint;
uniform vec4 view;
out vec2 texCoord;
out vec2 world;
out vec4 color;
void main(){gl_Position=vec4((position-view.xy)/view.zw*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);texCoord=uv;world=position;color=tint;}`;
const fragmentSource = `#version 300 es
precision highp float;
uniform sampler2D image;
uniform int gradientKind;
uniform mat3 gradientMatrix;
uniform vec3 gradientStart;
uniform vec3 gradientEnd;
uniform int stopCount;
uniform float stops[32];
uniform vec4 stopColors[32];
uniform vec2 effect;
in vec2 texCoord;
in vec2 world;
in vec4 color;
out vec4 outputColor;
vec4 gradient(){
 vec2 p=(gradientMatrix*vec3(world,1.)).xy;
 vec2 delta=gradientEnd.xy-gradientStart.xy;
 float t=0.;
 if(gradientKind==1){t=dot(p-gradientStart.xy,delta)/max(dot(delta,delta),.000001);}
 else {
  vec2 d=p-gradientStart.xy;float dr=gradientEnd.z-gradientStart.z;
  float a=dot(delta,delta)-dr*dr,b=-2.*(dot(d,delta)+gradientStart.z*dr),c=dot(d,d)-gradientStart.z*gradientStart.z;
  float discriminant=b*b-4.*a*c;
  if(discriminant<0.)return vec4(0.);
  if(abs(a)<.000001)t=abs(b)>.000001?-c/b:0.;
  else {float root=sqrt(discriminant);float first=(-b-root)/(2.*a),second=(-b+root)/(2.*a);t=max(first,second);if(gradientStart.z+t*dr<0.)t=min(first,second);}
 }
 if(stopCount==0)return vec4(0.);
 vec4 value=stopColors[0];float previous=stops[0];
 for(int i=1;i<32;i++){if(i>=stopCount)break;if(t<=stops[i])return mix(value,stopColors[i],clamp((t-previous)/max(stops[i]-previous,.000001),0.,1.));value=stopColors[i];previous=stops[i];}
 return value;
}
void main(){
 vec4 value=(gradientKind==0?texture(image,texCoord):gradient())*color;
 float grey=dot(value.rgb,vec3(.2126,.7152,.0722));
 value.rgb=mix(vec3(grey),value.rgb,effect.y)*effect.x;
 outputColor=value;
}`;

export type GpuPaint = {
  alpha: number;
  blend: GlobalCompositeOperation;
  smooth: boolean;
  filter: string;
  clips: readonly GpuPath[];
};
type Tile = {
  source: CanvasImageSource;
  x: number;
  y: number;
  width: number;
  height: number;
  image: WebGLTexture;
  bytes: number;
};
const imageBudget = 64 * 1024 * 1024;
const tileSize = 1024;
const stride = 8;

export class GpuTarget {
  readonly canvas: HTMLCanvasElement;
  readonly screen: boolean;
  view: Rectangle;
  scale = 1;
  texture: WebGLTexture | null = null;
  framebuffer: WebGLFramebuffer | null = null;
  stencil: WebGLRenderbuffer | null = null;
  spare: WebGLTexture | null = null;
  spareFramebuffer: WebGLFramebuffer | null = null;
  pixelWidth = 0;
  pixelHeight = 0;
  constructor(
    readonly device: GpuDevice,
    canvas: HTMLCanvasElement,
    screen = false,
  ) {
    this.canvas = canvas;
    this.screen = screen;
    this.view = { x: 0, y: 0, width: canvas.width, height: canvas.height };
  }
  setView(view: Rectangle, scale = 1): void {
    this.device.flush();
    this.view = view;
    this.scale = scale;
  }
  allocate(): void {
    const gl = this.device.gl;
    if (this.screen) {
      this.view = { x: 0, y: 0, width: this.canvas.width, height: this.canvas.height };
      this.pixelWidth = this.canvas.width;
      this.pixelHeight = this.canvas.height;
      return;
    }
    const width = Math.max(1, Math.ceil(this.view.width * this.scale));
    const height = Math.max(1, Math.ceil(this.view.height * this.scale));
    if (width === this.pixelWidth && height === this.pixelHeight && this.texture) return;
    if (width > this.device.limit || height > this.device.limit)
      throw new GpuFailure('Viewport exceeds the GPU texture limit');
    this.dispose();
    this.pixelWidth = width;
    this.pixelHeight = height;
    this.texture = this.device.texture(width, height);
    this.framebuffer = resource(gl.createFramebuffer());
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.texture, 0);
    this.stencil = resource(gl.createRenderbuffer());
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.stencil);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.STENCIL_INDEX8, width, height);
    gl.framebufferRenderbuffer(
      gl.FRAMEBUFFER,
      gl.STENCIL_ATTACHMENT,
      gl.RENDERBUFFER,
      this.stencil,
    );
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw new GpuFailure('Incomplete GPU scene layer');
    gl.clearColor(0, 0, 0, 0);
    gl.clearStencil(0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
  }
  dispose(): void {
    const gl = this.device.gl;
    gl.deleteTexture(this.texture);
    gl.deleteTexture(this.spare);
    gl.deleteFramebuffer(this.framebuffer);
    gl.deleteFramebuffer(this.spareFramebuffer);
    gl.deleteRenderbuffer(this.stencil);
    this.texture = this.spare = null;
    this.framebuffer = this.spareFramebuffer = null;
    this.stencil = null;
  }
}

export class GpuDevice {
  readonly limit: number;
  readonly targets = new Map<HTMLCanvasElement, GpuTarget>();
  readonly main: GpuTarget;
  readonly white: WebGLTexture;
  readonly shader: WebGLProgram;
  private readonly buffer: WebGLBuffer;
  private readonly array: WebGLVertexArrayObject;
  private vertices = new Float32Array(49152);
  private count = 0;
  private current: GpuTarget | null = null;
  private currentImage: WebGLTexture | null = null;
  private currentPaint: GpuPaint | null = null;
  private currentGradient: GpuGradient | null = null;
  private readonly uniforms = new Map<string, WebGLUniformLocation | null>();
  private readonly images = new Map<string, Tile>();
  private readonly ids = new WeakMap<object, number>();
  private nextId = 1;
  private imageBytes = 0;
  private clipOwner: GpuTarget | null = null;
  private clipPaths: readonly GpuPath[] | null = null;
  private disposed = false;
  constructor(
    readonly gl: WebGL2RenderingContext,
    canvas: HTMLCanvasElement,
  ) {
    this.limit = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE) as number, 16384);
    this.shader = program(gl, vertexSource, fragmentSource);
    this.buffer = resource(gl.createBuffer());
    this.array = resource(gl.createVertexArray());
    gl.bindVertexArray(this.array);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.vertices.byteLength, gl.DYNAMIC_DRAW);
    for (const [index, size, offset] of [
      [0, 2, 0],
      [1, 2, 2],
      [2, 4, 4],
    ] as const) {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, size, gl.FLOAT, false, stride * 4, offset * 4);
    }
    this.white = this.texture(1, 1, new Uint8Array([255, 255, 255, 255]));
    this.main = new GpuTarget(this, canvas, true);
    this.targets.set(canvas, this.main);
  }
  private uniform(name: string): WebGLUniformLocation | null {
    if (!this.uniforms.has(name))
      this.uniforms.set(name, this.gl.getUniformLocation(this.shader, name));
    return this.uniforms.get(name) ?? null;
  }
  texture(width: number, height: number, data: Uint8Array | null = null): WebGLTexture {
    const gl = this.gl,
      image = resource(gl.createTexture());
    gl.bindTexture(gl.TEXTURE_2D, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    return image;
  }
  createTarget(width: number, height: number): GpuTarget {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const target = new GpuTarget(this, canvas);
    this.targets.set(canvas, target);
    return target;
  }
  begin(): void {
    this.current = null;
    this.currentPaint = null;
    this.clipOwner = null;
    this.clipPaths = null;
  }
  bind(target: GpuTarget): void {
    this.flush();
    target.allocate();
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    gl.viewport(0, 0, target.pixelWidth, target.pixelHeight);
    gl.useProgram(this.shader);
    gl.bindVertexArray(this.array);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.uniform4f(
      this.uniform('view'),
      target.view.x,
      target.view.y,
      target.pixelWidth / target.scale,
      target.pixelHeight / target.scale,
    );
    gl.uniform1i(this.uniform('image'), 0);
    this.current = target;
  }
  flush(): void {
    if (!this.count) return;
    if (this.gl.isContextLost()) {
      this.count = 0;
      throw new GpuFailure('WebGL scene context lost');
    }
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.currentImage);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.vertices.subarray(0, this.count));
    gl.drawArrays(gl.TRIANGLES, 0, this.count / stride);
    this.count = 0;
  }
  private clips(target: GpuTarget, paths: readonly GpuPath[]): void {
    if (this.clipOwner === target && this.clipPaths === paths) return;
    this.flush();
    const gl = this.gl;
    if (!paths.length) gl.disable(gl.STENCIL_TEST);
    else {
      gl.stencilMask(255);
      gl.clearStencil(128);
      gl.clear(gl.STENCIL_BUFFER_BIT);
      gl.disable(gl.BLEND);
      gl.colorMask(false, false, false, false);
      gl.enable(gl.STENCIL_TEST);
      this.currentImage = this.white;
      for (const path of paths) {
        const bits = path.rule === 'evenodd' ? 1 : 127;
        gl.stencilMask(bits);
        gl.stencilFunc(gl.EQUAL, 128, 128);
        if (path.rule === 'evenodd') gl.stencilOp(gl.KEEP, gl.KEEP, gl.INVERT);
        else {
          gl.stencilOpSeparate(gl.FRONT, gl.KEEP, gl.KEEP, gl.INCR_WRAP);
          gl.stencilOpSeparate(gl.BACK, gl.KEEP, gl.KEEP, gl.DECR_WRAP);
        }
        for (const contour of path.contours) {
          const first = contour[0];
          if (!first) continue;
          for (let at = 1; at + 1 < contour.length; at++) {
            const second = contour[at],
              third = contour[at + 1];
            if (second && third) {
              this.vertex(first.x, first.y, 0, 0, [1, 1, 1, 1]);
              this.vertex(second.x, second.y, 0, 0, [1, 1, 1, 1]);
              this.vertex(third.x, third.y, 0, 0, [1, 1, 1, 1]);
            }
          }
        }
        this.flush();
        gl.stencilMask(128);
        gl.clearStencil(0);
        gl.clear(gl.STENCIL_BUFFER_BIT);
        gl.stencilFunc(gl.NOTEQUAL, 128, bits);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
        this.quad(
          [1, 0, 0, 1, 0, 0],
          target.view.x,
          target.view.y,
          target.pixelWidth / target.scale,
          target.pixelHeight / target.scale,
          [0, 0, 1, 1],
          [1, 1, 1, 1],
        );
        this.flush();
        gl.stencilMask(127);
        gl.clearStencil(0);
        gl.clear(gl.STENCIL_BUFFER_BIT);
      }
      gl.colorMask(true, true, true, true);
      gl.stencilMask(0);
      gl.stencilFunc(gl.EQUAL, 128, 128);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
    }
    this.clipOwner = target;
    this.clipPaths = paths;
    this.currentPaint = null;
  }
  private prepare(
    target: GpuTarget,
    image: WebGLTexture,
    paint: GpuPaint,
    gradient: GpuGradient | null,
  ): void {
    if (this.current !== target) {
      this.bind(target);
      this.clipOwner = null;
    }
    this.clips(target, paint.clips);
    const old = this.currentPaint;
    if (
      this.currentImage === image &&
      old?.blend === paint.blend &&
      old.smooth === paint.smooth &&
      old.filter === paint.filter &&
      this.currentGradient === gradient
    )
      return;
    this.flush();
    const gl = this.gl;
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    switch (paint.blend) {
      case 'source-over':
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        break;
      case 'lighter':
        gl.blendFunc(gl.ONE, gl.ONE);
        break;
      case 'screen':
        gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_COLOR, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        break;
      case 'destination-out':
        gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
        break;
      case 'destination-over':
        gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE);
        break;
      case 'copy':
        gl.blendFunc(gl.ONE, gl.ZERO);
        break;
      default:
        throw new GpuFailure('Unsupported scene blend operation');
    }
    let brightness = 1,
      saturation = 1;
    if (paint.filter !== 'none') {
      const rest = paint.filter.replace(
        /(brightness|saturate)\(([\d.]+)(%)?\)/g,
        (_match: string, kind: string, value: string, percent: string | undefined) => {
          const amount = Number(value) / (percent ? 100 : 1);
          if (kind === 'brightness') brightness *= amount;
          else saturation *= amount;
          return '';
        },
      );
      if (rest.trim()) throw new GpuFailure('Unsupported scene image filter');
    }
    gl.uniform2f(this.uniform('effect'), brightness, saturation);
    gl.uniform1i(this.uniform('gradientKind'), gradient ? (gradient.kind === 'linear' ? 1 : 2) : 0);
    if (gradient) this.gradient(gradient);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, paint.smooth ? gl.LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, paint.smooth ? gl.LINEAR : gl.NEAREST);
    this.currentImage = image;
    this.currentPaint = { ...paint };
    this.currentGradient = gradient;
  }
  private gradient(gradient: GpuGradient): void {
    const gl = this.gl,
      points = gradient.points;
    const [a, b, c, d, e, f] = gradient.matrix;
    const determinant = a * d - b * c;
    const inverse =
      Math.abs(determinant) < 1e-14
        ? [1, 0, 0, 1, 0, 0]
        : [
          d / determinant,
          -b / determinant,
          -c / determinant,
          a / determinant,
          (c * f - d * e) / determinant,
          (b * e - a * f) / determinant,
        ];
    gl.uniformMatrix3fv(this.uniform('gradientMatrix'), false, [
      inverse[0] ?? 1,
      inverse[1] ?? 0,
      0,
      inverse[2] ?? 0,
      inverse[3] ?? 1,
      0,
      inverse[4] ?? 0,
      inverse[5] ?? 0,
      1,
    ]);
    gl.uniform3f(
      this.uniform('gradientStart'),
      points[0] ?? 0,
      points[1] ?? 0,
      gradient.kind === 'radial' ? (points[2] ?? 0) : 0,
    );
    const at = gradient.kind === 'radial' ? 3 : 2;
    gl.uniform3f(
      this.uniform('gradientEnd'),
      points[at] ?? 0,
      points[at + 1] ?? 0,
      gradient.kind === 'radial' ? (points[5] ?? 0) : 0,
    );
    if (gradient.stops.length > 32) throw new GpuFailure('Too many scene gradient stops');
    const stops = new Float32Array(32),
      colors = new Float32Array(128);
    gradient.stops.forEach((stop, index) => {
      stops[index] = stop.at;
      const [r, g, b, alpha] = stop.color;
      colors.set([r * alpha, g * alpha, b * alpha, alpha], index * 4);
    });
    gl.uniform1i(this.uniform('stopCount'), gradient.stops.length);
    gl.uniform1fv(this.uniform('stops'), stops);
    gl.uniform4fv(this.uniform('stopColors'), colors);
  }
  private vertex(x: number, y: number, u: number, v: number, tint: readonly number[]): void {
    if (this.count + stride > this.vertices.length) this.flush();
    this.vertices[this.count++] = x;
    this.vertices[this.count++] = y;
    this.vertices[this.count++] = u;
    this.vertices[this.count++] = v;
    this.vertices[this.count++] = tint[0] ?? 1;
    this.vertices[this.count++] = tint[1] ?? 1;
    this.vertices[this.count++] = tint[2] ?? 1;
    this.vertices[this.count++] = tint[3] ?? 1;
  }
  private corner(
    matrix: Matrix,
    x: number,
    y: number,
    u: number,
    v: number,
    tint: readonly number[],
  ): void {
    this.vertex(
      matrix[0] * x + matrix[2] * y + matrix[4],
      matrix[1] * x + matrix[3] * y + matrix[5],
      u,
      v,
      tint,
    );
  }
  private quad(
    matrix: Matrix,
    x: number,
    y: number,
    width: number,
    height: number,
    uv: readonly [number, number, number, number],
    tint: readonly number[],
  ): void {
    const [u, v, right, bottom] = uv;
    this.corner(matrix, x, y, u, v, tint);
    this.corner(matrix, x + width, y, right, v, tint);
    this.corner(matrix, x, y + height, u, bottom, tint);
    this.corner(matrix, x, y + height, u, bottom, tint);
    this.corner(matrix, x + width, y, right, v, tint);
    this.corner(matrix, x + width, y + height, right, bottom, tint);
  }
  rect(
    target: GpuTarget,
    matrix: Matrix,
    bounds: Rectangle,
    style: string | CanvasGradient | CanvasPattern,
    paint: GpuPaint,
  ): void {
    const gradient = style instanceof GpuGradient ? style : null;
    if (typeof style !== 'string' && !gradient) throw new GpuFailure('Unsupported scene pattern');
    const tint = gradient
      ? [paint.alpha, paint.alpha, paint.alpha, paint.alpha]
      : color(typeof style === 'string' ? style : '#000000');
    const [r, g, b, alpha] = tint;
    const rgba = gradient
      ? tint
      : [
        r * alpha * paint.alpha,
        g * alpha * paint.alpha,
        b * alpha * paint.alpha,
        alpha * paint.alpha,
      ];
    this.prepare(target, this.white, paint, gradient);
    this.quad(matrix, bounds.x, bounds.y, bounds.width, bounds.height, [0, 0, 1, 1], rgba);
  }
  fill(
    target: GpuTarget,
    path: GpuPath,
    style: string | CanvasGradient | CanvasPattern,
    paint: GpuPaint,
  ): void {
    const bounds = pathBounds(path);
    if (!bounds) return;
    this.rect(target, [1, 0, 0, 1, 0, 0], bounds, style, {
      ...paint,
      clips: [...paint.clips, path],
    });
  }
  private tiles(source: CanvasImageSource, sx: number, sy: number, sw: number, sh: number): Tile[] {
    const width =
      'naturalWidth' in source
        ? source.naturalWidth
        : 'videoWidth' in source
          ? source.videoWidth
          : 'width' in source
            ? Number(source.width)
            : 0;
    const height =
      'naturalHeight' in source
        ? source.naturalHeight
        : 'videoHeight' in source
          ? source.videoHeight
          : 'height' in source
            ? Number(source.height)
            : 0;
    if (!width || !height) return [];
    let id = this.ids.get(source);
    if (!id) {
      id = this.nextId++;
      this.ids.set(source, id);
    }
    const result: Tile[] = [];
    for (
      let y = Math.max(0, Math.floor(sy / tileSize));
      y < Math.min(Math.ceil(height / tileSize), Math.ceil((sy + sh) / tileSize));
      y++
    ) {
      for (
        let x = Math.max(0, Math.floor(sx / tileSize));
        x < Math.min(Math.ceil(width / tileSize), Math.ceil((sx + sw) / tileSize));
        x++
      ) {
        const key = `${id}:${x}:${y}`;
        let tile = this.images.get(key);
        if (tile) {
          this.images.delete(key);
          this.images.set(key, tile);
          result.push(tile);
          continue;
        }
        const left = x * tileSize,
          top = y * tileSize,
          w = Math.min(tileSize, width - left),
          h = Math.min(tileSize, height - top);
        const bytes = w * h * 4;
        while (this.imageBytes + bytes > imageBudget && this.images.size) {
          const oldest = this.images.entries().next().value;
          if (!oldest) break;
          this.flush();
          this.gl.deleteTexture(oldest[1].image);
          this.imageBytes -= oldest[1].bytes;
          this.images.delete(oldest[0]);
        }
        let upload: TexImageSource;
        if (
          left === 0 &&
          top === 0 &&
          w === width &&
          h === height &&
          !(source instanceof SVGImageElement)
        )
          upload = source;
        else {
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const context = resource(canvas.getContext('2d'));
          context.drawImage(source, left, top, w, h, 0, 0, w, h);
          upload = canvas;
        }
        this.flush();
        const gl = this.gl,
          image = this.texture(w, h);
        gl.bindTexture(gl.TEXTURE_2D, image);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, upload);
        tile = { source, x: left, y: top, width: w, height: h, image, bytes };
        this.images.set(key, tile);
        this.imageBytes += bytes;
        result.push(tile);
        this.currentPaint = null;
      }
    }
    return result;
  }
  image(
    target: GpuTarget,
    source: CanvasImageSource,
    sourceRect: Rectangle,
    destination: Rectangle,
    matrix: Matrix,
    paint: GpuPaint,
  ): void {
    const layer = source instanceof HTMLCanvasElement ? this.targets.get(source) : undefined;
    const entries = layer
      ? (() => {
        layer.allocate();
        return [
          {
            ...layer.view,
            image: resource(layer.texture),
            flipped: true,
            scale: layer.scale,
            pixelWidth: layer.pixelWidth,
            pixelHeight: layer.pixelHeight,
          },
        ];
      })()
      : this.tiles(source, sourceRect.x, sourceRect.y, sourceRect.width, sourceRect.height).map(
        (tile) => ({
          ...tile,
          flipped: false,
          scale: 1,
          pixelWidth: tile.width,
          pixelHeight: tile.height,
        }),
      );
    for (const image of entries) {
      const left = Math.max(sourceRect.x, image.x),
        top = Math.max(sourceRect.y, image.y);
      const right = Math.min(sourceRect.x + sourceRect.width, image.x + image.width),
        bottom = Math.min(sourceRect.y + sourceRect.height, image.y + image.height);
      if (right <= left || bottom <= top) continue;
      const u = ((left - image.x) * image.scale) / image.pixelWidth,
        u2 = ((right - image.x) * image.scale) / image.pixelWidth;
      let v = ((top - image.y) * image.scale) / image.pixelHeight,
        v2 = ((bottom - image.y) * image.scale) / image.pixelHeight;
      if (image.flipped) {
        v = 1 - v;
        v2 = 1 - v2;
      }
      this.prepare(target, image.image, paint, null);
      this.quad(
        matrix,
        destination.x + ((left - sourceRect.x) / sourceRect.width) * destination.width,
        destination.y + ((top - sourceRect.y) / sourceRect.height) * destination.height,
        ((right - left) / sourceRect.width) * destination.width,
        ((bottom - top) / sourceRect.height) * destination.height,
        [u, v, u2, v2],
        [paint.alpha, paint.alpha, paint.alpha, paint.alpha],
      );
    }
  }
  invalidate(source: CanvasImageSource): void {
    this.flush();
    for (const [key, tile] of this.images)
      if (tile.source === source) {
        this.gl.deleteTexture(tile.image);
        this.images.delete(key);
        this.imageBytes -= tile.bytes;
      }
    this.currentPaint = null;
  }
  resetBindings(): void {
    this.flush();
    this.current = null;
    this.currentPaint = null;
    this.currentImage = null;
    this.clipOwner = null;
    this.clipPaths = null;
  }
  end(): void {
    this.flush();
    if (this.gl.isContextLost() || this.gl.getError() !== this.gl.NO_ERROR)
      throw new GpuFailure('WebGL frame failed');
  }
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const tile of this.images.values()) this.gl.deleteTexture(tile.image);
    this.images.clear();
    for (const target of this.targets.values()) target.dispose();
    this.targets.clear();
    this.gl.deleteTexture(this.white);
    this.gl.deleteBuffer(this.buffer);
    this.gl.deleteVertexArray(this.array);
    this.gl.deleteProgram(this.shader);
  }
}
