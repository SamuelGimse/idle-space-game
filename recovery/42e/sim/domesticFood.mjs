import { stationFor, } from '@game/content/home.ts';
import {
    DomesticMeals,
} from '@game/sim/domesticMeals.ts';
// Local domestic prototype: one tray and one bounded fridge, not construction stock.
export const fridgeCapacity = 12;
export const cultureCapacity = 4;
export const cultureSeconds = 20;
export const cultureWatts = 5;
export class DomesticFood {
    tomatoes = 0;
    cultured = 2;
    carrying = false;
    enabled = true;
    progress = 0;
    active;
    ship;
    constructor(ship) {
        this.ship = ship;
        this.active = ship.layoutId === 'home-v4';
        this.meals = new DomesticMeals(this, stationFor);
    }
    get canHarvest() {
        return !this.active || (!this.carrying && this.tomatoes + this.meals.held('tomato') < fridgeCapacity);
    }
    get carryingHarvest() {
        return this.active && this.carrying;
    }
    harvest() {
        if (!this.canHarvest)
            return false;
        if (this.active)
            this.carrying = true;
        return true;
    }
    destination(travel) {
        if (!this.carryingHarvest)
            return null;
        const station = stationFor('foodFridge', this.ship);
        return station && travel.canReach(station) ? { ...station, id: 'food-delivery' } : null;
    }
    deliver(travel) {
        const goal = this.destination(travel);
        if (!goal || travel.active?.id !== goal.id || travel.state !== 'arrived' || travel.yielded ||
            !goal.tiles.some((point) => point.x === travel.position.x && point.y === travel.position.y))
            return false;
        if (this.tomatoes + this.meals.held('tomato') >= fridgeCapacity)
            return false;
        this.tomatoes++;
        this.carrying = false;
        travel.cancel();
        return true;
    }
    toggle() {
        if (this.active)
            this.enabled = !this.enabled;
    }
    tick(dt, powered) {
        if (!this.active || !this.enabled || !powered || this.cultured + this.meals.held('cultured') >= cultureCapacity || !Number.isFinite(dt) || dt <= 0)
            return;
        this.progress += dt;
        while (this.progress >= cultureSeconds - 1e-8 && this.cultured + this.meals.held('cultured') < cultureCapacity) {
            this.progress = Math.max(0, this.progress - cultureSeconds);
            this.cultured++;
        }
        if (this.cultured + this.meals.held('cultured') >= cultureCapacity)
            this.progress = 0;
    }
    readout(powered) {
        const state = !this.enabled ? 'Off' : this.cultured + this.meals.held('cultured') >= cultureCapacity ? 'Tray full' : powered ? 'Cultivating' : 'Waiting for power';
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
            demand: this.active && this.enabled && this.cultured + this.meals.held('cultured') < cultureCapacity ? cultureWatts : 0,
            slots: Array.from({ length: fridgeCapacity }, (_, index) => ({ index, filled: index < this.tomatoes })),
        };
    }
    snapshot() {
        return {
            tomatoes: this.tomatoes,
            cultured: this.cultured,
            carrying: this.carrying,
            enabled: this.enabled,
            progress: this.progress,
            meals: this.meals.snapshot(),
        };
    }
    restore(saved) {
        if (!Number.isSafeInteger(saved.tomatoes) || saved.tomatoes < 0 || saved.tomatoes > fridgeCapacity ||
            !Number.isSafeInteger(saved.cultured) || saved.cultured < 0 || saved.cultured > cultureCapacity ||
            typeof saved.carrying !== 'boolean' || typeof saved.enabled !== 'boolean' ||
            !Number.isFinite(saved.progress) || saved.progress < 0 || saved.progress >= cultureSeconds ||
            saved.tomatoes + Number(saved.carrying) > fridgeCapacity || (saved.cultured === cultureCapacity && saved.progress !== 0)) {
            throw new Error('Invalid domestic food save');
        }
        this.meals.restore(saved.meals);
        if (saved.tomatoes + Number(saved.carrying) + this.meals.held('tomato') > fridgeCapacity ||
            saved.cultured + this.meals.held('cultured') > cultureCapacity ||
            (saved.cultured + this.meals.held('cultured') === cultureCapacity && saved.progress !== 0)) {
            throw new Error('Invalid reserved meal capacity');
        }
        this.tomatoes = saved.tomatoes;
        this.cultured = saved.cultured;
        this.carrying = saved.carrying;
        this.enabled = saved.enabled;
        this.progress = saved.progress;
    }
}
