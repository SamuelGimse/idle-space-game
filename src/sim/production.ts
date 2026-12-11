import {
  smeltIron,
} from '../content/recipes.ts';
import {
  Inventory,
  type MaterialId,
  type MaterialStock,
  type StockView,
} from './inventory.ts';

export const machinePriorities = ['off', 'low', 'normal', 'high'] as const;
export type MachinePriority = (typeof machinePriorities)[number];

export function isAutomaticOrder(id: string): boolean {
  return id.startsWith('auto-iron-');
}

export type ProductionStatus =
  | 'waiting-materials'
  | 'reserved'
  | 'carrying-ore'
  | 'smelting'
  | 'ready-output'
  | 'carrying-bar'
  | 'completed'
  | 'cancelled';
export type ProductionOrder = {
  readonly id: string;
  readonly recipeId: typeof smeltIron.id;
  readonly stationId: typeof smeltIron.stationId;
  readonly status: ProductionStatus;
  readonly progressSeconds: number;
};
export type TransportTask = {
  readonly orderId: string;
  readonly action: 'collect-ore' | 'deliver-ore' | 'collect-bar' | 'deliver-bar';
  readonly stationId: 'coffin' | 'furnace';
};

export const productionStatusLabels: Record<ProductionStatus, string> = {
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
} as const;

export function transportLabel(task: TransportTask): string {
  return transportLabels[task.action];
}

function terminal(status: ProductionStatus): boolean {
  return status === 'completed' || status === 'cancelled';
}

export function canCancelProduction(order: ProductionOrder): boolean {
  return order.status === 'reserved' || order.status === 'waiting-materials';
}

function transportFor(order: ProductionOrder): TransportTask | null {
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
  private readonly inventory: Inventory;
  private readonly orders = new Map<string, ProductionOrder>();
  private changeCount = 0;
  private completedCount = 0;
  automaticPriority: MachinePriority = 'off';

  constructor(stock: MaterialStock = { ironOre: 1, ironBar: 0 }, inventory = new Inventory(stock)) {
    this.inventory = inventory;
  }

  snapshot() {
    return {
      stock: this.inventory.snapshot(),
      orders: [...this.orders.values()].map((order) => ({ ...order })),
    };
  }

  restore(saved: ReturnType<ProductionOrders['snapshot']>): void {
    const seen = new Set<string>();
    const active = saved.orders.filter(
      (order) => !terminal(order.status) && !canCancelProduction(order),
    );
    if (active.length > 1) throw new Error('Multiple active furnace orders');
    this.inventory.restore(saved.stock);
    this.orders.clear();
    this.completedCount = 0;
    for (const order of saved.orders) {
      if (
        typeof order.id !== 'string' ||
        !order.id.trim() ||
        seen.has(order.id) ||
        order.recipeId !== smeltIron.id ||
        order.stationId !== smeltIron.stationId ||
        !Object.hasOwn(productionStatusLabels, order.status) ||
        !Number.isFinite(order.progressSeconds) ||
        order.progressSeconds < 0 ||
        order.progressSeconds > smeltIron.durationSeconds
      )
        throw new Error('Invalid saved production order');
      seen.add(order.id);
      if (
        order.status === 'reserved' &&
        !this.inventory.reserve(
          'production:' + order.id,
          smeltIron.input.material,
          smeltIron.input.quantity,
        )
      )
        throw new Error('Invalid saved ore reservation');
      this.orders.set(order.id, { ...order });
      if (order.status === 'completed') this.completedCount++;
    }
    this.allocateWaiting();
    this.changeCount++;
  }

  get revision(): number {
    return this.changeCount;
  }

  get pending(): readonly ProductionOrder[] {
    return [...this.orders.values()].filter((order) => !terminal(order.status));
  }

  get pendingCount(): number {
    return this.pending.length;
  }

  get manualPendingCount(): number {
    return this.pending.filter((order) => !isAutomaticOrder(order.id)).length;
  }

  receiveOre(quantity: number): void {
    this.inventory.deposit('ironOre', quantity);
    this.allocateWaiting();
    this.changeCount++;
  }

  get completed(): number {
    return this.completedCount;
  }

  get carriedMaterial(): MaterialId | null {
    const status = this.inFlight?.status;
    if (status === 'carrying-ore') return 'ironOre';
    if (status === 'carrying-bar') return 'ironBar';
    return null;
  }

  get furnaceOre(): number {
    return Number(this.inFlight?.status === 'smelting');
  }

  get furnaceBars(): number {
    return Number(this.inFlight?.status === 'ready-output');
  }

  get furnaceWorking(): boolean {
    return this.furnaceOre > 0;
  }

  private get inFlight(): ProductionOrder | undefined {
    return this.pending.find((order) => !canCancelProduction(order));
  }

  get(id: string): ProductionOrder | undefined {
    return this.orders.get(id);
  }

  stock(material: MaterialId): StockView {
    return this.inventory.view(material);
  }

  submit(id: string): ProductionOrder {
    if (!id.trim()) throw new Error('Invalid order ID');
    const existing = this.get(id);
    if (existing) return existing;
    const order: ProductionOrder = {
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

  cancel(id: string): boolean {
    const order = this.orders.get(id);
    if (!order || !canCancelProduction(order)) return false;
    this.inventory.release('production:' + id);
    this.transition(order, 'cancelled');
    this.allocateWaiting();
    return true;
  }

  nextTransport(reachable: (id: TransportTask['stationId']) => boolean): TransportTask | null {
    const active = this.inFlight;
    const reserved = this.pending.filter((candidate) => candidate.status === 'reserved');
    const preferred =
      this.automaticPriority === 'high'
        ? reserved.find((candidate) => isAutomaticOrder(candidate.id))
        : reserved.find((candidate) => !isAutomaticOrder(candidate.id));
    const order = active ?? preferred ?? reserved[0];
    if (!order) return null;
    const task = transportFor(order);
    if (!task || !reachable(task.stationId)) return null;
    // Do not pick up a new load if the destination cannot also be reached.
    if (task.action === 'collect-ore' && !reachable('furnace')) return null;
    return task;
  }

  isCurrent(task: TransportTask): boolean {
    const order = this.orders.get(task.orderId);
    if (!order) return false;
    const current = transportFor(order);
    if (current?.action !== task.action || current.stationId !== task.stationId) return false;
    return task.action === 'collect-ore' ? !this.inFlight : this.inFlight?.id === task.orderId;
  }

  /** Called only after the actor has reached this task's physical use point. */
  arrive(task: TransportTask): boolean {
    if (!this.isCurrent(task)) return false;
    const order = this.orders.get(task.orderId);
    if (!order) return false;
    switch (task.action) {
      case 'collect-ore':
        if (
          !this.inventory.withdraw(
            'production:' + order.id,
            smeltIron.input.material,
            smeltIron.input.quantity,
          )
        ) {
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
  tick(seconds: number, powered = true): void {
    if (!powered || !Number.isFinite(seconds) || seconds <= 0) return;
    const order = this.inFlight;
    if (order?.status !== 'smelting') return;
    const progressSeconds = Math.min(smeltIron.durationSeconds, order.progressSeconds + seconds);
    const complete = progressSeconds >= smeltIron.durationSeconds - 1e-8;
    const next = {
      ...order,
      progressSeconds: complete ? smeltIron.durationSeconds : progressSeconds,
    };
    if (complete) {
      this.transition(next, 'ready-output');
      return;
    }
    this.orders.set(order.id, next);
    // Only repaint UI when its displayed percentage changes.
    if (
      Math.floor((progressSeconds / smeltIron.durationSeconds) * 100) !==
      Math.floor((order.progressSeconds / smeltIron.durationSeconds) * 100)
    ) {
      this.changeCount++;
    }
  }

  private transition(order: ProductionOrder, status: ProductionStatus): void {
    this.orders.set(order.id, { ...order, status });
    this.changeCount++;
  }

  private allocateWaiting(): void {
    const { material, quantity } = smeltIron.input;
    for (const order of this.orders.values()) {
      if (order.status !== 'waiting-materials') continue;
      if (!this.inventory.reserve('production:' + order.id, material, quantity)) break;
      this.orders.set(order.id, { ...order, status: 'reserved' });
    }
  }
}
