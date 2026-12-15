import {
  equipmentBatch,
  equipmentMaxLevel,
  validEquipmentLevel,
} from '../content/equipmentProgression.ts';
import {
  fluidMaterials,
  isMaterialId,
  type MaterialAmount,
} from '../content/materials.ts';
import {
  equipmentForRecipe,
  equipmentRecipe,
  isAutomaticSmeltingRecipe,
  isAutonomousRecipe,
  isFurnaceRecipe,
  isInstallationRecipe,
  isRecipeId,
  isSmeltingRecipe,
  isUpgradeRecipe,
  type Recipe,
  recipeFor,
  type RecipeId,
  recipeInputs,
  smeltIron,
} from '../content/recipes.ts';
import type {
  OrderPriority,
} from './crewDirector.ts';
import {
  Inventory,
  type MaterialId,
  type MaterialStock,
  type OreId,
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
  priorityRank,
} from './orderPriority.ts';
import {
  sortWorkForFocus,
  type WorkFocus,
} from './workFocus.ts';

export const machinePriorities = ['off', 'low', 'normal', 'high'] as const;
export type MachinePriority = (typeof machinePriorities)[number];

const ironOrderPrefix = 'auto-iron-';
const smeltingOrderPrefix = 'auto-smelt-';
const machineOrderPrefix = 'auto-machine-';

export function isMachineAutomaticOrder(id: string): boolean {
  return id.startsWith(machineOrderPrefix);
}

export function isAutomaticOrder(id: string): boolean {
  return (
    id.startsWith(ironOrderPrefix) ||
    id.startsWith(smeltingOrderPrefix) ||
    id.startsWith('auto-extract-') ||
    isMachineAutomaticOrder(id)
  );
}

export function automaticOrderId(recipe: RecipeId, sequence: number): string {
  return (recipe === smeltIron.id ? ironOrderPrefix : smeltingOrderPrefix) + sequence;
}

function acceptsRecipe(id: string, recipeId: RecipeId): boolean {
  if (isMachineAutomaticOrder(id)) return !!recipeFor(recipeId).output || recipeId === 'Z8';
  if (id.startsWith('auto-extract-')) return recipeFor(recipeId).machine === 'Extraction';
  if (id.startsWith(ironOrderPrefix)) return recipeId === smeltIron.id;
  return !isAutomaticOrder(id) || isAutomaticSmeltingRecipe(recipeId);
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
export type FluidDraw = {
  readonly tankId: string;
  readonly material: MaterialId;
  readonly quantity: number;
};
export type ProductionOrder = {
  readonly deliveredInputs?: readonly MaterialAmount[];
  readonly carriedInputs?: readonly MaterialAmount[];
  readonly precisionInputs?: number;
  readonly deliveredOutput?: number;
  readonly carriedOutput?: number;
  readonly deliveredPrecision?: number;
  readonly preferPrecision?: true;
  readonly inputQuality?: number;
  readonly precisionOutput?: number;
  readonly automatedInputs?: true;
  readonly fluidInputs?: readonly FluidDraw[];
  readonly id: string;
  readonly recipeId: RecipeId;
  readonly stationId: Recipe['stationId'];
  readonly status: ProductionStatus;
  readonly progressSeconds: number;
  readonly batch?: number;
  readonly equipmentLevel?: number;
  readonly machineBound?: true;
  readonly subjectId?: string;
  readonly carrierId?: string;
  readonly paused?: boolean;
  readonly priority?: OrderPriority;
};
type RecipeSelection = Pick<ProductionOrder, 'recipeId' | 'batch' | 'equipmentLevel'>;
function stationQueueKey(order: Pick<ProductionOrder, 'stationId' | 'recipeId'>): string {
  return order.stationId + (order.recipeId === 'Z1' ? ':repair-service' : '');
}

export function productionRecipe(order: RecipeSelection): Recipe {
  const equipment = equipmentForRecipe(order.recipeId);
  if (equipment) return equipmentRecipe(equipment, order.equipmentLevel ?? 2);
  const recipe = recipeFor(order.recipeId);
  const batch = order.batch ?? 1;
  if (batch === 1 || !recipe.output) return recipe;
  return {
    ...recipe,
    input: { ...recipe.input, quantity: recipe.input.quantity * batch },
    inputs: recipeInputs(recipe).map((input) => ({ ...input, quantity: input.quantity * batch })),
    output: { ...recipe.output, quantity: recipe.output.quantity * batch },
  };
}

function validSelection(order: RecipeSelection): boolean {
  const batch = order.batch ?? 1;
  const equipment = equipmentForRecipe(order.recipeId);
  if (equipment)
    return (
      order.batch === undefined &&
      order.equipmentLevel !== undefined &&
      order.equipmentLevel >= 2 &&
      validEquipmentLevel(order.equipmentLevel)
    );
  return (
    order.equipmentLevel === undefined &&
    Number.isSafeInteger(batch) &&
    batch > 0 &&
    batch <= equipmentBatch(equipmentMaxLevel) &&
    (batch === 1 || !isInstallationRecipe(order.recipeId))
  );
}

export type TransportTask = {
  readonly orderId: string;
  readonly action: 'collect-ore' | 'deliver-ore' | 'collect-bar' | 'deliver-bar';
  readonly stationId: 'coffin' | Recipe['stationId'];
  readonly recipeId?: RecipeId;
  readonly material?: MaterialId;
  readonly workerId?: string;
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
  if (task.material)
    return (
      (task.action === 'collect-ore' ? 'Collecting ' : 'Delivering ') +
      materialNames[task.material].toLowerCase()
    );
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

function solidInputs(order: ProductionOrder): readonly MaterialAmount[] {
  return recipeInputs(productionRecipe(order)).filter(
    (input) => !fluidMaterials.includes(input.material),
  );
}
function carriedInputs(order: ProductionOrder): readonly MaterialAmount[] {
  return order.status === 'carrying-ore' ? (order.carriedInputs ?? solidInputs(order)) : [];
}
function remainingInputs(order: ProductionOrder): readonly MaterialAmount[] {
  const carried = carriedInputs(order);
  return recipeInputs(productionRecipe(order))
    .map((input) => ({
      ...input,
      quantity:
        input.quantity -
        (order.deliveredInputs?.find((item) => item.material === input.material)?.quantity ?? 0) -
        (carried.find((item) => item.material === input.material)?.quantity ?? 0),
    }))
    .filter((input) => input.quantity > 0);
}
function inputCount(inputs: readonly MaterialAmount[]): number {
  return inputs.reduce((sum, input) => sum + input.quantity, 0);
}
function mergeInputs(
  first: readonly MaterialAmount[],
  second: readonly MaterialAmount[],
): readonly MaterialAmount[] {
  const quantities = new Map<MaterialId, number>();
  for (const input of [...first, ...second])
    quantities.set(input.material, (quantities.get(input.material) ?? 0) + input.quantity);
  return [...quantities].map(([material, quantity]) => ({ material, quantity }));
}
function validCargo(order: ProductionOrder): boolean {
  const recipe = productionRecipe(order);
  for (const field of ['deliveredInputs', 'carriedInputs'] as const) {
    const inputs = order[field];
    if (inputs === undefined) continue;
    if (
      !Array.isArray(inputs) ||
      (field === 'carriedInputs' && order.status !== 'carrying-ore') ||
      new Set(inputs.map((input) => input.material)).size !== inputs.length ||
      inputs.some(
        (input) =>
          !isMaterialId(input.material) ||
          fluidMaterials.includes(input.material) ||
          !Number.isSafeInteger(input.quantity) ||
          input.quantity <= 0,
      )
    )
      return false;
  }
  const paid = mergeInputs(order.deliveredInputs ?? [], order.carriedInputs ?? []);
  if (
    paid.some(
      (input) =>
        input.quantity >
        (solidInputs(order).find((item) => item.material === input.material)?.quantity ?? 0),
    )
  )
    return false;
  for (const field of [
    'deliveredOutput',
    'carriedOutput',
    'deliveredPrecision',
    'precisionInputs',
  ] as const) {
    const quantity = order[field];
    if (
      quantity !== undefined &&
      (!Number.isSafeInteger(quantity) ||
        quantity < 0 ||
        quantity >
          (field === 'precisionInputs'
            ? inputCount(solidInputs(order))
            : (recipe.output?.quantity ?? 0)))
    )
      return false;
  }
  if (
    (order.carriedOutput !== undefined && order.status !== 'carrying-bar') ||
    (order.deliveredOutput ?? 0) + (order.carriedOutput ?? 0) > (recipe.output?.quantity ?? 0) ||
    (order.deliveredPrecision ?? 0) > (order.precisionOutput ?? 0)
  )
    return false;
  return true;
}

export function canCancelProduction(order: ProductionOrder): boolean {
  return (
    !order.deliveredInputs?.length &&
    (order.status === 'reserved' || order.status === 'waiting-materials')
  );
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
  const recipe = productionRecipe(order);
  switch (order.status) {
    case 'waiting-materials':
      return (
        'Waiting for ' +
        recipeInputs(recipe)
          .map((input) => materialNames[input.material].toLowerCase())
          .join(', ')
      );
    case 'carrying-ore':
      if (!recipe.output) return 'Carrying component to equipment';
      if (isFurnaceRecipe(order.recipeId)) return 'Carrying ore to furnace';
      return recipe.stationId === 'sheetPress' || recipe.stationId === 'rodMachine'
        ? 'Carrying materials to the Smelter room'
        : 'Carrying materials to Workshop';
    case 'smelting':
      if (isFurnaceRecipe(order.recipeId)) return 'Smelting';
      return recipe.output ? 'Crafting' : 'Installing equipment';
    case 'ready-output':
      return isFurnaceRecipe(order.recipeId)
        ? 'Bars ready for collection'
        : 'Component ready for collection';
    case 'carrying-bar':
      return 'Carrying component to storage';
    default:
      return productionStatusLabels[order.status];
  }
}

function validInstallationStage(order: ProductionOrder): boolean {
  if (!isInstallationRecipe(order.recipeId)) return true;
  const duration = productionRecipe(order).durationSeconds;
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

function transportFor(
  order: ProductionOrder,
  workerId = order.carrierId ?? 'primary',
): TransportTask | null {
  if (order.paused) return null;
  const physicalMaterial =
    (order.carriedInputs || order.deliveredInputs) &&
    (order.status === 'reserved' || order.status === 'carrying-ore')
      ? (order.status === 'carrying-ore'
        ? carriedInputs(order)
        : remainingInputs(order).filter((input) => !fluidMaterials.includes(input.material)))[0]
        ?.material
      : undefined;
  const identity = {
    orderId: order.id,
    ...(physicalMaterial ? { material: physicalMaterial } : {}),
    ...(order.recipeId === smeltIron.id ? {} : { recipeId: order.recipeId }),
    ...(workerId === 'primary' ? {} : { workerId }),
  };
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

/** Independent station queues and worker custody share one inventory ledger. */
export class ProductionOrders {
  private readonly inventory: Inventory;
  private readonly onWork:
    ((recipe: RecipeId, work: number, automated?: boolean) => void) | undefined;
  private readonly orders = new Map<string, ProductionOrder>();
  private readonly transportClaims = new Map<string, TransportTask>();
  private readonly workClaims = new Map<string, string>();
  private changeCount = 0;
  private completedCount = 0;
  transportPreference: (workerId: string, order: ProductionOrder) => number = () => 0;
  outputBonus: (order: ProductionOrder, workerId: string, quantity: number) => number = () => 0;
  carryCapacity: (workerId: string) => number = () => Infinity;
  preferPrecision: (order: ProductionOrder) => boolean = () => false;
  precisionChance: ((order: ProductionOrder, automated: boolean) => number) | null = null;
  efficiencyFor: (order: ProductionOrder) => number = () => 1;
  planFluidInputs:
    ((order: ProductionOrder, restoring?: boolean) => readonly FluidDraw[] | null) | null = null;
  onFluidsConsumed: ((order: ProductionOrder) => void) | null = null;
  onFluidOutput: ((order: ProductionOrder) => boolean) | null = null;
  crewWorkAllowed: (order: ProductionOrder) => boolean = () => true;
  orderPreference: (order: ProductionOrder) => number = () => 0;
  primaryWorkFocus: WorkFocus = 'balanced';
  automaticPriority: MachinePriority = 'off';
  poweredFor: ((order: ProductionOrder) => boolean) | null = null;
  canReceive: ((order: ProductionOrder) => boolean) | null = null;
  canFeed: ((order: ProductionOrder) => boolean) | null = null;
  canServiceBackground: (() => boolean) | null = null;
  onServiceDelivery: ((order: ProductionOrder) => boolean) | null = null;
  onDelivery: ((units: number, workerId: string) => void) | null = null;

  constructor(
    stock: MaterialStock = { ironOre: 1, ironBar: 0 },
    inventory = new Inventory(stock),
    onWork?: (recipe: RecipeId, work: number, automated?: boolean) => void,
  ) {
    this.inventory = inventory;
    this.onWork = onWork;
  }

  snapshot() {
    return {
      stock: this.inventory.snapshot(),
      ...(Object.values(this.inventory.snapshotPrecision()).some((quantity) => quantity > 0)
        ? { precision: this.inventory.snapshotPrecision() }
        : {}),
      orders: [...this.orders.values()].map((order) => ({ ...order })),
    };
  }

  restore(saved: ReturnType<ProductionOrders['snapshot']>): void {
    const seen = new Set<string>();
    const active = saved.orders.filter(
      (order) => !terminal(order.status) && !canCancelProduction(order),
    );
    if (
      new Set(active.map(stationQueueKey)).size !== active.length ||
      new Set(
        active
          .filter((order) => order.status === 'carrying-ore' || order.status === 'carrying-bar')
          .map((order) => order.carrierId ?? 'primary'),
      ).size !==
        active.filter((order) => order.status === 'carrying-ore' || order.status === 'carrying-bar')
          .length
    )
      throw new Error('Multiple active production orders at one machine');
    const checkedInventory = new Inventory(saved.stock);
    checkedInventory.restorePrecision(saved.precision);
    const checkedOrders = new Map<string, ProductionOrder>();
    let completedCount = 0;
    for (const savedOrder of saved.orders) {
      // Earlier delivery-only refuels completed before recording their installation duration.
      const order =
        savedOrder.recipeId === 'Z8' &&
        savedOrder.status === 'completed' &&
        savedOrder.progressSeconds === 0
          ? { ...savedOrder, progressSeconds: productionRecipe(savedOrder).durationSeconds }
          : savedOrder;
      if (
        !validCargo(order) ||
        (order.fluidInputs !== undefined &&
          (!Array.isArray(order.fluidInputs) ||
            order.fluidInputs.some(
              (draw) =>
                typeof draw.tankId !== 'string' ||
                !draw.tankId.trim() ||
                !fluidMaterials.includes(draw.material) ||
                !Number.isSafeInteger(draw.quantity) ||
                draw.quantity <= 0,
            ) ||
            new Set(order.fluidInputs.map((draw) => draw.tankId)).size !==
              order.fluidInputs.length)) ||
        (order.preferPrecision !== undefined && order.preferPrecision !== true) ||
        (order.automatedInputs !== undefined && order.automatedInputs !== true) ||
        (order.inputQuality !== undefined &&
          (!Number.isFinite(order.inputQuality) ||
            order.inputQuality < 0.5 ||
            order.inputQuality > 1)) ||
        (order.precisionOutput !== undefined &&
          (!Number.isSafeInteger(order.precisionOutput) ||
            order.precisionOutput < 0 ||
            order.precisionOutput > (productionRecipe(order).output?.quantity ?? 0))) ||
        typeof order.id !== 'string' ||
        !order.id.trim() ||
        seen.has(order.id) ||
        !isRecipeId(order.recipeId) ||
        !validSelection(order) ||
        (order.stationId !== productionRecipe(order).stationId && order.machineBound !== true) ||
        !acceptsRecipe(order.id, order.recipeId) ||
        !Object.hasOwn(productionStatusLabels, order.status) ||
        (order.carrierId !== undefined &&
          (typeof order.carrierId !== 'string' ||
            !order.carrierId.trim() ||
            (order.status !== 'carrying-ore' && order.status !== 'carrying-bar'))) ||
        (order.subjectId !== undefined &&
          (typeof order.subjectId !== 'string' || !order.subjectId.trim())) ||
        (order.paused !== undefined && typeof order.paused !== 'boolean') ||
        (order.priority !== undefined &&
          (!isOrderPriority(order.priority) || isAutomaticOrder(order.id))) ||
        (order.paused === true && !canPauseProduction(order) && !terminal(order.status)) ||
        !Number.isFinite(order.progressSeconds) ||
        order.progressSeconds < 0 ||
        order.progressSeconds > productionRecipe(order).durationSeconds ||
        !validInstallationStage(order)
      )
        throw new Error('Invalid saved production order');
      seen.add(order.id);
      const inputs = remainingInputs(order);
      if (
        (order.status === 'reserved' || order.status === 'carrying-ore') &&
        inputs.length > 0 &&
        !checkedInventory.reserveMany('production:' + order.id, inputs, order.preferPrecision)
      )
        throw new Error('Invalid saved production reservation');
      checkedOrders.set(order.id, { ...order });
      if (order.status === 'completed') completedCount++;
    }
    this.inventory.restore(saved.stock);
    this.inventory.restorePrecision(saved.precision);
    this.orders.clear();
    this.transportClaims.clear();
    this.workClaims.clear();
    for (const [id, order] of checkedOrders) {
      this.orders.set(id, order);
      const inputs = remainingInputs(order);
      if ((order.status === 'reserved' || order.status === 'carrying-ore') && inputs.length)
        this.inventory.reserveMany('production:' + id, inputs, order.preferPrecision);
    }
    this.completedCount = completedCount;
    this.allocateWaiting();
    this.changeCount++;
  }

  get revision(): number {
    return this.changeCount;
  }

  get pending(): readonly ProductionOrder[] {
    const orders = prioritizedOrders(
      [...this.orders.values()].filter((order) => !terminal(order.status)),
    );
    orders.sort(
      (a, b) =>
        priorityRank(priorityOf(a)) - priorityRank(priorityOf(b)) ||
        this.orderPreference(a) - this.orderPreference(b),
    );
    return orders.some((order) => isMachineAutomaticOrder(order.id))
      ? [
        ...orders.filter((order) => !isMachineAutomaticOrder(order.id)),
        ...orders.filter((order) => isMachineAutomaticOrder(order.id)),
      ]
      : orders;
  }

  get pendingCount(): number {
    return this.pending.length;
  }

  get manualPendingCount(): number {
    return this.pending.filter((order) => !isAutomaticOrder(order.id)).length;
  }

  receiveOre(quantity: number, material: OreId = 'ironOre'): void {
    this.receiveMaterial(material, quantity);
  }

  receiveMaterial(material: MaterialId, quantity: number): void {
    this.inventory.deposit(material, quantity);
    this.allocateWaiting();
    this.changeCount++;
  }

  get completed(): number {
    return this.completedCount;
  }

  get carriedMaterial(): MaterialId | null {
    return this.carriedMaterialFor('primary');
  }

  carriedMaterialFor(workerId: string): MaterialId | null {
    const order = this.carriedOrderFor(workerId);
    if (!order) return null;
    const recipe = productionRecipe(order);
    if (order.status === 'carrying-ore') return carriedInputs(order)[0]?.material ?? null;
    if (order.status === 'carrying-bar') return recipe.output?.material ?? null;
    return null;
  }

  get carriedQuantity(): number {
    const order = this.carriedOrder;
    if (!order) return 0;
    const recipe = productionRecipe(order);
    if (order.status === 'carrying-ore') return inputCount(carriedInputs(order));
    if (order.status === 'carrying-bar') return order.carriedOutput ?? recipe.output?.quantity ?? 0;
    return 0;
  }

  get activeOrders(): readonly ProductionOrder[] {
    return this.pending.filter((order) => !canCancelProduction(order));
  }
  get furnaceOre(): number {
    return this.activeOrders
      .filter((order) => order.status === 'smelting' && isSmeltingRecipe(order.recipeId))
      .reduce((sum, order) => sum + productionRecipe(order).input.quantity, 0);
  }
  get furnaceBars(): number {
    return this.activeOrders
      .filter((order) => order.status === 'ready-output' && isSmeltingRecipe(order.recipeId))
      .reduce((sum, order) => sum + (productionRecipe(order).output?.quantity ?? 0), 0);
  }
  get furnaceWorking(): boolean {
    return this.activeOrders.some(
      (order) => order.status === 'smelting' && isSmeltingRecipe(order.recipeId) && !order.paused,
    );
  }
  get inFlightUnits(): number {
    return this.activeOrders.reduce((sum, order) => {
      if (order.status === 'reserved') return sum + inputCount(order.deliveredInputs ?? []);
      if (order.status === 'carrying-ore')
        return sum + inputCount(order.deliveredInputs ?? []) + inputCount(carriedInputs(order));
      if (order.status === 'smelting')
        return sum + inputCount(recipeInputs(productionRecipe(order)));
      return (
        sum +
        Math.max(0, (productionRecipe(order).output?.quantity ?? 0) - (order.deliveredOutput ?? 0))
      );
    }, 0);
  }
  get craftingOrder(): ProductionOrder | undefined {
    const candidates = this.activeOrders.filter(
      (order) =>
        order.status === 'smelting' &&
        this.crewWorkAllowed(order) &&
        !isAutonomousRecipe(order.recipeId) &&
        this.backgroundServiceAllowed(order) &&
        !order.paused &&
        (!this.workClaims.has(order.id) || this.workClaims.get(order.id) === 'primary'),
    );
    const focused = sortWorkForFocus(candidates, this.primaryWorkFocus);
    return focused.find((order) => this.poweredFor?.(order) ?? true) ?? focused[0];
  }
  private get carriedOrder(): ProductionOrder | undefined {
    return this.carriedOrderFor('primary');
  }

  cargoFor(workerId: string): ProductionOrder | undefined {
    return this.carriedOrderFor(workerId);
  }
  exchangeCargo(first: string, second: string, separation: number): boolean {
    if (first === second || !Number.isFinite(separation) || separation > 1 || separation < 0)
      return false;
    const a = this.carriedOrderFor(first);
    const b = this.carriedOrderFor(second);
    if (!a && !b) return false;
    const quantity = (order: ProductionOrder | undefined) =>
      !order
        ? 0
        : order.status === 'carrying-ore'
          ? inputCount(carriedInputs(order))
          : (order.carriedOutput ?? productionRecipe(order).output?.quantity ?? 0);
    if (quantity(a) > this.carryCapacity(second) || quantity(b) > this.carryCapacity(first))
      return false;
    const give = (order: ProductionOrder | undefined, receiver: string) => {
      if (!order) return;
      const { carrierId: previous, ...cargo } = order;
      void previous;
      this.orders.set(order.id, {
        ...cargo,
        ...(receiver === 'primary' ? {} : { carrierId: receiver }),
      });
    };
    give(a, second);
    give(b, first);
    this.releaseTransport(first);
    this.releaseTransport(second);
    this.changeCount++;
    return true;
  }
  private carriedOrderFor(workerId: string): ProductionOrder | undefined {
    return this.pending.find(
      (order) =>
        (order.carrierId ?? 'primary') === workerId &&
        (order.status === 'carrying-ore' || order.status === 'carrying-bar'),
    );
  }

  get(id: string): ProductionOrder | undefined {
    return this.orders.get(id);
  }

  stock(material: MaterialId): StockView {
    return this.inventory.view(material);
  }

  submit(
    id: string,
    recipeId: RecipeId = smeltIron.id,
    options: Omit<RecipeSelection, 'recipeId'> & {
      stationId?: Recipe['stationId'];
      subjectId?: string;
    } = {},
  ): ProductionOrder {
    const selection = { recipeId, ...options };
    if (!validSelection(selection)) throw new Error('Invalid production selection');
    if (!id.trim()) throw new Error('Invalid order ID');
    const existing = this.get(id);
    if (existing) {
      if (
        existing.recipeId !== recipeId ||
        existing.batch !== selection.batch ||
        existing.equipmentLevel !== selection.equipmentLevel ||
        existing.stationId !== (selection.stationId ?? recipeFor(recipeId).stationId) ||
        existing.subjectId !== selection.subjectId
      )
        throw new Error('Order recipe mismatch');
      return existing;
    }
    const recipe = recipeFor(recipeId);
    if (!acceptsRecipe(id, recipeId))
      throw new Error('Automatic order requires a matching ore smelting recipe');
    if (!isAutomaticOrder(id)) this.suspendMachineAutomation();
    const order: ProductionOrder = {
      id,
      ...selection,
      stationId: options.stationId ?? recipe.stationId,
      ...(options.stationId ? { machineBound: true as const } : {}),
      status: 'waiting-materials',
      progressSeconds: 0,
    };
    this.orders.set(id, order);
    this.allocateWaiting();
    this.changeCount++;
    return this.orders.get(id) ?? order;
  }

  /** Apply a paid upgrade without claiming a worker, machine queue or simulated work time. */
  installInstantUpgrade(
    id: string,
    recipeId: RecipeId,
    install: (recipe: RecipeId, order: ProductionOrder) => boolean,
    options: Parameters<ProductionOrders['submit']>[2] = {},
  ): boolean {
    const selection = { recipeId, ...options };
    if (!id.trim() || !isUpgradeRecipe(recipeId) || !validSelection(selection)) return false;
    if (this.orders.has(id)) return false;
    const recipe = productionRecipe(selection);
    const inputs = recipeInputs(recipe);
    const key = 'production:' + id;
    if (!this.inventory.reserveMany(key, inputs)) return false;
    const precise = inputs.map((input) => this.inventory.reservedPrecision(key, [input]));
    const precisionInputs = precise.reduce((sum, quantity) => sum + quantity, 0);
    const order: ProductionOrder = {
      id,
      ...selection,
      stationId: options.stationId ?? recipe.stationId,
      ...(options.stationId ? { machineBound: true as const } : {}),
      ...(precisionInputs > 0
        ? {
          precisionInputs,
          inputQuality: 0.5 + (precisionInputs / Math.max(1, inputCount(inputs))) * 0.5,
        }
        : {}),
      status: 'completed',
      progressSeconds: recipe.durationSeconds,
    };
    if (!this.inventory.withdrawMany(key, inputs)) {
      this.inventory.release(key);
      return false;
    }
    if (!install(recipeId, order)) {
      inputs.forEach((input, index) =>
        this.inventory.deposit(input.material, input.quantity, precise[index] ?? 0));
      return false;
    }
    this.orders.set(id, order);
    this.completedCount++;
    this.changeCount++;
    return true;
  }

  receiveAtStation(id: string, recipeId: RecipeId, stationId: Recipe['stationId']): boolean {
    const recipe = recipeFor(recipeId);
    if (
      this.orders.has(id) ||
      recipe.machine !== 'Extraction' ||
      !recipe.output ||
      this.activeOrders.some((order) => order.stationId === stationId)
    )
      return false;
    this.orders.set(id, {
      id,
      recipeId,
      stationId,
      machineBound: true,
      status: 'ready-output',
      progressSeconds: recipe.durationSeconds,
    });
    this.changeCount++;
    return true;
  }

  setPaused(id: string, paused: boolean): boolean {
    const order = this.orders.get(id);
    if (!order || !canPauseProduction(order) || !!order.paused === paused) return false;
    if (paused) this.workClaims.delete(id);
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
    if (isMachineAutomaticOrder(order.id)) return 'low';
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
  backgroundServiceAllowed(order: ProductionOrder): boolean {
    if (!isMachineAutomaticOrder(order.id) || (this.canServiceBackground?.() ?? true)) return true;
    // Finish an already paid batch when its product is needed by a waiting Work job.
    // Starting another automatic batch still requires an empty queue.
    if (canCancelProduction(order)) return false;
    const output = productionRecipe(order).output;
    return (
      !!output &&
      this.pending.some(
        (manual) =>
          !isAutomaticOrder(manual.id) &&
          !manual.paused &&
          manual.status === 'waiting-materials' &&
          recipeInputs(productionRecipe(manual)).some(
            (input) =>
              input.material === output.material &&
              this.inventory.view(input.material).available < input.quantity,
          ),
      )
    );
  }
  suspendMachineAutomation(stationId?: string): void {
    for (const order of this.pending) {
      if (
        !isMachineAutomaticOrder(order.id) ||
        (stationId && order.stationId !== stationId) ||
        !canCancelProduction(order)
      )
        continue;
      this.inventory.release('production:' + order.id);
      this.transition(order, 'cancelled');
    }
  }

  nextTransport(
    reachable: (id: TransportTask['stationId']) => boolean,
    workerId = 'primary',
  ): TransportTask | null {
    const carried = this.carriedOrderFor(workerId);
    if (carried) {
      const task = transportFor(carried, workerId);
      return task && reachable(task.stationId) ? task : null;
    }
    const claim = this.transportClaims.get(workerId);
    if (claim) {
      const order = this.orders.get(claim.orderId);
      const task = order ? transportFor(order, workerId) : null;
      if (
        task?.action === claim.action &&
        reachable(task.stationId) &&
        (task.action !== 'collect-ore' || reachable(order?.stationId ?? task.stationId))
      )
        return task;
      this.transportClaims.delete(workerId);
    }
    const claimed = new Set([...this.transportClaims.values()].map((task) => task.orderId));
    const candidates = this.pending.filter((order) => {
      if (claimed.has(order.id)) return false;
      if (!this.backgroundServiceAllowed(order)) return false;
      if (order.paused) return false;
      if (order.status === 'ready-output') return this.canReceive?.(order) ?? true;
      return (
        order.status === 'reserved' &&
        recipeInputs(productionRecipe(order)).some(
          (input) => !fluidMaterials.includes(input.material),
        ) &&
        !this.activeOrders.some(
          (active) => active.id !== order.id && stationQueueKey(active) === stationQueueKey(order),
        )
      );
    });
    candidates.sort(
      (a, b) =>
        priorityRank(priorityOf(a)) - priorityRank(priorityOf(b)) ||
        this.orderPreference(a) - this.orderPreference(b) ||
        this.transportPreference(workerId, a) - this.transportPreference(workerId, b),
    );
    const background = candidates.filter((order) => isMachineAutomaticOrder(order.id));
    const automatic = candidates.filter(
      (order) => isAutomaticOrder(order.id) && !isMachineAutomaticOrder(order.id),
    );
    const manual = candidates.filter((order) => !isAutomaticOrder(order.id));
    for (const order of [
      ...(this.automaticPriority === 'high'
        ? [...automatic, ...manual]
        : [...manual, ...automatic]),
      ...background,
    ]) {
      const task = transportFor(order, workerId);
      if (
        !task ||
        !reachable(task.stationId) ||
        (task.action === 'collect-ore' && !reachable(order.stationId))
      )
        continue;
      return task;
    }
    return null;
  }

  claimTransport(task: TransportTask): boolean {
    const workerId = task.workerId ?? 'primary';
    const next = this.nextTransport(() => true, workerId);
    if (!next || next.orderId !== task.orderId || next.action !== task.action) return false;
    this.transportClaims.set(workerId, task);
    return true;
  }
  releaseTransport(workerId = 'primary'): void {
    this.transportClaims.delete(workerId);
  }

  /** Restore existing custody/dispatch without applying today's job preference again. */
  restoreTransport(task: TransportTask): boolean {
    const workerId = task.workerId ?? 'primary';
    const order = this.orders.get(task.orderId);
    const current = order ? transportFor(order, workerId) : null;
    if (
      !current ||
      current.action !== task.action ||
      current.stationId !== task.stationId ||
      current.recipeId !== task.recipeId ||
      [...this.transportClaims].some(
        ([owner, claim]) => owner !== workerId && claim.orderId === task.orderId,
      )
    )
      return false;
    const carried = this.carriedOrderFor(workerId);
    if (task.action === 'deliver-ore' || task.action === 'deliver-bar') {
      if (carried?.id !== task.orderId) return false;
    } else if (carried) return false;
    this.transportClaims.set(workerId, task);
    return true;
  }

  isCurrent(task: TransportTask): boolean {
    const order = this.orders.get(task.orderId);
    if (!order) return false;
    const workerId = task.workerId ?? 'primary';
    const current = transportFor(order, workerId);
    if (
      current?.action !== task.action ||
      current.stationId !== task.stationId ||
      current.recipeId !== task.recipeId
    )
      return false;
    return task.action === 'collect-ore'
      ? this.nextTransport(() => true, workerId)?.orderId === task.orderId
      : task.action === 'collect-bar'
        ? !this.carriedOrderFor(workerId) &&
          this.nextTransport(() => true, workerId)?.orderId === task.orderId
        : this.carriedOrderFor(workerId)?.id === task.orderId;
  }

  /** Called only after the actor has reached this task's physical use point. */
  arrive(task: TransportTask): boolean {
    if (!this.isCurrent(task)) return false;
    const order = this.orders.get(task.orderId);
    if (!order) return false;
    const recipe = productionRecipe(order);
    const inputs = recipeInputs(recipe);
    const solids = inputs.filter((input) => !fluidMaterials.includes(input.material));
    const inputQuantity = solids.reduce((sum, input) => sum + input.quantity, 0);
    const fluids = inputs.filter((input) => fluidMaterials.includes(input.material));
    const { output } = recipe;
    const workerId = task.workerId ?? 'primary';
    switch (task.action) {
      case 'collect-ore': {
        let capacity = Math.max(1, Math.floor(this.carryCapacity(workerId)));
        const load: MaterialAmount[] = [];
        for (const input of remainingInputs(order).filter(
          (input) => !fluidMaterials.includes(input.material),
        )) {
          const quantity = Math.min(input.quantity, capacity);
          if (quantity > 0) load.push({ ...input, quantity });
          capacity -= quantity;
        }
        const precise = this.inventory.reservedPrecision('production:' + order.id, load);
        if (load.length > 0 && !this.inventory.withdrawPart('production:' + order.id, load))
          throw new Error('Reserved material missing at collection');
        this.transportClaims.delete(workerId);
        const precisionInputs = (order.precisionInputs ?? 0) + precise;
        this.transition(
          {
            ...order,
            ...(inputCount(load) < inputQuantity || order.deliveredInputs
              ? { carriedInputs: load }
              : {}),
            ...(precisionInputs > 0
              ? {
                precisionInputs,
                inputQuality: 0.5 + (precisionInputs / Math.max(1, inputQuantity)) * 0.5,
              }
              : {}),
            ...(workerId === 'primary'
              ? {}
              : { carrierId: workerId, automatedInputs: true as const }),
          },
          'carrying-ore',
        );
        return true;
      }
      case 'deliver-ore': {
        const load = carriedInputs(order);
        const delivered = mergeInputs(order.deliveredInputs ?? [], load);
        const finalLoad = inputCount(delivered) === inputQuantity;
        if (finalLoad && !(this.canFeed?.(order) ?? true)) return false;
        if (
          finalLoad &&
          fluids.length &&
          !this.inventory.withdrawPart('production:' + order.id, fluids)
        )
          throw new Error('Reserved fluid missing at machine inlet');
        if (finalLoad && fluids.length) this.onFluidsConsumed?.(order);
        const { carriedInputs: removedCargo, ...unloaded } = order;
        void removedCargo;
        const next = {
          ...unloaded,
          ...(order.carriedInputs || order.deliveredInputs ? { deliveredInputs: delivered } : {}),
        };
        this.transition(next, finalLoad ? 'smelting' : 'reserved');
        if (finalLoad && order.recipeId === 'Z8' && this.onServiceDelivery?.(order))
          this.transition(
            { ...next, progressSeconds: productionRecipe(order).durationSeconds },
            'completed',
          );
        this.onDelivery?.(inputCount(load), workerId);
        return true;
      }
      case 'collect-bar': {
        if (!output) return false;
        const quantity = Math.min(
          output.quantity - (order.deliveredOutput ?? 0),
          Math.max(1, Math.floor(this.carryCapacity(workerId))),
        );
        this.transportClaims.delete(workerId);
        this.transition(
          {
            ...order,
            ...(quantity < output.quantity || order.deliveredOutput
              ? { carriedOutput: quantity }
              : {}),
            ...(workerId === 'primary' ? {} : { carrierId: workerId }),
          },
          'carrying-bar',
        );
        return true;
      }
      case 'deliver-bar': {
        if (!output) return false;
        const quantity = order.carriedOutput ?? output.quantity;
        const precise = Math.min(
          quantity,
          (order.precisionOutput ?? 0) - (order.deliveredPrecision ?? 0),
        );
        this.inventory.deposit(
          output.material,
          quantity + this.outputBonus(order, workerId, quantity),
          precise,
        );
        this.onDelivery?.(quantity, workerId);
        const delivered = (order.deliveredOutput ?? 0) + quantity;
        const { carriedOutput: removedCargo, ...unloaded } = order;
        void removedCargo;
        this.transition(
          {
            ...unloaded,
            ...(order.carriedOutput !== undefined
              ? {
                deliveredOutput: delivered,
                deliveredPrecision: (order.deliveredPrecision ?? 0) + precise,
              }
              : {}),
          },
          delivered === output.quantity ? 'completed' : 'ready-output',
        );
        if (delivered === output.quantity) this.completedCount++;
        this.allocateWaiting();
        return true;
      }
    }
  }

  /** Test supply until step 27. Furnace processing is independent of crew work. */
  tick(seconds: number, powered = true, efficiency = 1): void {
    if ((!powered && !this.poweredFor) || !Number.isFinite(seconds) || seconds <= 0) return;
    for (const order of this.pending) {
      const inputs = recipeInputs(productionRecipe(order));
      if (
        order.status === 'reserved' &&
        this.backgroundServiceAllowed(order) &&
        !order.paused &&
        inputs.every((input) => fluidMaterials.includes(input.material)) &&
        !this.activeOrders.some(
          (active) => active.id !== order.id && stationQueueKey(active) === stationQueueKey(order),
        ) &&
        (this.canFeed?.(order) ?? true)
      ) {
        if (inputs.length && !this.inventory.withdrawMany('production:' + order.id, inputs))
          throw new Error('Reserved fluid missing at inlet');
        if (inputs.length) this.onFluidsConsumed?.(order);
        this.transition(order, 'smelting');
      }
    }
    for (const order of this.activeOrders) {
      if (
        order.status !== 'smelting' ||
        !isAutonomousRecipe(order.recipeId) ||
        order.paused ||
        !(this.poweredFor?.(order) ?? powered)
      )
        continue;
      this.advance(
        order,
        seconds *
          (isSmeltingRecipe(order.recipeId) ||
          (order.recipeId === 'R06' && order.stationId === 'furnace')
            ? efficiency
            : 1) *
          this.efficiencyFor(order),
      );
    }
  }

  workOwner(id: string): string | undefined {
    return this.workClaims.get(id);
  }
  claimWork(id: string, workerId: string): boolean {
    const order = this.orders.get(id);
    if (
      !order ||
      order.status !== 'smelting' ||
      order.paused ||
      isAutonomousRecipe(order.recipeId) ||
      (this.workClaims.has(id) && this.workClaims.get(id) !== workerId)
    )
      return false;
    this.releaseWork(workerId);
    this.workClaims.set(id, workerId);
    return true;
  }
  releaseWork(workerId: string): void {
    for (const [id, owner] of this.workClaims) if (owner === workerId) this.workClaims.delete(id);
  }

  /** Called by Callum's existing external-work dispatcher only at the station. */
  workCraft(
    orderId: string,
    seconds: number,
    powered = true,
    install: (id: RecipeId, order: ProductionOrder) => boolean = () => false,
    workerId = 'primary',
  ): boolean {
    const order = this.orders.get(orderId);
    if (
      !powered ||
      !order ||
      !this.backgroundServiceAllowed(order) ||
      order.status !== 'smelting' ||
      order.paused ||
      isAutonomousRecipe(order.recipeId) ||
      (this.workClaims.has(orderId) && this.workClaims.get(orderId) !== workerId) ||
      !Number.isFinite(seconds) ||
      seconds <= 0
    )
      return false;
    this.advance(order, seconds * this.efficiencyFor(order), install, workerId !== 'primary');
    const status = this.get(orderId)?.status;
    return status === 'ready-output' || status === 'completed';
  }

  private advance(
    order: ProductionOrder,
    seconds: number,
    install: (id: RecipeId, order: ProductionOrder) => boolean = () => false,
    automated = false,
  ): void {
    const { durationSeconds, output } = productionRecipe(order);
    const progressSeconds = Math.min(durationSeconds, order.progressSeconds + seconds);
    const complete = progressSeconds >= durationSeconds - 1e-8;
    const qualityMaterials: readonly MaterialId[] = [
      'metalPlate',
      'metalRod',
      'mechanicalPart',
      'glass',
      'frame',
      'circuit',
      'driveUnit',
      'serviceKit',
      'solarCell',
      'titaniumAlloy',
      'heatCeramic',
      'heatSink',
      'reactorCell',
      'fluxCoil',
      'prismGlass',
      'phaseLens',
    ];
    let precise = order.precisionOutput ?? 0;
    if (
      complete &&
      output &&
      qualityMaterials.includes(output.material) &&
      this.precisionChance &&
      order.precisionOutput === undefined
    ) {
      const chance = this.precisionChance(order, isAutonomousRecipe(order.recipeId) || automated);
      for (let index = 0; index < output.quantity; index++) {
        let seed = 2166136261;
        for (const letter of order.id + ':' + order.recipeId + ':' + index)
          seed = Math.imul(seed ^ letter.charCodeAt(0), 16777619);
        if ((seed >>> 0) / 4294967296 < chance) precise++;
      }
    }
    const next = {
      ...order,
      ...(precise > 0 ? { precisionOutput: precise } : {}),
      progressSeconds: complete ? durationSeconds : progressSeconds,
    };
    if (complete) {
      if (!output) {
        if (!install(order.recipeId, order)) return;
        this.transition(next, 'completed');
        this.completedCount++;
        this.allocateWaiting();
      } else if (fluidMaterials.includes(output.material)) {
        if (this.canReceive?.(order) === false || this.onFluidOutput?.(order) === false)
          this.orders.set(order.id, next);
        else {
          this.inventory.deposit(output.material, output.quantity);
          this.transition(next, 'completed');
          this.completedCount++;
          this.allocateWaiting();
        }
      } else this.transition(next, 'ready-output');
    } else this.orders.set(order.id, next);
    this.onWork?.(
      order.recipeId,
      (next.progressSeconds - order.progressSeconds) * (order.batch ?? 1),
      automated,
    );
    // Only repaint UI when its displayed percentage changes.
    if (
      !complete &&
      Math.floor((progressSeconds / durationSeconds) * 100) !==
        Math.floor((order.progressSeconds / durationSeconds) * 100)
    ) {
      this.changeCount++;
    }
  }

  private transition(order: ProductionOrder, status: ProductionStatus): void {
    if (status === 'completed' || status === 'cancelled' || status === 'ready-output')
      this.workClaims.delete(order.id);
    const { carrierId, ...withoutCarrier } = order;
    this.orders.set(order.id, {
      ...withoutCarrier,
      status,
      ...((status === 'carrying-ore' || status === 'carrying-bar') && carrierId
        ? { carrierId }
        : {}),
    });
    this.changeCount++;
  }

  refreshReservations(): void {
    this.allocateWaiting();
    this.changeCount++;
  }
  restoreFluidReservations(): void {
    for (const order of this.pending) {
      if (
        (order.status === 'reserved' || order.status === 'carrying-ore') &&
        order.fluidInputs === undefined
      ) {
        const draws = this.planFluidInputs?.(order, true);
        if (draws?.length) this.orders.set(order.id, { ...order, fluidInputs: draws });
      }
    }
    this.allocateWaiting();
  }

  private allocateWaiting(): void {
    const pending = this.pending;
    const background = pending.filter((order) => isMachineAutomaticOrder(order.id));
    const automatic = pending.filter(
      (order) => isAutomaticOrder(order.id) && !isMachineAutomaticOrder(order.id),
    );
    const manual = pending.filter((order) => !isAutomaticOrder(order.id));
    const queue = [
      ...(this.automaticPriority === 'high'
        ? [...automatic, ...manual]
        : [...manual, ...automatic]),
      ...background,
    ];
    for (const order of queue) {
      if (order.paused || order.status !== 'waiting-materials') continue;
      const inputs = recipeInputs(productionRecipe(order));
      const draws = this.planFluidInputs?.(order);
      const preferPrecision = this.preferPrecision(order);
      if (draws === null) continue;
      if (
        inputs.length > 0 &&
        !this.inventory.reserveMany('production:' + order.id, inputs, preferPrecision)
      )
        continue;
      this.orders.set(order.id, {
        ...order,
        ...(preferPrecision ? { preferPrecision: true as const } : {}),
        ...(draws?.length ? { fluidInputs: draws } : {}),
        status: 'reserved',
      });
    }
  }
}
