import type {
  FloorTile,
} from '../sim/ship.ts';

type Sample = { position: FloorTile; time: number };

/** Interpolate the fixed simulation steps without changing movement or collision physics. */
export class FlightView {
  private previous: Sample | null = null;
  private current: Sample | null = null;
  private arrivedAt = 0;

  frame(now: number, sample: Sample): Sample {
    const current = this.current;
    if (
      !current ||
      sample.time < current.time ||
      sample.time - current.time > 0.25 ||
      Math.hypot(sample.position.x - current.position.x, sample.position.y - current.position.y) >
        32
    ) {
      this.previous = null;
      this.current = sample;
      this.arrivedAt = now;
      return sample;
    }
    if (sample.time > current.time) {
      this.previous = current;
      this.current = sample;
      this.arrivedAt = now;
    }
    const before = this.previous;
    const after = this.current ?? sample;
    if (!before) return after;
    const ratio = Math.min(
      1,
      Math.max(0, (now - this.arrivedAt) / (1000 * (after.time - before.time))),
    );
    return {
      time: before.time + (after.time - before.time) * ratio,
      position: {
        x: before.position.x + (after.position.x - before.position.x) * ratio,
        y: before.position.y + (after.position.y - before.position.y) * ratio,
      },
    };
  }
}

export function rotateAround(point: FloorTile, anchor: FloorTile, angle: number): FloorTile {
  if (angle === 0) return point;
  const x = point.x - anchor.x;
  const y = point.y - anchor.y;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  return { x: anchor.x + x * cosine - y * sine, y: anchor.y + x * sine + y * cosine };
}

export function easeHeading(previous: number, target: number, seconds: number): number {
  const difference = Math.atan2(Math.sin(target - previous), Math.cos(target - previous));
  if (Math.abs(difference) < 0.005) return target;
  return previous + difference * (1 - Math.exp(-seconds * 17));
}
