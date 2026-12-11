import {
  stationFor,
} from '../content/home.ts';
import type {
  Destination,
  Journey,
} from './journey.ts';
import type {
  Ship,
} from './ship.ts';

// Bounded, local 42d food storage; meals and bonuses belong to 42e.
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
};

export class DomesticFood {
  private tomatoes = 0;
  private cultured = 2;
  private carrying = false;
  private enabled = true;
  private progress = 0;
  readonly active: boolean;
  private readonly ship: Ship;

  constructor(ship: Ship) {
    this.ship = ship;
    this.active = ship.layoutId === 'home-v4';
  }

  get canHarvest(): boolean {
    return !this.active || (!this.carrying && this.tomatoes < fridgeCapacity);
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
      this.tomatoes >= fridgeCapacity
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

  tick(dt: number, powered: boolean): void {
    if (
      !this.active ||
      !this.enabled ||
      !powered ||
      this.cultured >= cultureCapacity ||
      !Number.isFinite(dt) ||
      dt <= 0
    ) {
      return;
    }
    this.progress += dt;
    while (this.progress >= cultureSeconds - 1e-8 && this.cultured < cultureCapacity) {
      this.progress = Math.max(0, this.progress - cultureSeconds);
      this.cultured++;
    }
    if (this.cultured >= cultureCapacity) this.progress = 0;
  }

  readout(powered: boolean) {
    const state = !this.enabled
      ? 'Off'
      : this.cultured >= cultureCapacity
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
      demand: this.active && this.enabled && this.cultured < cultureCapacity ? cultureWatts : 0,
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
    };
  }

  restore(saved: DomesticFoodSnapshot): void {
    if (Object.hasOwn(saved, 'meals')) {
      throw new Error('Experimental meal save. Open the separate 42e edition.');
    }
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
      saved.tomatoes + Number(saved.carrying) > fridgeCapacity ||
      (saved.cultured === cultureCapacity && saved.progress !== 0)
    ) {
      throw new Error('Invalid domestic food save');
    }
    this.tomatoes = saved.tomatoes;
    this.cultured = saved.cultured;
    this.carrying = saved.carrying;
    this.enabled = saved.enabled;
    this.progress = saved.progress;
  }
}
