import {
  bankRate,
} from './acoustics.ts';
import {
  renderCue,
  soundBank,
  soundLength,
} from './soundDesign.ts';

// Generate on a separate thread so the first rare reward doesn't stall steering.
for (const id of soundBank) {
  const frames = Math.ceil(soundLength(id) * bankRate);
  const left = new Float32Array(frames),
    right = new Float32Array(frames);
  renderCue(id, left, bankRate, 0);
  renderCue(id, right, bankRate, 1);
  globalThis.postMessage({ id, left, right }, { transfer: [left.buffer, right.buffer] });
}
globalThis.postMessage(null);
