import {
  Voice,
} from './acoustics.ts';
import type {
  Loop,
  Sample,
} from './flightSound.ts';

export const machines = {
  ['amb_cabin_24s']: [48, 97, 265, 0.0022, 0.016],
  ['engine_idle_loop_8s']: [55, 110, 430, 0.023, 0.086],
  ['furnace_work_loop_8s']: [71, 143, 810, 0.006, 0.058],
  ['robot_roll_loop_4s']: [128, 194, 610, 0.004, 0.037],
} satisfies Record<Loop, [number, number, number, number, number]>;

// Crossfade the preroll into the last half-second. The next sample at
// the loop boundary is a continuation of the very same noise sequence.
export function renderLoop(id: Loop, out: Float32Array, rate: number, channel: number) {
  const [root, upper, cutoff, harmonic, air] = machines[id];
  const n = out.length,
    fade = Math.min(Math.round(rate * 0.5), n);
  const raw = new Float32Array(n + fade);
  const v = new Voice(raw, rate, channel, root * 239);
  v.air(0, 35, cutoff, air, 80);
  v.air(0, cutoff * 0.6, cutoff * 2.5, air * 0.14, 80);
  const tau = 2 * Math.PI;
  for (let i = 0; i < raw.length; i++) {
    const t = (tau * i) / rate;
    const motion = 1 + 0.12 * Math.sin(0.5 * t) + 0.08 * Math.sin(1.25 * t + channel);
    const roll =
      id === 'robot_roll_loop_4s' ? 0.74 + 0.18 * Math.cos(7.5 * t) + 0.08 * Math.sin(16 * t) : 1;
    const rotor =
      Math.sin(root * t + 0.5 * Math.sin(t / 4)) +
      0.38 * Math.sin(upper * t + 0.47 * Math.sin(t * 0.75) + channel * 0.18);
    raw[i] = ((raw[i] ?? 0) + harmonic * rotor) * motion * roll;
  }
  for (let i = 0; i < n; i++) {
    const k = i + fade - n;
    const mix = k < 0 ? 0 : 0.5 - 0.5 * Math.cos((Math.PI * k) / fade);
    out[i] = (raw[i + fade] ?? 0) * (1 - mix) + (raw[k] ?? 0) * mix;
  }
}

export const lengths = {
  ['step_metal_a']: 0.29,
  ['step_metal_b']: 0.29,
  ['step_metal_c']: 0.31,
  ['step_metal_d']: 0.32,
  ['engine_start']: 1.25,
  ['engine_accelerate']: 0.83,
  ['radar_ping']: 1.15,
  ['radar_interesting_signal']: 1.65,
  ['door_slide_open']: 0.74,
  ['door_slide_close']: 0.71,
  ['airlock_outer_open']: 1.08,
  ['robot_dock']: 0.52,
  ['solar_panel_deploy']: 1.08,
  ['eva_weld_contact']: 0.53,
  ['furnace_ignite']: 0.82,
} satisfies Record<Sample, number>;

export function renderShip(id: Sample, v: Voice) {
  if (id.startsWith('step_')) {
    const heel = id.charCodeAt(id.length - 1) - 97;
    v.tap(0, 95 + heel * 7, 0.019, 0.032);
    v.air(0.008, 90, 650, 0.074, 0.04);
    v.air(0.057 + heel * 0.005, 290, 1040, 0.036, 0.029);
  } else if (id === 'engine_start' || id === 'engine_accelerate') {
    const start = id === 'engine_start';
    if (start) v.tap(0, 121, 0.034, 0.048);
    v.air(0.025, 46, 510, 0.25, 0.25, 0.12);
    v.mode(0.032, 55, 0.049, 0.31, 0.15);
    v.mode(0.04, start ? 82.41 : 110, 0.026, 0.21, 0.11);
    v.air(0.09, 300, 1130, 0.032, 0.21, 0.13);
  } else if (id === 'radar_ping' || id === 'radar_interesting_signal') {
    v.felt(0, 293.66, 0.031, 0.215);
    v.mode(0.114, 440, 0.016, 0.24, 0.061);
    if (id !== 'radar_ping') v.felt(0.49, 349.23, 0.03, 0.28);
  } else if (id === 'furnace_ignite' || id === 'eva_weld_contact') {
    const weld = id === 'eva_weld_contact';
    v.air(0, 65, weld ? 1360 : 490, 0.16, weld ? 0.089 : 0.186, 0.024);
    if (weld) for (const t of [0.04, 0.076, 0.135, 0.23]) v.air(t, 620, 2330, 0.067, 0.009, 0.002);
    else v.mode(0, 69, 0.038, 0.185, 0.061);
  } else {
    const close = id === 'door_slide_close' || id === 'robot_dock';
    const stop = lengths[id] - 0.25;
    v.tap(0, close ? 201 : 125, 0.024, 0.044);
    v.air(0.024, 135, 811, 0.135, stop * 0.54, stop * 0.25);
    v.mode(0.052, close ? 119 : 162, 0.012, stop * 0.56, stop * 0.39);
    if (id === 'solar_panel_deploy') {
      for (const t of [0.12, 0.34, 0.57]) v.tap(t, 228, 0.014, 0.032);
    }
    v.tap(stop, close ? 82 : 155, 0.037, 0.055);
    v.tap(stop + 0.051, 256, 0.012, 0.033);
  }
  v.finish(id.startsWith('radar') ? 0.17 : 0.067);
}
