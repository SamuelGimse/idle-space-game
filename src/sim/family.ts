import {
  homePoint,
  stationFor,
} from '../content/home.ts';
import type {
  ChildActivity,
  EllieRoutine,
} from './ellieRoutine.ts';
import type {
  Destination,
  Journey,
} from './journey.ts';

export type FamilyEventId = 'play-break' | 'help-ellie' | 'ellie-bedtime';
export type FamilyEvent = {
  readonly father: Destination;
  readonly child: ChildActivity;
  readonly duration: number;
};

// Separate use points keep the two people next to one another, not on the same tile.
export const familyEvents: Record<FamilyEventId, FamilyEvent> = {
  'play-break': {
    father: { id: 'ellie', tiles: [{ x: 15, y: 14 }], facing: 'west' },
    child: 'ellie',
    duration: 5,
  },
  'help-ellie': {
    father: { id: 'sink', tiles: [{ x: 15, y: 15 }], facing: 'north' },
    child: 'wash',
    duration: 5,
  },
  'ellie-bedtime': {
    father: { id: 'nightstand', tiles: [{ x: 14, y: 3 }], facing: 'south' },
    child: 'bunk',
    duration: 4,
  },
};

export class FamilyRoutine {
  private eventId: FamilyEventId | null = null;
  private secondsTogether = 0;

  snapshot() {
    return { eventId: this.eventId, secondsTogether: this.secondsTogether };
  }

  restore(saved: ReturnType<FamilyRoutine['snapshot']>): void {
    if (saved.eventId !== null && !Object.hasOwn(familyEvents, saved.eventId)) {
      throw new Error('Invalid family activity');
    }
    if (!Number.isFinite(saved.secondsTogether) || saved.secondsTogether < 0) {
      throw new Error('Invalid family activity progress');
    }
    this.eventId = saved.eventId;
    this.secondsTogether = saved.secondsTogether;
  }

  get active(): FamilyEventId | null {
    return this.eventId;
  }

  get complete(): boolean {
    return this.eventId !== null && this.secondsTogether >= familyEvents[this.eventId].duration;
  }

  begin(id: FamilyEventId, father: Journey, child?: EllieRoutine): void {
    this.eventId = id;
    this.secondsTogether = 0;
    const event = familyEvents[id];
    child?.setActivity(event.child);
    if (father.ship.starterDeck) {
      const stationId =
        id === 'ellie-bedtime' ? 'nightstand' : id === 'help-ellie' ? 'foodFridge' : 'sink';
      const station = stationFor(stationId, father.ship);
      if (station) {
        father.go({ ...event.father, tiles: station.tiles, facing: station.facing });
        return;
      }
    }
    const room = id === 'ellie-bedtime' ? 'cabin' : 'kitchen';
    father.go({
      ...event.father,
      tiles: event.father.tiles.map((point) => homePoint(father.ship, room, point)),
    });
  }

  tick(seconds: number, father: Journey, child?: EllieRoutine): void {
    if (!this.eventId || father.state !== 'arrived' || (child && !child.arrived)) return;
    this.secondsTogether += seconds;
  }

  clear(): void {
    this.eventId = null;
    this.secondsTogether = 0;
  }
}
