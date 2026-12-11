import { shortestRoute, } from '@game/sim/path.ts';
import { tileKey, } from '@game/sim/ship.ts';
/** Reserves the current cell and in-flight edge of every registered actor. */
export class ActorGroup {
    ship;
    actors = new Map();
    kinds = new Map();
    priorities = new Map();
    yielding = new Map();
    constructor(ship) {
        this.ship = ship;
    }
    add(journey, priority = () => 0, kind = 'human') {
        if (this.actors.has(journey.actorId))
            throw new Error('Duplicate actor: ' + journey.actorId);
        this.actors.set(journey.actorId, journey);
        this.priorities.set(journey.actorId, priority);
        this.kinds.set(journey.actorId, kind);
        journey.setStepGate((next) => this.allowStep(journey, next));
    }
    remove(actorId) {
        const actor = this.actors.get(actorId);
        if (!actor)
            return;
        actor.setStepGate(() => true);
        this.yielding.delete(actor);
        if (actor.yielded)
            actor.releaseYield();
        this.actors.delete(actorId);
        this.priorities.delete(actorId);
        this.kinds.delete(actorId);
        for (const [waiting, record] of this.yielding) {
            if (record.forActor === actor)
                this.release(waiting);
        }
    }
    resetYields() {
        for (const actor of this.yielding.keys())
            actor.releaseYield();
        this.yielding.clear();
    }
    validateReservations() {
        const seen = new Set();
        for (const actor of this.actors.values()) {
            for (const tile of actor.reservedTiles) {
                const key = this.kinds.get(actor.actorId) + ':' + tileKey(tile);
                if (seen.has(key))
                    throw new Error('Overlapping saved actors');
                seen.add(key);
            }
        }
    }
    doorOccupant(door) {
        for (const journey of this.actors.values()) {
            if (!journey.canClose(door))
                return journey.actorId;
        }
        return null;
    }
    toggleDoor(door) {
        if (!this.ship.doors.includes(door) || door.passage || door.roomIds.some((id) => this.ship.lockedRooms?.has(id)))
            return false;
        if (door.open && this.doorOccupant(door))
            return false;
        door.open = !door.open;
        for (const journey of this.actors.values())
            journey.refresh();
        return true;
    }
    update() {
        for (const [actor, record] of this.yielding) {
            const higher = record.forActor;
            const stillNeeded = higher.reservedTiles.some((tile) => tileKey(tile) === record.conflict) ||
                (higher.route?.some((tile) => tileKey(tile) === record.conflict) ?? false);
            if (!stillNeeded || actor.route === null)
                this.release(actor);
        }
    }
    release(actor) {
        this.yielding.delete(actor);
        actor.releaseYield();
    }
    conflicts(first, second) {
        return first !== second && this.kinds.get(first.actorId) === this.kinds.get(second.actorId);
    }
    occupiedByOthers(actor) {
        const keys = new Set();
        for (const other of this.actors.values()) {
            if (!this.conflicts(actor, other))
                continue;
            for (const tile of other.reservedTiles)
                keys.add(tileKey(tile));
        }
        return keys;
    }
    allowStep(actor, next) {
        const conflict = tileKey(next);
        const blocker = [...this.actors.values()].find((other) => this.conflicts(actor, other) &&
            other.reservedTiles.some((tile) => tileKey(tile) === conflict));
        if (!blocker) {
            if (this.kinds.get(actor.actorId) === 'bot') {
                const humanTiles = new Set();
                for (const other of this.actors.values()) {
                    if (this.kinds.get(other.actorId) === 'human') {
                        for (const point of other.reservedTiles)
                            humanTiles.add(tileKey(point));
                    }
                }
                if (humanTiles.has(conflict)) {
                    const avoid = new Set([...humanTiles, ...this.occupiedByOthers(actor)]);
                    // If no alternative is possible, pass through instead of deadlocking.
                    if (actor.rerouteAround(avoid))
                        return false;
                }
            }
            return true;
        }
        // Cargo and assigned work take precedence, with registration order breaking ties. Find a siding
        // outside the higher-priority route instead of swapping two occupied cells.
        const ordered = [...this.actors.values()];
        const actorPriority = this.priorities.get(actor.actorId)?.() ?? 0;
        const blockerPriority = this.priorities.get(blocker.actorId)?.() ?? 0;
        const hasPriority = actorPriority > blockerPriority ||
            (actorPriority === blockerPriority && ordered.indexOf(actor) < ordered.indexOf(blocker));
        // A stationary actor must also make space when a peer needs to pass through
        // its cell (for example Dad at the cabin entrance while Ellie is on her way).
        const passStationaryPeer = actorPriority === blockerPriority &&
            blocker.state === 'arrived' && (actor.route?.length ?? 0) > 2;
        if ((hasPriority || passStationaryPeer) && !blocker.yielded && !actor.yielded) {
            if (this.requestYield(blocker, actor, conflict))
                return false;
        }
        actor.rerouteAround(this.occupiedByOthers(actor));
        return false;
    }
    requestYield(actor, higher, conflict) {
        const avoid = this.occupiedByOthers(actor);
        const mainRoute = new Set((higher.route ?? higher.reservedTiles).map(tileKey));
        const safe = new Set(this.ship.floorTiles.map(tileKey).filter((key) => !mainRoute.has(key) && !avoid.has(key)));
        const route = shortestRoute(this.ship, actor.position, safe, avoid);
        if (!route || route.length < 2)
            return false;
        actor.yieldTo(route);
        this.yielding.set(actor, { forActor: higher, conflict });
        return true;
    }
}
