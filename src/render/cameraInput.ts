import {
  screenPoint,
  type ShipCamera,
} from './camera.ts';

type CameraDrag = {
  id: number;
  x: number;
  y: number;
  touch: boolean;
  moved: boolean;
};

const touchThreshold = 8;

/** Drag with one finger or middle/right mouse button; taps and left clicks select. */
export function connectCamera(canvas: HTMLCanvasElement, camera: ShipCamera, changed: () => void) {
  const abort = new AbortController();
  const { signal } = abort;
  let drag: CameraDrag | undefined;
  let suppressTouchClick = false;
  let lastWheel = 0;

  function wheel(event: WheelEvent): void {
    event.preventDefault();
    if (event.deltaY === 0 || event.timeStamp - lastWheel < 65) return;
    lastWheel = event.timeStamp;
    const point = screenPoint(
      { x: event.clientX, y: event.clientY },
      canvas.getBoundingClientRect(),
      canvas,
    );
    camera.zoomBy(-Math.sign(event.deltaY), point);
    changed();
  }

  function finish(): void {
    const active = drag;
    if (!active) return;
    drag = undefined;
    canvas.classList.remove('panning');
    if (canvas.hasPointerCapture(active.id)) canvas.releasePointerCapture(active.id);
  }

  function down(event: PointerEvent): void {
    const touch = event.pointerType === 'touch';
    if (touch && !event.isPrimary) {
      if (drag?.touch) {
        suppressTouchClick = true;
        finish();
      }
      return;
    }
    if (drag) return;
    suppressTouchClick = false;
    if (!touch && event.button !== 1 && event.button !== 2) return;
    if (!touch) event.preventDefault();
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      touch,
      moved: !touch,
    };
    canvas.setPointerCapture(event.pointerId);
    if (!touch) canvas.classList.add('panning');
  }

  function move(event: PointerEvent): void {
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
    if (!drag || event.pointerId !== drag.id) return;
    if (drag.touch && event.type !== 'pointerup') suppressTouchClick = true;
    finish();
  }

  function click(event: MouseEvent): void {
    if (!suppressTouchClick || event.detail === 0) return;
    suppressTouchClick = false;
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
    finish();
    suppressTouchClick = false;
  };
}
