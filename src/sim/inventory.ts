import {
  isMaterialId,
  type MaterialAmount,
  type MaterialId,
  materialIds,
} from '../content/materials.ts';
export type { MaterialAmount, MaterialId } from '../content/materials.ts';
export type ComponentId = 'metalPlate' | 'mechanicalPart' | 'metalRod';
export type OreId = 'ironOre' | 'copperOre' | 'titaniumOre';
export type AdvancedMetalId = 'copperOre' | 'copperBar' | 'titaniumOre' | 'titaniumBar';
export type MaterialStock = Readonly<
  Record<'ironOre' | 'ironBar', number> & Partial<Record<MaterialId, number>>
>;
export type StockView = {
  readonly total: number;
  readonly reserved: number;
  readonly available: number;
};

function normalize(amounts: readonly MaterialAmount[]): MaterialAmount[] {
  if (!amounts.length) throw new Error('Empty reservation');
  const totals = new Map<MaterialId, number>();
  for (const { material, quantity } of amounts) {
    const total = (totals.get(material) ?? 0) + quantity;
    if (
      !isMaterialId(material) ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0 ||
      !Number.isSafeInteger(total)
    )
      throw new Error('Invalid reservation');
    totals.set(material, total);
  }
  return [...totals]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([material, quantity]) => ({ material, quantity }));
}
function same(a: readonly MaterialAmount[], b: readonly MaterialAmount[]): boolean {
  return (
    a.length === b.length &&
    a.every(
      (entry, index) =>
        entry.material === b[index]?.material && entry.quantity === b[index]?.quantity,
    )
  );
}
export class Inventory {
  private stock: Record<MaterialId, number>;
  private stockRevision = 0;
  private units = 0;
  private readonly reservations = new Map<string, readonly MaterialAmount[]>();
  constructor(stock: MaterialStock) {
    this.stock = Inventory.validStock(stock);
    this.units = Object.values(this.stock).reduce((sum, quantity) => sum + quantity, 0);
  }
  private static validStock(stock: MaterialStock): Record<MaterialId, number> {
    if (
      !stock ||
      typeof stock !== 'object' ||
      !Object.hasOwn(stock, 'ironOre') ||
      !Object.hasOwn(stock, 'ironBar') ||
      Object.entries(stock).some(
        ([key, value]) => !isMaterialId(key) || !Number.isSafeInteger(value) || value < 0,
      )
    )
      throw new Error('Invalid stock quantity');
    return Object.fromEntries(
      materialIds.map((material) => [material, stock[material] ?? 0]),
    ) as Record<MaterialId, number>;
  }
  get totalUnits(): number {
    return this.units;
  }
  get revision(): number {
    return this.stockRevision;
  }
  snapshot(): MaterialStock {
    return {
      ironOre: this.stock.ironOre,
      ironBar: this.stock.ironBar,
      ...Object.fromEntries(
        materialIds.filter((id) => this.stock[id] > 0).map((id) => [id, this.stock[id]]),
      ),
    };
  }
  restore(stock: MaterialStock): void {
    const checked = Inventory.validStock(stock);
    this.stock = checked;
    this.units = Object.values(checked).reduce((sum, quantity) => sum + quantity, 0);
    this.stockRevision++;
    this.reservations.clear();
  }
  view(material: MaterialId): StockView {
    const total = this.stock[material];
    let reserved = 0;
    for (const reservation of this.reservations.values())
      for (const amount of reservation)
        if (amount.material === material) reserved += amount.quantity;
    return { total, reserved, available: total - reserved };
  }
  reserveMany(id: string, amounts: readonly MaterialAmount[]): boolean {
    if (!id.trim()) throw new Error('Invalid reservation');
    const checked = normalize(amounts);
    const existing = this.reservations.get(id);
    if (existing) {
      if (!same(existing, checked))
        throw new Error('Reservation ID already used for different materials');
      return true;
    }
    if (checked.some(({ material, quantity }) => this.view(material).available < quantity))
      return false;
    this.reservations.set(id, checked);
    return true;
  }
  reserve(id: string, material: MaterialId, quantity: number): boolean {
    return this.reserveMany(id, [{ material, quantity }]);
  }
  withdrawMany(id: string, amounts: readonly MaterialAmount[]): boolean {
    const checked = normalize(amounts);
    const reservation = this.reservations.get(id);
    if (!reservation || !same(reservation, checked)) return false;
    if (checked.some(({ material, quantity }) => this.stock[material] < quantity))
      throw new Error('Reservation exceeds stock');
    for (const { material, quantity } of checked) {
      this.stock[material] -= quantity;
      this.units -= quantity;
    }
    this.stockRevision++;
    this.reservations.delete(id);
    return true;
  }
  withdraw(id: string, material: MaterialId, quantity: number): boolean {
    return this.withdrawMany(id, [{ material, quantity }]);
  }

  /** Remove a delivered subset while retaining the rest of the same reservation. */
  withdrawPart(id: string, amounts: readonly MaterialAmount[]): boolean {
    const checked = normalize(amounts);
    const reservation = this.reservations.get(id);
    if (
      !reservation ||
      checked.some(
        ({ material, quantity }) =>
          (reservation.find((entry) => entry.material === material)?.quantity ?? 0) < quantity,
      )
    )
      return false;
    const remaining = reservation
      .map((entry) => ({
        ...entry,
        quantity:
          entry.quantity -
          (checked.find((amount) => amount.material === entry.material)?.quantity ?? 0),
      }))
      .filter((entry) => entry.quantity > 0);
    for (const { material, quantity } of checked) {
      this.stock[material] -= quantity;
      this.units -= quantity;
    }
    this.stockRevision++;
    if (remaining.length) this.reservations.set(id, remaining);
    else this.reservations.delete(id);
    return true;
  }
  deposit(material: MaterialId, quantity: number): void {
    const total = this.stock[material] + quantity;
    if (
      !isMaterialId(material) ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0 ||
      !Number.isSafeInteger(total)
    )
      throw new Error('Invalid deposit');
    this.stock[material] = total;
    this.units += quantity;
    this.stockRevision++;
  }
  release(id: string): boolean {
    return this.reservations.delete(id);
  }
}
