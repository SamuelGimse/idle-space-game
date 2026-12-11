import {
  position,
} from '../render/deck.ts';
import type {
  FloorTile,
  Ship,
} from '../sim/ship.ts';

// The supplied v0.2 files already have the near-silence mix baked in.
const urls = import.meta.glob<string>('../assets/audio/{amb_cabin_24s,amb_cockpit_24s,amb_engine_room_24s,furnace_work_loop_8s,robot_roll_loop_4s,door_slide_open,door_slide_close,furnace_ignite,coffee_brew,step_metal_a,step_metal_b,step_metal_c,step_metal_d}.ogg', {
  eager: true,
  query: '?inline',
  import: 'default',
});

export type AudioState = {
  readonly interior: boolean;
  readonly listener: FloorTile;
  readonly callum: FloorTile;
  readonly ellie?: FloorTile;
  readonly pip?: FloorTile;
  readonly pipMoving: boolean;
  readonly furnaceWorking: boolean;
  readonly coffee: boolean;
};

type LoopName = 'room' | 'machine' | 'robot';
type Loop = { id: string; audio: HTMLAudioElement; volume: number };
const stepIds = ['step_metal_a', 'step_metal_b', 'step_metal_c', 'step_metal_d'] as const;
const tilePixels = 16;

function center(point: FloorTile, width = 1, height = 1): FloorTile {
  const start = position(point);
  return { x: start.x + width * 8, y: start.y + height * 8 };
}

function volumeAt(listener: FloorTile, source: FloorTile, radius: number): number {
  return Math.max(0, 1 - Math.hypot(listener.x - source.x, listener.y - source.y) / radius) ** 2;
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
  private readonly ship: Ship;
  private readonly loops = new Map<LoopName, Loop>();
  private readonly voices = new Set<HTMLAudioElement>();
  private active = false;
  private baseline: AudioState | null = null;
  private doorStates: boolean[] = [];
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
    this.active = !this.active;
    this.reset();
    return this.active;
  }

  reset(): void {
    for (const loop of this.loops.values()) loop.audio.pause();
    this.loops.clear();
    for (const voice of this.voices) voice.pause();
    this.voices.clear();
    this.baseline = null;
    this.stepDistance = 0;
    this.previousTime = 0;
    this.doorStates = this.ship.doors.map((door) => door.open);
  }

  dispose(): void {
    this.reset();
    this.active = false;
    document.removeEventListener('visibilitychange', this.onVisibility);
  }

  private playOnce(id: string, volume: number): void {
    if (volume < 0.025 || this.voices.size >= 2) return;
    const audio = clip(id);
    audio.volume = Math.min(1, volume);
    this.voices.add(audio);
    const release = () => this.voices.delete(audio);
    audio.addEventListener('ended', release, { once: true });
    audio.addEventListener('error', release, { once: true });
    void audio.play().catch(release);
  }

  private setLoop(name: LoopName, id: string | null, volume: number, delta: number): void {
    const current = this.loops.get(name);
    const change = delta / 1.5;
    if (current && (current.id !== id || volume <= 0.001)) {
      current.volume = Math.max(0, current.volume - change);
      current.audio.volume = current.volume;
      if (current.volume > 0) return;
      current.audio.pause();
      this.loops.delete(name);
    }
    if (!id || volume <= 0.001) return;
    const existing = this.loops.get(name);
    if (existing) {
      existing.volume += Math.max(-change, Math.min(change, volume - existing.volume));
      existing.audio.volume = Math.max(0, Math.min(1, existing.volume));
      return;
    }
    const audio = clip(id, true);
    audio.volume = 0;
    this.loops.set(name, { id, audio, volume: 0 });
    void audio.play().catch(() => {
      if (this.loops.get(name)?.audio === audio) this.loops.delete(name);
    });
  }

  update(state: AudioState, seconds: number): void {
    if (!this.active || document.hidden || !state.interior) {
      if (this.loops.size || this.voices.size || this.baseline) this.reset();
      return;
    }
    const previous = this.baseline;
    const delta = previous ? Math.min(0.25, Math.max(0, seconds - this.previousTime)) : 0;
    this.baseline = { ...state };
    this.previousTime = seconds;
    const room = this.ship.rooms.find((entry) => {
      const start = position(entry);
      return state.listener.x >= start.x && state.listener.x < start.x + entry.width * tilePixels &&
        state.listener.y >= start.y && state.listener.y < start.y + entry.height * tilePixels;
    });
    const roomTone = room?.id === 'cabin' || room?.id === 'kitchen' ? 'amb_cabin_24s' :
      room?.id === 'cockpit' ? 'amb_cockpit_24s' : room?.id === 'engine' ? 'amb_engine_room_24s' : null;
    this.setLoop('room', roomTone, 1, delta);
    const furnace = this.ship.fixtures.find((entry) => entry.id === 'furnace');
    const heatVolume = furnace ? volumeAt(state.listener, center(furnace, furnace.width, furnace.height), 144) : 0;
    this.setLoop('machine', state.furnaceWorking ? 'furnace_work_loop_8s' : null, heatVolume, delta);
    const robotVolume = state.pip ? volumeAt(state.listener, center(state.pip), 112) : 0;
    this.setLoop('robot', state.pipMoving ? 'robot_roll_loop_4s' : null, robotVolume, delta);
    const doors = this.ship.doors.map((door) => door.open);
    if (previous) {
      for (const [index, door] of this.ship.doors.entries()) {
        const location = door.tiles[0];
        if (location && doors[index] !== this.doorStates[index]) {
          this.playOnce(door.open ? 'door_slide_open' : 'door_slide_close', volumeAt(state.listener, center(location), 128));
        }
      }
      if (!previous.furnaceWorking && state.furnaceWorking) this.playOnce('furnace_ignite', heatVolume);
      if (!previous.coffee && state.coffee) this.playOnce('coffee_brew', volumeAt(state.listener, center(state.callum), 112));
      const distance = Math.hypot(state.callum.x - previous.callum.x, state.callum.y - previous.callum.y);
      if (distance < 1) this.stepDistance += distance;
      else this.stepDistance = 0;
      if (this.stepDistance >= 0.75) {
        this.stepDistance %= 0.75;
        const id = stepIds[this.stepIndex++ % stepIds.length];
        if (id) this.playOnce(id, volumeAt(state.listener, center(state.callum), 112));
      }
    }
    this.doorStates = doors;
  }
}
