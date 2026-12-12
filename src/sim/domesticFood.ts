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
  enabled: boolean;
  progress: number;
  meals?: MealSnapshot;
};

export class DomesticFood {
  private tomatoes = 0;
  private cultured = 2;
  private carrying = false;
  private enabled = true;
  private progress = 0;
  readonly active: boolean;
  readonly meals: DomesticMeals | null;
  private readonly ship: Ship;

  constructor(ship: Ship, mealsEnabled = false) {
    this.ship = ship;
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

  get canHarvest(): boolean {
    return !this.active || (!this.carrying && this.tomatoes + this.held('tomato') < fridgeCapacity);
  }

  get carryingHarvest(): boolean {
    return this.active && this.carrying;
  }

  harvest(): boolean {
    if (!this.canHarvest) return false;
    if (this.active) this.carrying = true;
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
      this.tomatoes + this.held('tomato') >= fridgeCapacity
    ) {
      return false;
    }
    this.tomatoes++;
    this.carrying = false;
    travel.cancel();
    return true;
  }

  toggle(): void {
    if (this.active) this.enabled = !this.enabled;
  }

  get powerDemand(): number {
    return this.active && this.enabled && this.cultured + this.held('cultured') < cultureCapacity
      ? cultureWatts
      : 0;
  }

  tick(dt: number, powered: boolean): void {
    if (
      !this.active ||
      !this.enabled ||
      !powered ||
      this.cultured + this.held('cultured') >= cultureCapacity ||
      !Number.isFinite(dt) ||
      dt <= 0
    ) {
      return;
    }
    this.progress += dt;
    while (
      this.progress >= cultureSeconds - 1e-8 &&
      this.cultured + this.held('cultured') < cultureCapacity
    ) {
      this.progress = Math.max(0, this.progress - cultureSeconds);
      this.cultured++;
    }
    if (this.cultured + this.held('cultured') >= cultureCapacity) this.progress = 0;
  }

  readout(powered: boolean, elapsed = 0) {
    const state = !this.enabled
      ? 'Off'
      : this.cultured + this.held('cultured') >= cultureCapacity
        ? 'Tray full'
        : powered
          ? 'Cultivating'
          : 'Waiting for power';
    return {
      active: this.active,
      tomatoes: this.tomatoes,
      fridgeCapacity,
      cultured: this.cultured,
      cultureCapacity,
      carrying: this.carryingHarvest,
      enabled: this.enabled,
      progress: this.progress / cultureSeconds,
      state,
      demand: this.powerDemand,
      meal: this.meals?.readout(elapsed) ?? null,
      slots: Array.from({ length: fridgeCapacity }, (_, index) => ({
        index,
        filled: index < this.tomatoes,
      })),
    };
  }

  snapshot(): DomesticFoodSnapshot {
    return {
      tomatoes: this.tomatoes,
      cultured: this.cultured,
      carrying: this.carrying,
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
    if (
      !Number.isSafeInteger(saved.tomatoes) ||
      saved.tomatoes < 0 ||
      saved.tomatoes > fridgeCapacity ||
      !Number.isSafeInteger(saved.cultured) ||
      saved.cultured < 0 ||
      saved.cultured > cultureCapacity ||
      typeof saved.carrying !== 'boolean' ||
      typeof saved.enabled !== 'boolean' ||
      !Number.isFinite(saved.progress) ||
      saved.progress < 0 ||
      saved.progress >= cultureSeconds ||
      saved.tomatoes + Number(saved.carrying) + heldTomatoes > fridgeCapacity ||
      saved.cultured + heldCultured > cultureCapacity ||
      (saved.cultured + heldCultured === cultureCapacity && saved.progress !== 0)
    ) {
      throw new Error('Invalid domestic food save');
    }
    this.meals?.restore(checkedMeals?.snapshot());
    this.tomatoes = saved.tomatoes;
    this.cultured = saved.cultured;
    this.carrying = saved.carrying;
    this.enabled = saved.enabled;
    this.progress = saved.progress;
  }
}
