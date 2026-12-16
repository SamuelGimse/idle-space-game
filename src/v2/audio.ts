import type {
  FeedbackKind,
} from '../sim/gameFeedback.ts';
import {
  type Loop,
  minimumInterval,
  rewardCue,
  type Sample,
  soundFrame,
  soundState,
} from './flightSound.ts';
import type {
  Game,
} from './game.ts';
import type {
  Miner,
} from './miners.ts';
import {
  renderCue,
  soundLength,
} from './soundDesign.ts';
import type {
  Body,
} from './space.ts';

const clips = import.meta.glob<string>(
  '../assets/audio/{amb_cabin_24s,engine_idle_loop_8s,furnace_work_loop_8s,robot_roll_loop_4s,radar_ping,radar_interesting_signal,engine_start,engine_accelerate,furnace_ignite,door_slide_open,door_slide_close,solar_panel_deploy,eva_weld_contact,airlock_outer_open,robot_dock,step_metal_a,step_metal_b,step_metal_c,step_metal_d}.ogg',
  { eager: true, query: '?inline', import: 'default' },
);
type Bus = 'cabin' | 'machine' | 'robot';
type Voice = { node: AudioBufferSourceNode; gain: GainNode };
type Mixer = { context: AudioContext; input: GainNode };

// Short, pitch-shaped contact transients from the ship's mining instruments.
// Each tool has a start frequency, end frequency and decay time.
const profiles: Record<Miner, [number, number, number]> = {
  pellet: [345, 87, 0.09],
  bounce: [430, 920, 0.12],
  bomb: [153, 36, 0.29],
  seeker: [290, 70, 0.2],
  drone: [560, 300, 0.14],
  dart: [248, 51, 0.24],
  saw: [370, 230, 0.16],
  vortex: [196, 68, 0.21],
  beam: [770, 280, 0.09],
  lance: [930, 180, 0.14],
  splitter: [215, 79, 0.16],
  arc: [650, 170, 0.12],
  ferrous: [295, 135, 0.15],
  induction: [315, 605, 0.13],
  sonic: [136, 53, 0.19],
  prism: [820, 440, 0.15],
  flare: [540, 142, 0.17],
  rift: [105, 450, 0.21],
};
function contact(ctx: AudioContext, id: Miner) {
  const [high, low, length] = profiles[id];
  const clip = ctx.createBuffer(1, Math.ceil(length * ctx.sampleRate), ctx.sampleRate);
  const data = clip.getChannelData(0);
  let phase = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / data.length;
    phase += (Math.PI * 2 * high * Math.pow(low / high, t)) / ctx.sampleRate;
    const body = Math.sin(phase) + 0.35 * Math.sin(phase * 2.07) + 0.2 * Math.sin(phase * 4.1);
    data[i] = body * 0.061 * Math.min(1, i / (0.004 * ctx.sampleRate)) * (1 - t) ** 3;
  }
  return clip;
}

export class FlightAudio {
  private mix: Mixer | null = null;
  private active = false;
  private chain = 0;
  private showing: { category: string } | undefined;
  private readonly sounds = new Map<string, AudioBuffer>();
  private readonly loops = new Map<Bus, Voice & { id: Loop }>();
  private readonly shots = new Set<Voice>();
  private readonly cooldowns = new Map<string, number>();
  private previous: ReturnType<typeof soundState> | null = null;
  private nextContact = 0;
  private volume = 0.8;
  private setup() {
    const context = new AudioContext();
    const input = context.createGain(),
      limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.knee.value = 14;
    limiter.ratio.value = 5;
    input.gain.value = this.volume * 2.8;
    input.connect(limiter);
    limiter.connect(context.destination);
    this.mix = { context, input };
    for (const [path, url] of Object.entries(clips)) {
      const id = path.slice(path.lastIndexOf('/') + 1, -4);
      void this.decode(context, id, url).catch(() => {}); // A missing codec must not stop the game or synthesized cues.
    }
    return this.mix;
  }
  private async decode(context: AudioContext, id: string, url: string) {
    const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0));
    const buffer = await context.decodeAudioData(bytes.buffer);
    if (this.mix?.context === context) this.sounds.set(id, buffer);
  }
  setVolume(value: number) {
    this.volume = value;
    if (this.mix)
      this.mix.input.gain.setTargetAtTime(value * 2.8, this.mix.context.currentTime, 0.015);
  }
  async enable() {
    const mix = this.mix ?? this.setup();
    this.active = true;
    await mix.context.resume();
    if (this.active && mix === this.mix && !document.hidden) {
      this.feedback('discovery');
    }
  }
  mute() {
    this.active = false;
    this.reset();
    void this.mix?.context.suspend().catch(() => {});
  }
  reset() {
    this.previous = null;
    for (const v of this.loops.values()) this.stop(v);
    this.loops.clear();
    for (const v of this.shots) this.stop(v);
    this.chain = 0;
    this.nextContact = 0;
    this.cooldowns.clear();
  }
  dispose() {
    this.active = false;
    this.reset();
    void this.mix?.context.close().catch(() => {});
    this.mix = null;
    this.sounds.clear();
  }
  private stop(v: Voice) {
    v.node.onended = null;
    v.node.stop();
    v.node.disconnect();
    v.gain.disconnect();
    this.shots.delete(v);
  }
  private start(
    { context, input }: Mixer,
    buffer: AudioBuffer,
    loop: boolean,
    gain: number,
    rate: number,
  ): Voice {
    const node = context.createBufferSource(),
      out = context.createGain();
    node.buffer = buffer;
    node.loop = loop;
    node.playbackRate.value = rate;
    out.gain.value = gain;
    node.connect(out);
    out.connect(input);
    const v = { node, gain: out };
    if (!loop) {
      this.shots.add(v);
      node.onended = () => {
        this.shots.delete(v);
        node.disconnect();
        out.disconnect();
      };
    }
    node.start();
    return v;
  }
  private loop(bus: Bus, id: Loop | null, volume = 1, rate = 1) {
    if (!this.mix) return;
    const time = this.mix.context.currentTime;
    const current = this.loops.get(bus);
    if (current && current.id !== id) {
      current.gain.gain.setTargetAtTime(0, time, 0.045);
      if (current.gain.gain.value > 0.005) return;
      this.stop(current);
      this.loops.delete(bus);
    }
    if (!id) return;
    const buffer = this.sounds.get(id);
    if (!buffer) return;
    const v = this.loops.get(bus) ?? { ...this.start(this.mix, buffer, true, 0, rate), id };
    this.loops.set(bus, v);
    v.gain.gain.setTargetAtTime(volume, time, bus === 'cabin' ? 0.65 : 0.07);
    v.node.playbackRate.setTargetAtTime(rate, time, 0.1);
  }

  private ready() {
    return this.active && this.mix?.context.state === 'running' && !document.hidden;
  }
  play(id: Sample) {
    if (!this.mix || !this.ready() || this.shots.size >= 3) return;
    const now = this.mix.context.currentTime;
    const step = id.startsWith('step_');
    const key = step ? 'step' : id.startsWith('door_') ? 'door' : id;
    const buffer = this.sounds.get(id);
    if (!buffer || now < (this.cooldowns.get(key) ?? 0)) return;
    if (id.startsWith('engine_')) {
      if (now < (this.cooldowns.get('drive') ?? 0)) return;
      this.cooldowns.set('drive', now + 2.5);
    }
    this.cooldowns.set(key, now + (minimumInterval.get(id) ?? 0));
    this.start(this.mix, buffer, false, 1, step ? 1 + Math.sin(now * 7) * 0.035 : 1);
  }
  private feedback(kind: FeedbackKind) {
    if (!this.mix) return;
    const major = !['hit', 'shatter', 'capture', 'craft'].includes(kind);
    if (major && this.shots.size >= 3) {
      const oldest = this.shots.values().next().value;
      if (oldest) this.stop(oldest);
    }
    if (this.shots.size >= 3) return;
    const { context } = this.mix;
    const key = 'cue-' + kind;
    let buffer = this.sounds.get(key);
    if (!buffer) {
      buffer = context.createBuffer(
        2,
        Math.ceil(soundLength(kind) * context.sampleRate),
        context.sampleRate,
      );
      for (let ch = 0; ch < 2; ch++)
        renderCue(kind, buffer.getChannelData(ch), context.sampleRate, ch);
      this.sounds.set(key, buffer);
    }
    const pitch =
      kind === 'capture'
        ? 2 ** (([0, 3, 7, 10, 12][this.chain++ % 5] ?? 0) / 12)
        : kind === 'hit'
          ? 1 + 0.07 * Math.sin(context.currentTime * 37)
          : 1;
    this.start(this.mix, buffer, false, 1, pitch);
  }
  update(
    g: Game,
    inside: boolean,
    visible: (b: Body) => boolean,
    card?: { category: string },
    earned = false,
  ) {
    if (!this.mix || !this.ready()) {
      if (this.previous) this.reset();
      return;
    }
    const now = soundState(g, inside),
      prev = this.previous;
    const frame = soundFrame(g, now, prev, visible);
    // Play the fanfare when its card reaches the front, even if several arrived together.
    if (card && card !== this.showing) frame.feedback = rewardCue(card.category);
    else if (earned) delete frame.feedback;
    this.showing = card;
    this.previous = now;
    this.loop('cabin', frame.cabin ? 'amb_cabin_24s' : null);
    if (now.thrust > 0.04 && !inside)
      this.loop(
        'machine',
        'engine_idle_loop_8s',
        0.28 + 0.22 * now.thrust,
        0.68 + 0.45 * now.thrust,
      );
    else if (frame.machine === 'engine_idle_loop_8s') {
      this.loop('machine', frame.machine, 0.45 + now.thrust * 0.55, 0.83 + now.thrust * 0.42);
    } else this.loop('machine', frame.machine);
    this.loop('robot', frame.rolling ? 'robot_roll_loop_4s' : null, 0.48);
    const context = this.mix.context;
    const t = context.currentTime;
    if (prev && !card && !frame.feedback && g.processed > prev.processed) this.feedback('craft');
    const minor =
      frame.feedback === 'hit' || frame.feedback === 'shatter' || frame.feedback === 'capture';
    if (frame.feedback && (!minor || t >= this.nextContact)) {
      this.feedback(frame.feedback);
      this.nextContact = t + 0.135;
    }
    for (const shot of frame.shots) this.play(shot);
    const tool = frame.tool ?? frame.launched;
    if (tool && t >= this.nextContact && this.shots.size < 3) {
      const buffer = this.sounds.get(tool) ?? contact(context, tool);
      this.sounds.set(tool, buffer);
      this.start(this.mix, buffer, false, frame.launched ? 0.55 : 1, frame.launched ? 1.65 : 1);
      this.nextContact = t + 0.135;
    }
  }
}
