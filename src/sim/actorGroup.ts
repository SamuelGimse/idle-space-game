import type {
  Journey,
} from './journey.ts';
import {
  type Door,
  type FloorTile,
  type Ship,
  tileKey,
} from './ship.ts';

type CollisionKind = 'human' | 'bot';

type Yield = { readonly forActor: Journey; readonly conflict: string };

/** Reserves the current cell and in-flight edge of every registered actor. */
export class ActorGroup {
  private readonly ship: Ship;
  private readonly actors = new Map<string, Journey>();
  private readonly kinds = new Map<string, CollisionKind>();
  private readonly priorities = new Map<string, () => number>();
  private readonly yielding = new Map<Journey, Yield>();

  constructor(ship: Ship) {
    this.ship = ship;
  }

  add(journey: Journey, priority = () => 0, kind: CollisionKind = 'human'): void {
    if (this.actors.has(journey.actorId)) throw new Error('Duplicate actor: ' + journey.actorId);
    this.actors.set(journey.actorId, journey);
    this.priorities.set(journey.actorId, priority);
    this.kinds.set(journey.actorId, kind);
    journey.setStepGate((next) => this.allowStep(journey, next));
  }

  remove(actorId: string): void {
    const actor = this.actors.get(actorId);
    if (!actor) return;
    actor.setStepGate(() => true);
    this.yielding.delete(actor);
    if (actor.yielded) actor.releaseYield();
    this.actors.delete(actorId);
    this.priorities.delete(actorId);
    this.kinds.delete(actorId);
    for (const [waiting, record] of this.yielding) {
      if (record.forActor === actor) this.release(waiting);
    }
  }

  resetYields(): void {
    for (const actor of this.yielding.keys()) actor.releaseYield();
    this.yielding.clear();
  }

  validateReservations(): void {
    const seen = new Set<string>();
    for (const actor of this.actors.values()) {
      for (const tile of actor.reservedTiles) {
        const key = this.kinds.get(actor.actorId) + ':' + tileKey(tile);
        if (seen.has(key)) throw new Error('Overlapping saved actors');
        seen.add(key);
      }
    }
  }

  rerouteAvailable(actorId: string, avoidDoorQueues = false): boolean {
    const actor = this.actors.get(actorId);
    if (!actor) return false;
    const avoid = this.occupiedByOthers(actor);
    if (avoidDoorQueues)
      for (const door of this.ship.doors) {
        const occupant = this.doorOccupant(door);
        if (occupant && occupant !== actorId)
          for (const tile of door.tiles) avoid.add(tileKey(tile));
      }
    return actor.rerouteAround(avoid);
  }

  doorOccupant(door: Door): string | null {
    for (const journey of this.actors.values()) {
      if (!journey.canClose(door)) return journey.actorId;
    }
    return null;
  }

  toggleDoor(door: Door): boolean {
    if (
      !this.ship.doors.includes(door) ||
      door.passage ||
      door.roomIds.some((id) => this.ship.lockedRooms?.has(id))
    )
      return false;
    if (door.open && this.doorOccupant(door)) return false;
    door.open = !door.open;
    for (const journey of this.actors.values()) journey.refresh();
    return true;
  }

  update(): void {
    for (const [actor, record] of this.yielding) {
      const higher = record.forActor;
      const stillNeeded =
        higher.reservedTiles.some((tile) => tileKey(tile) === record.conflict) ||
        (higher.route?.some((tile) => tileKey(tile) === record.conflict) ?? false);
      if (!stillNeeded || actor.route === null || higher.state === 'arrived') {
        this.release(actor);
        // A route can end on the shared tile. Once that actor has settled, route around it.
        if (stillNeeded && higher.state === 'arrived') {
          actor.rerouteAround(this.occupiedByOthers(actor));
        }
      }
    }
  }

  private release(actor: Journey): void {
    this.yielding.delete(actor);
    actor.releaseYield();
  }

  private conflicts(first: Journey, second: Journey): boolean {
    return first !== second && this.kinds.get(first.actorId) === this.kinds.get(second.actorId);
  }

  private occupiedByOthers(actor: Journey): Set<string> {
    const keys = new Set<string>();
    for (const other of this.actors.values()) {
      if (!this.conflicts(actor, other)) continue;
      for (const tile of other.reservedTiles) keys.add(tileKey(tile));
    }
    return keys;
  }

  private allowStep(actor: Journey, next: FloorTile): boolean {
    const conflict = tileKey(next);
    const blocker = [...this.actors.values()].find(
      (other) =>
        this.conflicts(actor, other) &&
        other.reservedTiles.some((tile) => tileKey(tile) === conflict),
    );
    if (!blocker) {
      if (this.kinds.get(actor.actorId) === 'bot') {
        const humanTiles = new Set<string>();
        for (const other of this.actors.values()) {
          if (this.kinds.get(other.actorId) === 'human') {
            for (const point of other.reservedTiles) humanTiles.add(tileKey(point));
          }
        }
        if (humanTiles.has(conflict)) {
          const avoid = new Set([...humanTiles, ...this.occupiedByOthers(actor)]);
          // If no alternative is possible, pass through instead of deadlocking.
          if (actor.rerouteAround(avoid)) return false;
        }
      }
      return true;
    }
    // Cargo and assigned work take precedence, with registration order breaking ties. Find a siding
    // outside the higher-priority route instead of swapping two occupied cells.
    const ordered = [...this.actors.values()];
    const actorPriority = this.priorities.get(actor.actorId)?.() ?? 0;
    const blockerPriority = this.priorities.get(blocker.actorId)?.() ?? 0;
    const hasPriority =
      actorPriority > blockerPriority ||
      (actorPriority === blockerPriority && ordered.indexOf(actor) < ordered.indexOf(blocker));
    // A stationary actor must also make space when a peer needs to pass through
    // its cell (for example Dad at the cabin entrance while Ellie is on her way).
    const passStationaryPeer =
      actorPriority === blockerPriority &&
      blocker.state === 'arrived' &&
      (actor.route?.length ?? 0) > 2;
    if ((hasPriority || passStationaryPeer) && !blocker.yielded && !actor.yielded) {
      if (this.requestYield(blocker, actor, conflict)) return false;
    }
    actor.rerouteAround(this.occupiedByOthers(actor));
    return false;
  }

  private requestYield(actor: Journey, higher: Journey, conflict: string): boolean {
    const avoid = this.occupiedByOthers(actor);
    const mainRoute = new Set((higher.route ?? higher.reservedTiles).map(tileKey));
    const safe = new Set(
      this.ship.floorTiles.map(tileKey).filter((key) => !mainRoute.has(key) && !avoid.has(key)),
    );
    const route = actor.findRoute(safe, avoid);
    if (!route || route.length < 2) return false;
    actor.yieldTo(route);
    this.yielding.set(actor, { forActor: higher, conflict });
    return true;
  }
}
