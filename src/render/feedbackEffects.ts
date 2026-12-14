import type {
  FeedbackEvent,
  GameFeedback,
} from '../sim/gameFeedback.ts';
import type {
  FloorTile,
} from '../sim/ship.ts';
import {
  block,
  type Surface,
} from './pixels.ts';

type VisibleEffect = { event: FeedbackEvent; started: number };
const colors = ['#f4cf8c', '#9edac1', '#c6ace6', '#9ecfe3'];

/** Small bounded overlay shared by Canvas and WebGL; no readbacks or DOM particles. */
export class FeedbackEffects {
  private cursor = 0;
  private generation = -1;
  private effects: VisibleEffect[] = [];

  paint(
    c: Surface,
    feed: GameFeedback | undefined,
    seconds: number,
    reduced: boolean,
    locate: (event: FeedbackEvent) => FloorTile,
    zoom: number,
  ): void {
    if (!feed) return;
    if (this.generation !== feed.generation || document.hidden || !feed.presenting) {
      this.generation = feed.generation;
      this.cursor = feed.latestId;
      this.effects = [];
    }
    for (const event of feed.since(this.cursor)) {
      if (event.position) this.effects.push({ event, started: seconds });
    }
    this.cursor = feed.latestId;
    this.effects = this.effects
      .filter(
        (effect) =>
          seconds - effect.started <
          (['upgrade', 'installation', 'room', 'computer'].includes(effect.event.kind) ? 3 : 1.1),
      )
      .slice(-12);
    let particles = 64;
    c.save();
    for (const { event, started } of this.effects) {
      const startup = ['upgrade', 'installation', 'room', 'computer'].includes(event.kind);
      const age = (seconds - started) / (startup ? 3 : 1.1);
      const point = locate(event);
      if (
        point.x < -70 ||
        point.y < -70 ||
        point.x > c.canvas.width + 70 ||
        point.y > c.canvas.height + 70
      )
        continue;
      const capture = event.kind === 'capture';
      const size = Math.max(0.8, Math.min(2, zoom));
      c.globalAlpha = Math.max(0, 1 - age);
      if (!reduced) {
        c.beginPath();
        c.arc(point.x, point.y, (capture ? 3 + age * 14 : 8 + age * 24) * size, 0, Math.PI * 2);
        c.strokeStyle = capture ? '#9cdec2' : '#f5d294';
        c.lineWidth = 2;
        c.stroke();
        if (
          ['upgrade', 'installation', 'room', 'robot', 'level', 'hit', 'shatter'].includes(
            event.kind,
          )
        ) {
          const count = Math.min(particles, event.celebration === 'large' ? 32 : 16);
          particles -= count;
          for (let index = 0; index < count; index++) {
            const angle = (index * 2.399 + event.id) % (Math.PI * 2);
            const distance = (11 + (index % 5) * 6) * age * size;
            c.fillStyle = colors[index % colors.length] ?? '#f4cf8c';
            c.save();
            c.translate(
              point.x + Math.cos(angle) * distance,
              point.y + Math.sin(angle) * distance - 20 * age + 25 * age * age,
            );
            c.rotate(angle + age * 3);
            c.fillRect(0, 0, 3 * size, 2 * size);
            c.restore();
          }
        }
      } else block(c, point.x - 3, point.y - 3, 6, 6, '#a6ddc4');
      if (startup) {
        for (let index = 0; index < 4; index++)
          block(
            c,
            point.x - 13 + index * 7,
            point.y + 12,
            5,
            3,
            index <= Math.floor(age * 5) ? '#a9d6b0' : '#31464b',
          );
        if (age > 0.7) {
          c.font = '9px monospace';
          c.textAlign = 'center';
          c.fillStyle = '#c0ddbb';
          c.fillText('ONLINE', point.x, point.y + 27);
        }
      }
      const label = capture
        ? 'Captured ' + (event.lines[0]?.quantity ?? 1)
        : event.kind === 'upgrade'
          ? 'UPGRADED'
          : event.kind === 'harvest'
            ? event.title
            : '';
      if (label) {
        c.font = '10px monospace';
        c.textAlign = 'center';
        c.fillStyle = '#b9e8d2';
        c.fillText(label, point.x, point.y - 15 - (reduced ? 0 : age * 15));
      }
    }
    c.restore();
  }
}
