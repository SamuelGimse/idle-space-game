import {
  stationFor,
} from '../content/home.ts';
import type {
  EllieRoutine,
} from './ellieRoutine.ts';
import type {
  Destination,
  Journey,
} from './journey.ts';

const windows = [
  { start: 420, end: 540, label: 'Breakfast' },
  { start: 660, end: 750, label: 'Lunch' },
  { start: 960, end: 1050, label: 'Dinner' },
] as const;
const recipients = ['ellie', 'callum'] as const;
const sources = ['tomato', 'cultured'] as const;
const sourceStations = { tomato: 'foodFridge', cultured: 'foodCultivator' } as const;
const eatingSeconds = 5;
const bonusMinutes = 60;
const bonusFactors = { tomato: 1.1, cultured: 1.05 } as const;

export type MealRecipient = (typeof recipients)[number];
export type MealSource = (typeof sources)[number];
type MealTarget = (typeof sourceStations)[MealSource] | 'diningChair';
type Plate = { recipient: MealRecipient; source: MealSource };
type MealOrder = {
  slot: number;
  diners: MealRecipient[];
  plates: Plate[];
  target: MealTarget;
  progress: number;
};
type Bonus = { source: MealSource; until: number };
export type MealSnapshot = {
  day: number;
  served: number[];
  order: MealOrder | null;
  retryAt: number;
  bonuses: Record<MealRecipient, Bonus | null>;
  consumed: Record<MealRecipient, number>;
};
type FoodPort = {
  available: (source: MealSource) => number;
  setStock: (source: MealSource, amount: number) => void;
};

function emptySnapshot(): MealSnapshot {
  return {
    day: 0,
    served: [0, 0, 0],
    order: null,
    retryAt: 0,
    bonuses: { ellie: null, callum: null },
    consumed: { ellie: 0, callum: 0 },
  };
}

function mealSlot(minute: number): number {
  return windows.findIndex((window) => minute >= window.start && minute < window.end);
}

function mealDay(elapsed: number): number {
  return Math.floor((elapsed + 420) / 1440);
}

function bitFor(recipient: MealRecipient): number {
  return recipient === 'ellie' ? 1 : 2;
}

function arrived(travel: Journey, destination: Destination | null | undefined): boolean {
  return (
    !!destination &&
    travel.active?.id === destination.id &&
    travel.state === 'arrived' &&
    !travel.yielded &&
    destination.tiles.some(
      (point) => point.x === travel.position.x && point.y === travel.position.y,
    )
  );
}

function validCount(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

function validBonus(bonus: Bonus | null): boolean {
  return (
    bonus === null ||
    (!!bonus && sources.includes(bonus.source) && Number.isFinite(bonus.until) && bonus.until >= 0)
  );
}

export class DomesticMeals {
  private state = emptySnapshot();
  private readonly food: FoodPort;

  constructor(food: FoodPort) {
    this.food = food;
  }

  get active(): boolean {
    return this.state.order !== null;
  }

  held(source: MealSource): number {
    return this.state.order?.plates.filter((plate) => plate.source === source).length ?? 0;
  }

  private destination(target: MealTarget, travel: Journey): Destination | null {
    const station = stationFor(target, travel.ship);
    return station ? { ...station, id: `meal:${target}` } : null;
  }

  private nextSource(travel: Journey): MealSource | undefined {
    return sources.find((source) => {
      const target = this.destination(sourceStations[source], travel);
      return this.food.available(source) > 0 && !!target && travel.canReach(target);
    });
  }

  offer(minute: number, elapsed: number, travel: Journey, child: EllieRoutine): MealOrder | null {
    if (this.active || elapsed < this.state.retryAt) return null;
    const day = mealDay(elapsed);
    if (this.state.day !== day) {
      this.state.day = day;
      this.state.served = [0, 0, 0];
    }
    const slot = mealSlot(minute);
    const mask = this.state.served[slot];
    if (mask === undefined || mask === 3) return null;
    const available = sources.reduce((total, source) => total + this.food.available(source), 0);
    if (!available) return null;
    const diners = recipients
      .filter((recipient) => !(mask & bitFor(recipient)))
      .slice(0, available);
    const chair = this.destination('diningChair', travel);
    const source = this.nextSource(travel);
    if (
      !source ||
      !chair ||
      !travel.canReach(chair) ||
      (diners.includes('ellie') && !child.canReach('childStool'))
    ) {
      this.state.retryAt = elapsed + 1;
      return null;
    }
    return { slot, diners, plates: [], target: sourceStations[source], progress: 0 };
  }

  begin(offer: MealOrder, travel: Journey, child: EllieRoutine): void {
    if (this.active) return;
    this.state.order = offer;
    this.resume(travel, child);
  }

  canContinue(minute: number, elapsed: number, travel: Journey, child: EllieRoutine): boolean {
    const order = this.state.order;
    return (
      !!order &&
      this.state.day === mealDay(elapsed) &&
      order.slot === mealSlot(minute) &&
      travel.state !== 'blocked' &&
      (!order.diners.includes('ellie') ||
        (child.canReach('childStool') &&
          (child.goal !== 'childStool' || child.travel.state !== 'blocked')))
    );
  }

  resume(travel: Journey, child: EllieRoutine): void {
    const order = this.state.order;
    if (!order) return;
    const target = this.destination(order.target, travel);
    if (target && travel.active?.id !== target.id) travel.go(target);
    if (order.diners.includes('ellie')) {
      // The refrigerator has a one-tile approach down the same aisle as the
      // child's stool. Finish collection and clear that aisle before seating Ellie.
      if (order.target === 'diningChair' && arrived(travel, target)) {
        child.setActivity('childStool');
      } else if (child.goal === 'childStool' && order.target !== 'diningChair') {
        child.setActivity('garden');
      }
    }
  }

  private release(travel: Journey, child: EllieRoutine): void {
    this.state.order = null;
    if (travel.active?.id.startsWith('meal:')) travel.cancel();
    if (child.goal === 'childStool') child.setActivity('garden');
  }

  cancel(travel: Journey, child: EllieRoutine, elapsed: number): void {
    if (!this.active) return;
    for (const source of sources) {
      this.food.setStock(source, this.food.available(source) + this.held(source));
    }
    this.release(travel, child);
    this.state.retryAt = elapsed + 1;
  }

  private collect(source: MealSource, travel: Journey, child: EllieRoutine, elapsed: number): void {
    const order = this.state.order;
    if (!order) return;
    const remaining = order.diners.slice(order.plates.length);
    const count = Math.min(this.food.available(source), remaining.length);
    for (const recipient of remaining.slice(0, count)) order.plates.push({ recipient, source });
    this.food.setStock(source, this.food.available(source) - count);
    const next = order.plates.length < order.diners.length ? this.nextSource(travel) : undefined;
    if (next) {
      order.target = sourceStations[next];
    } else if (order.plates.length) {
      order.diners = order.plates.map((plate) => plate.recipient);
      order.target = 'diningChair';
    } else {
      this.cancel(travel, child, elapsed);
      return;
    }
    this.resume(travel, child);
  }

  advance(delta: number, elapsed: number, travel: Journey, child: EllieRoutine): void {
    const order = this.state.order;
    if (!order || !Number.isFinite(delta) || delta <= 0) return;
    if (!arrived(travel, this.destination(order.target, travel))) return;
    if (order.target !== 'diningChair') {
      this.collect(order.target === 'foodFridge' ? 'tomato' : 'cultured', travel, child, elapsed);
      return;
    }
    if (
      order.diners.includes('ellie') &&
      (child.goal !== 'childStool' ||
        !arrived(child.travel, stationFor('childStool', child.travel.ship)))
    )
      return;
    order.progress = Math.min(eatingSeconds, order.progress + delta);
    if (order.progress < eatingSeconds - 1e-8) return;
    for (const { recipient, source } of order.plates) {
      this.state.served[order.slot] = (this.state.served[order.slot] ?? 0) | bitFor(recipient);
      this.state.consumed[recipient]++;
      this.state.bonuses[recipient] = { source, until: elapsed + bonusMinutes };
    }
    this.release(travel, child);
  }

  multiplier(recipient: MealRecipient, elapsed: number): number {
    const bonus = this.state.bonuses[recipient];
    return bonus && elapsed < bonus.until ? bonusFactors[bonus.source] : 1;
  }

  readout(elapsed: number) {
    const order = this.state.order;
    const label = order ? windows[order.slot]?.label : undefined;
    return {
      state: !order
        ? 'No active meal'
        : label + (order.target === 'diningChair' ? ' · Serving meal' : ' · Collecting food'),
      heldTomatoes: this.held('tomato'),
      heldCultured: this.held('cultured'),
      consumed: { ...this.state.consumed },
      callumBonus: this.multiplier('callum', elapsed),
      ellieBonus: this.multiplier('ellie', elapsed),
      callumBonusPercent: Math.round((this.multiplier('callum', elapsed) - 1) * 100),
      ellieBonusPercent: Math.round((this.multiplier('ellie', elapsed) - 1) * 100),
      progress: (order?.progress ?? 0) / eatingSeconds,
    };
  }

  /** Validate ownership and canonical destinations after the detached session restore. */
  validateActors(travel: Journey, child: EllieRoutine, elapsed: number): void {
    const order = this.state.order;
    for (const recipient of recipients) {
      const served = this.state.served.filter((mask) => mask & bitFor(recipient)).length;
      const bonus = this.state.bonuses[recipient];
      if (
        this.state.consumed[recipient] < served ||
        (bonus &&
          (this.state.consumed[recipient] === 0 || bonus.until > elapsed + bonusMinutes + 1e-8))
      ) {
        throw new Error('Invalid saved meal history');
      }
    }
    if (!order) {
      if (travel.active?.id.startsWith('meal:') || child.goal === 'childStool')
        throw new Error('Meal destination without active meal');
      return;
    }
    const canonical = this.destination(order.target, travel);
    const actual = travel.active;
    if (
      !canonical ||
      actual?.id !== canonical.id ||
      actual.tiles.length !== canonical.tiles.length ||
      !actual.tiles.every(
        (tile, index) =>
          tile.x === canonical.tiles[index]?.x && tile.y === canonical.tiles[index]?.y,
      ) ||
      actual.facing !== canonical.facing ||
      this.state.day !== mealDay(elapsed) ||
      (order.progress > 0 && order.diners.includes('ellie') && child.goal !== 'childStool')
    ) {
      throw new Error('Invalid saved meal actor destination');
    }
    if (order.diners.includes('ellie') && child.goal === 'childStool') {
      const seat = stationFor('childStool', child.travel.ship);
      const childTarget = child.travel.active;
      if (
        !seat ||
        childTarget?.id !== seat.id ||
        childTarget.tiles.length !== seat.tiles.length ||
        !childTarget.tiles.every(
          (tile, index) => tile.x === seat.tiles[index]?.x && tile.y === seat.tiles[index]?.y,
        )
      ) {
        throw new Error('Invalid saved meal child destination');
      }
    }
  }

  snapshot(): MealSnapshot {
    return structuredClone(this.state);
  }

  restore(saved?: MealSnapshot): void {
    const state = saved ?? emptySnapshot();
    const { day, served, order, retryAt, bonuses, consumed } = state;
    if (
      !validCount(day) ||
      !Array.isArray(served) ||
      served.length !== windows.length ||
      !served.every((mask) => validCount(mask) && mask <= 3) ||
      !Number.isFinite(retryAt) ||
      retryAt < 0 ||
      !bonuses ||
      !consumed ||
      !recipients.every(
        (recipient) => validBonus(bonuses[recipient]) && validCount(consumed[recipient]),
      )
    )
      throw new Error('Invalid saved meals');
    if (order !== null) {
      const { slot, diners, plates, target, progress } = order;
      const mask = served[slot];
      if (
        !validCount(slot) ||
        mask === undefined ||
        !Array.isArray(diners) ||
        diners.length === 0 ||
        diners.length > recipients.length ||
        new Set(diners).size !== diners.length ||
        !diners.every(
          (recipient) => recipients.includes(recipient) && !(mask & bitFor(recipient)),
        ) ||
        (diners.length === 2 && diners[0] !== 'ellie') ||
        !Array.isArray(plates) ||
        plates.length > diners.length ||
        !plates.every(
          (plate, index) =>
            !!plate && plate.recipient === diners[index] && sources.includes(plate.source),
        ) ||
        !['foodFridge', 'foodCultivator', 'diningChair'].includes(target) ||
        !Number.isFinite(progress) ||
        progress < 0 ||
        progress >= eatingSeconds ||
        (target === 'diningChair'
          ? plates.length !== diners.length
          : progress !== 0 || plates.length >= diners.length)
      )
        throw new Error('Invalid saved meal order');
    }
    this.state = structuredClone(state);
  }
}
