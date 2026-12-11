import { homePoint, } from '@game/content/home.ts';
// Separate use points keep the two people next to one another, not on the same tile.
export const familyEvents = {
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
    eventId = null;
    secondsTogether = 0;
    snapshot() {
        return { eventId: this.eventId, secondsTogether: this.secondsTogether };
    }
    restore(saved) {
        if (saved.eventId !== null && !Object.hasOwn(familyEvents, saved.eventId)) {
            throw new Error('Invalid family activity');
        }
        if (!Number.isFinite(saved.secondsTogether) || saved.secondsTogether < 0) {
            throw new Error('Invalid family activity progress');
        }
        this.eventId = saved.eventId;
        this.secondsTogether = saved.secondsTogether;
    }
    get active() {
        return this.eventId;
    }
    get complete() {
        return this.eventId !== null && this.secondsTogether >= familyEvents[this.eventId].duration;
    }
    begin(id, father, child) {
        this.eventId = id;
        this.secondsTogether = 0;
        const event = familyEvents[id];
        child?.setActivity(event.child);
        const room = id === 'ellie-bedtime' ? 'cabin' : 'kitchen';
        father.go({ ...event.father, tiles: event.father.tiles.map((point) => homePoint(father.ship, room, point)) });
    }
    tick(seconds, father, child) {
        if (!this.eventId || father.state !== 'arrived' || (child && !child.arrived))
            return;
        this.secondsTogether += seconds;
    }
    clear() {
        this.eventId = null;
        this.secondsTogether = 0;
    }
}
