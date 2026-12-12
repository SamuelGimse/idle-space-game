import type {
  FloorTile,
} from '../sim/ship.ts';
import {
  sourceTileSize,
} from '../sim/shipGeometry.ts';
import {
  type ActorPose,
  CrewMotion,
  type Facing,
} from './crewMotion.ts';
import {
  FlightView,
} from './flightView.ts';

type EvaSample = {
  position: FloorTile;
  time: number;
  working: boolean;
  workFacing?: Facing;
};

/** Render-only interpolation. A repeated physics sample never restarts a pose. */
export class EvaMotionView {
  private readonly view = new FlightView();
  private readonly motion = new CrewMotion(2);
  private sampled: EvaSample | undefined;
  private pose: ActorPose = { direction: 'south', moving: false, frame: 0 };
  private bank = 0;

  frame(now: number, seconds: number, sample: EvaSample, floating: boolean) {
    const previous = this.sampled;
    if (!previous || previous.time !== sample.time || previous.working !== sample.working) {
      this.pose = this.motion.update(
        { x: sample.position.x / sourceTileSize, y: sample.position.y / sourceTileSize },
        sample.time,
        sample.workFacing,
      );
      if (sample.working) {
        this.pose = {
          ...this.pose,
          direction: sample.workFacing ?? this.pose.direction,
          moving: false,
        };
      }
      this.sampled = sample;
    }
    const display = this.view.frame(now, sample);
    const direction = this.pose.direction === 'west' ? -1 : 1;
    const target = floating ? direction * (this.pose.moving ? 0.18 : 0.04) : 0;
    this.bank += (target - this.bank) * (1 - Math.exp(-seconds * 12));
    return { position: display.position, pose: this.pose, bank: this.bank };
  }
}
