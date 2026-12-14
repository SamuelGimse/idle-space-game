import {
  equipmentBatch,
  equipmentSpeed,
  equipmentTier,
} from '../content/equipmentProgression.ts';
import {
  stationFor,
} from '../content/home.ts';
import {
  DomesticMeals,
  type MealSnapshot,
  type MealSource,
} from './domesticMeals.ts';
import type {
  Destination,
  Journey,
} from './journey.ts';
import type {
  Ship,
} from './ship.ts';

// Local 42d food storage with optional experimental 42e meal reservations.
export const fridgeCapacity = 12;
export const cultureCapacity = 4;
export const cultureSeconds = 20;
export const cultureWatts = 5;

type DomesticFoodSnapshot = {
  tomatoes: number;
  cultured: number;
  carrying: boolean;
  harvestQuantity?: number;
  enabled: boolean;
  progress: number;
  meals?: MealSnapshot;
};

export class DomesticFood {
  onHarvest: ((quantity: number, delivered: boolean) => void) | null = null;
  private tomatoes = 0;
  private cultured = 2;
  private harvestCargo = 0;
  private enabled = true;
  private progress = 0;
  readonly active: boolean;
  readonly meals: DomesticMeals | null;
  private readonly ship: Ship;
  private readonly level: () => number;
  private readonly onCultivate: ((work: number) => void) | undefined;

  constructor(
    ship: Ship,
    mealsEnabled = false,
    level: () => number = () => 1,
    onCultivate?: (work: number) => void,
  ) {
    this.ship = ship;
    this.onCultivate = onCultivate;
    this.level = level;
    this.active = ship.layoutId === 'home-v4';
    this.meals =
      this.active && mealsEnabled
        ? new DomesticMeals({
          available: (source) => (source === 'tomato' ? this.tomatoes : this.cultured),
          setStock: (source, amount) => {
            if (source === 'tomato') this.tomatoes = amount;
            else this.cultured = amount;
          },
        })
        : null;
  }

  private held(source: MealSource): number {
    return this.meals?.held(source) ?? 0;
  }

  private get fridgeSlots(): number {
    return fridgeCapacity + 2 * equipmentTier(this.level());
  }

  private get cultureSlots(): number {
    return cultureCapacity + equipmentTier(this.level());
  }

  get canHarvest(): boolean {
    return (
      !this.active || (!this.harvestCargo && this.tomatoes + this.held('tomato') < this.fridgeSlots)
    );
  }

  get carryingHarvest(): boolean {
    return this.active && this.harvestCargo > 0;
  }

  harvest(): boolean {
    if (!this.canHarvest) return false;
    if (this.active)
      this.harvestCargo = Math.min(
        equipmentBatch(this.level()),
        this.fridgeSlots - this.tomatoes - this.held('tomato'),
      );
    if (this.harvestCargo > 0) this.onHarvest?.(this.harvestCargo, false);
    return true;
  }

  destination(travel: Journey): Destination | null {
    if (!this.carryingHarvest) return null;
    const station = stationFor('foodFridge', this.ship);
    return station && travel.canReach(station) ? { ...station, id: 'food-delivery' } : null;
  }

  deliver(travel: Journey): boolean {
    const goal = this.destination(travel);
    if (
      !goal ||
      travel.active?.id !== goal.id ||
      travel.state !== 'arrived' ||
      travel.yielded ||
      !goal.tiles.some((point) => point.x === travel.position.x && point.y === travel.position.y) ||
      this.tomatoes + this.held('tomato') + this.harvestCargo > this.fridgeSlots
    ) {
      return false;
    }
    this.tomatoes += this.harvestCargo;
    this.onHarvest?.(this.harvestCargo, true);
    this.harvestCargo = 0;
    travel.cancel();
    return true;
  }

  toggle(): void {
    if (this.active) this.enabled = !this.enabled;
  }

  get powerDemand(): number {
    return this.active && this.enabled && this.cultured + this.held('cultured') < this.cultureSlots
      ? cultureWatts
      : 0;
  }

  tick(dt: number, powered: boolean): void {
    if (
      !this.active ||
      !this.enabled ||
      !powered ||
      this.cultured + this.held('cultured') >= this.cultureSlots ||
      !Number.isFinite(dt) ||
      dt <= 0
    ) {
      return;
    }
    const work = Math.min(
      dt * equipmentSpeed(this.level()),
      (this.cultureSlots - this.cultured - this.held('cultured')) * cultureSeconds - this.progress,
    );
    this.progress += work;
    this.onCultivate?.(work);
    while (
      this.progress >= cultureSeconds - 1e-8 &&
      this.cultured + this.held('cultured') < this.cultureSlots
    ) {
      this.progress = Math.max(0, this.progress - cultureSeconds);
      this.cultured++;
    }
    if (this.cultured + this.held('cultured') >= this.cultureSlots) this.progress = 0;
  }

  readout(powered: boolean, elapsed = 0) {
    const state = !this.enabled
      ? 'Off'
      : this.cultured + this.held('cultured') >= this.cultureSlots
        ? 'Tray full'
        : powered
          ? 'Cultivating'
          : 'Waiting for power';
    return {
      active: this.active,
      level: this.level(),
      tomatoes: this.tomatoes,
      fridgeCapacity: this.fridgeSlots,
      cultured: this.cultured,
      cultureCapacity: this.cultureSlots,
      carrying: this.carryingHarvest,
      harvestQuantity: this.harvestCargo,
      enabled: this.enabled,
      progress: this.progress / cultureSeconds,
      state,
      demand: this.powerDemand,
      meal: this.meals?.readout(elapsed) ?? null,
      slots: Array.from({ length: this.fridgeSlots }, (_, index) => ({
        index,
        filled: index < this.tomatoes,
      })),
    };
  }

  snapshot(): DomesticFoodSnapshot {
    return {
      tomatoes: this.tomatoes,
      cultured: this.cultured,
      carrying: this.carryingHarvest,
      ...(this.harvestCargo > 1 ? { harvestQuantity: this.harvestCargo } : {}),
      enabled: this.enabled,
      progress: this.progress,
      ...(this.meals ? { meals: this.meals.snapshot() } : {}),
    };
  }

  restore(saved: DomesticFoodSnapshot): void {
    if (!this.meals && Object.hasOwn(saved, 'meals')) {
      throw new Error('Experimental meal save. Open the separate 42e edition.');
    }
    const checkedMeals = this.meals
      ? new DomesticMeals({ available: () => 0, setStock: () => {} })
      : null;
    checkedMeals?.restore(saved.meals);
    const heldTomatoes = checkedMeals?.held('tomato') ?? 0;
    const heldCultured = checkedMeals?.held('cultured') ?? 0;
    const cargo = saved.harvestQuantity ?? Number(saved.carrying);
    if (
      !Number.isSafeInteger(cargo) ||
      cargo < 0 ||
      cargo > equipmentBatch(this.level()) ||
      cargo > 0 !== saved.carrying ||
      !Number.isSafeInteger(saved.tomatoes) ||
      saved.tomatoes < 0 ||
      saved.tomatoes > this.fridgeSlots ||
      !Number.isSafeInteger(saved.cultured) ||
      saved.cultured < 0 ||
      saved.cultured > this.cultureSlots ||
      typeof saved.carrying !== 'boolean' ||
      typeof saved.enabled !== 'boolean' ||
      !Number.isFinite(saved.progress) ||
      saved.progress < 0 ||
      saved.progress >= cultureSeconds ||
      saved.tomatoes + cargo + heldTomatoes > this.fridgeSlots ||
      saved.cultured + heldCultured > this.cultureSlots ||
      (saved.cultured + heldCultured === this.cultureSlots && saved.progress !== 0)
    ) {
      throw new Error('Invalid domestic food save');
    }
    this.meals?.restore(checkedMeals?.snapshot());
    this.tomatoes = saved.tomatoes;
    this.cultured = saved.cultured;
    this.harvestCargo = cargo;
    this.enabled = saved.enabled;
    this.progress = saved.progress;
  }
}
