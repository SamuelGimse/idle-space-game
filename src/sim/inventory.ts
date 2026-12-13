export type ComponentId =
  'metalPlate' | 'mechanicalPart' | 'metalRod' | 'servoMotor' | 'controlCore';
export type OreId = 'ironOre' | 'copperOre' | 'titaniumOre';
export type AdvancedMetalId = 'copperOre' | 'copperBar' | 'titaniumOre' | 'titaniumBar';
export type MaterialId =
  OreId | 'ironBar' | 'copperBar' | 'titaniumBar' | 'scrap' | 'frozenSeeds' | ComponentId;

const optionalMaterials = [
  'scrap',
  'frozenSeeds',
  'metalPlate',
  'mechanicalPart',
  'metalRod',
  'copperOre',
  'copperBar',
  'titaniumOre',
  'titaniumBar',
  'servoMotor',
  'controlCore',
] as const satisfies readonly MaterialId[];

export type MaterialStock = Readonly<
  Record<'ironOre' | 'ironBar', number> &
    Partial<Record<(typeof optionalMaterials)[number], number>>
>;
export type StockView = {
  readonly total: number;
  readonly reserved: number;
  readonly available: number;
};

type Reservation = {
  readonly material: MaterialId;
  readonly quantity: number;
};

export class Inventory {
  private readonly stock: Record<MaterialId, number>;
  private readonly reservations = new Map<string, Reservation>();

  constructor(stock: MaterialStock) {
    for (const quantity of Object.values(stock)) {
      if (!Number.isSafeInteger(quantity) || quantity < 0) {
        throw new Error('Invalid stock quantity');
      }
    }
    this.stock = {
      scrap: 0,
      frozenSeeds: 0,
      metalPlate: 0,
      mechanicalPart: 0,
      metalRod: 0,
      copperOre: 0,
      copperBar: 0,
      titaniumOre: 0,
      titaniumBar: 0,
      servoMotor: 0,
      controlCore: 0,
      ...stock,
    };
  }

  get totalUnits(): number {
    return Object.values(this.stock).reduce((total, quantity) => total + quantity, 0);
  }

  snapshot(): MaterialStock {
    const stock = { ironOre: this.stock.ironOre, ironBar: this.stock.ironBar };
    return {
      ...stock,
      ...Object.fromEntries(
        optionalMaterials.filter((id) => this.stock[id] > 0).map((id) => [id, this.stock[id]]),
      ),
    };
  }

  restore(stock: MaterialStock): void {
    for (const material of ['ironOre', 'ironBar'] as const) {
      if (!Number.isSafeInteger(stock[material]) || stock[material] < 0) {
        throw new Error('Invalid saved stock');
      }
    }
    for (const material of optionalMaterials) {
      const quantity = stock[material] ?? 0;
      if (!Number.isSafeInteger(quantity) || quantity < 0) throw new Error('Invalid saved stock');
      this.stock[material] = quantity;
    }
    this.stock.ironOre = stock.ironOre;
    this.stock.ironBar = stock.ironBar;
    this.reservations.clear();
  }

  view(material: MaterialId): StockView {
    const total = this.stock[material];
    let reserved = 0;
    for (const reservation of this.reservations.values()) {
      if (reservation.material === material) reserved += reservation.quantity;
    }
    return { total, reserved, available: total - reserved };
  }

  reserve(id: string, material: MaterialId, quantity: number): boolean {
    if (!id.trim() || !Number.isSafeInteger(quantity) || quantity <= 0) {
      throw new Error('Invalid reservation');
    }
    const existing = this.reservations.get(id);
    if (existing) {
      if (existing.material !== material || existing.quantity !== quantity) {
        throw new Error('Reservation ID already used for different materials');
      }
      return true;
    }
    if (this.view(material).available < quantity) return false;
    this.reservations.set(id, { material, quantity });
    return true;
  }

  withdraw(id: string, material: MaterialId, quantity: number): boolean {
    const reservation = this.reservations.get(id);
    if (!reservation || reservation.material !== material || reservation.quantity !== quantity) {
      return false;
    }
    if (this.stock[material] < quantity) throw new Error('Reservation exceeds stock');
    this.stock[material] -= quantity;
    this.reservations.delete(id);
    return true;
  }

  deposit(material: MaterialId, quantity: number): void {
    const total = this.stock[material] + quantity;
    if (!Number.isSafeInteger(quantity) || quantity <= 0 || !Number.isSafeInteger(total)) {
      throw new Error('Invalid deposit');
    }
    this.stock[material] = total;
  }

  release(id: string): boolean {
    return this.reservations.delete(id);
  }
}
