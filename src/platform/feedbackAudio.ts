import type {
  FeedbackEvent,
  FeedbackKind,
  GameFeedback,
} from '../sim/gameFeedback.ts';

type Mixer = { context: AudioContext; input: GainNode };
type Voice = { nodes: AudioScheduledSourceNode[]; gain: GainNode };
const quietKinds = new Set<FeedbackKind>(['family', 'order', 'delivery', 'branch']);

/** Synthesized source for short feedback cues, on the ship mixer and its shared voice budget. */
export class FeedbackAudio {
  private cursor = 0;
  private generation = -1;
  private nextCue = 0;
  private readonly voices = new Set<Voice>();

  get count(): number {
    return this.voices.size;
  }

  hasMajor(feed: GameFeedback | undefined): boolean {
    return (
      !!feed &&
      feed.generation === this.generation &&
      feed.since(this.cursor).some((event) => event.major)
    );
  }

  stop(): void {
    for (const voice of this.voices) {
      for (const node of voice.nodes) {
        node.onended = null;
        try {
          node.stop();
        } catch {
          /* Already ended. */
        }
        node.disconnect();
      }
      voice.gain.disconnect();
    }
    this.voices.clear();
    this.generation = -1;
    this.nextCue = 0;
  }

  update(
    mixer: Mixer | null,
    feed: GameFeedback | undefined,
    seconds: number,
    capacity: number,
    visible: (event: FeedbackEvent) => boolean,
  ): void {
    if (!feed) return;
    if (this.generation !== feed.generation) {
      this.cursor = feed.latestId;
      this.generation = feed.generation;
    }
    const events = feed.since(this.cursor);
    this.cursor = feed.latestId;
    if (!mixer || document.hidden || !feed.presenting || mixer.context.state !== 'running') {
      if (this.voices.size) this.stop();
      return;
    }
    const eligible = events.filter(
      (event) => !quietKinds.has(event.kind) && (event.major || visible(event)),
    );
    const event =
      eligible.find((entry) => entry.major) ??
      eligible.find((entry) => entry.kind === 'shatter') ??
      eligible.find((entry) => entry.kind === 'capture') ??
      eligible[0];
    if (!event) return;
    if (event.major && capacity > 0 && this.voices.size >= capacity) {
      const generation = this.generation;
      this.stop();
      this.generation = generation;
    }
    if (capacity <= this.voices.size) return;
    if (!event.major && seconds < this.nextCue) return;
    this.nextCue = seconds + (event.major ? 0.32 : 0.24);
    this.play(mixer, event.kind, event.id);
  }

  private play({ context, input }: Mixer, kind: FeedbackKind, seed: number): void {
    const milestone = [
      'level',
      'upgrade',
      'room',
      'robot',
      'research',
      'installation',
      'computer',
      'automation',
      'salvage',
      'history',
      'sample',
      'analysis',
      'expedition',
      'material',
    ].includes(kind);
    const capture = kind === 'capture';
    const shatter = kind === 'shatter';
    const duration = milestone ? 0.48 : shatter ? 0.18 : 0.11;
    const output = context.createGain();
    output.gain.value = 1;
    output.connect(input);
    const voice: Voice = { nodes: [], gain: output };
    this.voices.add(voice);
    const tones = milestone ? [1, 1.25, 1.5] : [1, 0.502];
    for (const [index, ratio] of tones.entries()) {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      const start = context.currentTime + (milestone ? index * 0.075 : 0);
      const length = milestone ? 0.3 : duration;
      const variation = 1 + ((seed % 7) - 3) * 0.008;
      const frequency =
        (milestone
          ? kind === 'upgrade'
            ? 240
            : kind === 'salvage'
              ? 440
              : 350
          : capture
            ? 560
            : shatter
              ? 150
              : kind === 'discovery'
                ? 640
                : kind === 'harvest'
                  ? 720
                  : 260) *
        ratio *
        variation;
      oscillator.type = index ? 'triangle' : 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);
      oscillator.frequency.exponentialRampToValueAtTime(
        frequency * (milestone ? 1 : capture ? 0.32 : 0.28),
        start + length,
      );
      envelope.gain.setValueAtTime(0.00001, start);
      envelope.gain.exponentialRampToValueAtTime(
        (milestone ? 0.014 : 0.021) / (index + 1),
        start + 0.006,
      );
      envelope.gain.exponentialRampToValueAtTime(0.00001, start + length);
      oscillator.connect(envelope);
      envelope.connect(output);
      voice.nodes.push(oscillator);
      oscillator.onended = () => {
        oscillator.disconnect();
        envelope.disconnect();
        if (voice.nodes.every((node) => node === oscillator || node.onended === null)) {
          this.voices.delete(voice);
          output.disconnect();
        }
        oscillator.onended = null;
      };
      oscillator.start(start);
      oscillator.stop(start + length + 0.005);
    }
  }
}
