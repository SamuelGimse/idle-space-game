import type {
  Upgrade,
} from './equipment.ts';
import {
  actuatorSpeed,
  batchSize,
  copies,
  equipment,
  gardenCapacity,
  type Level,
  type Machine,
  machine,
  plantingRate,
  productionSpeed,
  type Room,
  serviceSpeed,
} from './equipment.ts';
import {
  type Alloy,
  alloys,
  type Bar,
  bar,
  baseOres,
  colour,
  isOre,
  metalName,
  metals,
  minerals,
  oreName,
  productName,
  stages,
  survivalOres,
} from './minerals.ts';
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
const components = {
  circuit: { name: 'Circuit', value: 21, color: '#64ffe4' },
  core: { name: 'Drive core', value: 55, color: '#ffda62' },
  coil: { name: 'Flux coil', value: 105, color: '#f8a65b' },
  ion: { name: 'Ion drive', value: 210, color: '#64c8ff' },
  jump: { name: 'Jump drive', value: 460, color: '#a4f0cd' },
};
const parts = {
  ironPlate: { name: 'Fe plate', value: 11, color: '#c7ab99' },
  copperPlate: { name: 'Cu plate', value: 16, color: '#da9457' },
  titaniumPlate: { name: 'Ti plate', value: 24, color: '#91b4cf' },
  aluminiumPlate: { name: 'Al plate', value: 32, color: '#cbdae7' },
  armor: { name: 'Ablative armor', value: 25, color: '#c7ab99' },
  inductor: { name: 'Inductor', value: 36, color: '#da9457' },
  turbine: { name: 'Turbine rotor', value: 54, color: '#91b4cf' },
  radiator: { name: 'Radiator', value: 76, color: '#cbdae7' },
};
type Product = `${Alloy}_${(typeof stages)[number]}`;
export type Item = keyof typeof parts | Ore | Bar | Alloy | Product | keyof typeof components;
type Good = { name: string; value: number; color: string };
export const goods: Record<Item, Good> = { ...components, ...parts } as Record<Item, Good>;
type Recipe = { id: Machine; min: number; input: Item[]; output: Item };
const extra: Recipe[] = [];
const special: Item[] = [];
for (const m of minerals) {
  goods[m.id] = { name: oreName(m.id), value: m.value, color: colour(m.tint) };
  extra.push({ id: 'smelter', min: m.tier, input: [m.id], output: bar(m.metal) });
}
for (const m of metals)
  goods[bar(m.id)] = {
    name: metalName(m.id) + ' bar · ' + m.symbol,
    value: m.bar,
    color: colour(m.minerals[0][3]),
  };
for (const [i, [left, right, name]] of alloys.entries()) {
  const output: Alloy = `${left}Alloy`;
  const input = [bar(left), bar(right)];
  goods[output] = {
    name,
    value: 2 * (goods[bar(left)].value + goods[bar(right)].value),
    color: '#8be3cf',
  };
  const min = i + 2;
  extra.push({ id: 'press', min, input, output });
  special.push(output);
  let prior: Item = output;
  for (const id of stages) {
    const part: Product = `${output}_${id}`;
    const name = productName(id, min);
    if (!name) throw new Error('Missing production step');
    goods[part] = {
      name,
      value: Math.ceil(goods[prior].value * (id === 'forge' ? 1.8 : 1.55)),
      color: goods[bar(right)].color,
    };
    extra.push({ id, min, input: [prior], output: part });
    special.push(part);
    prior = part;
  }
}
export const items = [
  ...minerals.map((m) => m.id),
  ...metals.map((m) => bar(m.id)),
  ...Object.keys(components),
  ...Object.keys(parts),
  ...special,
] as Item[];
export type Cargo = Record<Item, number>;
export function cargo(): Cargo {
  return Object.fromEntries(items.map((i) => [i, 0])) as Cargo;
}
export function amount(load: Cargo) {
  return items.reduce((n, i) => n + load[i], 0);
}
export function value(load: Cargo) {
  return items.reduce((n, i) => n + load[i] * goods[i].value, 0);
}
export const recipes: Recipe[] = [
  { id: 'forge', min: 1, input: ['ion'], output: 'jump' },
  { id: 'chamber', min: 1, input: ['coil'], output: 'ion' },
  { id: 'winder', min: 1, input: ['core'], output: 'coil' },
  { id: 'assembly', min: 1, input: ['circuit', 'titaniumBar'], output: 'core' },
  { id: 'press', min: 1, input: ['ironBar', 'copperBar'], output: 'circuit' },
  ...extra.reverse(),
];
const shortRecipes: Recipe[] = [];
// Survival pays for each unit moved. The later stages require more hauling,
// so their premiums must cover the extra time as well as the installation.
const survivalValues: Partial<Record<Item, number>> = {};
for (const [ore, ingot, plate, part, raw] of [
  ['iron', 'ironBar', 'ironPlate', 'armor', 12],
  ['copper', 'copperBar', 'copperPlate', 'inductor', 18],
  ['titanium', 'titaniumBar', 'titaniumPlate', 'turbine', 30],
  ['gibbsite', 'aluminiumBar', 'aluminiumPlate', 'radiator', 45],
] as const) {
  survivalValues[ore] = raw;
  survivalValues[ingot] = raw * 2;
  survivalValues[plate] = Math.round(raw * 3.5);
  survivalValues[part] = Math.round(raw * 6.5);
  shortRecipes.push(
    { id: 'assembly', min: 1, input: [plate], output: part },
    { id: 'press', min: 1, input: [ingot], output: plate },
    { id: 'smelter', min: 1, input: [ore], output: ingot },
  );
}
export const recipesFor = (f: Factory) => (f.survival ? shortRecipes : recipes);
const shortConsumers = new Map(shortRecipes.map((r) => [r.input[0], r]));
const consumers = new Map<Item, Recipe>();
for (const r of recipes) for (const i of r.input) consumers.set(i, r);
export function productionPath(start: Item, f?: Factory) {
  const table = f?.survival ? shortConsumers : consumers;
  const path: Recipe[] = [];
  for (let r = table.get(start); r; r = table.get(r.output)) path.push(r);
  return path;
}
function endProduct(level: Level, start: Item, f: Factory) {
  let item = start;
  for (const r of productionPath(start, f)) {
    if (level[r.id] < r.min) break;
    item = r.output;
  }
  return item;
}
const original = new Set<Item>([
  ...baseOres,
  'ironBar',
  'copperBar',
  'titaniumBar',
  'circuit',
  'core',
]);
// New discoveries use the last available product by default. Only change
// preferences on first discovery or when a new production step unlocks.
function offer(f: Factory, i: Item) {
  if (!f.sell.includes(i)) f.sell.push(i);
}
export function migrateSurvivalLine(f: Factory) {
  // Keep legacy cargo and explicit trade settings. Add only newly introduced outputs.
  for (const id of survivalOres) {
    const product = endProduct(f.level, id, f);
    if (!original.has(product)) offer(f, product);
  }
  f.dispatchAt ??= 6;
}
export function discover(f: Factory, id: Ore) {
  if (f.discovered.includes(id)) return;
  const product = endProduct(f.level, id, f);
  // Do not re-enable a manually disabled sale when another mineral has the same output.
  if (
    !f.survival &&
    !original.has(product) &&
    ![...baseOres, ...f.discovered].some((i) => endProduct(f.level, i, f) === product)
  )
    offer(f, product);
  f.discovered.push(id);
}
export function unlockProduction(f: Factory, id: Upgrade) {
  if (!machine(id)) return;
  const before = { ...f.level, [id]: f.level[id] - 1 };
  for (const input of new Set(f.survival ? survivalOres : [...baseOres, ...f.discovered])) {
    const from = endProduct(before, input, f),
      to = endProduct(f.level, input, f);
    if (from === to) continue;
    f.sell = f.sell.filter((i) => i !== from);
    if (f.survival || !original.has(to)) offer(f, to);
  }
}
export type Delivery = {
  input?: Item[];
  to: Machine | 'pod' | 'stock' | 'garden';
  bay?: number;
  count?: number;
  item: Item;
  from: Machine | 'stock';
  left: number;
  total: number;
};
export type Batch = { input?: Item[]; output: Item; left: number; count?: number; bay?: number };
import {
  bonus,
  botAt,
  frameAt,
  frameBonus,
} from './bots.ts';
import {
  aftLength,
  type Bay,
  bayPoint,
  hasLift,
  same,
} from './layout.ts';
import {
  type Fleet,
  type Legacy,
  saleMultiplier,
} from './legacy.ts';
export type Factory = {
  survival?: import('./survival.ts').Run;
  legacy: Legacy;
  fleet: Fleet;
  level: Level;
  design?: number;
  slots: (Room | null)[];
  career: Career;
  bots: (Delivery | null)[];
  patrol: number[];
  firstTrips: number[];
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
  discovered: Ore[];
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
  18 +
  3 * (f.survival?.levels.crate ?? 0) +
  Math.min(4, level.pod) * 2 +
  level.pod +
  level.freight * 2 * copies(f.slots, 'freight');
export const dispatchLoad = (f: Factory) => Math.min(f.dispatchAt || Infinity, capacity(f));
export const premium = (
  level: Factory['level'],
  sales = 0,
  career?: Career,
  slots: Factory['slots'] = [],
) =>
  5 * level.freight * copies(slots, 'freight') +
  Math.max(0, level.pod - 4) +
  2 * Math.max(0, trained('trading', sales, career) - skills.trading.basic);
export function duration(f: Factory, level = f.level) {
  // Share the 20 s fully upgraded trip. Survival starts with half the remaining travel time.
  const time =
    level.pod <= 4 ? 40 - 3 * level.pod : 28 - (8 * (level.pod - 4)) / (equipment.pod.limit - 4);
  const base = f.survival ? 20 + (time - 20) / 2 : time;
  const trading = Math.min(skills.trading.basic, trained('trading', f.sales, f.career));
  return Math.max(15, base * (1 - 0.05 * trading)) / (1 + 0.1 * (f.survival?.levels.stamp ?? 0));
}
export function send(f: Factory) {
  if (f.trip || !amount(f.pod)) return false;
  f.quote = quote(f);
  f.travelTime = duration(f);
  f.trip = f.travelTime;
  return true;
}

export function knownProducts(f: Factory) {
  const known = new Set<Item>();
  for (const i of f.survival ? survivalOres : [...baseOres, ...f.discovered]) {
    known.add(i);
    for (const r of productionPath(i, f)) {
      if (f.level[r.id] < r.min) break;
      known.add(r.output);
    }
  }
  return items.filter(
    (i) => known.has(i) || f.pod[i] || f.stock[i] || (f.sell.includes(i) && !original.has(i)),
  );
}
export function lineKey(f: Factory, id: Machine, bay: number) {
  return f.slots.indexOf(id) === bay ? id : id + '#' + bay;
}
export const gardenStop = 1.8;
export function patrolPoint(f: Factory, n: number) {
  const half = 61 + aftLength(f.bays) * 0.5;
  const phase = ((f.patrol[n] ?? 0) * 22) / half + n * 2.4;
  return { home: { x: 38 - half + half * Math.sin(phase), y: n % 2 ? 6 : -6, z: 0 }, phase };
}
export function botRoute(f: Factory, n: number, job: Pick<Delivery, 'from' | 'to' | 'bay'>) {
  const { home } = patrolPoint(f, n);
  const { design = 0, bays } = f;
  function approach(id: string) {
    if (id === 'stock')
      return [{ x: design ? -99 - aftLength(bays) : -82, y: design ? 25 : 16, z: 0 }];
    if (id === 'pod') return [{ x: -42, y: design ? -33 : -39, z: 0 }];
    let i = job.bay ?? f.slots.findIndex((slot) => slot === id);
    const path = [];
    while (i >= 0 && path.length < bays.length) {
      const pt = bayPoint(i, design, bays);
      path.unshift({ ...pt, y: pt.y - Math.sign(pt.y) * 19 });
      const b = bays[i];
      if (!b || (!b.deck && !b.row)) break;
      if (b.via !== undefined) {
        i = b.via;
        continue;
      }
      const prev = hasLift(bays, i)
        ? { ...b, deck: b.deck - Math.sign(b.deck) }
        : { ...b, row: b.row - 1 };
      i = bays.findIndex((other) => same(other, prev));
    }
    return path;
  }
  const from = approach(job.from),
    to = approach(job.to);
  const lane = (x: number) => ({ x, y: home.y, z: 0 });
  const start = lane(from[0]?.x ?? 0),
    end = lane(to[0]?.x ?? 0);
  const route = [
    home,
    start,
    ...from,
    ...from.slice(0, -1).reverse(),
    start,
    end,
    ...to,
    ...to.slice(0, -1).reverse(),
    end,
    home,
  ];
  const lengths = route.slice(1).map((p, i) => {
    const a = route[i] ?? home;
    return Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z);
  });
  return {
    route,
    lengths,
    distance: lengths.reduce((a, b) => a + b, 0),
    pickup: 1 + from.length,
    drop: 2 * from.length + to.length + 2,
  };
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
    trained('carrying', f.career.deliveries, f.career) * 0.1 +
    actuatorSpeed(f.level.pip) / 100 +
    0.15 * f.legacy.perks.industry +
    stage(f.career.points.transport) * 0.1 +
    serviceSpeed(f.level.workshop) / 100 +
    (frameAt(n) === 'universal' ? 0.3 : 0) +
    (n && botAt(n).role === 'haulBot' ? 0.24 : 0);
  // Use the actual round trip, including deck changes and the return to patrol.
  const route = botRoute(f, n, { from, to, bay });
  const efficiency = speed * (to === 'garden' ? 1 + bonus(f, 'utilityBot') : 1);
  const total =
    (f.survival ? 0.42 / (1 + 0.12 * f.survival.levels.belt) : 1) *
    ((to === 'garden' ? gardenStop : 0) +
      Math.max(
        (2.2 + (Math.abs(p.x + 82) + Math.abs(p.y) + p.z) / 60) / efficiency,
        route.distance / (94 * Math.pow(efficiency, 0.29)),
      ));
  return { to, item, from, bay, count, total, left: total };
}
function transfer(f: Factory, n: number, loaded: number) {
  const patch = f.garden;
  if (
    f.level.garden &&
    patch.meals < gardenCapacity(f.level.garden) * copies(f.slots, 'garden') &&
    patch.left <= 0 &&
    !f.bots.some((j) => j?.to === 'garden')
  )
    return delivery(f, n, 'garden', 'iron', 'stock', f.slots.indexOf('garden'));
  // A batch stays on the line until a bot reserves the whole tray.
  for (const [key, b] of Object.entries(f.batches)) {
    if (b.left > 0) continue;
    Reflect.deleteProperty(f.batches, key);
    const id = key.split('#')[0] as Machine;
    return {
      ...delivery(f, n, 'stock', b.output, id, b.bay ?? f.slots.indexOf(id), b.count ?? 1),
      ...(b.input ? { input: b.input } : {}),
    };
  }
  const reserved = f.bots.reduce((total, j) => total + (j?.to === 'pod' ? (j.count ?? 1) : 0), 0);
  const space = dispatchLoad(f) - loaded - reserved;
  const sellable = f.sell.filter((i) => f.stock[i] > 0);
  const sale = sellable[f.turn % Math.max(1, sellable.length)];
  if (!f.trip && space > 0 && sale) {
    const count = Math.min(
      (frameAt(n) === 'courier' ? 6 : 3) + (f.survival?.levels.basket ?? 0),
      space,
      f.stock[sale],
    );
    f.stock[sale] -= count;
    f.turn++;
    return delivery(f, n, 'pod', sale, 'stock', -1, count);
  }
  // Each occupied socket has a separate input reservation, timer and output tray.
  const active = recipesFor(f).flatMap((r) => {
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
  const count = Math.min(
    batchSize(f.level[r.id]) * (f.survival ? 3 : 1),
    ...r.input.map((i) => f.stock[i]),
  );
  for (const i of r.input) f.stock[i] -= count;
  f.turn++;
  return { ...delivery(f, n, r.id, r.output, 'stock', bay, count), input: r.input };
}
export function manage(f: Factory, dt: number) {
  let paid = 0;
  if (f.trip > 0) {
    f.trip = Math.max(0, f.trip - dt);
    if (!f.trip) {
      if (f.survival)
        f.survival.flow.push({ time: f.survival.time, sold: amount(f.pod), mined: 0 });
      paid = f.quote;
      f.credits += paid;
      f.career.cores += f.pod.core + f.pod.coil + f.pod.ion + f.pod.jump;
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
            0.1 * (f.survival?.levels.oil ?? 0) +
            0.2 *
              (f.survival?.levels[
                id === 'smelter' ? 'kiln' : id === 'press' ? 'roller' : 'glove'
              ] ?? 0) +
            0.15 * f.legacy.perks.industry +
            frameBonus(f, 'maintenance') +
            0.1 * stage(f.career.points.automation) +
            (garden.buff > 0 ? 0.15 : 0)),
    );
  }
  // An idle bot has already checked every recipe. A completed delivery can
  // change that result later in this tick.
  let idle = false;
  let loaded: number | undefined;
  for (let n = 0; n < f.bots.length; n++) {
    const job = f.bots[n];
    if (job) {
      job.left -= dt;
      if (job.left > 0) continue;
      idle = false;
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
            gardenCapacity(f.level.garden) * copies(f.slots, 'garden'),
            garden.meals + batchSize(f.level.garden) * copies(f.slots, 'garden'),
          );
          garden.phase = 'plant';
        }
      } else if (job.to === 'pod') {
        if (!f.trip && f.sell.includes(job.item)) {
          f.pod[job.item] += units;
          loaded = undefined;
        } else f.stock[job.item] += units;
      } else if (job.to === 'stock') {
        f.stock[job.item] += units;
        f.processed += units;
        if (!f.survival) f.research += units;
      } else {
        const bay = job.bay ?? f.slots.indexOf(job.to);
        f.batches[lineKey(f, job.to, bay)] = {
          output: job.item,
          left: f.survival ? 1.25 : 2.5,
          count: units,
          bay,
          ...(job.input ? { input: job.input } : {}),
        };
      }
      if (
        job.to !== 'garden' &&
        (job.to !== 'pod' || (!f.trip && f.sell.includes(job.item))) &&
        !f.firstTrips.includes(n)
      )
        f.firstTrips.push(n);
      f.career.deliveries++;
      f.bots[n] = null;
    }
    if (!idle) {
      loaded ??= amount(f.pod);
      if (!f.trip && loaded >= dispatchLoad(f)) send(f);
      f.bots[n] = transfer(f, n, loaded);
      idle = !f.bots[n];
    }
    if (idle) f.patrol[n] = (f.patrol[n] ?? 0) + dt;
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
  return f.survival || isOre(i) ? 0 : metallurgy(f.research);
}
export function unit(f: Factory, i: Item) {
  const refined = !isOre(i);
  return Math.round(
    (f.survival
      ? (survivalValues[i] ?? goods[i].value) +
        2 * f.survival.levels.coupon +
        (refined ? 0 : 3 * f.survival.levels.copperWire)
      : goods[i].value) *
      (1 + 0.25 * grade(f, i) + (refined ? 0.08 * stage(f.career.points.commerce) : 0)),
  );
}
// Reward the first three deliveries without multiplying the bonus on large loads.
export const starterSales = 3;
export const starterRate = 6;
export const starterUnits = 6;
export function deliveryBonus(f: Factory) {
  if (!f.survival || f.sales >= starterSales) return 0;
  return starterRate * Math.min(starterUnits, amount(f.pod));
}
export function quote(f: Factory) {
  return f.trip
    ? f.quote
    : Math.round(
      items.reduce((n, i) => n + unit(f, i) * f.pod[i], 0) *
          (1 + premium(f.level, f.sales, f.career, f.slots) / 100) *
          saleMultiplier(f) *
          (1 + 0.05 * (f.survival?.levels.polish ?? 0)),
    ) + deliveryBonus(f);
}
export function nameOf(f: Factory, i: Item) {
  return goods[i].name + (grade(f, i) ? ' Mk ' + (grade(f, i) + 1) : '');
}
