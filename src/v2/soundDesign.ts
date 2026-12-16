import type {
  FeedbackKind,
} from '../sim/gameFeedback.ts';

// One cached stereo voice per cue, including its transients and tail.
const chords: Partial<Record<FeedbackKind, number[]>> = {
  family: [329.63, 493.88, 440, 659.25],
  robot: [392, 523.25, 783.99, 1046.5],
  branch: [293.66, 440, 587.33, 880],
  level: [196, 294, 392, 494, 587, 784],
  salvage: [146.83, 220, 330, 440, 659.25],
  harvest: [392, 587, 784],
  research: [246.94, 369.99, 493.88, 739.99],
  upgrade: [164.81, 246.94, 329.63, 493.88],
  room: [130.81, 196, 261.63, 392],
  expedition: [220, 329.63, 493.88, 659.25],
  analysis: [261.63, 392, 523.25],
  capture: [659, 988],
  craft: [330, 494],
  discovery: [220, 329.63, 440],
};
export function soundLength(kind: FeedbackKind) {
  if (kind === 'level' || kind === 'salvage') return 2.35;
  return kind === 'capture' || kind === 'hit'
    ? 0.23
    : kind === 'shatter'
      ? 0.57
      : kind === 'launch'
        ? 0.68
        : 1.38;
}
export function renderCue(kind: FeedbackKind, out: Float32Array, rate: number, channel: number) {
  let seed = 5234 + channel * 131;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
  const impact = kind === 'shatter' || kind === 'hit',
    small = kind === 'hit' || kind === 'capture',
    launch = kind === 'launch';
  const notes = chords[kind] ?? [196, 293.66, 392];
  const tau = 2 * Math.PI;
  let rumble = 0,
    low = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    const noise = random();
    low += 0.19 * (noise - low);
    rumble += 0.05 * (low - rumble);
    const edge = Math.min(1, 900 * t, (out.length - i) / (0.045 * rate));
    let v: number;
    if (impact || launch) {
      const swept = launch
        ? 76 * t + 150 * t * t
        : (small ? 85 : 48) * t + 2.4 * (1 - Math.exp(-52 * t));
      const snap = (noise - low) * 0.041 * Math.exp(-105 * t);
      const body = 0.074 * Math.sin(tau * swept) * Math.exp(-(small ? 27 : 9) * t);
      v = snap + body + (0.1 * low + 0.23 * rumble) * Math.exp(-(small ? 34 : launch ? 4 : 9) * t);
      if (!small && !launch) {
        for (let j = 0; j < 5; j++) {
          const q = t - 0.043 * j - 0.004 * channel;
          if (q > 0)
            v +=
              0.038 *
              Math.sin(tau * (283 + j * j * 43) * q) *
              Math.exp(-35 * q) *
              Math.min(1, q * 400);
        }
      }
    } else {
      // A muted strike on the hull underneath staggered bell partials.
      v = small
        ? 0
        : 0.04 * Math.sin(tau * 98 * t) * Math.exp(-8 * t) + low * 0.038 * Math.exp(-28 * t);
      for (const [j, hz] of notes.entries()) {
        const q = t - j * (small ? 0.044 : kind === 'harvest' ? 0.071 : 0.104) - channel * 0.002;
        if (q <= 0) continue;
        const a = tau * q * hz;
        const bell =
          Math.sin(a) +
          0.32 * Math.sin(2.005 * a) * Math.exp(-6 * q) +
          0.16 * Math.sin(3.98 * a) * Math.exp(-14 * q);
        v +=
          bell *
          (small ? 0.026 : 0.038) *
          Math.min(1, q * 170) *
          Math.exp(-(small ? 23 : 4.9) * q) *
          ((j + channel) % 2 ? 0.8 : 1);
      }
    }
    if (kind === 'level' || kind === 'salvage') {
      const root = kind === 'level' ? 98 : 73.415;
      // A stereo swell supports the last note, with two quiet echoes off the cabin.
      const bloom = Math.min(1, t * 2.7) * Math.exp(-1.7 * Math.max(0, t - 0.51));
      const a = tau * root * t;
      v +=
        bloom *
        (0.046 * Math.sin(a) +
          0.022 * Math.sin(1.5 * a) +
          0.019 * Math.sin((2.003 - channel * 0.006) * a));
      for (let j = 0; j < 2; j++) {
        const q = t - 0.56 - j * 0.19 - 0.037 * channel;
        if (q > 0)
          v +=
            0.032 *
            Math.sin(tau * root * (j ? 8 : 6) * q) *
            Math.min(1, 32 * q) *
            Math.exp(-3.8 * q);
      }
      if (kind === 'salvage') {
        const q = t - 0.39;
        if (q > 0)
          v +=
            0.11 *
            (low + Math.sin(2 * Math.PI * 65 * q)) *
            Math.min(1, 160 * q) *
            Math.exp(-18 * q);
      }
    }
    if (kind === 'capture') v += 0.037 * Math.sin(tau * (185 * t + 13 * t * t)) * Math.exp(-35 * t);
    out[i] = Math.tanh(v * edge);
  }
}
