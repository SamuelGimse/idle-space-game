// Offline synthesis at buffer creation. The two channels share their low modes
// and differ in the air, tool texture and the reflections off the cabin walls.
const tau = 2 * Math.PI;
export const bankRate = 24000;
export class Voice {
  private seed: number;
  readonly side: number;
  readonly out: Float32Array;
  readonly rate: number;
  constructor(out: Float32Array, rate: number, channel: number, seed: number) {
    this.out = out;
    this.rate = rate;
    this.side = channel === 0 ? -1 : 1;
    this.seed = seed + channel * 173;
    out.fill(0);
  }
  // Exponentially decaying resonator. A brief pitch relaxation on impact
  // models the initial flex, leaving the rest of the note at a fixed pitch.
  mode(at: number, hz: number, gain: number, decay: number, attack = 0.003, flex = 0) {
    const { out, rate } = this;
    const start = Math.round(at * rate);
    const end = Math.min(out.length, start + Math.ceil(7 * decay * rate));
    const ramp = 1 / (rate * attack);
    const fall = Math.exp(-1 / (rate * decay)),
      settle = Math.exp(-1 / (rate * 0.014));
    const step = (tau * hz) / rate;
    let angle = 0,
      bend = flex;
    for (let i = start; i < end; i++) {
      const u = Math.min(1, (i - start) * ramp);
      out[i] = (out[i] ?? 0) + Math.sin(angle) * gain * u * u * (3 - 2 * u);
      angle += step * (1 + bend);
      bend *= settle;
      gain *= fall;
    }
  }
  // Two low passes and a DC blocker for a soft-edged band of mechanical noise.
  air(at: number, low: number, high: number, gain: number, decay: number, attack = 0.005) {
    const { out, rate } = this;
    const start = Math.round(at * rate);
    const end = Math.min(out.length, start + Math.ceil(6 * decay * rate));
    const a = 1 - Math.exp((-tau * high) / rate),
      b = 1 - Math.exp((-tau * low) / rate);
    const fall = Math.exp(-1 / (decay * rate));
    let first = 0,
      second = 0,
      base = 0;
    for (let i = start; i < end; i++) {
      this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
      first += a * (this.seed / 2147483648 - 1 - first);
      second += a * (first - second);
      base += b * (second - base);
      out[i] = (out[i] ?? 0) + (second - base) * gain * Math.min(1, (i - start) / (attack * rate));
      gain *= fall;
    }
  }
  // A struck object has a low fundamental, a second, non-harmonic mode,
  // and a much shorter, granular contact sound.
  tap(at: number, hz: number, gain: number, decay: number) {
    this.mode(at, hz, gain, decay, 0.002, 0.14);
    this.mode(at + 0.001, hz * 1.69, gain * 0.44, decay * 0.68);
    this.mode(at + 0.003, hz * 3.13, gain * 0.22, decay * 0.42);
    this.air(at, 220, 2250, gain * 1.85, 0.014, 0.0016);
  }
  felt(at: number, hz: number, gain: number, decay: number) {
    this.mode(at, hz, gain, decay, 0.018);
    this.mode(at + 0.004, hz * (1 + this.side * 0.0027), gain * 0.37, decay * 1.12, 0.047);
    this.mode(at, hz * 2.003, gain * 0.24, decay * 0.52, 0.011);
    this.mode(at, hz * 3.017, gain * 0.083, decay * 0.31, 0.008);
    this.air(at, 150, 1250, gain * 0.82, 0.038);
  }
  finish(wet: number) {
    const { out, rate, side } = this;
    // Short, staggered paths through a damped room. Keep the dry attack centred.
    if (wet) {
      for (const ms of [37 + side * 4, 63 - side * 6, 101 + side * 8]) {
        const delay = Math.floor((rate * ms) / 1000);
        let reflection = 0;
        for (let i = delay; i < out.length; i++) {
          reflection += 0.36 * ((out[i - delay] ?? 0) - reflection);
          out[i] = (out[i] ?? 0) + reflection * wet;
        }
      }
    }
    for (let i = 0; i < out.length; i++) {
      const end = Math.min(1, (out.length - 1 - i) / (0.052 * rate));
      out[i] = Math.tanh(out[i] ?? 0) * end * end * (3 - 2 * end);
    }
  }
}
