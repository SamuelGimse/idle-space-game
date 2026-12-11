import {
  screenPoint,
  type ShipCamera,
} from './camera.ts';

type Point = { x: number; y: number };
type CameraDrag = Point & {
  id: number;
  touch: boolean;
  moved: boolean;
};
type Pinch = { center: Point; distance: number };

const touchThreshold = 8;
const pinchRatio = 1.25;
const minimumDistance = 16;

/** One finger pans; two fingers use the existing discrete pixel zoom levels. */
export function connectCamera(canvas: HTMLCanvasElement, camera: ShipCamera, changed: () => void) {
  const abort = new AbortController();
  const { signal } = abort;
  const touches = new Map<number, Point>();
  let drag: CameraDrag | undefined;
  let pinch: Pinch | undefined;
  let suppressTouchClick = false;
  let lastWheel = 0;

  function wheel(event: WheelEvent): void {
    event.preventDefault();
    if (event.deltaY === 0 || event.timeStamp - lastWheel < 65) return;
    lastWheel = event.timeStamp;
    const bounds = canvas.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) return;
    const point = screenPoint({ x: event.clientX, y: event.clientY }, bounds, canvas);
    camera.zoomBy(-Math.sign(event.deltaY), point);
    changed();
  }

  function release(id: number): void {
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  }

  function measurePinch(): Pinch | undefined {
    const [first, second] = touches.values();
    if (touches.size !== 2 || !first || !second) return undefined;
    return {
      center: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
      distance: Math.max(minimumDistance, Math.hypot(first.x - second.x, first.y - second.y)),
    };
  }

  function down(event: PointerEvent): void {
    const touch = event.pointerType === 'touch';
    const point = { x: event.clientX, y: event.clientY };
    if (touch) {
      if (drag && !drag.touch) return;
      if (touches.size === 0 && !event.isPrimary) return;
      if (touches.has(event.pointerId)) return;
      touches.set(event.pointerId, point);
      canvas.setPointerCapture(event.pointerId);
      if (touches.size === 1) {
        suppressTouchClick = false;
        drag = { ...point, id: event.pointerId, touch, moved: false };
      } else {
        const startPinch = touches.size === 2 && drag?.touch;
        drag = undefined;
        pinch = startPinch ? measurePinch() : undefined;
        suppressTouchClick = true;
        canvas.classList.add('panning');
      }
      return;
    }
    if (drag || touches.size) return;
    suppressTouchClick = false;
    if (event.button !== 1 && event.button !== 2) return;
    event.preventDefault();
    drag = { ...point, id: event.pointerId, touch, moved: true };
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('panning');
  }

  function movePinch(): void {
    const next = measurePinch();
    if (!pinch || !next) return;
    const bounds = canvas.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) return;
    const previousCenter = screenPoint(pinch.center, bounds, canvas);
    const center = screenPoint(next.center, bounds, canvas);
    camera.pan(center.x - previousCenter.x, center.y - previousCenter.y);
    const ratio = next.distance / pinch.distance;
    if (ratio >= pinchRatio || ratio <= 1 / pinchRatio) {
      camera.zoomBy(ratio > 1 ? 1 : -1, center);
      pinch.distance = next.distance;
    }
    pinch.center = next.center;
    changed();
  }

  function move(event: PointerEvent): void {
    if (touches.has(event.pointerId)) {
      touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pinch) {
        movePinch();
        return;
      }
    }
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < touchThreshold) return;
    const bounds = canvas.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) return;
    if (!drag.moved) {
      drag.moved = true;
      suppressTouchClick = true;
      canvas.classList.add('panning');
    }
    camera.pan((dx * canvas.width) / bounds.width, (dy * canvas.height) / bounds.height);
    drag.x = event.clientX;
    drag.y = event.clientY;
    changed();
  }

  function up(event: PointerEvent): void {
    if (touches.delete(event.pointerId)) {
      if (event.type !== 'pointerup') suppressTouchClick = true;
      drag = undefined;
      pinch = undefined;
      if (!touches.size) canvas.classList.remove('panning');
      release(event.pointerId);
      return;
    }
    if (!drag || event.pointerId !== drag.id) return;
    drag = undefined;
    canvas.classList.remove('panning');
    release(event.pointerId);
  }

  function click(event: MouseEvent): void {
    if (!suppressTouchClick || event.detail === 0) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  canvas.addEventListener('wheel', wheel, { signal, passive: false });
  canvas.addEventListener('pointerdown', down, { signal });
  canvas.addEventListener('pointermove', move, { signal });
  canvas.addEventListener('pointerup', up, { signal });
  canvas.addEventListener('pointercancel', up, { signal });
  canvas.addEventListener('lostpointercapture', up, { signal });
  canvas.addEventListener('click', click, { signal, capture: true });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault(), { signal });
  canvas.addEventListener('auxclick', (event) => event.preventDefault(), { signal });
  return () => {
    abort.abort();
    if (drag) release(drag.id);
    for (const id of touches.keys()) release(id);
    touches.clear();
    drag = undefined;
    pinch = undefined;
    canvas.classList.remove('panning');
    suppressTouchClick = false;
  };
}
