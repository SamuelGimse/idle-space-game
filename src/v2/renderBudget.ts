// Use the primary pointer so plugging a touch screen into a desktop doesn't
// change its graphics settings. Keep camera, input and hit tests in CSS pixels.
export function mobileDisplay() {
  return window.matchMedia('(pointer: coarse)').matches;
}

export function displayRatios(mobile: boolean, width: number, height: number, dpr: number) {
  const native = Math.min(2, dpr);
  if (!mobile) return { world: native, hud: native };
  const pixels = Math.max(1, width * height);
  return {
    world: Math.min(native, 1.25, Math.sqrt(1_200_000 / pixels)),
    hud: Math.min(native, 1.5, Math.sqrt(2_000_000 / pixels)),
  };
}

// Use a deadline, not a rounded frame counter. This also paces 90/120 Hz
// displays without slowing the simulation on frames that do get drawn.
export function frameClock() {
  let rate = -1,
    due = 0;
  return {
    reset() {
      rate = -1;
    },
    ready(now: number, fps: number) {
      if (rate !== fps) {
        rate = fps;
        due = now;
      }
      if (now + 0.5 < due) return false;
      if (!fps) due = Infinity;
      else if (Number.isFinite(fps)) {
        const interval = 1000 / fps;
        due += Math.max(1, Math.floor((now + 0.5 - due) / interval) + 1) * interval;
      }
      return true;
    },
  };
}
