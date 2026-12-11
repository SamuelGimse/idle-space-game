import {
  screenPoint,
  type ShipCamera,
} from './camera.ts';

/** Middle- or right-button drag pans; left click remains available for orders. */
export function connectCamera(canvas: HTMLCanvasElement, camera: ShipCamera, changed: () => void) {
  const abort = new AbortController();
  const { signal } = abort;
  let drag: { id: number; x: number; y: number } | undefined;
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
  function down(event: PointerEvent): void {
    if (event.button !== 1 && event.button !== 2) return;
    event.preventDefault();
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('panning');
  }
  function move(event: PointerEvent): void {
    if (!drag || event.pointerId !== drag.id) return;
    const bounds = canvas.getBoundingClientRect();
    camera.pan(
      ((event.clientX - drag.x) * canvas.width) / bounds.width,
      ((event.clientY - drag.y) * canvas.height) / bounds.height,
    );
    drag = { id: drag.id, x: event.clientX, y: event.clientY };
    changed();
  }
  function up(event: PointerEvent): void {
    if (!drag || event.pointerId !== drag.id) return;
    drag = undefined;
    canvas.classList.remove('panning');
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  }
  canvas.addEventListener('wheel', wheel, { signal, passive: false });
  canvas.addEventListener('pointerdown', down, { signal });
  canvas.addEventListener('pointermove', move, { signal });
  canvas.addEventListener('pointerup', up, { signal });
  canvas.addEventListener('pointercancel', up, { signal });
  canvas.addEventListener('lostpointercapture', up, { signal });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault(), { signal });
  canvas.addEventListener('auxclick', (event) => event.preventDefault(), { signal });
  return () => {
    abort.abort();
    canvas.classList.remove('panning');
    if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
    drag = undefined;
  };
}
