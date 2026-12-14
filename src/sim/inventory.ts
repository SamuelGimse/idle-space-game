import {
  isMaterialId,
  type MaterialAmount,
  type MaterialId,
  materialIds,
} from '../content/materials.ts';
export type { MaterialAmount, MaterialId } from '../content/materials.ts';
export type ComponentId =
  'metalPlate' | 'mechanicalPart' | 'metalRod' | 'servoMotor' | 'controlCore';
export type OreId = 'ironOre' | 'copperOre' | 'titaniumOre';
export type AdvancedMetalId = 'copperOre' | 'copperBar' | 'titaniumOre' | 'titaniumBar';
export type MaterialStock = Readonly<
  Record<'ironOre' | 'ironBar', number> & Partial<Record<MaterialId, number>>
>;
export type StockView = {
  readonly precision?: number;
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
  onDeposit: ((material: MaterialId, quantity: number, precision: number) => void) | null = null;
  private stock: Record<MaterialId, number>;
  private stockRevision = 0;
  private units = 0;
  private precision: Partial<Record<MaterialId, number>> = {};
  private readonly precisionClaims = new Map<string, readonly MaterialAmount[]>();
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
    this.precision = {};
    this.precisionClaims.clear();
  }
  view(material: MaterialId): StockView {
    const total = this.stock[material];
    let reserved = 0;
    for (const reservation of this.reservations.values())
      for (const amount of reservation)
        if (amount.material === material) reserved += amount.quantity;
    return {
      total,
      reserved,
      available: total - reserved,
      ...((this.precision[material] ?? 0) > 0 ? { precision: this.precision[material] } : {}),
    };
  }
  snapshotPrecision(): Partial<Record<MaterialId, number>> {
    return { ...this.precision };
  }
  restorePrecision(saved: Partial<Record<MaterialId, number>> = {}): void {
    if (
      !saved ||
      typeof saved !== 'object' ||
      Object.entries(saved).some(
        ([material, quantity]) =>
          !isMaterialId(material) ||
          !Number.isSafeInteger(quantity) ||
          quantity < 0 ||
          quantity > this.stock[material],
      )
    )
      throw new Error('Invalid precision stock');
    this.precision = { ...saved };
    this.precisionClaims.clear();
  }
  precisionQuantity(material: MaterialId): number {
    return this.precision[material] ?? 0;
  }
  reservedPrecision(id: string, amounts?: readonly MaterialAmount[]): number {
    return (this.precisionClaims.get(id) ?? []).reduce(
      (sum, item) =>
        sum +
        Math.min(
          item.quantity,
          amounts?.find((amount) => amount.material === item.material)?.quantity ??
            (amounts ? 0 : item.quantity),
        ),
      0,
    );
  }
  reserveMany(id: string, amounts: readonly MaterialAmount[], preferPrecision = false): boolean {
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
    const claims = checked
      .map(({ material, quantity }) => {
        const claimed = [...this.precisionClaims.values()]
          .flat()
          .filter((item) => item.material === material)
          .reduce((sum, item) => sum + item.quantity, 0);
        const precise = (this.precision[material] ?? 0) - claimed;
        const ordinary = this.view(material).available - precise;
        return {
          material,
          quantity: preferPrecision
            ? Math.min(quantity, precise)
            : Math.max(0, quantity - ordinary),
        };
      })
      .filter((item) => item.quantity > 0);
    this.precisionClaims.set(id, claims);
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
    return this.withdrawPart(id, checked);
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
    const preciseClaims = this.precisionClaims.get(id) ?? [];
    for (const { material, quantity } of checked) {
      const precise = Math.min(
        quantity,
        preciseClaims.find((claim) => claim.material === material)?.quantity ?? 0,
      );
      if (precise > 0) this.precision[material] = (this.precision[material] ?? 0) - precise;
      this.stock[material] -= quantity;
      this.units -= quantity;
    }
    const remainingPrecision = preciseClaims
      .map((claim) => ({
        ...claim,
        quantity: Math.max(
          0,
          claim.quantity -
            (checked.find((item) => item.material === claim.material)?.quantity ?? 0),
        ),
      }))
      .filter((claim) => claim.quantity > 0);
    if (remainingPrecision.length) this.precisionClaims.set(id, remainingPrecision);
    else this.precisionClaims.delete(id);
    this.stockRevision++;
    if (remaining.length) this.reservations.set(id, remaining);
    else this.reservations.delete(id);
    return true;
  }
  deposit(material: MaterialId, quantity: number, precision = 0): void {
    const total = this.stock[material] + quantity;
    if (
      !Number.isSafeInteger(precision) ||
      precision < 0 ||
      precision > quantity ||
      !isMaterialId(material) ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0 ||
      !Number.isSafeInteger(total)
    )
      throw new Error('Invalid deposit');
    this.stock[material] = total;
    if (precision > 0) this.precision[material] = (this.precision[material] ?? 0) + precision;
    this.units += quantity;
    this.stockRevision++;
    this.onDeposit?.(material, quantity, precision);
  }
  release(id: string): boolean {
    this.precisionClaims.delete(id);
    return this.reservations.delete(id);
  }
}
