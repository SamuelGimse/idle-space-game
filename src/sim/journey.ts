import type {
  Actor,
} from './actor.ts';
import {
  shortestRoute,
} from './path.ts';
import {
  type Door,
  type FloorTile,
  isWalkable,
  type Ship,
  tileKey,
} from './ship.ts';
import {
  type GameState,
} from './world.ts';

type Direction = 'north' | 'south' | 'west' | 'east';
type JourneyState = 'idle' | 'walking' | 'blocked' | 'arrived';

export type Destination = {
  id: string;
  tiles: readonly FloorTile[];
  facing: Direction;
};

const epsilon = 1e-9;

function sameTile(tile: FloorTile, other: FloorTile | undefined | null): boolean {
  return tile.x === other?.x && tile.y === other.y;
}

function heading(from: FloorTile, to: FloorTile): Direction {
  if (to.x !== from.x) return to.x > from.x ? 'east' : 'west';
  return to.y > from.y ? 'south' : 'north';
}

export class Journey {
  private readonly world: Ship;
  private readonly actor: Actor;
  private restorationAccess: () => string | null = () => null;
  private order: Destination | null = null;
  private path: FloorTile[] | null = null;
  private yieldGoal: Destination | null = null;
  private stepGate: (next: FloorTile) => boolean = () => true;
  private traffic = false;
  private facing: Direction = 'south';
  private leg = 1;

  // The astronaut's simulation tile stays fixed until the other end of this edge is reached.
  private stepEnd: FloorTile | null = null;
  private progress = 0;

  constructor(world: GameState, actor: Actor = world.astronaut) {
    this.world = world;
    this.actor = actor;
  }

  snapshot() {
    return {
      position: { ...this.position },
      order: this.order,
      stepEnd: this.stepEnd,
      progress: this.progress,
      facing: this.facing,
      leg: this.leg,
    };
  }

  restore(saved: ReturnType<Journey['snapshot']>): void {
    if (
      !isWalkable(this.world, saved.position, this.restorationAccess()) ||
      !Number.isFinite(saved.progress) ||
      saved.progress < 0 ||
      saved.progress >= 1 ||
      ![-1, 1].includes(saved.leg) ||
      !['north', 'south', 'west', 'east'].includes(saved.facing)
    )
      throw new Error('Invalid saved actor');
    if (
      saved.stepEnd &&
      (!isWalkable(this.world, saved.stepEnd, this.restorationAccess()) ||
        Math.abs(saved.stepEnd.x - saved.position.x) +
          Math.abs(saved.stepEnd.y - saved.position.y) !==
          1)
    ) {
      throw new Error('Invalid saved movement edge');
    }
    if (!saved.stepEnd && saved.progress !== 0) throw new Error('Invalid saved movement progress');
    if (
      saved.order &&
      (typeof saved.order.id !== 'string' ||
        !saved.order.tiles.length ||
        !saved.order.tiles.every(
          (point) => Number.isSafeInteger(point.x) && Number.isSafeInteger(point.y),
        ) ||
        !['north', 'south', 'west', 'east'].includes(saved.order.facing))
    )
      throw new Error('Invalid saved destination');
    this.actor.position = { ...saved.position };
    this.order = saved.order;
    this.stepEnd = saved.stepEnd;
    this.progress = saved.progress;
    this.leg = saved.leg;
    this.yieldGoal = null;
    this.refresh();
    // Traffic is recalculated on load. Keep the saved pose until the next movement step.
    this.facing = saved.facing;
  }

  get ship(): Ship {
    return this.world;
  }

  get position(): FloorTile {
    return this.actor.position;
  }

  get actorId(): string {
    return this.actor.id;
  }

  canReach(goal: Destination): boolean {
    return this.findRoute(new Set(goal.tiles.map(tileKey))) !== null;
  }

  setRestorationAccess(access: () => string | null): void {
    this.restorationAccess = access;
  }

  findRoute(goals: ReadonlySet<string>, avoid?: ReadonlySet<string>): FloorTile[] | null {
    return shortestRoute(this.world, this.position, goals, avoid, this.restorationAccess());
  }

  get reservedTiles(): readonly FloorTile[] {
    return this.stepEnd ? [this.position, this.stepEnd] : [this.position];
  }

  get nextTile(): FloorTile | undefined {
    return this.path?.[1];
  }

  get waitingForTraffic(): boolean {
    return this.traffic;
  }

  get yielded(): boolean {
    return this.yieldGoal !== null;
  }

  get yieldSettled(): boolean {
    return this.yielded && this.path?.length === 1 && !this.stepEnd;
  }

  setStepGate(gate: (next: FloorTile) => boolean): void {
    this.stepGate = gate;
  }

  rerouteAround(avoid: ReadonlySet<string>): boolean {
    const goal = this.yieldGoal ?? this.order;
    if (!goal || this.stepEnd) return false;
    const route = this.findRoute(new Set(goal.tiles.map(tileKey)), avoid);
    if (!route) return false;
    this.path = route;
    this.turn();
    return true;
  }

  yieldTo(route: FloorTile[]): void {
    const goal = route.at(-1);
    if (!goal) return;
    this.yieldGoal = { id: 'yield', tiles: [goal], facing: this.facing };
    this.path = route;
    this.turn();
  }

  releaseYield(): void {
    this.yieldGoal = null;
    this.refresh();
  }

  get active(): Destination | null {
    return this.order;
  }

  get route(): FloorTile[] | null {
    return this.path;
  }

  get state(): JourneyState {
    if (this.yieldGoal) return 'walking';
    if (!this.order) return 'idle';
    if (!this.path) return 'blocked';
    return this.path.length === 1 && !this.stepEnd ? 'arrived' : 'walking';
  }

  get feet(): FloorTile {
    const start = this.actor.position;
    if (!this.stepEnd) return start;
    return {
      x: start.x + this.progress * (this.stepEnd.x - start.x),
      y: start.y + this.progress * (this.stepEnd.y - start.y),
    };
  }

  get direction(): Direction {
    return this.facing;
  }

  get stride(): number {
    return this.progress >= 0.2 && this.progress < 0.8 ? this.leg : 0;
  }

  go(goal: Destination): void {
    this.order = goal;
    this.refresh();
  }

  cancel(): void {
    this.order = null;
    this.refresh();
  }

  refresh(): void {
    const target = this.yieldGoal ?? this.order;
    this.path = target ? this.findRoute(new Set(target.tiles.map(tileKey))) : null;
    this.traffic = false;
    this.turn();
  }

  canClose(door: Door): boolean {
    return !door.tiles.some(
      (tile) =>
        sameTile(tile, this.actor.position) ||
        sameTile(tile, this.stepEnd) ||
        sameTile(tile, this.path?.[1]),
    );
  }

  speedMultiplier: () => number = () => 1;
  tick(elapsedSeconds: number): void {
    if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) return;
    let distance = elapsedSeconds * this.actor.speed * this.speedMultiplier();
    while (distance > epsilon) {
      const next = this.path?.[1];
      if (next && !isWalkable(this.world, next, this.restorationAccess())) {
        this.refresh();
        continue;
      }
      if (!this.stepEnd && next && !this.stepGate(next)) {
        this.traffic = true;
        return;
      }
      this.traffic = false;
      this.stepEnd ??= next ?? null;
      if (!this.stepEnd) return;
      this.turn();

      // A new order may turn away from an unfinished step. Retrace only the
      // fractional distance before taking the next edge, never cut a corner.
      const forward = sameTile(this.stepEnd, next);
      const remaining = forward ? 1 - this.progress : this.progress;
      if (distance + epsilon < remaining) {
        this.progress += forward ? distance : -distance;
        return;
      }
      distance -= remaining;
      if (forward && this.path) {
        this.actor.position = this.stepEnd;
        this.path = this.path.slice(1);
        this.leg = -this.leg;
      }
      this.stepEnd = null;
      this.progress = 0;
      this.turn();
    }
  }

  private turn(): void {
    const current = this.actor.position;
    const next = this.path?.[1];
    if (this.stepEnd && !sameTile(this.stepEnd, next)) {
      this.facing = heading(this.stepEnd, current);
    } else if (next) {
      this.facing = heading(current, next);
    } else if ((this.yieldGoal ?? this.order) && this.path) {
      this.facing = (this.yieldGoal ?? this.order)?.facing ?? this.facing;
    }
  }
}
