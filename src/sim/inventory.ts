export type ComponentId = 'metalPlate' | 'mechanicalPart';
export type MaterialId = 'ironOre' | 'ironBar' | 'scrap' | 'frozenSeeds' | ComponentId;
export type MaterialStock = Readonly<{
  ironOre: number;
  ironBar: number;
  scrap?: number;
  frozenSeeds?: number;
  metalPlate?: number;
  mechanicalPart?: number;
}>;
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
    this.stock = { scrap: 0, metalPlate: 0, mechanicalPart: 0, frozenSeeds: 0, ...stock };
  }

  snapshot(): MaterialStock {
    const { scrap, metalPlate, mechanicalPart, frozenSeeds, ...stock } = this.stock;
    return {
      ...stock,
      ...(scrap ? { scrap } : {}),
      ...(metalPlate ? { metalPlate } : {}),
      ...(mechanicalPart ? { mechanicalPart } : {}),
      ...(frozenSeeds ? { frozenSeeds } : {}),
    };
  }

  restore(stock: MaterialStock): void {
    for (const material of ['ironOre', 'ironBar'] as const) {
      if (!Number.isSafeInteger(stock[material]) || stock[material] < 0) {
        throw new Error('Invalid saved stock');
      }
    }
    if (stock.scrap !== undefined && (!Number.isSafeInteger(stock.scrap) || stock.scrap < 0))
      throw new Error('Invalid saved scrap');
    const frozenSeeds = stock.frozenSeeds ?? 0;
    if (!Number.isSafeInteger(frozenSeeds) || frozenSeeds < 0)
      throw new Error('Invalid saved frozen seeds');
    for (const material of ['metalPlate', 'mechanicalPart'] as const) {
      const quantity = stock[material] ?? 0;
      if (!Number.isSafeInteger(quantity) || quantity < 0)
        throw new Error('Invalid saved component stock');
      this.stock[material] = quantity;
    }
    this.stock.scrap = stock.scrap ?? 0;
    this.stock.frozenSeeds = frozenSeeds;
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
