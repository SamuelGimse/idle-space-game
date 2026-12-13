import type {
  BiomeBand,
  BiomeId,
} from '../sim/spaceBiomes.ts';

type ReceiverInput = { context: AudioContext; input: GainNode };
type ReceiverCue = { source: AudioBufferSourceNode; out: GainNode; volume: number };

const sampleRate = 12000;
const receiverMix = {
  theEmpty: { scatter: 0.24, flutter: 0.44, detune: 1.15 },
  ironFields: { scatter: 0.54, flutter: 1.1, detune: 1.52 },
  frozenExpanse: { scatter: 0.3, flutter: 0.52, detune: 2.13 },
  violetNebula: { scatter: 0.61, flutter: 2.03, detune: 1.78 },
  theGraveyard: { scatter: 0.71, flutter: 0.27, detune: 2.34 },
  emeraldClouds: { scatter: 0.39, flutter: 1.36, detune: 1.32 },
  crimsonAbyss: { scatter: 0.66, flutter: 1.83, detune: 2.66 },
  ancientTerritory: { scatter: 0.49, flutter: 0.95, detune: 1.11 },
  livingSpace: { scatter: 0.46, flutter: 2.23, detune: 1.43 },
  theSilence: { scatter: 0, flutter: 0, detune: 1 },
  fracturedReality: { scatter: 0.75, flutter: 2.8, detune: 1.93 },
  goldenExpanse: { scatter: 0.32, flutter: 0.85, detune: 1.51 },
} as const satisfies Record<BiomeId, { scatter: number; flutter: number; detune: number }>;

function receiverSignal(context: AudioContext, biome: BiomeBand): AudioBuffer {
  const { frequency, warmth } = biome.ambience;
  let scatter = 0;
  let flutter = 0;
  let detune = 0;
  for (const { profile, weight } of biome.layers) {
    const design = receiverMix[profile.id];
    scatter += design.scatter * weight;
    flutter += design.flutter * weight;
    detune += design.detune * weight;
  }
  const duration = 4 + warmth * 2;
  const length = Math.floor(sampleRate * duration);
  const buffer = context.createBuffer(1, length, sampleRate);
  const samples = buffer.getChannelData(0);
  const angle = (frequency * Math.PI * 2) / sampleRate;
  let seed = 73129 + Math.floor(frequency * 31);
  let low = 0;
  let previous = 0;
  for (let index = 0; index < length; index++) {
    const time = index / sampleRate;
    const pulse = 1 - Math.abs(2 * (time / duration) - 1);
    const envelope = pulse ** 2 * (0.76 + 0.24 * Math.sin(time * (1.2 + flutter * 2.4)));
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    low += (seed / 2147483648 - 1 - low) * (0.045 + 0.12 * (1 - warmth));
    previous += (low - previous) * 0.023;
    const carrier = Math.sin(index * angle + 0.6 * Math.sin(time * (1.1 + flutter)));
    const sideband = Math.sin(index * angle * detune + time * 0.11);
    samples[index] = envelope * ((low - previous) * scatter + carrier * 0.24 + sideband * 0.14);
  }
  return buffer;
}

/** Sparse, quiet cockpit receiver audio on the ship's existing mixer. */
export class DeepSpaceAudio {
  private cue: ReceiverCue | null = null;
  private previousTime = -Infinity;
  private nextSignal = -Infinity;

  reset(): void {
    const cue = this.cue;
    this.cue = null;
    if (cue) {
      cue.source.onended = null;
      cue.source.stop();
      cue.source.disconnect();
      cue.out.disconnect();
    }
    this.previousTime = -Infinity;
    this.nextSignal = -Infinity;
  }

  update(mixer: ReceiverInput | null, biome: BiomeBand | undefined, seconds: number): void {
    if (!mixer || !biome || biome.ambience.volume <= 0 || !Number.isFinite(seconds)) {
      this.reset();
      return;
    }
    if (seconds < this.previousTime) this.reset();
    this.previousTime = seconds;
    if (!Number.isFinite(this.nextSignal)) this.nextSignal = seconds + 8;

    const context = mixer.context;
    const volume = Math.min(0.0046, biome.ambience.volume * 0.0067);
    if (this.cue) {
      if (Math.abs(this.cue.volume - volume) >= 0.00003) {
        this.cue.out.gain.setTargetAtTime(volume, context.currentTime, 0.25);
        this.cue.volume = volume;
      }
      return;
    }
    if (seconds < this.nextSignal || context.state !== 'running') return;

    const source = context.createBufferSource();
    const out = context.createGain();
    out.gain.value = volume;
    source.buffer = receiverSignal(context, biome);
    source.connect(out);
    out.connect(mixer.input);
    const cue = { source, out, volume };
    source.onended = () => {
      if (this.cue === cue) this.cue = null;
      source.disconnect();
      out.disconnect();
    };
    this.cue = cue;
    source.start();
    this.nextSignal = seconds + 32 + (1 - Math.min(1, biome.ambience.volume)) * 68;
  }
}
