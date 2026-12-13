import type {
  Rectangle,
} from '../sim/ship.ts';
import {
  GpuCanvas,
} from './gpuCanvas.ts';
import {
  GpuDevice,
  GpuFailure,
} from './gpuDevice.ts';
import {
  layer,
  type Surface,
  surface,
} from './pixels.ts';

type Route = { gpu: GpuCanvas; native: CanvasRenderingContext2D | null; readFrequently: boolean };

/** One WebGL context owns the scene and its intermediate framebuffers. */
export class SceneRenderer {
  private device: GpuDevice | null = null;
  private readonly routes: Route[] = [];
  private overlay: HTMLCanvasElement | null = null;
  readonly screen: Surface;
  private lost = false;
  private fallbackPending = false;
  private readonly onLost = (event: Event) => {
    event.preventDefault();
    this.lost = true;
  };
  constructor(
    readonly canvas: HTMLCanvasElement,
    search = window.location.search,
  ) {
    const backend = new URLSearchParams(search).get('renderer');
    if (backend === 'auto' || backend === 'webgl2') {
      try {
        const gl = canvas.getContext('webgl2', {
          alpha: false,
          antialias: false,
          stencil: true,
          premultipliedAlpha: true,
        });
        if (gl) this.device = new GpuDevice(gl, canvas);
      } catch (error) {
        console.warn('WebGL initialization failed; using Canvas.', error);
      }
    }
    if (this.device) {
      canvas.addEventListener('webglcontextlost', this.onLost);
      this.screen = this.route(new GpuCanvas(this.device, this.device.main));
      canvas.dataset.renderer = 'webgl2';
    } else {
      // A context may have been created before shader/resource allocation failed.
      let context: CanvasRenderingContext2D | null = null;
      try {
        context = canvas.getContext('2d');
      } catch {
        /* Context types cannot be mixed. */
      }
      this.screen = context ?? surface(this.fallbackCanvas());
      canvas.dataset.renderer = 'canvas2d';
    }
  }
  get gpu(): GpuDevice | null {
    return this.device;
  }
  private fallbackCanvas(): HTMLCanvasElement {
    if (this.overlay) return this.overlay;
    const canvas = document.createElement('canvas');
    for (const attribute of this.canvas.attributes) {
      if (attribute.name.startsWith('data-v-'))
        canvas.setAttribute(attribute.name, attribute.value);
    }
    canvas.className = 'gpu-fallback';
    canvas.width = this.canvas.width;
    canvas.height = this.canvas.height;
    canvas.setAttribute('aria-hidden', 'true');
    this.canvas.after(canvas);
    this.overlay = canvas;
    return canvas;
  }
  private route(gpu: GpuCanvas, readFrequently = false): Surface {
    const route: Route = { gpu, native: null, readFrequently };
    const methods = new Map<PropertyKey, unknown>();
    const proxy = new Proxy(gpu, {
      get: (_target, property) => {
        if (property === 'canvas') return gpu.canvas;
        const target = route.native ?? gpu;
        const value: unknown = Reflect.get(target, property, target);
        if (typeof value !== 'function') return value;
        let bound = methods.get(property);
        if (!bound) {
          bound = (...args: unknown[]) => {
            const current = route.native ?? gpu;
            const method: unknown = Reflect.get(current, property, current);
            if (typeof method !== 'function') throw new TypeError('Missing painting operation');
            return Reflect.apply(method, current, args);
          };
          methods.set(property, bound);
        }
        return bound;
      },
      set: (_target, property, value: unknown) => {
        const target = route.native ?? gpu;
        return Reflect.set(target, property, value, target);
      },
    });
    this.routes.push(route);
    return proxy;
  }
  layer(width: number, height: number, readFrequently = false): Surface {
    if (this.device)
      return this.route(
        new GpuCanvas(this.device, this.device.createTarget(width, height)),
        readFrequently,
      );
    if (!readFrequently) return layer(width, height);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Canvas fallback unavailable');
    context.imageSmoothingEnabled = false;
    return context;
  }
  viewport(context: Surface, bounds: Rectangle, scale = 1): void {
    if (!this.device) return;
    const target = this.device.targets.get(context.canvas);
    if (target) target.setView(bounds, scale);
  }
  invalidate(source: CanvasImageSource): void {
    this.device?.invalidate(source);
  }
  begin(): boolean {
    if (this.lost && this.device) this.fallback();
    if (
      this.overlay &&
      (this.overlay.width !== this.canvas.width || this.overlay.height !== this.canvas.height)
    ) {
      this.overlay.width = this.canvas.width;
      this.overlay.height = this.canvas.height;
    }
    this.device?.begin();
    const changed = this.fallbackPending;
    this.fallbackPending = false;
    return changed;
  }
  end(): void {
    this.device?.end();
  }
  recover(error: unknown): boolean {
    if (!this.device || !(error instanceof GpuFailure)) return false;
    console.warn('WebGL scene switched to Canvas.', error.message);
    this.fallback();
    return true;
  }
  private fallback(): void {
    const device = this.device;
    if (!device) return;
    // Discard incomplete GPU work, then repaint every dynamic layer on the next frame.
    this.device = null;
    for (const route of this.routes) {
      const canvas = route.gpu.target.screen ? this.fallbackCanvas() : route.gpu.canvas;
      route.native = canvas.getContext('2d', { willReadFrequently: route.readFrequently });
      if (!route.native) throw new Error('Canvas fallback unavailable');
      route.native.imageSmoothingEnabled = false;
    }
    device.dispose();
    this.canvas.dataset.renderer = 'canvas2d';
    this.fallbackPending = true;
  }
  dispose(): void {
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.device?.dispose();
    this.overlay?.remove();
    this.routes.length = 0;
  }
}
