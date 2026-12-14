import {
  position,
} from '../render/deck.ts';
import type {
  FeedbackEvent,
  GameFeedback,
} from '../sim/gameFeedback.ts';
import type {
  FloorTile,
  Ship,
} from '../sim/ship.ts';
import type {
  BiomeBand,
} from '../sim/spaceBiomes.ts';
import {
  DeepSpaceAudio,
} from './deepSpaceAudio.ts';
import {
  FeedbackAudio,
} from './feedbackAudio.ts';

const urls = import.meta.glob<string>(
  '../assets/audio/{amb_cabin_24s,amb_cockpit_24s,amb_engine_room_24s,amb_eva_inside_suit_24s,furnace_work_loop_8s,robot_roll_loop_4s,door_slide_open,door_slide_close,furnace_ignite,coffee_brew,step_metal_a,step_metal_b,step_metal_c,step_metal_d}.ogg',
  {
    eager: true,
    query: '?inline',
    import: 'default',
  },
);

export type AudioState = {
  readonly feedback?: GameFeedback;
  readonly feedbackVisible?: (event: FeedbackEvent) => boolean;
  readonly interior: boolean;
  readonly helmet?: boolean;
  readonly listener: FloorTile;
  readonly callum: FloorTile;
  readonly ellie?: FloorTile;
  readonly pip?: FloorTile;
  readonly pipMoving: boolean;
  readonly furnaceWorking: boolean;
  readonly coffee: boolean;
  readonly deepSpaceBiome?: BiomeBand;
};

type LoopName = 'room' | 'machine' | 'robot';
type Loop = { id: string; audio: HTMLAudioElement; volume: number; release: () => void };
const loopRetrySeconds = 2;
const stepIds = ['step_metal_a', 'step_metal_b', 'step_metal_c', 'step_metal_d'] as const;
const tilePixels = 16;

// Manifest v0.2: radii in world tiles, cooldowns in real presentation seconds.
// Preserve the cue radii and cooldowns while using a louder compact-deck mix.
const radius = {
  furnace: 5,
  pip: 3,
  door: 4,
  coffee: 3,
  step: 2,
} as const;
const cooldown = {
  furnace: 15,
  door: 4,
  coffee: 20,
  step: 0.35,
} as const;

function center(point: FloorTile, width = 1, height = 1): FloorTile {
  const start = position(point);
  return { x: start.x + width * 8, y: start.y + height * 8 };
}

function volumeAt(listener: FloorTile, source: FloorTile, tiles: number): number {
  const distance = Math.hypot(listener.x - source.x, listener.y - source.y);
  return Math.max(0, 1 - distance / (tiles * tilePixels)) ** 2;
}

function clip(id: string, loop = false): HTMLAudioElement {
  const url = urls[`../assets/audio/${id}.ogg`];
  if (!url) throw new Error('Missing audio asset: ' + id);
  const audio = new Audio(url);
  audio.loop = loop;
  audio.preload = 'auto';
  return audio;
}

/** A presentation-only audio manager. Never advances simulation or replays saved events. */
export class ShipAudio {
  private readonly feedback = new FeedbackAudio();
  private readonly ship: Ship;
  private readonly deepSpace = new DeepSpaceAudio();
  private readonly loops = new Map<LoopName, Loop>();
  private readonly loopRetries = new Map<LoopName, { id: string; until: number }>();
  private readonly voices = new Map<HTMLAudioElement, () => void>();
  private readonly cooldowns = new Map<string, number>();
  private mix: { context: AudioContext; input: GainNode } | null = null;
  private active = false;
  private disposed = false;
  private baseline: AudioState | null = null;
  private doorStates = new Map<string, boolean>();
  private stepDistance = 0;
  private stepIndex = 0;
  private previousTime = 0;
  private readonly onVisibility = () => this.reset();

  constructor(ship: Ship) {
    this.ship = ship;
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  get enabled(): boolean {
    return this.active;
  }

  toggle(): boolean {
    if (this.disposed) return false;
    this.active = !this.active;
    if (this.active && this.ship.starterDeck && typeof AudioContext === 'function') {
      if (!this.mix) {
        const context = new AudioContext();
        const input = context.createGain();
        const limiter = context.createDynamicsCompressor();
        input.gain.value = 2.8;
        limiter.threshold.value = -14;
        limiter.knee.value = 14;
        limiter.ratio.value = 5;
        input.connect(limiter);
        limiter.connect(context.destination);
        this.mix = { context, input };
      }
      void this.mix.context.resume().catch(() => {});
    }
    this.reset();
    return this.active;
  }

  reset(): void {
    this.feedback.stop();
    this.deepSpace.reset();
    for (const [name, loop] of this.loops) this.stopLoop(name, loop);
    this.loopRetries.clear();
    for (const [voice, release] of this.voices) {
      voice.pause();
      release();
    }
    this.baseline = null;
    this.stepDistance = 0;
    this.doorStates.clear();
    // Retain the real-time cooldown across mute, hidden tab, zoom and load.
    // The first visible frame establishes a new baseline, not a cue.
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.reset();
    this.active = false;
    this.cooldowns.clear();
    void this.mix?.context.close().catch(() => {});
    this.mix = null;
    document.removeEventListener('visibilitychange', this.onVisibility);
  }

  private connect(audio: HTMLAudioElement): () => void {
    if (!this.mix) return () => {};
    const node = this.mix.context.createMediaElementSource(audio);
    node.connect(this.mix.input);
    return () => node.disconnect();
  }

  private playOnce(
    id: string,
    volume: number,
    source: string,
    interval: number,
    seconds: number,
  ): void {
    if (volume < 0.025 || this.voices.size + this.feedback.count >= 2) return;
    if (seconds < (this.cooldowns.get(source) ?? -Infinity)) return;
    const audio = clip(id);
    const disconnect = this.connect(audio);
    audio.volume = Math.min(1, volume);
    const release = () => {
      audio.removeEventListener('ended', release);
      audio.removeEventListener('error', release);
      this.voices.delete(audio);
      disconnect();
    };
    this.voices.set(audio, release);
    this.cooldowns.set(source, seconds + interval);
    audio.addEventListener('ended', release, { once: true });
    audio.addEventListener('error', release, { once: true });
    void audio.play().catch(release);
  }

  private stopLoop(name: LoopName, loop: Loop): void {
    if (this.loops.get(name) !== loop) return;
    this.loops.delete(name);
    loop.release();
    loop.audio.pause();
  }

  private setLoop(name: LoopName, id: string | null, volume: number, delta: number): void {
    const current = this.loops.get(name);
    const change = delta / 1.5;
    if (current && (current.id !== id || volume <= 0.001)) {
      current.volume = Math.max(0, current.volume - change);
      current.audio.volume = current.volume;
      if (current.volume > 0) return;
      this.stopLoop(name, current);
    }
    if (!id || volume <= 0.001) return;
    const existing = this.loops.get(name);
    if (existing) {
      existing.volume += Math.max(-change, Math.min(change, volume - existing.volume));
      existing.audio.volume = Math.max(0, Math.min(1, existing.volume));
      return;
    }
    const retry = this.loopRetries.get(name);
    if (retry?.id === id && this.previousTime < retry.until) return;
    this.loopRetries.delete(name);
    const audio = clip(id, true);
    const disconnect = this.connect(audio);
    audio.volume = 0;
    const release = () => {
      audio.removeEventListener('error', failed);
      disconnect();
    };
    const loop: Loop = { id, audio, volume: 0, release };
    const failed = () => {
      if (this.loops.get(name) !== loop) return;
      this.loopRetries.set(name, { id, until: this.previousTime + loopRetrySeconds });
      this.stopLoop(name, loop);
    };
    this.loops.set(name, loop);
    audio.addEventListener('error', failed, { once: true });
    void audio.play().catch(failed);
  }

  private updateFeedback(
    state: AudioState,
    seconds: number,
    mix: { context: AudioContext; input: GainNode } | null,
  ): void {
    if (mix && this.feedback.hasMajor(state.feedback)) {
      for (const [voice, release] of this.voices) {
        voice.pause();
        release();
      }
    }
    this.feedback.update(
      mix,
      state.feedback,
      seconds,
      2 - this.voices.size,
      state.feedbackVisible ?? (() => true),
    );
  }

  update(state: AudioState, seconds: number): void {
    if (this.disposed || !Number.isFinite(seconds)) return;
    if (seconds < this.previousTime) {
      this.reset();
      this.cooldowns.clear();
    }
    const delta = this.baseline ? Math.min(0.25, Math.max(0, seconds - this.previousTime)) : 0;
    this.previousTime = seconds;
    for (const [source, until] of this.cooldowns) {
      if (until <= seconds) this.cooldowns.delete(source);
    }
    if (!this.active || document.hidden || (!state.interior && !state.helmet)) {
      if (this.loops.size || this.voices.size || this.baseline) this.reset();
      this.updateFeedback(state, seconds, this.active && !document.hidden ? this.mix : null);
      return;
    }
    if (!!state.helmet !== !!this.baseline?.helmet) this.reset();
    this.updateFeedback(state, seconds, this.mix);
    const previous = this.baseline;
    this.baseline = { ...state, callum: { ...state.callum } };
    if (state.helmet) {
      this.setLoop('room', 'amb_eva_inside_suit_24s', 1, delta);
      return;
    }
    const room = this.ship.rooms.find((entry) => {
      const start = position(entry);
      return (
        state.listener.x >= start.x &&
        state.listener.x < start.x + entry.width * tilePixels &&
        state.listener.y >= start.y &&
        state.listener.y < start.y + entry.height * tilePixels
      );
    });
    this.deepSpace.update(
      this.mix,
      room?.id === 'cockpit' ? state.deepSpaceBiome : undefined,
      seconds,
    );
    const roomTone =
      room?.id === 'cabin' || room?.id === 'kitchen'
        ? 'amb_cabin_24s'
        : room?.id === 'cockpit'
          ? 'amb_cockpit_24s'
          : room?.id === 'engine'
            ? 'amb_engine_room_24s'
            : null;
    this.setLoop('room', roomTone, 1, delta);
    const furnace = this.ship.fixtures.find((entry) => entry.id === 'furnace');
    const heatVolume = furnace
      ? volumeAt(state.listener, center(furnace, furnace.width, furnace.height), radius.furnace)
      : 0;
    this.setLoop(
      'machine',
      state.furnaceWorking ? 'furnace_work_loop_8s' : null,
      heatVolume,
      delta,
    );
    const robotVolume = state.pip ? volumeAt(state.listener, center(state.pip), radius.pip) : 0;
    this.setLoop('robot', state.pipMoving ? 'robot_roll_loop_4s' : null, robotVolume, delta);
    if (previous) {
      for (const door of this.ship.doors) {
        const location = door.tiles[0];
        const wasOpen = this.doorStates.get(door.id);
        if (location && wasOpen !== undefined && door.open !== wasOpen) {
          this.playOnce(
            door.open ? 'door_slide_open' : 'door_slide_close',
            volumeAt(state.listener, center(location), radius.door),
            'door:' + door.id,
            cooldown.door,
            seconds,
          );
        }
      }
      if (!previous.furnaceWorking && state.furnaceWorking) {
        this.playOnce('furnace_ignite', heatVolume, 'furnace', cooldown.furnace, seconds);
      }
      if (!previous.coffee && state.coffee) {
        const coffee = this.ship.fixtures.find((entry) => entry.id === 'coffee');
        if (coffee) {
          this.playOnce(
            'coffee_brew',
            volumeAt(state.listener, center(coffee, coffee.width, coffee.height), radius.coffee),
            'coffee',
            cooldown.coffee,
            seconds,
          );
        }
      }
      const distance = Math.hypot(
        state.callum.x - previous.callum.x,
        state.callum.y - previous.callum.y,
      );
      if (distance < 1) this.stepDistance += distance;
      else this.stepDistance = 0;
      if (this.stepDistance >= 0.75) {
        this.stepDistance %= 0.75;
        const id = stepIds[this.stepIndex++ % stepIds.length];
        if (id) {
          this.playOnce(
            id,
            volumeAt(state.listener, center(state.callum), radius.step),
            'callum-step',
            cooldown.step,
            seconds,
          );
        }
      }
    }
    this.doorStates = new Map(this.ship.doors.map((door) => [door.id, door.open]));
  }
}
