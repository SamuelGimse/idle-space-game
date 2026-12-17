import type {
  FeedbackKind,
} from '../sim/gameFeedback.ts';
import {
  Voice,
} from './acoustics.ts';
import {
  type Loop,
  type Sample,
} from './flightSound.ts';
import {
  isMiner,
  type Miner,
} from './miners.ts';
import {
  lengths,
  machines,
  renderLoop,
  renderShip,
} from './shipSound.ts';

// Frequencies are object resonances, with separate envelopes for the contact,
// the tool's actuator and the little chips that bounce off after the strike.
const tools: Record<Miner, [number, number, number, number]> = {
  pellet: [106, 212, 0.045, 1],
  bounce: [149, 370, 0.055, 2],
  bomb: [53, 108, 0.138, 5],
  seeker: [68, 143, 0.088, 2],
  drone: [124, 201, 0.05, 3],
  dart: [88, 254, 0.074, 2],
  saw: [96, 177, 0.061, 5],
  vortex: [61, 92, 0.102, 2],
  auxiliary: [117, 225, 0.075, 2],
  beam: [132, 198, 0.052, 0],
  lance: [108, 323, 0.06, 1],
  splitter: [79, 238, 0.065, 3],
  arc: [157, 296, 0.043, 4],
  ferrous: [90, 180, 0.063, 1],
  induction: [110, 165, 0.077, 0],
  sonic: [58, 116, 0.108, 0],
  prism: [165, 247, 0.048, 2],
  flare: [98, 147, 0.088, 3],
  rift: [73, 218, 0.12, 1],
};
const motifs: Partial<Record<FeedbackKind, number[]>> = {
  family: [220, 329.63, 293.66],
  robot: [246.94, 369.99],
  branch: [164.81, 246.94, 329.63],
  research: [146.83, 220, 329.63, 440],
  upgrade: [110, 164.81, 220],
  room: [130.81, 196, 329.63],
  expedition: [146.83, 293.66, 369.99],
  analysis: [196, 293.66, 392],
  level: [146.83, 220, 293.66, 369.99, 493.88],
  salvage: [110, 164.81, 246.94, 329.63],
};
export type SoundId = FeedbackKind | Miner | Sample | Loop;
export const soundBank: SoundId[] = [
  'hit',
  'capture',
  'shatter',
  'launch',
  'harvest',
  'discovery',
  'craft',
  ...(Object.keys(machines) as Loop[]),
  ...(Object.keys(motifs) as FeedbackKind[]),
  ...(Object.keys(lengths) as Sample[]),
  ...(Object.keys(tools) as Miner[]),
];
export function soundLength(id: SoundId) {
  if (Object.hasOwn(machines, id)) return 4;
  if (Object.hasOwn(lengths, id)) return lengths[id as Sample];
  if (isMiner(id)) return 0.24 + tools[id][2] * 3.8;
  switch (id) {
    case 'level':
    case 'salvage':
      return 2.85;
    case 'hit':
      return 0.32;
    case 'capture':
      return 0.31;
    case 'shatter':
      return 0.83;
    case 'launch':
      return 0.79;
    case 'discovery':
    case 'craft':
      return 0.36;
    case 'harvest':
      return 0.81;
    default:
      return 1.49;
  }
}
function contact(id: Miner | 'hit' | 'shatter', v: Voice) {
  const [root, rim, decay, chips] =
    id === 'hit' ? [91, 171, 0.052, 1] : id === 'shatter' ? [56, 124, 0.124, 8] : tools[id];
  const weight = decay > 0.08 ? 1.22 : 1;
  v.tap(0, root, 0.052 * weight, decay);
  v.air(0.003, 50, 520, 0.25, decay * 0.93);
  v.mode(0.009, rim, 0.022, decay * 1.28, 0.009);
  if (id === 'bounce') {
    v.mode(0.027, 554.37, 0.014, 0.081, 0.007);
    v.mode(0.096, 369.99, 0.013, 0.057);
  }
  if (id === 'shatter') {
    for (const [j, at] of [0.067, 0.094, 0.147, 0.23, 0.37].entries()) {
      v.air(at, 580, 2340, 0.077 / (1 + j * 0.21), 0.026);
      v.mode(at, 298 + j * 91, 0.016 / (1 + j * 0.16), 0.046);
    }
  }
  if (!chips) v.mode(0.028, rim * 1.5, 0.011, 0.082, 0.024);
  if (id === 'shatter' || id === 'bomb') {
    v.air(0.041, 170, 990, 0.125, 0.132, 0.017);
    v.tap(0.088, 82, 0.036, 0.081);
  }
  for (let j = 0; j < chips; j++) {
    const t = 0.019 + j * 0.022 + j * j * 0.004 + v.side * 0.002;
    const f = 210 + ((rim * 3 + j * 147) % 420);
    v.tap(t, f, 0.017 / (1 + 0.28 * j), 0.022);
    v.air(t, 270, 1610, 0.061 / (1 + 0.21 * j), 0.021);
  }
  v.finish(0.066);
}
function music(id: FeedbackKind, v: Voice) {
  const notes = motifs[id] ?? [164.81, 246.94];
  const large = id === 'level' || id === 'salvage';
  const gap = id === 'family' ? 0.216 : large ? 0.157 : 0.105;
  if (id === 'salvage' || id === 'room' || id === 'upgrade') {
    v.tap(0, 87, 0.057, 0.076);
    v.tap(0.084, 181, 0.029, 0.057);
  }
  for (const [i, hz] of notes.entries()) {
    const at = (id === 'salvage' ? 0.215 : 0.012) + gap * i;
    v.felt(at, hz, large ? 0.034 : 0.025, large ? 0.36 : 0.213);
    if (large) v.mode(at + 0.06, hz * (1 + v.side * 0.003), 0.016, 0.61, 0.255);
  }
  if (large) {
    const root = id === 'level' ? 73.416 : 55;
    v.air(0, 62, 630, 0.13, 0.48, 0.33);
    v.mode(0.14, root, 0.043, 0.61, 0.31);
    v.mode(0.22, root * 2, 0.022, 0.49, 0.33);
    v.felt(0.82, root * 4, 0.025, 0.46);
  }
  v.finish(large ? 0.225 : 0.145);
}
export function renderCue(id: SoundId, out: Float32Array, rate: number, channel: number) {
  if (Object.hasOwn(machines, id)) return renderLoop(id as Loop, out, rate, channel);
  const seed = Array.from(id).reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 41);
  const v = new Voice(out, rate, channel, seed);
  if (Object.hasOwn(lengths, id)) return renderShip(id as Sample, v);
  if (isMiner(id) || id === 'hit' || id === 'shatter') return contact(id, v);
  switch (id) {
    case 'capture':
      v.tap(0, 162, 0.022, 0.023);
      v.air(0, 300, 1750, 0.051, 0.018);
      v.felt(0.008, 329.63, 0.026, 0.078);
      v.mode(0.048, 493.88, 0.018, 0.063, 0.014);
      v.mode(0.054, 987.76, 0.004, 0.034);
      break;
    case 'harvest':
      v.tap(0, 132, 0.047, 0.051);
      v.felt(0.049, 293.66, 0.033, 0.119);
      v.felt(0.162, 440, 0.031, 0.134);
      v.tap(0.182, 219, 0.015, 0.024);
      break;
    case 'launch':
      v.tap(0, 89, 0.052, 0.052);
      v.air(0.039, 55, 650, 0.28, 0.156, 0.06);
      v.mode(0.04, 73.42, 0.046, 0.146, 0.089);
      break;
    case 'craft':
    case 'discovery':
      v.tap(0, 157, 0.029, 0.038);
      v.tap(0.057, id === 'craft' ? 208 : 315, 0.019, 0.056);
      break;
    default:
      return music(id as FeedbackKind, v);
  }
  v.finish(0.098);
}
