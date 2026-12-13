import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  smeltIron,
} from '../src/content/recipes.ts';
import {
  type RestorationId,
  restorationRecipes,
} from '../src/content/restorationCatalog.ts';
import {
  generateSector,
  spaceTargets,
} from '../src/sim/universe.ts';

type Material = 'scrap' | 'ironOre' | 'ironBar';
type Proposal = 'oreFirst' | 'coffinFirst';
type Node = { id: string; needs: readonly string[] };
type Stock = Record<Material, number>;

const firstAsteroid = spaceTargets.find((target) => target.id === 'asteroid');
const svale = spaceTargets.find((target) => target.id === 'wreck');
const nextAsteroid = generateSector(2, 0).find((target) => target.kind === 'asteroid');

function topologicalOrder(nodes: readonly Node[]): string[] {
  const done = new Set<string>();
  const ids = new Set(nodes.map((node) => node.id));
  if (ids.size !== nodes.length) throw new Error('Duplicate node');
  while (done.size < nodes.length) {
    const next = nodes.find((node) => !done.has(node.id) && node.needs.every((id) => done.has(id)));
    if (!next) throw new Error('Cycle or missing prerequisite');
    done.add(next.id);
  }
  return [...done];
}

function graph(proposal: Proposal): Node[] {
  const oreFirst = proposal === 'oreFirst';
  return [
    { id: 'cargo', needs: [] },
    { id: 'scrap', needs: ['cargo'] },
    { id: 'smelter', needs: ['scrap'] },
    { id: 'collection', needs: ['scrap'] },
    { id: 'starterHardware', needs: ['collection'] },
    { id: 'firstOre', needs: ['starterHardware', oreFirst ? 'cargo' : 'coffin'] },
    { id: 'firstBar', needs: ['firstOre', 'smelter'] },
    { id: 'airlock', needs: [oreFirst ? 'firstBar' : 'scrap'] },
    { id: 'coffin', needs: ['airlock', 'cargo'] },
    { id: 'laterOre', needs: ['starterHardware', 'coffin'] },
    { id: 'laterBars', needs: ['laterOre', 'smelter'] },
    { id: 'workshop', needs: ['laterBars'] },
    { id: 'researchLab', needs: ['workshop', 'laterBars'] },
    { id: 'probeBay', needs: ['researchLab', 'laterBars'] },
    { id: 'robotBay', needs: ['workshop', 'laterBars'] },
    { id: 'pip', needs: ['robotBay', 'laterBars'] },
  ];
}

// Reference ledger only: no gameplay, reward, inventory or save mutation.
class Ledger {
  readonly stock: Stock = { scrap: 0, ironOre: 0, ironBar: 0 };
  readonly spent: Stock = { scrap: 0, ironOre: 0, ironBar: 0 };
  readonly restored = new Set<RestorationId>();
  readonly receipts = new Set<string>();
  private readonly sources = new Map<string, number>();
  private readonly proposal: Proposal;
  private smelted = 0;
  private recovered = false;

  constructor(proposal: Proposal) {
    this.proposal = proposal;
    if (!firstAsteroid || !nextAsteroid || !svale) throw new Error('Missing world sources');
    this.sources.set('onboardScrap', proposal === 'oreFirst' ? 5 : 6);
    this.sources.set(firstAsteroid.id, firstAsteroid.stock);
    this.sources.set(nextAsteroid.id, nextAsteroid.stock);
    this.sources.set(svale.id, svale.stock);
  }

  private credit(material: Material, amount: number): void {
    const capacity = this.recovered ? Infinity : 8;
    const total = Object.values(this.stock).reduce((sum, value) => sum + value, 0);
    if (total + amount > capacity) throw new Error('Temporary storage full');
    this.stock[material] += amount;
  }

  private debit(material: Material, amount: number): void {
    if (this.stock[material] < amount) throw new Error('Insufficient stock');
    this.stock[material] -= amount;
  }

  private consume(id: string, amount: number): void {
    const remaining = this.sources.get(id) ?? 0;
    if (amount > remaining) throw new Error('Source exhausted');
    this.sources.set(id, remaining - amount);
  }

  recoverScrap(): void {
    if (!this.restored.has('storage') || this.receipts.has('scrap')) throw new Error('Scrap gate');
    const amount = this.sources.get('onboardScrap') ?? 0;
    this.credit('scrap', amount);
    this.consume('onboardScrap', amount);
    this.receipts.add('scrap');
  }

  restore(id: RestorationId): void {
    const recipe = restorationRecipes[id];
    if (this.restored.has(id)) throw new Error('Already restored');
    const scrapAirlock = id === 'airlock' && this.proposal === 'coffinFirst';
    const prerequisites = scrapAirlock ? ['storage'] : recipe.prerequisites;
    if (!prerequisites.every((key) => this.restored.has(key as RestorationId)))
      throw new Error('Missing room');
    const material = scrapAirlock ? 'scrap' : recipe.material;
    if (material === 'titaniumBar') throw new Error('Advanced compact recipe outside bootstrap');
    const quantity = scrapAirlock ? 1 : recipe.quantity;
    this.debit(material, quantity);
    this.spent[material] += quantity;
    this.restored.add(id);
  }

  deliverOre(id: string): void {
    if (
      !this.restored.has('collection') ||
      !this.restored.has('storage') ||
      (this.proposal === 'coffinFirst' && !this.recovered)
    )
      throw new Error('Extraction gate');
    if (id !== firstAsteroid?.id && id !== nextAsteroid?.id) throw new Error('Not an asteroid');
    if ((this.sources.get(id) ?? 0) < 1) throw new Error('Source exhausted');
    this.credit('ironOre', 1);
    this.consume(id, 1);
  }

  smelt(): void {
    if (!this.restored.has('smelter')) throw new Error('Smelting gate');
    this.debit('ironOre', smeltIron.input.quantity);
    this.credit('ironBar', smeltIron.output.quantity);
    this.smelted++;
  }

  recoverCoffin(): void {
    if (!this.restored.has('airlock') || this.recovered) throw new Error('Coffin gate');
    this.consume('wreck', 1);
    this.receipts.add('coffin');
    this.recovered = true;
  }

  remaining(id: string): number {
    return this.sources.get(id) ?? 0;
  }

  checkConservation(): void {
    const initialScrap = this.proposal === 'oreFirst' ? 5 : 6;
    expect(this.remaining('onboardScrap') + this.stock.scrap + this.spent.scrap).toBe(initialScrap);
    const mined =
      (firstAsteroid?.stock ?? 0) +
      (nextAsteroid?.stock ?? 0) -
      this.remaining('asteroid') -
      this.remaining('sector:2:0:asteroid');
    expect(this.stock.ironOre + this.smelted).toBe(mined);
    expect(this.stock.ironBar + this.spent.ironBar).toBe(this.smelted);
    expect(this.remaining('wreck') + Number(this.receipts.has('coffin'))).toBe(1);
  }
}

function starter(proposal: Proposal): Ledger {
  const ledger = new Ledger(proposal);
  ledger.restore('storage');
  ledger.recoverScrap();
  ledger.restore('smelter');
  ledger.restore('collection');
  return ledger;
}

function oneBar(ledger: Ledger, id = 'asteroid'): void {
  ledger.deliverOre(id);
  ledger.smelt();
}

describe('phase 5 bootstrap proposal reference (not gameplay)', () => {
  it('pins observed starter stock, costs and smelting ratio', () => {
    expect(firstAsteroid?.stock).toBe(8);
    expect(svale?.stock).toBe(1);
    expect(nextAsteroid?.stock).toBeGreaterThanOrEqual(6);
    expect(restorationRecipes.storage.quantity).toBe(0);
    expect(restorationRecipes.smelter.quantity + restorationRecipes.collection.quantity).toBe(5);
    expect(restorationRecipes.airlock.quantity).toBe(1);
    expect(smeltIron.input.quantity).toBe(1);
    expect(smeltIron.output.quantity).toBe(1);
    expect(smeltIron.durationSeconds).toBe(12);
  });

  it('detects the original coffin and Airlock cycle and missing prerequisites', () => {
    const cyclic = graph('oreFirst').map((node) =>
      node.id === 'firstOre' ? { ...node, needs: ['starterHardware', 'coffin'] } : node);
    expect(() => topologicalOrder(cyclic)).toThrow('Cycle or missing prerequisite');
    expect(() => topologicalOrder([{ id: 'probe', needs: ['missing'] }])).toThrow();
    for (const proposal of ['oreFirst', 'coffinFirst'] as const) {
      const order = topologicalOrder(graph(proposal));
      expect(order).toHaveLength(graph(proposal).length);
      expect(order.indexOf('workshop')).toBeLessThan(order.indexOf('researchLab'));
      expect(order.indexOf('researchLab')).toBeLessThan(order.indexOf('probeBay'));
    }
  });

  it('A: uses one of eight ore for the existing bar-priced Airlock before unique Svale', () => {
    const ledger = starter('oreFirst');
    expect(ledger.stock).toEqual({ scrap: 0, ironOre: 0, ironBar: 0 });
    expect(() => ledger.recoverCoffin()).toThrow('Coffin gate');
    expect(() => ledger.restore('airlock')).toThrow('Insufficient stock');
    oneBar(ledger);
    ledger.restore('airlock');
    ledger.recoverCoffin();
    expect(ledger.remaining('asteroid')).toBe(7);
    expect(ledger.stock).toEqual({ scrap: 0, ironOre: 0, ironBar: 0 });
    expect(() => ledger.recoverCoffin()).toThrow('Coffin gate');
    expect(() => ledger.recoverScrap()).toThrow('Scrap gate');
    ledger.checkConservation();
  });

  it('B: spends exactly six finite scrap for coffin-first and keeps all first asteroid ore', () => {
    const ledger = starter('coffinFirst');
    expect(ledger.stock.scrap).toBe(1);
    expect(() => ledger.deliverOre('asteroid')).toThrow('Extraction gate');
    ledger.restore('airlock');
    ledger.recoverCoffin();
    expect(ledger.remaining('asteroid')).toBe(8);
    expect(ledger.spent.scrap).toBe(6);
    expect(() => ledger.recoverScrap()).toThrow('Scrap gate');
    expect(() => ledger.recoverCoffin()).toThrow('Coffin gate');
    ledger.checkConservation();
  });

  it('keeps the proposed eight-unit pre-coffin capacity finite and atomic', () => {
    const ledger = starter('oreFirst');
    for (let index = 0; index < 8; index++) ledger.deliverOre('asteroid');
    const remaining = ledger.remaining('sector:2:0:asteroid');
    expect(() => ledger.deliverOre('sector:2:0:asteroid')).toThrow('Temporary storage full');
    expect(ledger.remaining('sector:2:0:asteroid')).toBe(remaining);
    expect(ledger.stock.ironOre).toBe(8);
    expect(() => ledger.deliverOre('asteroid')).toThrow('Source exhausted');
    ledger.checkConservation();
  });

  it.each(['oreFirst', 'coffinFirst'] as const)(
    '%s: reaches room-only probe and Pip without a planet, research or robot resource source',
    (proposal) => {
      const ledger = starter(proposal);
      if (proposal === 'oreFirst') oneBar(ledger);
      ledger.restore('airlock');
      ledger.recoverCoffin();
      while (ledger.remaining('asteroid') > 0) oneBar(ledger);
      const required = 12;
      const deficit = required - ledger.stock.ironBar;
      expect(deficit).toBe(proposal === 'oreFirst' ? 5 : 4);
      for (let index = 0; index < deficit; index++) oneBar(ledger, 'sector:2:0:asteroid');
      ledger.restore('makerLab');
      ledger.restore('researchLab');
      ledger.restore('probeBay');
      ledger.restore('robotBay');
      ledger.restore('pip');
      expect(ledger.stock.ironBar).toBe(0);
      expect(ledger.restored.has('probeBay')).toBe(true);
      expect(ledger.restored.has('pip')).toBe(true);
      ledger.checkConservation();
    },
  );
});
