import { stationFor, } from '@game/content/home.ts';
import { Journey, } from '@game/sim/journey.ts';
import { transportLabel, } from '@game/sim/production.ts';
import { isWalkable, } from '@game/sim/ship.ts';
const dock = { id: 'pip-dock', tiles: [{ x: 12, y: 6 }], facing: 'south' };
const patrol = [
    { id: 'pip-look', tiles: [{ x: 13, y: 6 }], facing: 'east' },
    { id: 'pip-inspect', tiles: [{ x: 18, y: 6 }], facing: 'south' },
    { id: 'pip-explore', tiles: [{ x: 25, y: 10 }], facing: 'west' },
    { id: 'pip-look', tiles: [{ x: 20, y: 10 }], facing: 'north' },
    dock,
];
/** One transport worker with interruptible, nonproductive idle activities. */
export class TransportBot {
    travel;
    production;
    world;
    assigned = false;
    task = null;
    idleSeconds = 0;
    patrolIndex = 0;
    retrySeconds = 0;
    constructor(world, production) {
        this.world = world;
        this.production = production;
        const position = world.layoutId === 'home-v4' ? { x: 10, y: 12 } : { x: 12, y: 6 };
        this.travel = new Journey(world, { id: 'pip', name: 'Pip', speed: 2.5, position });
        this.travel.go({ ...dock, tiles: [position] });
    }
    commission() {
        const dockStation = stationFor('robotDock', this.world);
        const position = dockStation?.tiles[0];
        if (!dockStation || !position || !isWalkable(this.world, position))
            return;
        this.travel.restore({ ...this.travel.snapshot(), position, order: null, stepEnd: null, progress: 0 });
        this.travel.go({ ...dockStation, id: 'pip-dock' });
    }
    get currentTask() {
        return this.task;
    }
    get enabled() {
        return this.assigned;
    }
    get pose() {
        if (this.assigned && this.production.carriedMaterial)
            return 'carry';
        if (this.travel.waitingForTraffic || this.travel.state === 'blocked')
            return 'wait';
        if (this.travel.state === 'walking')
            return 'move';
        if (this.travel.active?.id === 'pip-inspect')
            return 'inspect';
        if (this.travel.active?.id === 'pip-explore')
            return 'curious';
        if (this.travel.active?.id === 'pip-look')
            return 'idle_look';
        return 'idle';
    }
    get status() {
        if (this.travel.waitingForTraffic || this.travel.state === 'blocked')
            return 'Waiting for a clear path';
        if (this.task)
            return transportLabel(this.task);
        if (this.assigned && this.production.carriedMaterial)
            return 'Holding cargo · waiting for route';
        if (this.travel.state === 'walking')
            return 'Exploring the ship';
        if (this.pose === 'inspect')
            return 'Inspecting the hull';
        if (this.pose === 'curious' || this.pose === 'idle_look')
            return 'Looking around';
        return this.assigned ? 'Ready for transport' : 'Off transport duty';
    }
    setEnabled(enabled) {
        if (enabled === this.assigned)
            return;
        if (this.production.carriedMaterial)
            throw new Error('Finish the carried load before changing worker');
        this.assigned = enabled;
        this.task = null;
        this.idleSeconds = 0;
        this.travel.cancel();
    }
    refresh() {
        if (this.task && !this.production.isCurrent(this.task)) {
            this.task = null;
            this.travel.cancel();
        }
    }
    choosePatrol() {
        for (let attempt = 0; attempt < patrol.length; attempt++) {
            const route = this.world.layoutId === 'home-v4' ? [
                { id: 'pip-look', tiles: [{ x: 16, y: 12 }], facing: 'east' },
                { id: 'pip-inspect', tiles: [{ x: 35, y: 13 }], facing: 'south' },
                { id: 'pip-explore', tiles: [{ x: 56, y: 12 }], facing: 'west' },
                { id: 'pip-dock', tiles: stationFor('robotDock', this.world)?.tiles ?? [{ x: 10, y: 12 }], facing: 'south' },
            ] : patrol;
            const destination = route[this.patrolIndex % route.length];
            this.patrolIndex++;
            if (!destination || !destination.tiles.every((tile) => isWalkable(this.world, tile)) ||
                !this.travel.canReach(destination))
                continue;
            if (destination.tiles.some((tile) => tile.x === this.travel.position.x && tile.y === this.travel.position.y))
                continue;
            this.travel.go(destination);
            return;
        }
    }
    tick(delta) {
        if (!Number.isFinite(delta) || delta <= 0)
            return;
        this.refresh();
        if (this.task && this.travel.state === 'blocked') {
            this.task = null;
            this.travel.cancel();
        }
        if (this.assigned && !this.task) {
            const next = this.production.nextTransport((id) => {
                const station = stationFor(id, this.world);
                return !!station && this.travel.canReach(station);
            });
            const target = next ? stationFor(next.stationId, this.world) : undefined;
            if (next && target) {
                this.task = next;
                this.idleSeconds = 0;
                this.retrySeconds = 0;
                this.travel.go(target);
            }
        }
        // A carried load never becomes an idle activity, even with a closed door.
        const holding = this.assigned && !!this.production.carriedMaterial;
        if (!this.task && !holding && !this.travel.yielded) {
            if (this.travel.state === 'walking' && this.travel.waitingForTraffic) {
                this.retrySeconds += delta;
                if (this.retrySeconds >= 4) {
                    this.travel.cancel();
                    this.idleSeconds = 0;
                    this.retrySeconds = 0;
                }
            }
            else if (this.travel.state !== 'walking') {
                this.idleSeconds += delta;
                if (this.idleSeconds >= 6 + this.patrolIndex % 4 * 2) {
                    this.idleSeconds = 0;
                    this.choosePatrol();
                }
            }
            else {
                this.retrySeconds = 0;
            }
        }
        this.travel.tick(delta);
        if (this.task && this.travel.state === 'arrived' && this.travel.active?.id === this.task.stationId) {
            this.production.arrive(this.task);
            this.task = null;
            this.travel.cancel();
        }
    }
    snapshot() {
        return {
            enabled: this.assigned,
            task: this.task,
            travel: this.travel.snapshot(),
            idleSeconds: this.idleSeconds,
            patrolIndex: this.patrolIndex,
            retrySeconds: this.retrySeconds,
        };
    }
    restore(saved) {
        if (typeof saved.enabled !== 'boolean' || (saved.task &&
            (!saved.enabled || !this.production.isCurrent(saved.task))))
            throw new Error('Invalid saved Pip task');
        const idleSeconds = saved.idleSeconds ?? 0;
        const patrolIndex = saved.patrolIndex ?? 0;
        const retrySeconds = saved.retrySeconds ?? 0;
        if (![idleSeconds, retrySeconds, patrolIndex].every((value) => Number.isFinite(value) && value >= 0) ||
            !Number.isSafeInteger(patrolIndex))
            throw new Error('Invalid Pip idle state');
        this.assigned = saved.enabled;
        this.task = saved.task;
        this.idleSeconds = idleSeconds;
        this.patrolIndex = patrolIndex;
        this.retrySeconds = retrySeconds;
        this.travel.restore(saved.travel);
    }
}
