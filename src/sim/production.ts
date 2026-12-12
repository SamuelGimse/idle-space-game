import {
  isInstallationRecipe,
  isRecipeId,
  type Recipe,
  recipeFor,
  type RecipeId,
  smeltIron,
} from '../content/recipes.ts';
import type {
  OrderPriority,
} from './crewDirector.ts';
import {
  Inventory,
  type MaterialId,
  type MaterialStock,
  type StockView,
} from './inventory.ts';
import {
  materialNames,
} from './inventoryGrid.ts';
import {
  isOrderPriority,
  movePriorityOrder,
  prioritizedOrders,
  priorityOf,
} from './orderPriority.ts';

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
  readonly recipeId: RecipeId;
  readonly stationId: Recipe['stationId'];
  readonly status: ProductionStatus;
  readonly progressSeconds: number;
  readonly paused?: boolean;
  readonly priority?: OrderPriority;
};
export type TransportTask = {
  readonly orderId: string;
  readonly action: 'collect-ore' | 'deliver-ore' | 'collect-bar' | 'deliver-bar';
  readonly stationId: 'coffin' | Recipe['stationId'];
  readonly recipeId?: RecipeId;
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
  if (!task.recipeId || task.recipeId === smeltIron.id) return transportLabels[task.action];
  const recipe = recipeFor(task.recipeId);
  switch (task.action) {
    case 'collect-ore':
      return 'Collecting ' + materialNames[recipe.input.material].toLowerCase();
    case 'deliver-ore':
      return 'Delivering ' + materialNames[recipe.input.material].toLowerCase();
    case 'collect-bar':
      return recipe.output
        ? 'Collecting ' + materialNames[recipe.output.material].toLowerCase()
        : 'No output to collect';
    case 'deliver-bar':
      return recipe.output
        ? 'Returning ' + materialNames[recipe.output.material].toLowerCase()
        : 'No output to return';
  }
}

function terminal(status: ProductionStatus): boolean {
  return status === 'completed' || status === 'cancelled';
}

export function canCancelProduction(order: ProductionOrder): boolean {
  return order.status === 'reserved' || order.status === 'waiting-materials';
}

export function canReorderProduction(order: ProductionOrder): boolean {
  return !isAutomaticOrder(order.id) && canCancelProduction(order);
}

export function canPauseProduction(order: ProductionOrder): boolean {
  return (
    !isAutomaticOrder(order.id) &&
    !terminal(order.status) &&
    order.status !== 'carrying-ore' &&
    order.status !== 'carrying-bar'
  );
}

export function productionStatusLabel(order: ProductionOrder): string {
  if (order.paused) return 'Paused by player';
  if (order.recipeId === smeltIron.id) return productionStatusLabels[order.status];
  const recipe = recipeFor(order.recipeId);
  switch (order.status) {
    case 'waiting-materials':
      return 'Waiting for ' + materialNames[recipe.input.material].toLowerCase();
    case 'carrying-ore':
      if (!recipe.output) return 'Carrying component to equipment';
      return recipe.stationId === 'sheetPress' || recipe.stationId === 'rodMachine'
        ? 'Carrying materials to the Smelter room'
        : 'Carrying materials to Workshop';
    case 'smelting':
      return recipe.output ? 'Crafting' : 'Installing equipment';
    case 'ready-output':
      return 'Component ready for collection';
    case 'carrying-bar':
      return 'Carrying component to storage';
    default:
      return productionStatusLabels[order.status];
  }
}

function validInstallationStage(order: ProductionOrder): boolean {
  if (!isInstallationRecipe(order.recipeId)) return true;
  const duration = recipeFor(order.recipeId).durationSeconds;
  switch (order.status) {
    case 'waiting-materials':
    case 'reserved':
    case 'carrying-ore':
    case 'cancelled':
      return order.progressSeconds === 0;
    case 'smelting':
      return order.progressSeconds < duration;
    case 'completed':
      return order.progressSeconds === duration;
    case 'ready-output':
    case 'carrying-bar':
      return false;
  }
}

function transportFor(order: ProductionOrder): TransportTask | null {
  if (order.paused) return null;
  const identity =
    order.recipeId === smeltIron.id
      ? { orderId: order.id }
      : { orderId: order.id, recipeId: order.recipeId };
  switch (order.status) {
    case 'reserved':
      return { ...identity, action: 'collect-ore', stationId: 'coffin' };
    case 'carrying-ore':
      return { ...identity, action: 'deliver-ore', stationId: order.stationId };
    case 'ready-output':
      return isInstallationRecipe(order.recipeId)
        ? null
        : { ...identity, action: 'collect-bar', stationId: order.stationId };
    case 'carrying-bar':
      return isInstallationRecipe(order.recipeId)
        ? null
        : { ...identity, action: 'deliver-bar', stationId: 'coffin' };
    default:
      return null;
  }
}

/** One shared production slot, one carried unit and a FIFO reservation queue. */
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
    if (active.length > 1) throw new Error('Multiple active production orders');
    this.inventory.restore(saved.stock);
    this.orders.clear();
    this.completedCount = 0;
    for (const order of saved.orders) {
      if (
        typeof order.id !== 'string' ||
        !order.id.trim() ||
        seen.has(order.id) ||
        !isRecipeId(order.recipeId) ||
        order.stationId !== recipeFor(order.recipeId).stationId ||
        (isAutomaticOrder(order.id) && order.recipeId !== smeltIron.id) ||
        !Object.hasOwn(productionStatusLabels, order.status) ||
        (order.paused !== undefined && typeof order.paused !== 'boolean') ||
        (order.priority !== undefined &&
          (!isOrderPriority(order.priority) || isAutomaticOrder(order.id))) ||
        (order.paused === true && !canPauseProduction(order) && !terminal(order.status)) ||
        !Number.isFinite(order.progressSeconds) ||
        order.progressSeconds < 0 ||
        order.progressSeconds > recipeFor(order.recipeId).durationSeconds ||
        !validInstallationStage(order)
      )
        throw new Error('Invalid saved production order');
      seen.add(order.id);
      const { input } = recipeFor(order.recipeId);
      if (
        order.status === 'reserved' &&
        !this.inventory.reserve('production:' + order.id, input.material, input.quantity)
      )
        throw new Error('Invalid saved production reservation');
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
    return prioritizedOrders([...this.orders.values()].filter((order) => !terminal(order.status)));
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
    const order = this.inFlight;
    if (!order) return null;
    const recipe = recipeFor(order.recipeId);
    if (order.status === 'carrying-ore') return recipe.input.material;
    if (order.status === 'carrying-bar') return recipe.output?.material ?? null;
    return null;
  }

  get furnaceOre(): number {
    const order = this.inFlight;
    return Number(order?.stationId === 'furnace' && order.status === 'smelting');
  }

  get furnaceBars(): number {
    const order = this.inFlight;
    return Number(order?.stationId === 'furnace' && order.status === 'ready-output');
  }

  get furnaceWorking(): boolean {
    return this.furnaceOre > 0 && !this.inFlight?.paused;
  }

  get inFlightUnits(): number {
    return Number(!!this.inFlight);
  }

  get craftingOrder(): ProductionOrder | undefined {
    const order = this.inFlight;
    return order?.status === 'smelting' && order.stationId !== 'furnace' && !order.paused
      ? order
      : undefined;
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

  submit(id: string, recipeId: RecipeId = smeltIron.id): ProductionOrder {
    if (!id.trim()) throw new Error('Invalid order ID');
    const existing = this.get(id);
    if (existing) {
      if (existing.recipeId !== recipeId) throw new Error('Order recipe mismatch');
      return existing;
    }
    const recipe = recipeFor(recipeId);
    if (isAutomaticOrder(id) && recipeId !== smeltIron.id)
      throw new Error('Automatic order requires furnace recipe');
    const order: ProductionOrder = {
      id,
      recipeId,
      stationId: recipe.stationId,
      status: 'waiting-materials',
      progressSeconds: 0,
    };
    this.orders.set(id, order);
    this.allocateWaiting();
    this.changeCount++;
    return this.orders.get(id) ?? order;
  }

  setPaused(id: string, paused: boolean): boolean {
    const order = this.orders.get(id);
    if (!order || !canPauseProduction(order) || !!order.paused === paused) return false;
    this.orders.set(id, { ...order, paused });
    if (!paused) this.allocateWaiting();
    this.changeCount++;
    return true;
  }

  setPriority(id: string, priority: OrderPriority): boolean {
    const order = this.orders.get(id);
    if (!order || !canReorderProduction(order) || !isOrderPriority(priority)) return false;
    if (priorityOf(order) === priority) return false;
    this.orders.set(id, { ...order, priority });
    this.reallocateManualWaiting();
    return true;
  }

  moveOrder(id: string, displacement: number): boolean {
    const order = this.orders.get(id);
    if (!order || !canReorderProduction(order)) return false;
    const next = movePriorityOrder(
      [...this.orders.values()],
      order,
      canReorderProduction,
      displacement,
    );
    if (!next) return false;
    this.orders.clear();
    for (const entry of next) this.orders.set(entry.id, entry);
    this.reallocateManualWaiting();
    return true;
  }

  transportPriority(task: TransportTask): OrderPriority {
    const order = this.get(task.orderId);
    if (!order) return 'normal';
    if (isAutomaticOrder(order.id))
      return this.automaticPriority === 'off' ? 'normal' : this.automaticPriority;
    return priorityOf(order);
  }

  private reallocateManualWaiting(): void {
    // Never take a paused reservation, an automatic reservation, or another
    // subsystem's reservation. No material has left storage at this boundary.
    for (const order of this.pending) {
      if (!canReorderProduction(order) || order.paused || order.status !== 'reserved') continue;
      this.inventory.release('production:' + order.id);
      this.orders.set(order.id, { ...order, status: 'waiting-materials' });
    }
    this.allocateWaiting();
    this.changeCount++;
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
    const reserved = this.pending.filter(
      (candidate) => candidate.status === 'reserved' && !candidate.paused,
    );
    const preferred =
      this.automaticPriority === 'high'
        ? reserved.find((candidate) => isAutomaticOrder(candidate.id))
        : reserved.find((candidate) => !isAutomaticOrder(candidate.id));
    const order = active ?? preferred ?? reserved[0];
    if (!order) return null;
    const task = transportFor(order);
    if (!task || !reachable(task.stationId)) return null;
    // Do not pick up a new load if the destination cannot also be reached.
    if (task.action === 'collect-ore' && !reachable(order.stationId)) return null;
    return task;
  }

  isCurrent(task: TransportTask): boolean {
    const order = this.orders.get(task.orderId);
    if (!order) return false;
    const current = transportFor(order);
    if (
      current?.action !== task.action ||
      current.stationId !== task.stationId ||
      current.recipeId !== task.recipeId
    )
      return false;
    return task.action === 'collect-ore'
      ? this.nextTransport(() => true)?.orderId === task.orderId
      : this.inFlight?.id === task.orderId;
  }

  /** Called only after the actor has reached this task's physical use point. */
  arrive(task: TransportTask): boolean {
    if (!this.isCurrent(task)) return false;
    const order = this.orders.get(task.orderId);
    if (!order) return false;
    const { input, output } = recipeFor(order.recipeId);
    switch (task.action) {
      case 'collect-ore':
        if (!this.inventory.withdraw('production:' + order.id, input.material, input.quantity)) {
          throw new Error('Reserved material missing at collection');
        }
        this.transition(order, 'carrying-ore');
        return true;
      case 'deliver-ore':
        this.transition(order, 'smelting');
        return true;
      case 'collect-bar':
        if (!output) return false;
        this.transition(order, 'carrying-bar');
        return true;
      case 'deliver-bar':
        if (!output) return false;
        this.inventory.deposit(output.material, output.quantity);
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
    if (order?.status !== 'smelting' || order.stationId !== 'furnace' || order.paused) return;
    this.advance(order, seconds);
  }

  /** Called by Callum's existing external-work dispatcher only at the station. */
  workCraft(
    orderId: string,
    seconds: number,
    powered = true,
    install: (id: RecipeId) => boolean = () => false,
  ): boolean {
    const order = this.craftingOrder;
    if (!powered || !order || order.id !== orderId || !Number.isFinite(seconds) || seconds <= 0)
      return false;
    this.advance(order, seconds, install);
    const status = this.get(orderId)?.status;
    return status === 'ready-output' || status === 'completed';
  }

  private advance(
    order: ProductionOrder,
    seconds: number,
    install: (id: RecipeId) => boolean = () => false,
  ): void {
    const { durationSeconds, output } = recipeFor(order.recipeId);
    const progressSeconds = Math.min(durationSeconds, order.progressSeconds + seconds);
    const complete = progressSeconds >= durationSeconds - 1e-8;
    const next = {
      ...order,
      progressSeconds: complete ? durationSeconds : progressSeconds,
    };
    if (complete) {
      if (!output) {
        if (!install(order.recipeId)) return;
        this.transition(next, 'completed');
        this.completedCount++;
        this.allocateWaiting();
      } else this.transition(next, 'ready-output');
      return;
    }
    this.orders.set(order.id, next);
    // Only repaint UI when its displayed percentage changes.
    if (
      Math.floor((progressSeconds / durationSeconds) * 100) !==
      Math.floor((order.progressSeconds / durationSeconds) * 100)
    ) {
      this.changeCount++;
    }
  }

  private transition(order: ProductionOrder, status: ProductionStatus): void {
    this.orders.set(order.id, { ...order, status });
    this.changeCount++;
  }

  private allocateWaiting(): void {
    const pending = this.pending;
    const automatic = pending.filter((order) => isAutomaticOrder(order.id));
    const manual = pending.filter((order) => !isAutomaticOrder(order.id));
    const queue =
      this.automaticPriority === 'high' ? [...automatic, ...manual] : [...manual, ...automatic];
    for (const order of queue) {
      if (order.paused || order.status !== 'waiting-materials') continue;
      const { material, quantity } = recipeFor(order.recipeId).input;
      if (!this.inventory.reserve('production:' + order.id, material, quantity)) continue;
      this.orders.set(order.id, { ...order, status: 'reserved' });
    }
  }
}
