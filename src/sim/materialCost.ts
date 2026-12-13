import type {
  Inventory,
  MaterialId,
} from './inventory.ts';
import {
  materialNames,
} from './inventoryGrid.ts';

/** Read-only cost projection; reservations remain owned by the existing inventory. */
export type MaterialCost = {
  readonly material: MaterialId;
  readonly quantity: number;
  readonly available: number;
  readonly committed: boolean;
};

export function materialCost(
  inventory: Inventory,
  material: MaterialId,
  quantity: number,
  committed = false,
): MaterialCost {
  return { material, quantity, available: inventory.view(material).available, committed };
}

export function materialShortage(cost: MaterialCost): boolean {
  return !cost.committed && cost.available < cost.quantity;
}

export function materialCostDescription(cost: MaterialCost): string {
  if (cost.quantity === 0) return 'No materials required';
  const requirement = `${cost.quantity} ${materialNames[cost.material]} required`;
  return cost.committed
    ? requirement + ' · secured'
    : requirement + ` · ${cost.available} available`;
}
