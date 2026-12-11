import { smeltIron, } from '@game/content/recipes.ts';
import { Inventory, } from '@game/sim/inventory.ts';
export const machinePriorities = ['off', 'low', 'normal', 'high'];
export function isAutomaticOrder(id) { return id.startsWith('auto-iron-'); }
export const productionStatusLabels = {
    'waiting-materials': 'Waiting for iron ore',
    reserved: 'Reserved · awaiting collection',
    'carrying-ore': 'Carrying iron ore to furnace',
    smelting: 'Smelting iron',
    'ready-output': 'Iron bar ready for collection',
    'carrying-bar': 'Carrying iron bar to storage',
    completed: 'Completed',
    cancelled: 'Cancelled',
};
const transportLabels = {
    'collect-ore': 'Collecting iron ore',
    'deliver-ore': 'Delivering iron ore',
    'collect-bar': 'Collecting iron bar',
    'deliver-bar': 'Returning iron bar',
};
export function transportLabel(task) {
    return transportLabels[task.action];
}
function terminal(status) {
    return status === 'completed' || status === 'cancelled';
}
export function canCancelProduction(order) {
    return order.status === 'reserved' || order.status === 'waiting-materials';
}
function transportFor(order) {
    switch (order.status) {
        case 'reserved':
            return { orderId: order.id, action: 'collect-ore', stationId: 'coffin' };
        case 'carrying-ore':
            return { orderId: order.id, action: 'deliver-ore', stationId: 'furnace' };
        case 'ready-output':
            return { orderId: order.id, action: 'collect-bar', stationId: 'furnace' };
        case 'carrying-bar':
            return { orderId: order.id, action: 'deliver-bar', stationId: 'coffin' };
        default:
            return null;
    }
}
/** One physical furnace slot, one carried unit and a FIFO reservation queue. */
export class ProductionOrders {
    inventory;
    orders = new Map();
    changeCount = 0;
    completedCount = 0;
    automaticPriority = 'off';
    constructor(stock = { ironOre: 1, ironBar: 0 }, inventory = new Inventory(stock)) {
        this.inventory = inventory;
    }
    snapshot() {
        return {
            stock: this.inventory.snapshot(),
            orders: [...this.orders.values()].map((order) => ({ ...order })),
        };
    }
    restore(saved) {
        const seen = new Set();
        const active = saved.orders.filter((order) => !terminal(order.status) && !canCancelProduction(order));
        if (active.length > 1)
            throw new Error('Multiple active furnace orders');
        this.inventory.restore(saved.stock);
        this.orders.clear();
        this.completedCount = 0;
        for (const order of saved.orders) {
            if (typeof order.id !== 'string' || !order.id.trim() || seen.has(order.id) ||
                order.recipeId !== smeltIron.id || order.stationId !== smeltIron.stationId ||
                !Object.hasOwn(productionStatusLabels, order.status) ||
                !Number.isFinite(order.progressSeconds) || order.progressSeconds < 0 ||
                order.progressSeconds > smeltIron.durationSeconds)
                throw new Error('Invalid saved production order');
            seen.add(order.id);
            if (order.status === 'reserved' && !this.inventory.reserve('production:' + order.id, smeltIron.input.material, smeltIron.input.quantity))
                throw new Error('Invalid saved ore reservation');
            this.orders.set(order.id, { ...order });
            if (order.status === 'completed')
                this.completedCount++;
        }
        this.allocateWaiting();
        this.changeCount++;
    }
    get revision() {
        return this.changeCount;
    }
    get pending() {
        return [...this.orders.values()].filter((order) => !terminal(order.status));
    }
    get pendingCount() {
        return this.pending.length;
    }
    get manualPendingCount() {
        return this.pending.filter((order) => !isAutomaticOrder(order.id)).length;
    }
    receiveOre(quantity) {
        this.inventory.deposit('ironOre', quantity);
        this.allocateWaiting();
        this.changeCount++;
    }
    get completed() {
        return this.completedCount;
    }
    get carriedMaterial() {
        const status = this.inFlight?.status;
        if (status === 'carrying-ore')
            return 'ironOre';
        if (status === 'carrying-bar')
            return 'ironBar';
        return null;
    }
    get furnaceOre() {
        return Number(this.inFlight?.status === 'smelting');
    }
    get furnaceBars() {
        return Number(this.inFlight?.status === 'ready-output');
    }
    get furnaceWorking() {
        return this.furnaceOre > 0;
    }
    get inFlight() {
        return this.pending.find((order) => !canCancelProduction(order));
    }
    get(id) {
        return this.orders.get(id);
    }
    stock(material) {
        return this.inventory.view(material);
    }
    submit(id) {
        if (!id.trim())
            throw new Error('Invalid order ID');
        const existing = this.get(id);
        if (existing)
            return existing;
        const order = {
            id,
            recipeId: smeltIron.id,
            stationId: smeltIron.stationId,
            status: 'waiting-materials',
            progressSeconds: 0,
        };
        this.orders.set(id, order);
        this.allocateWaiting();
        this.changeCount++;
        return this.orders.get(id) ?? order;
    }
    cancel(id) {
        const order = this.orders.get(id);
        if (!order || !canCancelProduction(order))
            return false;
        this.inventory.release('production:' + id);
        this.transition(order, 'cancelled');
        this.allocateWaiting();
        return true;
    }
    nextTransport(reachable) {
        const active = this.inFlight;
        const reserved = this.pending.filter((candidate) => candidate.status === 'reserved');
        const preferred = this.automaticPriority === 'high'
            ? reserved.find((candidate) => isAutomaticOrder(candidate.id))
            : reserved.find((candidate) => !isAutomaticOrder(candidate.id));
        const order = active ?? preferred ?? reserved[0];
        if (!order)
            return null;
        const task = transportFor(order);
        if (!task || !reachable(task.stationId))
            return null;
        // Do not pick up a new load if the destination cannot also be reached.
        if (task.action === 'collect-ore' && !reachable('furnace'))
            return null;
        return task;
    }
    isCurrent(task) {
        const order = this.orders.get(task.orderId);
        if (!order)
            return false;
        const current = transportFor(order);
        if (current?.action !== task.action || current.stationId !== task.stationId)
            return false;
        return task.action === 'collect-ore' ? !this.inFlight : this.inFlight?.id === task.orderId;
    }
    /** Called only after the actor has reached this task's physical use point. */
    arrive(task) {
        if (!this.isCurrent(task))
            return false;
        const order = this.orders.get(task.orderId);
        if (!order)
            return false;
        switch (task.action) {
            case 'collect-ore':
                if (!this.inventory.withdraw('production:' + order.id, smeltIron.input.material, smeltIron.input.quantity)) {
                    throw new Error('Reserved ore missing at collection');
                }
                this.transition(order, 'carrying-ore');
                return true;
            case 'deliver-ore':
                this.transition(order, 'smelting');
                return true;
            case 'collect-bar':
                this.transition(order, 'carrying-bar');
                return true;
            case 'deliver-bar':
                this.inventory.deposit(smeltIron.output.material, smeltIron.output.quantity);
                this.transition(order, 'completed');
                this.completedCount++;
                this.allocateWaiting();
                return true;
        }
    }
    /** Test supply until step 27. Furnace processing is independent of crew work. */
    tick(seconds, powered = true) {
        if (!powered || !Number.isFinite(seconds) || seconds <= 0)
            return;
        const order = this.inFlight;
        if (order?.status !== 'smelting')
            return;
        const progressSeconds = Math.min(smeltIron.durationSeconds, order.progressSeconds + seconds);
        const complete = progressSeconds >= smeltIron.durationSeconds - 1e-8;
        const next = { ...order, progressSeconds: complete ? smeltIron.durationSeconds : progressSeconds };
        if (complete) {
            this.transition(next, 'ready-output');
            return;
        }
        this.orders.set(order.id, next);
        // Only repaint UI when its displayed percentage changes.
        if (Math.floor(progressSeconds / smeltIron.durationSeconds * 100) !==
            Math.floor(order.progressSeconds / smeltIron.durationSeconds * 100)) {
            this.changeCount++;
        }
    }
    transition(order, status) {
        this.orders.set(order.id, { ...order, status });
        this.changeCount++;
    }
    allocateWaiting() {
        const { material, quantity } = smeltIron.input;
        for (const order of this.orders.values()) {
            if (order.status !== 'waiting-materials')
                continue;
            if (!this.inventory.reserve('production:' + order.id, material, quantity))
                break;
            this.orders.set(order.id, { ...order, status: 'reserved' });
        }
    }
}
