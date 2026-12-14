import type {
  Rectangle,
} from '../sim/ship.ts';
import type {
  lightingDefinition,
} from './fixtures.ts';
import {
  type GpuDevice,
  GpuFailure,
  type GpuTarget,
  program,
  resource,
} from './gpuDevice.ts';
import {
  bakeLightFields,
} from './light.ts';

type Definition = ReturnType<typeof lightingDefinition>;
type Field = { region: Rectangle; textures: WebGLTexture[]; pixels: number };
const vertex = `#version 300 es
uniform vec4 region;uniform vec4 view;out vec2 world;
void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);world=region.xy+p*region.zw;gl_Position=vec4((world-view.xy)/view.zw*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}`;
const fragment = `#version 300 es
precision highp float;precision highp sampler2D;
uniform sampler2D scene;uniform sampler2D steady;uniform sampler2D pulses;uniform sampler2D driftSine;uniform sampler2D driftCosine;uniform sampler2D torch;
uniform vec4 view;uniform vec2 fieldOrigin;uniform vec4 torchRegion;uniform vec3 variation;uniform float ambient;
in vec2 world;out vec4 outputColor;
void main(){
 ivec2 at=ivec2(floor(world))-ivec2(fieldOrigin);
 vec3 light=texelFetch(steady,at,0).rgb+texelFetch(pulses,at,0).rgb*variation.x+texelFetch(driftSine,clamp(at,ivec2(0),textureSize(driftSine,0)-1),0).rgb*variation.y+texelFetch(driftCosine,clamp(at,ivec2(0),textureSize(driftCosine,0)-1),0).rgb*variation.z;
 vec2 local=floor(world)-torchRegion.xy;
 if(all(greaterThanEqual(local,vec2(0.)))&&all(lessThan(local,torchRegion.zw)))light+=texelFetch(torch,ivec2(local),0).rgb;
 vec2 uv=(world-view.xy)/view.zw;vec4 pixel=texture(scene,vec2(uv.x,1.-uv.y));
 vec3 straight=pixel.a>0.?pixel.rgb/pixel.a:vec3(0.);
 vec3 lit=clamp(straight*(ambient*vec3(.91,1.03,1.36)+light*vec3(.67,.72,.8))+light*vec3(11.,9.,10.)/255.,0.,1.);
 outputColor=vec4(lit*pixel.a,pixel.a);
}`;

/** Cached light fields are uploaded once; scene pixels stay in GPU framebuffers. */
export class GpuLighting {
  private readonly shader: WebGLProgram;
  private readonly array: WebGLVertexArrayObject;
  private readonly uniforms = new Map<string, WebGLUniformLocation | null>();
  private readonly fields = new Map<string, Field>();
  private pixels = 0;
  private readonly zero: WebGLTexture;
  private torch: WebGLTexture;
  private torchKey = '';
  private torchRegion: Rectangle = { x: 0, y: 0, width: 0, height: 0 };
  constructor(
    private readonly device: GpuDevice,
    private readonly definition: Definition,
  ) {
    const gl = device.gl;
    this.shader = program(gl, vertex, fragment);
    this.array = resource(gl.createVertexArray());
    this.zero = this.upload(new Float32Array(3), 1, 1);
    this.torch = this.zero;
  }
  private uniform(name: string): WebGLUniformLocation | null {
    if (!this.uniforms.has(name))
      this.uniforms.set(name, this.device.gl.getUniformLocation(this.shader, name));
    return this.uniforms.get(name) ?? null;
  }
  private upload(data: Float32Array, width: number, height: number): WebGLTexture {
    const gl = this.device.gl,
      texture = resource(gl.createTexture());
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB32F, width, height, 0, gl.RGB, gl.FLOAT, data);
    return texture;
  }
  private field(region: Rectangle): Field {
    const { width, height, sources, blockers } = this.definition;
    const x = Math.floor(region.x / 256) * 256,
      y = Math.floor(region.y / 64) * 64;
    const bounds =
      region.x + region.width <= x + 256 && region.y + region.height <= y + 64
        ? { x, y, width: Math.min(256, width - x), height: Math.min(64, height - y) }
        : region;
    const key = `${bounds.x},${bounds.y},${bounds.width},${bounds.height}`;
    const old = this.fields.get(key);
    if (old) return old;
    const relevant = sources.filter(
      (source) =>
        source.x + source.radius >= bounds.x &&
        source.y + source.radius >= bounds.y &&
        source.x - source.radius < bounds.x + bounds.width &&
        source.y - source.radius < bounds.y + bounds.height,
    );
    const baked = bakeLightFields(
      bounds.width,
      bounds.height,
      relevant.map((source) => ({ ...source, x: source.x - bounds.x, y: source.y - bounds.y })),
      blockers.map((box) => ({ ...box, x: box.x - bounds.x, y: box.y - bounds.y })),
    );
    const textures = [baked.steady, baked.pulses, baked.driftSine, baked.driftCosine].map(
      (field) => (field.length ? this.upload(field, bounds.width, bounds.height) : this.zero),
    );
    const pixels = bounds.width * bounds.height;
    while (this.pixels + pixels > 1_048_576 && this.fields.size) {
      const oldest = this.fields.entries().next().value;
      if (!oldest) break;
      for (const texture of oldest[1].textures)
        if (texture !== this.zero) this.device.gl.deleteTexture(texture);
      this.pixels -= oldest[1].pixels;
      this.fields.delete(oldest[0]);
    }
    const field = { region: bounds, textures, pixels };
    this.fields.set(key, field);
    this.pixels += pixels;
    return field;
  }
  private updateTorch(torch?: { x: number; y: number }): void {
    const key = torch ? `${torch.x},${torch.y}` : '';
    if (key === this.torchKey) return;
    if (this.torch !== this.zero) this.device.gl.deleteTexture(this.torch);
    this.torch = this.zero;
    this.torchKey = key;
    this.torchRegion = { x: 0, y: 0, width: 0, height: 0 };
    if (!torch) return;
    const x = Math.floor(torch.x - 42),
      y = Math.floor(torch.y - 42);
    this.torchRegion = { x, y, width: 85, height: 85 };
    const field = bakeLightFields(
      85,
      85,
      [{ x: torch.x - x, y: torch.y - y, radius: 42, rgb: [1.04, 0.91, 0.69] }],
      this.definition.blockers.map((box) => ({ ...box, x: box.x - x, y: box.y - y })),
    );
    this.torch = this.upload(field.steady, 85, 85);
  }
  apply(
    target: GpuTarget,
    regions: readonly Rectangle[],
    time: number,
    ambient: number,
    torch?: { x: number; y: number },
    reduced = false,
  ): void {
    this.device.resetBindings();
    target.allocate();
    const gl = this.device.gl;
    if (!target.texture || !target.framebuffer)
      throw new GpuFailure('Missing lighting framebuffer');
    if (!target.spare) {
      target.spare = this.device.texture(target.pixelWidth, target.pixelHeight);
      target.spareFramebuffer = resource(gl.createFramebuffer());
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.spareFramebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.spare, 0);
    }
    gl.disable(gl.BLEND);
    gl.disable(gl.STENCIL_TEST);
    gl.disable(gl.SCISSOR_TEST);
    gl.colorMask(true, true, true, true);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, target.framebuffer);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, target.spareFramebuffer);
    gl.blitFramebuffer(
      0,
      0,
      target.pixelWidth,
      target.pixelHeight,
      0,
      0,
      target.pixelWidth,
      target.pixelHeight,
      gl.COLOR_BUFFER_BIT,
      gl.NEAREST,
    );
    this.updateTorch(torch);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.spareFramebuffer);
    gl.viewport(0, 0, target.pixelWidth, target.pixelHeight);
    gl.useProgram(this.shader);
    gl.bindVertexArray(this.array);
    gl.uniform4f(
      this.uniform('view'),
      target.view.x,
      target.view.y,
      target.pixelWidth / target.scale,
      target.pixelHeight / target.scale,
    );
    gl.uniform1f(this.uniform('ambient'), ambient);
    gl.uniform3f(
      this.uniform('variation'),
      reduced ? 1 : 1 + 0.04 * Math.sin(time * 2.5),
      reduced ? 0 : Math.sin(time * 0.85),
      reduced ? 0 : Math.cos(time * 0.85),
    );
    const local = this.torchRegion;
    gl.uniform4f(this.uniform('torchRegion'), local.x, local.y, local.width, local.height);
    const names = ['scene', 'steady', 'pulses', 'driftSine', 'driftCosine', 'torch'];
    for (const region of regions) {
      const field = this.field(region);
      // Field uploads bind textures; bind all sampler units after the cache lookup.
      const textures = [target.texture, ...field.textures, this.torch];
      textures.forEach((texture, index) => {
        gl.activeTexture(gl.TEXTURE0 + index);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i(this.uniform(names[index] ?? ''), index);
      });
      gl.uniform2f(this.uniform('fieldOrigin'), field.region.x, field.region.y);
      gl.uniform4f(this.uniform('region'), region.x, region.y, region.width, region.height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    const oldTexture = target.texture,
      oldFramebuffer = target.framebuffer;
    target.texture = target.spare;
    target.framebuffer = target.spareFramebuffer;
    target.spare = oldTexture;
    target.spareFramebuffer = oldFramebuffer;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    gl.framebufferRenderbuffer(
      gl.FRAMEBUFFER,
      gl.STENCIL_ATTACHMENT,
      gl.RENDERBUFFER,
      target.stencil,
    );
    gl.activeTexture(gl.TEXTURE0);
    this.device.resetBindings();
  }
  dispose(): void {
    const gl = this.device.gl;
    for (const field of this.fields.values())
      for (const texture of field.textures) if (texture !== this.zero) gl.deleteTexture(texture);
    if (this.torch !== this.zero) gl.deleteTexture(this.torch);
    gl.deleteTexture(this.zero);
    gl.deleteProgram(this.shader);
    gl.deleteVertexArray(this.array);
    this.fields.clear();
  }
}
