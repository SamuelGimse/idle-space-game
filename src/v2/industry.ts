import {
  actuatorSpeed,
  batchSize,
  gardenCapacity,
  type Level,
  type Machine,
  plantingRate,
  productionSpeed,
  type Room,
  serviceSpeed,
} from './equipment.ts';
import {
  type Career,
  metallurgy,
  skills,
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
  to: Machine | 'pod' | 'stock' | 'garden';
  bay?: number;
  count?: number;
  item: Item;
  from: Machine | 'stock';
  left: number;
  total: number;
};
export type Batch = { output: Item; left: number; count?: number; bay?: number };
import {
  bonus,
  botAt,
} from './bots.ts';
import {
  aftLength,
  type Bay,
  bayPoint,
} from './layout.ts';
export type Factory = {
  level: Level;
  slots: (Room | null)[];
  career: Career;
  bots: (Delivery | null)[];
  patrol: number[];
  bays: Bay[];
  garden: {
    phase: 'plant' | 'water' | 'grow' | 'harvest';
    left: number;
    meals: number;
    buff: number;
  };
  batches: Record<string, Batch>;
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
export const premium = (level: Factory['level'], sales = 0) =>
  5 * level.freight +
  Math.max(0, level.pod - 4) +
  2 * Math.max(0, trained('trading', sales) - skills.trading.basic);
export function duration(f: Factory, level = f.level) {
  // Keep both airlock animations even with veteran traders.
  const time = level.pod <= 4 ? 12 - 2 * level.pod : 3.2 + 0.8 / (1 + (level.pod - 4) / 12);
  return Math.max(
    3,
    time * (1 - 0.05 * Math.min(skills.trading.basic, trained('trading', f.sales))),
  );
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
export function lineKey(f: Factory, id: Machine, bay: number) {
  return f.slots.indexOf(id) === bay ? id : id + '#' + bay;
}
function delivery(
  f: Factory,
  n: number,
  to: Delivery['to'],
  item: Item,
  from: Delivery['from'] = 'stock',
  bay = -1,
  count = 1,
): Delivery {
  const p = bay < 0 ? { x: -42, y: -39, z: 0 } : bayPoint(bay, 0, f.bays);
  const speed =
    1 +
    trained('carrying', f.career.deliveries) * 0.1 +
    actuatorSpeed(f.level.pip) / 100 +
    stage(f.career.points.transport) * 0.1 +
    serviceSpeed(f.level.workshop) / 100 +
    (n && botAt(n).role === 'haulBot' ? 0.24 : 0);
  // A long return trip from patrol also counts against the travel time.
  const reach = aftLength(f.bays);
  const half = 61 + reach * 0.5;
  const patrolX = 38 - half + half * Math.sin(((f.patrol[n] ?? 0) * 22) / half + n * 2.4);
  const walkBack = Math.max(0, Math.abs(patrolX + 82) - 100);
  const total =
    (2.2 + (Math.abs(p.x + 82) + Math.abs(p.y) + p.z + walkBack) / 60) /
    (speed * (to === 'garden' ? 1 + bonus(f, 'utilityBot') : 1));
  return { to, item, from, bay, count, total, left: total };
}
function transfer(f: Factory, n: number) {
  const patch = f.garden;
  if (
    f.level.garden &&
    patch.meals < gardenCapacity(f.level.garden) &&
    patch.left <= 0 &&
    !f.bots.some((j) => j?.to === 'garden')
  )
    return delivery(f, n, 'garden', 'iron', 'stock', f.slots.indexOf('garden'));
  // A batch stays on the line until a bot reserves the whole tray.
  for (const [key, b] of Object.entries(f.batches)) {
    if (b.left > 0) continue;
    Reflect.deleteProperty(f.batches, key);
    const id = key.split('#')[0] as Machine;
    return delivery(f, n, 'stock', b.output, id, b.bay ?? f.slots.indexOf(id), b.count ?? 1);
  }
  const reserved = f.bots.reduce((total, j) => total + (j?.to === 'pod' ? (j.count ?? 1) : 0), 0);
  const space = dispatchLoad(f) - amount(f.pod) - reserved;
  const sellable = items.filter((i) => f.stock[i] > 0 && f.sell.includes(i));
  const sale = sellable[f.turn % Math.max(1, sellable.length)];
  if (!f.trip && space > 0 && sale) {
    const count = Math.min(3, space, f.stock[sale]);
    f.stock[sale] -= count;
    f.turn++;
    return delivery(f, n, 'pod', sale, 'stock', -1, count);
  }
  // Each occupied socket has a separate input reservation, timer and output tray.
  const active = recipes.flatMap((r) => {
    if (f.level[r.id] < r.min || !r.input.every((i) => f.stock[i] > 0)) return [];
    const bays = f.slots.flatMap((id, i) => (id === r.id ? [i] : []));
    if (!bays.length) bays.push(-1); // older saves without physical bay assignments
    return bays
      .filter(
        (i) =>
          !f.batches[lineKey(f, r.id, i)] &&
          !f.bots.some((j) => j?.to === r.id && (j.bay ?? bays[0]) === i),
      )
      .map((bay) => ({ r, bay }));
  });
  const next = active[f.turn % Math.max(1, active.length)];
  if (!next) return null;
  const { r, bay } = next;
  const count = Math.min(batchSize(f.level[r.id]), ...r.input.map((i) => f.stock[i]));
  for (const i of r.input) f.stock[i] -= count;
  f.turn++;
  return delivery(f, n, r.id, r.output, 'stock', bay, count);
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
  const garden = f.garden;
  garden.buff = Math.max(0, garden.buff - dt);
  garden.left = Math.max(0, garden.left - dt);
  if (garden.phase === 'grow' && !garden.left) garden.phase = 'harvest';
  for (const [key, batch] of Object.entries(f.batches)) {
    const id = key.split('#')[0] as Machine;
    batch.left = Math.max(
      0,
      batch.left -
        dt *
          (1 +
            productionSpeed(f.level[id]) / 100 +
            0.1 * stage(f.career.points.automation) +
            (garden.buff > 0 ? 0.15 : 0)),
    );
  }
  for (let n = 0; n < f.bots.length; n++) {
    const job = f.bots[n];
    if (job) {
      job.left -= dt;
      if (job.left > 0) continue;
      const units = job.count ?? 1;
      if (job.to === 'garden') {
        if (garden.phase === 'plant') {
          garden.phase = 'water';
          garden.left = 10;
        } else if (garden.phase === 'water') {
          garden.phase = 'grow';
          garden.left = 72 / (plantingRate(f.level.garden) * (1 + bonus(f, 'utilityBot')));
        } else if (garden.phase === 'harvest') {
          garden.meals = Math.min(
            gardenCapacity(f.level.garden),
            garden.meals + batchSize(f.level.garden),
          );
          garden.phase = 'plant';
        }
      } else if (job.to === 'pod') {
        if (!f.trip && f.sell.includes(job.item)) f.pod[job.item] += units;
        else f.stock[job.item] += units;
      } else if (job.to === 'stock') {
        f.stock[job.item] += units;
        f.processed += units;
        f.research += units;
      } else {
        const bay = job.bay ?? f.slots.indexOf(job.to);
        f.batches[lineKey(f, job.to, bay)] = { output: job.item, left: 2.5, count: units, bay };
      }
      f.career.deliveries++;
      f.bots[n] = null;
    }
    if (amount(f.pod) >= dispatchLoad(f)) send(f);
    f.bots[n] = transfer(f, n);
    if (!f.bots[n]) f.patrol[n] = (f.patrol[n] ?? 0) + dt;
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
  return items.indexOf(i) < 3 ? 0 : metallurgy(f.research);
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
      items.reduce((n, i) => n + unit(f, i) * f.pod[i], 0) *
          (1 + premium(f.level, f.sales) / 100),
    );
}
export function nameOf(f: Factory, i: Item) {
  return goods[i].name + (grade(f, i) ? ' Mk ' + (grade(f, i) + 1) : '');
}
