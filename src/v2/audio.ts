import type {
  FeedbackKind,
} from '../sim/gameFeedback.ts';
import {
  bankRate,
} from './acoustics.ts';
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
import {
  renderCue,
  type SoundId,
  soundLength,
} from './soundDesign.ts';
import {
  default as SoundWorker,
} from './soundWorker.ts?worker&inline';
import type {
  Body,
} from './space.ts';
import {
  arsenal,
} from './survivalGear.ts';
export const channels = ['Mining', 'Ore', 'Ship', 'Rewards'] as const;
export type Channel = (typeof channels)[number];
type Bus = 'cabin' | 'machine' | 'robot';
type Voice = { node: AudioBufferSourceNode; gain: GainNode; channel: Channel };
type Mixer = { context: AudioContext; input: GainNode; buses: Record<Channel, GainNode> };
export function defaultMix() {
  return { Mining: 80, Ore: 75, Ship: 82, Rewards: 90 };
}
export class FlightAudio {
  private mix: Mixer | null = null;
  private worker: Worker | null = null;
  private prepare(context: AudioContext) {
    try {
      const worker = new SoundWorker();
      this.worker = worker;
      const done = () => {
        worker.terminate();
        if (this.worker === worker) this.worker = null;
      };
      worker.onerror = done;
      worker.onmessage = ({
        data,
      }: MessageEvent<{
        id: SoundId;
        left: Float32Array<ArrayBuffer>;
        right: Float32Array<ArrayBuffer>;
      } | null>) => {
        if (!data || this.mix?.context !== context) return done();
        if (this.sounds.has(data.id)) return;
        const buffer = context.createBuffer(2, data.left.length, bankRate);
        buffer.copyToChannel(data.left, 0);
        buffer.copyToChannel(data.right, 1);
        this.sounds.set(data.id, buffer);
      };
    } catch {
      // clip() also renders on demand in browsers that block local workers.
    }
  }
  private active = false;
  private readonly levels = defaultMix();
  private readonly sequence = { hit: 0, capture: 0 };
  private nextCapture = 0;
  private nextPayout = 0;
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
    input.gain.value = this.volume * 1.65;
    input.connect(limiter);
    limiter.connect(context.destination);
    const buses = {
      Mining: context.createGain(),
      Ore: context.createGain(),
      Ship: context.createGain(),
      Rewards: context.createGain(),
    };
    for (const id of channels) {
      buses[id].gain.value = this.levels[id] / 100;
      buses[id].connect(input);
    }
    this.mix = { context, input, buses };
    this.prepare(context);
    return this.mix;
  }
  setChannel(channel: Channel, level: number) {
    this.levels[channel] = level;
    if (this.mix)
      this.mix.buses[channel].gain.setTargetAtTime(
        level / 100,
        this.mix.context.currentTime,
        0.018,
      );
  }
  private clip(ctx: AudioContext, id: SoundId) {
    let buffer = this.sounds.get(id);
    if (!buffer) {
      buffer = ctx.createBuffer(2, Math.ceil(soundLength(id) * bankRate), bankRate);
      for (let side = 0; side < 2; side++)
        renderCue(id, buffer.getChannelData(side), bankRate, side);
      this.sounds.set(id, buffer);
    }
    return buffer;
  }
  setVolume(value: number) {
    this.volume = value;
    if (this.mix)
      this.mix.input.gain.setTargetAtTime(value * 1.65, this.mix.context.currentTime, 0.015);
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
  private stopLoops() {
    for (const v of this.loops.values()) this.stop(v);
    this.loops.clear();
  }
  reset() {
    this.previous = null;
    this.stopLoops();
    for (const v of this.shots) this.stop(v);
    this.sequence.hit = this.sequence.capture = 0;
    this.nextCapture = this.nextPayout = 0;
    this.nextContact = 0;
    this.cooldowns.clear();
  }
  dispose() {
    this.active = false;
    this.reset();
    void this.mix?.context.close().catch(() => {});
    this.mix = null;
    this.worker?.terminate();
    this.worker = null;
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
    { context, buses }: Mixer,
    buffer: AudioBuffer,
    loop: boolean,
    gain: number,
    rate: number,
    channel: Channel = 'Ship',
  ): Voice {
    const node = context.createBufferSource(),
      out = context.createGain();
    node.buffer = buffer;
    node.loop = loop;
    node.playbackRate.value = rate;
    out.gain.value = gain;
    node.connect(out);
    out.connect(buses[channel]);
    const v = { node, gain: out, channel };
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
    const buffer = this.clip(this.mix.context, id);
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
    if (!this.levels.Ship || now < (this.cooldowns.get(key) ?? 0)) return;
    const buffer = this.clip(this.mix.context, id);
    if (id.startsWith('engine_')) {
      if (now < (this.cooldowns.get('drive') ?? 0)) return;
      this.cooldowns.set('drive', now + 2.5);
    }
    this.cooldowns.set(key, now + (minimumInterval.get(id) ?? 0));
    this.start(this.mix, buffer, false, 1, step ? 1 + Math.sin(now * 7) * 0.035 : 1);
  }
  combat(run: NonNullable<Game['survival']>, kills: number, hp: number, fired: number) {
    if (!this.mix || !this.ready()) return;
    if (run.hp < hp) this.feedback(run.hp ? 'hit' : 'shatter');
    else if (run.fired > fired && this.levels.Mining && this.shots.size < 3) {
      this.start(
        this.mix,
        this.clip(this.mix.context, arsenal[run.lastWeapon].sound),
        false,
        0.48,
        1.12,
        'Mining',
      );
    } else if (run.kills > kills) this.feedback('shatter');
  }
  private feedback(kind: FeedbackKind) {
    if (!this.mix) return;
    const { context } = this.mix;
    const t = context.currentTime;
    const channel =
      kind === 'capture'
        ? 'Ore'
        : kind === 'hit' || kind === 'shatter'
          ? 'Mining'
          : kind === 'launch' || kind === 'discovery' || kind === 'craft'
            ? 'Ship'
            : 'Rewards';
    if (!this.levels[channel]) return;
    if (kind === 'harvest') {
      if (t < this.nextPayout) return;
      this.nextPayout = t + 1.2;
    }
    if (this.shots.size >= 3) {
      if (channel !== 'Rewards') return;
      const old =
        Array.from(this.shots).find((v) => v.channel !== 'Rewards') ??
        this.shots.values().next().value;
      if (old) {
        // Avoid cutting a non-zero sample when a milestone takes the voice.
        this.shots.delete(old);
        old.gain.gain.setTargetAtTime(0, t, 0.004);
        old.node.stop(t + 0.022);
      }
    }
    const pitch =
      kind === 'capture'
        ? ([1, 1.124, 1, 0.89][this.sequence.capture++ % 4] ?? 1)
        : kind === 'hit'
          ? ([0.97, 1.04, 1, 0.94, 1.015][this.sequence.hit++ % 5] ?? 1)
          : 1;
    this.start(this.mix, this.clip(context, kind), false, 1, pitch, channel);
  }
  update(
    g: Game,
    inside: boolean,
    visible: (b: Body) => boolean,
    card?: { category: string },
    earned = false,
    still = false,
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
    if (still) this.stopLoops();
    else {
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
    }
    const context = this.mix.context;
    const t = context.currentTime;
    // Let the lock and the ore register separately, even on the last fracture.
    const ore =
      frame.feedback === 'capture' || (prev && g.receipts.some((r) => r.time > prev.time));
    const impact = frame.feedback === 'hit' || frame.feedback === 'shatter';
    if (frame.feedback && frame.feedback !== 'capture' && (!impact || t >= this.nextContact)) {
      this.feedback(frame.feedback);
      if (impact) this.nextContact = t + 0.205;
    }
    if (ore && t >= this.nextCapture) {
      this.feedback('capture');
      this.nextCapture = t + 0.255;
    }
    for (const shot of frame.shots) this.play(shot);
    const tool = frame.tool ?? frame.launched;
    if (tool && this.levels.Mining && t >= this.nextContact && this.shots.size < 3) {
      this.start(
        this.mix,
        this.clip(context, tool),
        false,
        frame.launched ? 0.45 : 0.9,
        frame.launched ? 0.82 : 1,
        'Mining',
      );
      this.nextContact = t + 0.21;
    }
  }
}
