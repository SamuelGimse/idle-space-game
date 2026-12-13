import type {
  MaterialId,
  StockView,
} from './inventory.ts';

export const stackLimit = 99;
export const slotsPerPage = 24;
export const materialIds = [
  'ironOre',
  'ironBar',
  'scrap',
  'metalPlate',
  'mechanicalPart',
  'metalRod',
  'copperOre',
  'copperBar',
  'titaniumOre',
  'titaniumBar',
  'frozenSeeds',
  'servoMotor',
  'controlCore',
] as const satisfies readonly MaterialId[];
export const materialNames: Record<MaterialId, string> = {
  ironOre: 'Iron ore',
  ironBar: 'Iron bar',
  scrap: 'Scrap',
  metalPlate: 'Metal plate',
  mechanicalPart: 'Mechanical part',
  frozenSeeds: 'Frozen seeds',
  metalRod: 'Metal rod',
  copperOre: 'Copper ore',
  copperBar: 'Copper bar',
  titaniumOre: 'Titanium ore',
  titaniumBar: 'Titanium bar',
  servoMotor: 'Servo motor',
  controlCore: 'Control core',
};
export type GridStock = Readonly<
  Record<'ironOre' | 'ironBar', StockView> & Partial<Record<MaterialId, StockView>>
>;
export type InventorySlot = {
  readonly index: number;
  readonly material: MaterialId | null;
  readonly quantity: number;
  readonly reserved: number;
  readonly available: number;
};

/** Virtual stacks are a projection of the existing ledger, not a second inventory. */
export function inventoryPage(stock: GridStock, requestedPage: number, pageSize = slotsPerPage) {
  const emptyStock = { total: 0, reserved: 0, available: 0 };
  const used = materialIds.reduce(
    (sum, id) => sum + Math.ceil((stock[id] ?? emptyStock).total / stackLimit),
    0,
  );
  const pages = Math.max(1, Math.ceil((used + 1) / pageSize));
  const page = Math.max(
    0,
    Math.min(pages - 1, Number.isSafeInteger(requestedPage) ? requestedPage : 0),
  );
  const slots = Array.from({ length: pageSize }, (_, offset): InventorySlot => {
    const index = page * pageSize + offset;
    let relative = index;
    for (const material of materialIds) {
      const value = stock[material] ?? emptyStock;
      const count = Math.ceil(value.total / stackLimit);
      if (relative >= count) {
        relative -= count;
        continue;
      }
      const start = relative * stackLimit;
      const quantity = Math.min(stackLimit, value.total - start);
      const reserved = Math.min(quantity, Math.max(0, value.reserved - start));
      return { index, material, quantity, reserved, available: quantity - reserved };
    }
    return { index, material: null, quantity: 0, reserved: 0, available: 0 };
  });
  return { page, pages, used, slots };
}

export function slotDescription(slot: InventorySlot): string {
  if (!slot.material) return 'Empty slot';
  const label =
    slot.material === 'scrap' ? 'Scrap (repairs or reclamation)' : materialNames[slot.material];
  return `${label} · ${slot.quantity} total · ${slot.reserved} reserved · ${slot.available} available`;
}
