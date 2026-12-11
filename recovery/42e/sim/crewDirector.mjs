import { stationFor, } from '@game/content/home.ts';
import { workDefinition, } from '@game/content/workCatalog.ts';
import { computer, computerCapacity, } from '@game/sim/equipment.ts';
import { FamilyRoutine, } from '@game/sim/family.ts';
const dayMinutes = 24 * 60;
const autonomousStationIds = ['reactor', 'garden', 'furnace', 'tools', 'desk'];
const maintenanceCooldownMinutes = 90;
const leisureStations = ['coffee', 'television', 'armchair', 'bookshelf', 'diningChair'];
const priorities = { high: 0, normal: 1, low: 2 };
function normalizeMinute(minute) {
    return ((minute % dayMinutes) + dayMinutes) % dayMinutes;
}
export function crewPhase(minute) {
    const time = normalizeMinute(Math.floor(minute));
    if (time < 7 * 60)
        return 'sleep';
    if (time >= 12 * 60 + 30 && time < 13 * 60)
        return 'play-break';
    if (time >= 17 * 60 + 30 && time < 18 * 60)
        return 'help-ellie';
    if (time >= 18 * 60 && time < 18 * 60 + 15)
        return 'ellie-bedtime';
    return 'work';
}
export function elliePhase(minute) {
    const time = normalizeMinute(Math.floor(minute));
    if (time < 7 * 60 || time >= 18 * 60)
        return 'sleep';
    if (time >= 12 * 60 + 30 && time < 13 * 60)
        return 'with-dad';
    if (time >= 17 * 60 + 30)
        return 'with-dad';
    return 'play';
}
export const queueCapacity = computerCapacity;
export class CrewDirector {
    travel;
    child;
    otherOrders;
    family = new FamilyRoutine();
    orders = [];
    pausedBackground = new Map();
    nextId = 1;
    computerLevel = 1;
    minuteOfDay = 7 * 60;
    activeJob = null;
    activeTransport = null;
    production;
    handlesTransport;
    externalDestination;
    externalWork;
    productionPowered;
    prioritizeExternal;
    canHarvest;
    harvest;
    lastPhase = 'work';
    autoIndex = 0;
    leisureIndex = 0;
    completedOrders = 0;
    computerRequested = false;
    computerOpen = false;
    elapsed = 0;
    gardenReady = true;
    nextGardenReadyAt = 0;
    autoHarvest = false;
    gatheredHerbs = 0;
    lastMaintenance = new Map();
    retryAfter = 0;
    nextChildChoice = 0;
    childChoice = 0;
    constructor(travel, child, otherOrders = () => 0, production, handlesTransport = () => true, externalDestination = () => null, externalWork = () => { }, productionPowered = () => true, prioritizeExternal = () => false, canHarvest = () => true, harvest = () => true, meals = null, mayEat = () => true) {
        this.travel = travel;
        this.child = child;
        this.otherOrders = otherOrders;
        this.production = production;
        this.handlesTransport = handlesTransport;
        this.externalDestination = externalDestination;
        this.externalWork = externalWork;
        this.productionPowered = productionPowered;
        this.prioritizeExternal = prioritizeExternal;
        this.canHarvest = canHarvest;
        this.harvest = harvest;
        this.meals = meals;
        this.mayEat = mayEat;
    }
    snapshot() {
        return {
            orders: this.orders,
            pausedBackground: [...this.pausedBackground.entries()],
            lastMaintenance: [...this.lastMaintenance.entries()],
            family: this.family.snapshot(),
            nextId: this.nextId,
            computerLevel: this.computerLevel,
            minuteOfDay: this.minuteOfDay,
            activeJob: this.activeJob,
            activeTransport: this.activeTransport,
            lastPhase: this.lastPhase,
            autoIndex: this.autoIndex,
            leisureIndex: this.leisureIndex,
            completedOrders: this.completedOrders,
            computerRequested: this.computerRequested,
            elapsed: this.elapsed,
            gardenReady: this.gardenReady,
            nextGardenReadyAt: this.nextGardenReadyAt,
            autoHarvest: this.autoHarvest,
            gatheredHerbs: this.gatheredHerbs,
            retryAfter: this.retryAfter,
            nextChildChoice: this.nextChildChoice,
            childChoice: this.childChoice,
        };
    }
    restore(saved) {
        const scalars = [saved.nextId, saved.computerLevel, saved.minuteOfDay, saved.autoIndex,
            saved.completedOrders, saved.elapsed, saved.nextGardenReadyAt, saved.gatheredHerbs,
            saved.retryAfter, saved.nextChildChoice, saved.childChoice];
        if (!scalars.every((value) => Number.isFinite(value) && value >= 0) ||
            !Number.isSafeInteger(saved.computerLevel) || saved.computerLevel < 1 ||
            saved.computerLevel > computer.maxLevel || saved.minuteOfDay >= dayMinutes ||
            !['sleep', 'work', 'play-break', 'help-ellie', 'ellie-bedtime'].includes(saved.lastPhase)) {
            throw new Error('Invalid saved crew schedule');
        }
        const jobs = [
            ...saved.orders,
            ...(saved.activeJob ? [saved.activeJob.order] : []),
            ...saved.pausedBackground.map((entry) => entry[1].order),
        ];
        for (const job of jobs) {
            if (!stationFor(job.stationId, this.travel.ship) || !Object.hasOwn(priorities, job.priority) ||
                !Number.isSafeInteger(job.id) || job.id < 0 || !Number.isFinite(job.progressSeconds) ||
                job.progressSeconds < 0 || job.progressSeconds > workDefinition(job.stationId).duration) {
                throw new Error('Invalid saved work order');
            }
        }
        if (saved.activeTransport && !this.production?.isCurrent(saved.activeTransport)) {
            throw new Error('Invalid saved transport');
        }
        this.orders = saved.orders.map((order) => ({ ...order }));
        this.pausedBackground.clear();
        for (const [key, job] of saved.pausedBackground)
            this.pausedBackground.set(key, job);
        this.lastMaintenance.clear();
        for (const [key, time] of saved.lastMaintenance)
            this.lastMaintenance.set(key, time);
        this.family.restore(saved.family);
        this.computerOpen = false;
        this.nextId = saved.nextId;
        this.computerLevel = saved.computerLevel;
        this.minuteOfDay = saved.minuteOfDay;
        this.activeJob = saved.activeJob;
        this.activeTransport = saved.activeTransport;
        this.lastPhase = saved.lastPhase;
        this.autoIndex = saved.autoIndex;
        const leisureIndex = saved.leisureIndex ?? 0;
        if (!Number.isSafeInteger(leisureIndex) || leisureIndex < 0)
            throw new Error('Invalid saved leisure state');
        this.leisureIndex = leisureIndex;
        this.completedOrders = saved.completedOrders;
        this.computerRequested = saved.computerRequested;
        this.elapsed = saved.elapsed;
        this.gardenReady = saved.gardenReady;
        this.nextGardenReadyAt = saved.nextGardenReadyAt;
        this.autoHarvest = saved.autoHarvest;
        this.gatheredHerbs = saved.gatheredHerbs;
        this.retryAfter = saved.retryAfter;
        this.nextChildChoice = saved.nextChildChoice;
        this.childChoice = saved.childChoice;
    }
    get minute() {
        return Math.floor(this.minuteOfDay + 1e-8) % dayMinutes;
    }
    get elapsedMinutes() {
        return this.elapsed;
    }
    get phase() {
        const phase = crewPhase(this.minute);
        // Finish a real bedtime event even if walking took longer than its nominal window.
        if (phase === 'work' && this.family.active === 'ellie-bedtime' && !this.family.complete) {
            return 'ellie-bedtime';
        }
        return phase;
    }
    get childPhase() {
        return elliePhase(this.minute);
    }
    get familyComplete() {
        return this.family.complete;
    }
    get childSleeping() {
        return this.childPhase === 'sleep' && this.child?.goal === 'bunk' && this.child.arrived &&
            (this.phase !== 'ellie-bedtime' || this.family.complete);
    }
    get clock() {
        const hour = Math.floor(this.minute / 60);
        const minute = this.minute % 60;
        return String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0');
    }
    get capacity() {
        return computerCapacity(this.computerLevel);
    }
    get level() {
        return this.computerLevel;
    }
    get queue() {
        return this.orders;
    }
    get transport() {
        return this.activeTransport;
    }
    get current() {
        return this.travel.active?.id ?? null;
    }
    get finished() {
        return this.completedOrders;
    }
    get herbCount() {
        return this.gatheredHerbs;
    }
    get plantsReady() {
        return this.gardenReady;
    }
    get harvestAutomatically() {
        return this.autoHarvest;
    }
    get activeOrder() {
        return this.activeJob?.source === 'manual' ? this.activeJob.order : null;
    }
    get activeOrderId() {
        return this.activeOrder?.id ?? null;
    }
    get progress() {
        const job = this.activeJob;
        return job ? job.order.progressSeconds / workDefinition(job.order.stationId).duration : 0;
    }
    orderStatus(order) {
        const definition = workDefinition(order.stationId);
        if (definition.requirement === 'garden-ready' && !this.gardenReady)
            return 'Waiting for growth';
        if (definition.requirement === 'garden-ready' && !this.canHarvest())
            return 'Waiting for food storage';
        if (definition.requirement === 'child-awake') {
            if (this.childPhase === 'sleep')
                return 'Waiting for Ellie to wake';
            if (this.child && !this.child.canReach('ellie'))
                return 'Path blocked';
        }
        const destination = stationFor(order.stationId, this.travel.ship);
        return destination && this.travel.canReach(destination) ? 'Queued' : 'Path blocked';
    }
    toggleAutoHarvest() {
        this.autoHarvest = !this.autoHarvest;
        this.retryAfter = 0;
        if (!this.autoHarvest && this.activeJob?.source === 'harvest')
            this.skipCurrent();
        return this.autoHarvest;
    }
    skipCurrent() {
        if (this.phase !== 'work' || this.activeTransport || this.meals?.active)
            return;
        if (this.activeJob?.source === 'maintenance') {
            this.lastMaintenance.set(this.activeJob.order.stationId, this.elapsed);
        }
        this.activeJob = null;
        this.travel.cancel();
        this.retryAfter = 0;
    }
    setClock(minute) {
        if (!Number.isFinite(minute))
            throw new Error('Invalid time');
        // Debug clock changes only the schedule. Growth and cooldowns use elapsed time.
        this.minuteOfDay = normalizeMinute(minute);
        this.family.clear();
        this.suspendJob();
        this.lastPhase = 'work';
        this.retryAfter = 0;
        this.applySchedule();
        this.updateChild();
    }
    setComputerOpen(open) {
        this.computerOpen = open;
    }
    visitComputerWhenAvailable() {
        this.computerRequested = true;
        this.retryAfter = 0;
        if (this.phase === 'work' && this.activeJob?.source === 'leisure')
            this.suspendJob();
    }
    upgradeComputer() {
        this.computerLevel = Math.min(computer.maxLevel, this.computerLevel + 1);
        return this.capacity;
    }
    enqueue(stationId, priority = 'normal') {
        const station = stationFor(stationId, this.travel.ship);
        if (!station || this.travel.ship.rooms.some((room) => this.travel.ship.lockedRooms?.has(room.id) && station.tiles.some((point) => point.x >= room.x && point.x < room.x + room.width && point.y >= room.y && point.y < room.y + room.height)))
            return false;
        if (!Object.hasOwn(priorities, priority))
            return false;
        if (this.orders.length + Number(this.activeOrder !== null) + this.otherOrders() >= this.capacity)
            return false;
        this.orders = [...this.orders, { id: this.nextId++, stationId, priority, progressSeconds: 0 }];
        this.retryAfter = 0;
        return true;
    }
    setPriority(id, priority) {
        if (!Object.hasOwn(priorities, priority))
            return;
        this.orders = this.orders.map((order) => order.id === id ? { ...order, priority } : order);
        this.retryAfter = 0;
    }
    cancel(id) {
        if (this.activeOrder?.id === id)
            this.skipCurrent();
        this.orders = this.orders.filter((order) => order.id !== id);
    }
    moveOrder(id, displacement) {
        const index = this.orders.findIndex((order) => order.id === id);
        const target = index + displacement;
        if (!Number.isSafeInteger(displacement) || index < 0 || target < 0 || target >= this.orders.length)
            return;
        const next = [...this.orders];
        const [order] = next.splice(index, 1);
        if (!order)
            return;
        next.splice(target, 0, order);
        this.orders = next;
    }
    refreshProduction() {
        if (this.activeTransport && (!this.handlesTransport() || !this.production?.isCurrent(this.activeTransport))) {
            this.suspendJob();
        }
        this.retryAfter = 0;
    }
    refreshRoutes() {
        this.travel.refresh();
        this.child?.travel.refresh();
        this.retryAfter = 0;
    }
    tick(seconds) {
        if (!Number.isFinite(seconds) || seconds <= 0)
            return;
        let remaining = seconds;
        while (remaining > 1e-9) {
            const delta = Math.min(remaining, 1 / 30);
            this.advance(delta);
            remaining -= delta;
        }
    }
    advance(delta) {
        this.production?.tick(delta, this.productionPowered());
        this.elapsed += delta;
        this.minuteOfDay = normalizeMinute(this.minuteOfDay + delta);
        if (this.elapsed >= this.nextGardenReadyAt)
            this.gardenReady = true;
        this.applySchedule();
        this.updateChild();
        const arrivedBefore = this.travel.state === 'arrived';
        this.travel.tick(delta);
        this.child?.tick(delta);
        if (this.meals?.active && this.phase === 'work') {
            this.meals.advance(delta, this.elapsed, this.travel, this.child);
            return;
        }
        if (this.phase !== 'work') {
            if (arrivedBefore)
                this.family.tick(delta, this.travel, this.child);
            return;
        }
        if (this.activeTransport) {
            const task = this.activeTransport;
            if (this.travel.state === 'arrived' && this.travel.active?.id === task.stationId) {
                this.production?.arrive(task);
                this.suspendJob();
                this.retryAfter = 0;
            }
            return;
        }
        if (!this.activeJob) {
            if (arrivedBefore && this.travel.state === 'arrived')
                this.externalWork(delta);
            return;
        }
        if (!arrivedBefore || this.travel.state !== 'arrived')
            return;
        const definition = workDefinition(this.activeJob.order.stationId);
        if (definition.effect === 'family' && this.child && !this.child.arrived)
            return;
        const productive = definition.effect !== 'family' && ['manual', 'maintenance', 'harvest'].includes(this.activeJob.source);
        const multiplier = productive ? (this.meals?.multiplier('callum', this.elapsed) ?? 1) : 1;
        this.activeJob.order = {
            ...this.activeJob.order,
            progressSeconds: Math.min(definition.duration, this.activeJob.order.progressSeconds + delta * multiplier),
        };
        if (this.activeJob.order.progressSeconds >= definition.duration - 1e-8)
            this.finishJob();
    }
    finishJob() {
        const job = this.activeJob;
        if (!job)
            return;
        if (workDefinition(job.order.stationId).effect === 'harvest' && this.gardenReady &&
            (job.source === 'manual' || job.source === 'harvest') && this.harvest()) {
            this.gatheredHerbs++;
            this.gardenReady = false;
            this.nextGardenReadyAt = this.elapsed + 120;
        }
        if (job.source === 'maintenance')
            this.lastMaintenance.set(job.order.stationId, this.elapsed);
        if (job.source === 'manual')
            this.completedOrders++;
        this.activeJob = null;
        this.travel.cancel();
        this.retryAfter = 0;
    }
    suspendJob() {
        this.activeTransport = null;
        if (this.activeJob) {
            const { source, order } = this.activeJob;
            if (source === 'manual')
                this.orders = [order, ...this.orders];
            else if (source === 'computer')
                this.computerRequested = true;
            else if (source !== 'leisure')
                this.pausedBackground.set(source + ':' + order.stationId, this.activeJob);
        }
        this.activeJob = null;
        this.travel.cancel();
    }
    availableManual() {
        let bestIndex = -1;
        let bestPriority = Infinity;
        for (const [index, order] of this.orders.entries()) {
            const priority = priorities[order.priority];
            if (priority < bestPriority && this.orderStatus(order) === 'Queued') {
                bestIndex = index;
                bestPriority = priority;
            }
        }
        return bestIndex;
    }
    applySchedule() {
        const phase = this.phase;
        if (phase !== this.lastPhase) {
            this.suspendJob();
            this.family.clear();
            this.lastPhase = phase;
            this.retryAfter = 0;
        }
        if (this.meals?.active && (phase !== 'work' || this.childPhase === 'sleep' || !this.mayEat() ||
            !this.meals.canContinue(this.minute, this.elapsed, this.travel, this.child))) {
            this.meals.cancel(this.travel, this.child, this.elapsed);
        }
        if (phase !== 'work') {
            if (phase === 'sleep') {
                const bed = stationFor('bed', this.travel.ship);
                if (bed && this.travel.active?.id !== bed.id)
                    this.travel.go(bed);
            }
            else if (this.family.active !== phase) {
                this.family.begin(phase, this.travel, this.child);
            }
            return;
        }
        // Blocked orders keep their identity and progress. They never monopolise the worker.
        if (this.activeJob && (this.travel.state === 'blocked' ||
            (this.activeJob.order.stationId === 'ellie' && (this.childPhase === 'sleep' ||
                (this.child && !this.child.canReach('ellie'))))))
            this.suspendJob();
        if (this.activeTransport && (!this.production?.isCurrent(this.activeTransport) ||
            this.travel.state === 'blocked'))
            this.suspendJob();
        if (this.meals?.active) {
            this.meals.resume(this.travel, this.child);
            return;
        }
        if (this.meals && !this.activeTransport && this.childPhase !== 'sleep' && this.mayEat()) {
            const offer = this.meals.offer(this.minute, this.elapsed, this.travel, this.child);
            if (offer) {
                this.suspendJob();
                this.meals.begin(offer, this.travel, this.child);
                return;
            }
        }
        if (this.prioritizeExternal()) {
            const target = this.externalDestination();
            if (target) {
                if (this.activeJob || this.activeTransport || this.travel.active?.id !== target.id) {
                    this.suspendJob();
                    this.travel.go(target);
                }
                return;
            }
        }
        if (this.activeTransport || this.activeJob?.source === 'manual')
            return;
        const manualIndex = this.availableManual();
        const manual = this.orders[manualIndex];
        const transport = this.handlesTransport() ? this.production?.nextTransport((id) => {
            const station = stationFor(id, this.travel.ship);
            return !!station && this.travel.canReach(station);
        }) : undefined;
        if (transport && (!manual || manual.priority !== 'high' || this.production?.carriedMaterial)) {
            this.suspendJob();
            const destination = stationFor(transport.stationId, this.travel.ship);
            if (!destination)
                throw new Error('Missing production station');
            this.activeTransport = transport;
            this.travel.go(destination);
            return;
        }
        if (manualIndex >= 0) {
            this.suspendJob();
            const selected = this.orders[manualIndex];
            if (selected) {
                this.orders = this.orders.filter((order) => order.id !== selected.id);
                this.startJob({ source: 'manual', order: selected });
            }
            return;
        }
        const external = this.externalDestination();
        if (external) {
            if (this.travel.active?.id !== external.id || this.activeJob) {
                this.suspendJob();
                this.travel.go(external);
            }
            return;
        }
        if (this.activeJob || this.elapsed < this.retryAfter)
            return;
        if (this.autoHarvest && this.gardenReady && this.canHarvest() && this.startBackground('harvest', 'garden'))
            return;
        if (this.computerRequested && this.startBackground('computer', 'desk')) {
            this.computerRequested = false;
            return;
        }
        for (let i = 0; i < autonomousStationIds.length; i++) {
            const stationId = autonomousStationIds[this.autoIndex % autonomousStationIds.length];
            this.autoIndex++;
            if (!stationId)
                continue;
            const last = this.lastMaintenance.get(stationId);
            if (last !== undefined && this.elapsed - last < maintenanceCooldownMinutes)
                continue;
            if (this.startBackground('maintenance', stationId))
                return;
        }
        for (let i = 0; i < leisureStations.length; i++) {
            const stationId = leisureStations[this.leisureIndex++ % leisureStations.length];
            if (stationId && this.startBackground('leisure', stationId))
                return;
        }
        this.retryAfter = this.elapsed + 1;
    }
    startBackground(source, stationId) {
        const destination = stationFor(stationId, this.travel.ship);
        if (!destination || !this.travel.canReach(destination))
            return false;
        const key = source + ':' + stationId;
        const job = this.pausedBackground.get(key) ?? {
            source,
            order: { id: 0, stationId, priority: 'low', progressSeconds: 0 },
        };
        this.pausedBackground.delete(key);
        this.startJob(job);
        return true;
    }
    startJob(job) {
        const target = stationFor(job.order.stationId, this.travel.ship);
        if (!target)
            throw new Error('Missing work station');
        this.activeJob = job;
        this.travel.go(target);
    }
    updateChild() {
        if (!this.child)
            return;
        if (this.family.active || this.meals?.active)
            return;
        if (this.childPhase === 'sleep') {
            this.child.setActivity('bunk');
            return;
        }
        if (this.current === 'ellie' && this.activeJob) {
            this.child.setActivity('ellie');
            return;
        }
        if (this.computerOpen || this.current === 'desk') {
            this.child.setActivity('desk');
            return;
        }
        if (this.child.goal === 'bunk' || this.child.goal === 'desk' || this.child.goal === 'wash' ||
            (this.child.arrived && this.elapsed >= this.nextChildChoice)) {
            const activities = ['garden', 'ellie', 'television', 'garden'];
            const next = activities[this.childChoice % activities.length] ?? 'garden';
            this.childChoice++;
            this.nextChildChoice = this.elapsed + 18 * (this.meals?.multiplier('ellie', this.elapsed) ?? 1);
            this.child.setActivity(next);
        }
    }
}
