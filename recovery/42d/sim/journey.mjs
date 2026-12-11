import { shortestRoute, } from '@game/sim/path.ts';
import { isWalkable, tileKey, } from '@game/sim/ship.ts';
const epsilon = 1e-9;
function sameTile(tile, other) {
    return tile.x === other?.x && tile.y === other.y;
}
function heading(from, to) {
    if (to.x !== from.x)
        return to.x > from.x ? 'east' : 'west';
    return to.y > from.y ? 'south' : 'north';
}
export class Journey {
    world;
    actor;
    order = null;
    path = null;
    yieldGoal = null;
    stepGate = () => true;
    traffic = false;
    facing = 'south';
    leg = 1;
    // The astronaut's simulation tile stays fixed until the other end of this edge is reached.
    stepEnd = null;
    progress = 0;
    constructor(world, actor = world.astronaut) {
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
    restore(saved) {
        if (!isWalkable(this.world, saved.position) || !Number.isFinite(saved.progress) ||
            saved.progress < 0 || saved.progress >= 1 || ![-1, 1].includes(saved.leg) ||
            !['north', 'south', 'west', 'east'].includes(saved.facing))
            throw new Error('Invalid saved actor');
        if (saved.stepEnd && (!isWalkable(this.world, saved.stepEnd) ||
            Math.abs(saved.stepEnd.x - saved.position.x) + Math.abs(saved.stepEnd.y - saved.position.y) !== 1)) {
            throw new Error('Invalid saved movement edge');
        }
        if (!saved.stepEnd && saved.progress !== 0)
            throw new Error('Invalid saved movement progress');
        if (saved.order && (typeof saved.order.id !== 'string' || !saved.order.tiles.length ||
            !saved.order.tiles.every((point) => Number.isSafeInteger(point.x) && Number.isSafeInteger(point.y)) ||
            !['north', 'south', 'west', 'east'].includes(saved.order.facing)))
            throw new Error('Invalid saved destination');
        this.actor.position = { ...saved.position };
        this.order = saved.order;
        this.stepEnd = saved.stepEnd;
        this.progress = saved.progress;
        this.facing = saved.facing;
        this.leg = saved.leg;
        this.yieldGoal = null;
        this.refresh();
    }
    get ship() {
        return this.world;
    }
    get position() {
        return this.actor.position;
    }
    get actorId() {
        return this.actor.id;
    }
    canReach(goal) {
        return shortestRoute(this.world, this.position, new Set(goal.tiles.map(tileKey))) !== null;
    }
    get reservedTiles() {
        return this.stepEnd ? [this.position, this.stepEnd] : [this.position];
    }
    get nextTile() {
        return this.path?.[1];
    }
    get waitingForTraffic() {
        return this.traffic;
    }
    get yielded() {
        return this.yieldGoal !== null;
    }
    get yieldSettled() {
        return this.yielded && this.path?.length === 1 && !this.stepEnd;
    }
    setStepGate(gate) {
        this.stepGate = gate;
    }
    rerouteAround(avoid) {
        const goal = this.yieldGoal ?? this.order;
        if (!goal || this.stepEnd)
            return false;
        const route = shortestRoute(this.world, this.position, new Set(goal.tiles.map(tileKey)), avoid);
        if (!route)
            return false;
        this.path = route;
        this.turn();
        return true;
    }
    yieldTo(route) {
        const goal = route.at(-1);
        if (!goal)
            return;
        this.yieldGoal = { id: 'yield', tiles: [goal], facing: this.facing };
        this.path = route;
        this.turn();
    }
    releaseYield() {
        this.yieldGoal = null;
        this.refresh();
    }
    get active() {
        return this.order;
    }
    get route() {
        return this.path;
    }
    get state() {
        if (this.yieldGoal)
            return 'walking';
        if (!this.order)
            return 'idle';
        if (!this.path)
            return 'blocked';
        return this.path.length === 1 && !this.stepEnd ? 'arrived' : 'walking';
    }
    get feet() {
        const start = this.actor.position;
        if (!this.stepEnd)
            return start;
        return {
            x: start.x + this.progress * (this.stepEnd.x - start.x),
            y: start.y + this.progress * (this.stepEnd.y - start.y),
        };
    }
    get direction() {
        return this.facing;
    }
    get stride() {
        return this.progress >= 0.2 && this.progress < 0.8 ? this.leg : 0;
    }
    go(goal) {
        this.order = goal;
        this.refresh();
    }
    cancel() {
        this.order = null;
        this.refresh();
    }
    refresh() {
        const target = this.yieldGoal ?? this.order;
        this.path = target
            ? shortestRoute(this.world, this.actor.position, new Set(target.tiles.map(tileKey)))
            : null;
        this.traffic = false;
        this.turn();
    }
    canClose(door) {
        return !door.tiles.some((tile) => sameTile(tile, this.actor.position) ||
            sameTile(tile, this.stepEnd) ||
            sameTile(tile, this.path?.[1]));
    }
    tick(elapsedSeconds) {
        if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0)
            return;
        let distance = elapsedSeconds * this.actor.speed;
        while (distance > epsilon) {
            const next = this.path?.[1];
            if (next && !isWalkable(this.world, next)) {
                this.refresh();
                continue;
            }
            if (!this.stepEnd && next && !this.stepGate(next)) {
                this.traffic = true;
                return;
            }
            this.traffic = false;
            this.stepEnd ??= next ?? null;
            if (!this.stepEnd)
                return;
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
    turn() {
        const current = this.actor.position;
        const next = this.path?.[1];
        if (this.stepEnd && !sameTile(this.stepEnd, next)) {
            this.facing = heading(this.stepEnd, current);
        }
        else if (next) {
            this.facing = heading(current, next);
        }
        else if ((this.yieldGoal ?? this.order) && this.path) {
            this.facing = (this.yieldGoal ?? this.order)?.facing ?? this.facing;
        }
    }
}
