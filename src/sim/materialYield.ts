import {
  isMaterialId,
  type MaterialId,
} from '../content/materials.ts';

/** Fractional yield is carried forward, while source depletion and XP count raw mass. */
export class MaterialYield {
  private remainders: Partial<Record<MaterialId, number>> = {};

  collect(material: MaterialId, quantity: number, bonus: number): number {
    if (
      !Number.isSafeInteger(quantity) ||
      quantity < 0 ||
      !Number.isFinite(bonus) ||
      bonus < 0 ||
      bonus > 0.25
    )
      throw new Error('Invalid mining yield');
    const accumulated = (this.remainders[material] ?? 0) + quantity * bonus;
    const additional = Math.floor(accumulated + 1e-9);
    this.remainders[material] = Math.max(0, accumulated - additional);
    return quantity + additional;
  }

  snapshot(): Partial<Record<MaterialId, number>> {
    return { ...this.remainders };
  }

  restore(saved: Partial<Record<MaterialId, number>> = {}): void {
    if (
      !saved ||
      typeof saved !== 'object' ||
      Object.entries(saved).some(
        ([material, remainder]) =>
          !isMaterialId(material) || !Number.isFinite(remainder) || remainder < 0 || remainder >= 1,
      )
    )
      throw new Error('Invalid mining yield remainder');
    this.remainders = { ...saved };
  }
}
