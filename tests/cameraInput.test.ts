import {
  expect,
  test,
  vi,
} from 'vitest';

import {
  ShipCamera,
} from '../src/render/camera.ts';
import {
  connectCamera,
} from '../src/render/cameraInput.ts';

class FakeCanvas extends EventTarget {
  readonly width = 800;
  readonly height = 600;
  readonly classes = new Set<string>();
  readonly captured = new Set<number>();
  readonly classList = {
    add: (value: string) => this.classes.add(value),
    remove: (value: string) => this.classes.delete(value),
  };

  getBoundingClientRect() {
    return { width: 400, height: 300, left: 0, top: 0 };
  }

  setPointerCapture(id: number): void {
    this.captured.add(id);
  }

  hasPointerCapture(id: number): boolean {
    return this.captured.has(id);
  }

  releasePointerCapture(id: number): void {
    this.captured.delete(id);
  }

  pointer(
    type: string,
    x: number,
    y: number,
    pointerType = 'touch',
    button = 0,
    pointerId = 1,
  ): void {
    this.dispatchEvent(
      Object.assign(new Event(type, { cancelable: true }), {
        pointerId,
        pointerType,
        isPrimary: pointerId === 1,
        button,
        clientX: x,
        clientY: y,
      }),
    );
  }

  click(): void {
    this.dispatchEvent(Object.assign(new Event('click', { cancelable: true }), { detail: 1 }));
  }
}

function setup() {
  const canvas = new FakeCanvas();
  const camera = new ShipCamera({ width: 1000, height: 600 }, canvas);
  camera.zoomBy(1);
  camera.zoomBy(1);
  const changed = vi.fn();
  const disconnect = connectCamera(canvas as unknown as HTMLCanvasElement, camera, changed);
  const selected = vi.fn();
  canvas.addEventListener('click', selected);
  return { canvas, camera, changed, disconnect, selected };
}

test('touch tap still selects an object without panning', () => {
  const { canvas, camera, changed, disconnect, selected } = setup();
  const before = camera.display;
  canvas.pointer('pointerdown', 150, 150);
  canvas.pointer('pointermove', 153, 154);
  canvas.pointer('pointerup', 153, 154);
  canvas.click();
  expect(camera.display).toEqual(before);
  expect(changed).not.toHaveBeenCalled();
  expect(selected).toHaveBeenCalledTimes(1);
  expect(canvas.captured.size).toBe(0);
  disconnect();
});

test('touch drag scales client coordinates and suppresses only the drag click', () => {
  const { canvas, camera, changed, disconnect, selected } = setup();
  const before = camera.display.left;
  canvas.pointer('pointerdown', 150, 150);
  canvas.pointer('pointermove', 180, 150);
  expect(camera.display.left).toBe(before + 60);
  expect(canvas.classes.has('panning')).toBe(true);
  canvas.pointer('pointerup', 180, 150);
  canvas.click();
  expect(selected).not.toHaveBeenCalled();
  expect(changed).toHaveBeenCalledTimes(1);
  expect(canvas.classes.size).toBe(0);
  canvas.pointer('pointerdown', 180, 150);
  canvas.pointer('pointerup', 180, 150);
  canvas.click();
  expect(selected).toHaveBeenCalledTimes(1);
  disconnect();
});

test('desktop right drag, cancellation and disconnect release pointer capture', () => {
  const { canvas, camera, changed, disconnect } = setup();
  const before = camera.display.left;
  canvas.pointer('pointerdown', 150, 150, 'mouse', 2);
  canvas.pointer('pointermove', 170, 150, 'mouse', 2);
  expect(camera.display.left).toBe(before + 40);
  canvas.pointer('pointercancel', 170, 150, 'mouse', 2);
  expect(canvas.captured.size).toBe(0);
  canvas.pointer('pointerdown', 150, 150);
  disconnect();
  expect(canvas.captured.size).toBe(0);
  expect(canvas.classes.size).toBe(0);
  canvas.pointer('pointermove', 190, 150);
  expect(changed).toHaveBeenCalledTimes(1);
});

test('two fingers zoom using discrete levels and never select an object', () => {
  const { canvas, camera, disconnect, selected } = setup();
  const before = camera.zoom;
  canvas.pointer('pointerdown', 150, 150);
  canvas.pointer('pointerdown', 250, 150, 'touch', 0, 2);
  canvas.pointer('pointermove', 290, 150, 'touch', 0, 2);
  expect(camera.zoom).toBeGreaterThan(before);
  canvas.pointer('pointermove', 250, 150, 'touch', 0, 2);
  expect(camera.zoom).toBe(before);
  canvas.pointer('pointerup', 250, 150, 'touch', 0, 2);
  const display = camera.display;
  canvas.pointer('pointermove', 180, 150);
  expect(camera.display).toEqual(display);
  canvas.pointer('pointerup', 180, 150);
  canvas.click();
  canvas.click();
  expect(selected).not.toHaveBeenCalled();
  expect(canvas.captured.size).toBe(0);
  canvas.pointer('pointerdown', 150, 150);
  canvas.pointer('pointerup', 150, 150);
  canvas.click();
  expect(selected).toHaveBeenCalledTimes(1);
  disconnect();
});

test('pinch midpoint movement pans without changing scale below zoom threshold', () => {
  const { canvas, camera, disconnect } = setup();
  const before = camera.display;
  canvas.pointer('pointerdown', 150, 150);
  canvas.pointer('pointerdown', 250, 150, 'touch', 0, 2);
  canvas.pointer('pointermove', 160, 150);
  canvas.pointer('pointermove', 260, 150, 'touch', 0, 2);
  expect(camera.zoom).toBe(2);
  expect(camera.display.left).toBe(before.left + 20);
  disconnect();
  expect(canvas.captured.size).toBe(0);
  expect(canvas.classes.size).toBe(0);
});

test('third contact cancels pinch until all fingers lift', () => {
  const { canvas, camera, disconnect, selected } = setup();
  canvas.pointer('pointerdown', 150, 150);
  canvas.pointer('pointerdown', 250, 150, 'touch', 0, 2);
  canvas.pointer('pointerdown', 200, 170, 'touch', 0, 3);
  const before = camera.display;
  canvas.pointer('pointercancel', 200, 170, 'touch', 0, 3);
  canvas.pointer('pointermove', 300, 150, 'touch', 0, 2);
  expect(camera.display).toEqual(before);
  canvas.pointer('pointerup', 300, 150, 'touch', 0, 2);
  canvas.pointer('pointerup', 150, 150);
  canvas.click();
  expect(selected).not.toHaveBeenCalled();
  expect(canvas.captured.size).toBe(0);
  expect(canvas.classes.size).toBe(0);
  disconnect();
});
