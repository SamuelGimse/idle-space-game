import {
  homePoint,
  stationFor,
} from '../content/home.ts';
import type {
  Actor,
} from './actor.ts';
import {
  type Destination,
  Journey,
} from './journey.ts';
import type {
  FloorTile,
} from './ship.ts';
import type {
  GameState,
} from './world.ts';

export type ChildActivity =
  'bunk' | 'childStool' | 'desk' | 'ellie' | 'garden' | 'wash' | 'television';

const goals: Record<ChildActivity, Destination> = {
  bunk: { id: 'bunk', tiles: [{ x: 14, y: 4 }], facing: 'west' },
  childStool: { id: 'childStool', tiles: [], facing: 'north' },
  desk: { id: 'desk', tiles: [{ x: 24, y: 9 }], facing: 'north' },
  ellie: { id: 'ellie', tiles: [{ x: 14, y: 14 }], facing: 'east' },
  garden: { id: 'garden', tiles: [{ x: 14, y: 15 }], facing: 'west' },
  television: { id: 'television', tiles: [{ x: 14, y: -1 }], facing: 'north' },
  wash: { id: 'wash', tiles: [{ x: 15, y: 14 }], facing: 'east' },
};

export class EllieRoutine {
  readonly travel: Journey;
  private goalId: ChildActivity = 'garden';

  constructor(world: GameState, actor?: Actor) {
    this.travel = new Journey(
      world,
      actor ?? {
        id: 'ellie',
        name: 'Ellie',
        speed: 1.5,
        position: world.starterDeck
          ? (stationFor('ellie', world)?.tiles[0] ?? world.astronaut.position)
          : { x: 14, y: 14 },
      },
    );
    this.travel.go(this.destination('garden'));
  }

  snapshot() {
    return { goalId: this.goalId, travel: this.travel.snapshot() };
  }

  restore(saved: ReturnType<EllieRoutine['snapshot']>): void {
    if (!Object.hasOwn(goals, saved.goalId)) throw new Error('Invalid Ellie activity');
    this.goalId = saved.goalId;
    this.travel.restore(saved.travel);
  }

  get feet(): FloorTile {
    return this.travel.feet;
  }

  get arrived(): boolean {
    return this.travel.state === 'arrived';
  }

  get goal(): ChildActivity {
    return this.goalId;
  }

  get activity(): string {
    if (this.travel.state === 'blocked') return 'Waiting for a clear path';
    if (!this.arrived)
      return (
        'Walking · ' +
        (stationFor(this.goalId === 'wash' ? 'sink' : this.goalId, this.travel.ship)?.name ??
          'Aboard')
      );
    switch (this.goalId) {
      case 'bunk':
        return 'In bed';
      case 'childStool':
        return 'At the dining stool';
      case 'desk':
        return 'Watching the computer';
      case 'ellie':
        return 'Playing';
      case 'wash':
        return 'Getting ready for bed';
      case 'garden':
        return 'Tending her plants';
      case 'television':
        return 'Watching television';
    }
  }

  private destination(id: ChildActivity): Destination {
    if (this.travel.ship.starterDeck) {
      const station = stationFor(id === 'wash' ? 'bath' : id, this.travel.ship);
      if (station) {
        const tiles =
          id === 'desk'
            ? station.tiles.map((point) => ({ ...point, x: point.x + 1 }))
            : station.tiles;
        return { ...goals[id], tiles, facing: station.facing };
      }
    }
    if (id === 'desk' && this.travel.ship.layoutId === 'home-v4')
      return { ...goals.desk, tiles: [{ x: 66, y: 8 }] };
    if (id === 'childStool') {
      return stationFor(id, this.travel.ship) ?? goals.childStool;
    }
    const room =
      id === 'bunk' || id === 'television' ? 'cabin' : id === 'desk' ? 'workshop' : 'kitchen';
    const goal = goals[id];
    return { ...goal, tiles: goal.tiles.map((point) => homePoint(this.travel.ship, room, point)) };
  }

  canReach(id: ChildActivity): boolean {
    return this.travel.canReach(this.destination(id));
  }

  setActivity(id: ChildActivity): void {
    if (this.goalId === id) return;
    this.goalId = id;
    this.travel.go(this.destination(id));
  }

  tick(seconds: number): void {
    this.travel.tick(seconds);
  }
}
