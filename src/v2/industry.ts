import type {
  Level,
  Machine,
  Room,
} from './equipment.ts';
import {
  type Career,
  stage,
  trained,
} from './progression.ts';
import type {
  Ore,
  Point,
} from './space.ts';
export const goods = {
  iron: { name: 'Iron ore', value: 2, color: '#99c9ee' },
  copper: { name: 'Copper ore', value: 3, color: '#ff9b5c' },
  titanium: { name: 'Titanium ore', value: 5, color: '#c4a1ff' },
  ironBar: { name: 'Iron bar', value: 5, color: '#bbddff' },
  copperBar: { name: 'Copper bar', value: 7, color: '#ffc38b' },
  titaniumBar: { name: 'Titanium bar', value: 10, color: '#dfbdff' },
  circuit: { name: 'Circuit', value: 21, color: '#64ffe4' },
  core: { name: 'Drive core', value: 55, color: '#ffda62' },
};
export type Item = keyof typeof goods;
export const items = Object.keys(goods) as Item[];
export function cargo() {
  return {
    iron: 0,
    copper: 0,
    titanium: 0,
    ironBar: 0,
    copperBar: 0,
    titaniumBar: 0,
    circuit: 0,
    core: 0,
  };
}
export type Cargo = ReturnType<typeof cargo>;
export function amount(load: Cargo) {
  return items.reduce((n, i) => n + load[i], 0);
}
export function value(load: Cargo) {
  return items.reduce((n, i) => n + load[i] * goods[i].value, 0);
}
export const recipes: { id: Machine; min: number; input: Item[]; output: Item }[] = [
  { id: 'assembly', min: 1, input: ['circuit', 'titaniumBar'], output: 'core' },
  { id: 'press', min: 1, input: ['ironBar', 'copperBar'], output: 'circuit' },
  { id: 'smelter', min: 3, input: ['titanium'], output: 'titaniumBar' },
  { id: 'smelter', min: 2, input: ['copper'], output: 'copperBar' },
  { id: 'smelter', min: 1, input: ['iron'], output: 'ironBar' },
];
export type Delivery = {
  to: Machine | 'pod' | 'stock';
  item: Item;
  from: Machine | 'stock';
  left: number;
  total: number;
};
export type Batch = { output: Item; left: number };
export type Factory = {
  level: Level;
  slots: (Room | null)[];
  career: Career;
  bots: (Delivery | null)[];
  batches: Partial<Record<Machine, Batch>>;
  stock: Cargo;
  pod: Cargo;
  trip: number;
  sell: Item[];
  processed: number;
  research: number;
  quote: number;
  sales: number;
  turn: number;
  travelTime: number;
  credits: number;
  dispatchAt?: number;
  fragments: (Point & { item: Ore; caught?: boolean; source?: string; count?: number })[];
};
export const capacity = (f: Factory, level = f.level) =>
  6 + Math.min(4, level.pod) * 2 + level.pod + level.freight * 2;
export const dispatchLoad = (f: Factory) => Math.min(f.dispatchAt || Infinity, capacity(f));
export const premium = (level: Factory['level']) => 5 * level.freight + Math.max(0, level.pod - 4);
export function duration(f: Factory, level = f.level) {
  // Keep both airlock animations even with veteran traders.
  const time = level.pod <= 4 ? 12 - 2 * level.pod : 3.2 + 0.8 / (1 + (level.pod - 4) / 12);
  return Math.max(3, time * (1 - 0.05 * trained('trading', f.sales)));
}
export function send(f: Factory) {
  if (f.trip || !amount(f.pod)) return false;
  f.quote = quote(f);
  f.travelTime = duration(f);
  f.trip = f.travelTime;
  return true;
}

export function unlocked(f: Factory, i: Item) {
  return (
    items.indexOf(i) < 3 ||
    recipes.some((r) => r.output === i && f.level[r.id] >= r.min) ||
    f.pod[i] > 0 ||
    f.stock[i] > 0
  );
}
function delivery(
  f: Factory,
  to: Delivery['to'],
  item: Item,
  from: Delivery['from'] = 'stock',
): Delivery {
  const total =
    1.13 /
    (1 +
      trained('carrying', f.career.deliveries) * 0.1 +
      f.level.pip * 0.15 +
      stage(f.career.points.transport) * 0.1);
  return { to, item, from, total, left: total };
}
function transfer(f: Factory) {
  // Reserve all ingredients as one load so two bots cannot claim the same bars.
  for (const [id, batch] of Object.entries(f.batches)) {
    if (batch.left <= 0) {
      Reflect.deleteProperty(f.batches, id);
      return delivery(f, 'stock', batch.output, id as Machine);
    }
  }
  const active = recipes.filter(
    (r) =>
      f.level[r.id] >= r.min &&
      !f.batches[r.id] &&
      !f.bots.some((job) => job?.to === r.id) &&
      r.input.every((i) => f.stock[i] > 0),
  );
  const next = active[f.turn % Math.max(1, active.length)];
  const reserved = f.bots.filter((job) => job?.to === 'pod').length;
  const sellable = items.filter((i) => f.stock[i] > 0 && f.sell.includes(i));
  const sale = sellable[f.turn % Math.max(1, sellable.length)];
  if (!f.trip && amount(f.pod) + reserved < dispatchLoad(f) && sale) {
    f.stock[sale]--;
    f.turn++;
    return delivery(f, 'pod', sale);
  }
  if (next) {
    for (const i of next.input) f.stock[i]--;
    f.turn++;
    return delivery(f, next.id, next.output);
  }
  return null;
}
export function manage(f: Factory, dt: number) {
  let paid = 0;
  if (f.trip > 0) {
    f.trip = Math.max(0, f.trip - dt);
    if (!f.trip) {
      paid = f.quote;
      f.credits += paid;
      f.career.cores += f.pod.core;
      f.career.earned += paid;
      f.sales++;
      f.pod = cargo();
    }
  }
  for (const id of ['smelter', 'press', 'assembly'] as const) {
    const batch = f.batches[id];
    if (!batch) continue;
    batch.left = Math.max(
      0,
      batch.left -
        dt * (1 + 0.4 * Math.max(0, f.level[id] - 1) + 0.1 * stage(f.career.points.automation)),
    );
  }
  for (let n = 0; n < f.bots.length; n++) {
    const job = f.bots[n];
    if (job) {
      job.left -= dt;
      if (job.left > 0) continue;
      if (job.to === 'pod') {
        if (!f.trip && f.sell.includes(job.item)) f.pod[job.item]++;
        else f.stock[job.item]++;
      } else if (job.to === 'stock') {
        f.stock[job.item]++;
        f.processed++;
        f.research++;
      } else f.batches[job.to] = { output: job.item, left: 2.5 };
      f.career.deliveries++;
      f.bots[n] = null;
    }
    if (amount(f.pod) >= dispatchLoad(f)) send(f);
    f.bots[n] = transfer(f);
  }
  return paid;
}
export function unload(f: Factory) {
  if (f.trip) return;
  for (const i of items) {
    if (!f.sell.includes(i)) {
      f.stock[i] += f.pod[i];
      f.pod[i] = 0;
    }
  }
}

export function grade(f: Factory, i: Item) {
  return items.indexOf(i) < 3 ? 0 : Math.min(3, Math.floor(f.research / 50));
}
export function unit(f: Factory, i: Item) {
  const refined = items.indexOf(i) >= 3;
  return Math.round(
    goods[i].value *
      (1 + 0.25 * grade(f, i) + (refined ? 0.08 * stage(f.career.points.commerce) : 0)),
  );
}
export function quote(f: Factory) {
  return f.trip
    ? f.quote
    : Math.round(
      items.reduce((n, i) => n + unit(f, i) * f.pod[i], 0) * (1 + premium(f.level) / 100),
    );
}
export function nameOf(f: Factory, i: Item) {
  return goods[i].name + (grade(f, i) ? ' Mk ' + (grade(f, i) + 1) : '');
}
