import type {
  FloorTile,
} from '../sim/ship.ts';

export type Facing = 'south' | 'west' | 'east' | 'north';
export type ActorPose = {
  readonly direction: Facing;
  readonly moving: boolean;
  readonly frame: number;
};

const directions: readonly Facing[] = ['south', 'west', 'east', 'north'];

export function directionRow(direction: Facing): number {
  return directions.indexOf(direction);
}

export class CrewMotion {
  private previous: FloorTile | undefined;
  private facing: Facing = 'south';
  private distance = 0;
  private readonly framesPerTile: number;

  constructor(framesPerTile: number) {
    this.framesPerTile = framesPerTile;
  }

  update(feet: FloorTile, seconds: number, idleFacing?: Facing): ActorPose {
    const dx = this.previous ? feet.x - this.previous.x : 0;
    const dy = this.previous ? feet.y - this.previous.y : 0;
    this.previous = { ...feet };
    const distance = Math.abs(dx) + Math.abs(dy);
    const moving = distance > 1e-6;
    if (moving) {
      this.facing = Math.abs(dx) >= Math.abs(dy)
        ? dx > 0 ? 'east' : 'west'
        : dy > 0 ? 'south' : 'north';
      this.distance += distance;
    } else {
      this.facing = idleFacing ?? this.facing;
      this.distance = 0;
    }
    return {
      direction: this.facing,
      moving,
      frame: moving
        ? Math.floor(this.distance * this.framesPerTile) % 4
        : Number(seconds % 4.5 >= 4.35),
    };
  }
}
