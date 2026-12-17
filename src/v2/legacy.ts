import type {
  Game,
} from './game.ts';
import type {
  Factory,
} from './industry.ts';
import {
  recordOre,
} from './minerals.ts';
import {
  beltOres,
} from './oreFilter.ts';

// Only settled pod sales count, across all expeditions. Spending stars never
// reduces the account-wide bonus or changes the next sales target.
export const firstStar = 10000;
export function newLegacy() {
  return {
    departures: 0,
    bankedSales: 0,
    bestSales: 0,
    perks: { grant: 0, scouts: 0, industry: 0, science: 0 },
  };
}
export type Legacy = ReturnType<typeof newLegacy>;
export type Perk = keyof Legacy['perks'];
export const perks = {
  grant: ['Founding grant', '+180 credits now and on every fresh ship'],
  scouts: ['Belt scouts', '+1 permanent drone · 6 ore/min'],
  industry: ['Precision drives', '+15% bot and production speed'],
  science: ['Data archive', '+15% research from activity'],
} as const;
export const perkIds = Object.keys(perks) as Perk[];
function stars(sales: number) {
  return Math.floor(Math.sqrt(sales / firstStar));
}
export function legacyBonus(l: Legacy) {
  return stars(l.bankedSales) * 10;
}
export function prestige(f: Factory) {
  const l = f.legacy;
  const sales = l.bankedSales + f.career.earned;
  const owned = stars(l.bankedSales);
  const potential = stars(sales);
  const cost = Object.values(l.perks).reduce((total, n) => total + (n * (n + 1)) / 2, 0);
  const next = firstStar * (potential + 1) ** 2;
  const base = firstStar * potential ** 2;
  return {
    owned,
    sales,
    available: owned - cost,
    pending: potential - owned,
    next,
    progress: (sales - base) / (next - base),
  };
}
export function unlockPerk(f: Factory, id: Perk) {
  const cost = f.legacy.perks[id] + 1;
  if (prestige(f).available < cost) return false;
  f.legacy.perks[id]++;
  if (id === 'grant') f.credits += 180;
  return true;
}
export function settle(f: Factory): Legacy | null {
  if (prestige(f).pending < 1) return null;
  return {
    departures: f.legacy.departures + 1,
    bankedSales: f.legacy.bankedSales + f.career.earned,
    bestSales: Math.max(f.legacy.bestSales, f.career.earned),
    perks: { ...f.legacy.perks },
  };
}

export function newFleet() {
  return { drones: 0, routes: 0, clock: 0 };
}
export type Fleet = ReturnType<typeof newFleet>;
export type FleetItem = 'drones' | 'routes';
export function droneCount(f: Factory) {
  return f.fleet.drones + f.legacy.perks.scouts;
}
export const deliverySeconds = 30;
export function fleetCost(f: Factory, id: FleetItem) {
  return Math.round(id === 'drones' ? 240 * 1.45 ** f.fleet.drones : 1200 * 1.32 ** f.fleet.routes);
}
export function buyFleet(f: Factory, id: FleetItem) {
  if (f.survival) return false;
  const price = fleetCost(f, id);
  if (!f.level.smelter || !Number.isFinite(price) || f.credits < price) return false;
  f.credits -= price;
  f.fleet[id]++;
  return true;
}
export function routeMultiplier(n: number) {
  return 1.1 ** n * 1.5 ** Math.floor(n / 10);
}
export function saleMultiplier(f: Factory) {
  if (f.survival) return 1;
  return routeMultiplier(f.fleet.routes) * (1 + legacyBonus(f.legacy) / 100);
}

// Prospectors work off-ship. They supply the hold but never award manual
// mining progress, bypass the factory or sell cargo directly.
export function supply(g: Game, dt: number) {
  if (g.survival) return;
  const count = droneCount(g);
  if (!count) return;
  g.fleet.clock += dt;
  if (g.fleet.clock < deliverySeconds) return;
  const units = Math.floor(g.fleet.clock / deliverySeconds) * count;
  g.fleet.clock %= deliverySeconds;
  for (const item of beltOres(g)) {
    g.stock[item] += units;
    recordOre(g.receipts, item, units, g.time);
  }
}

export function amountText(n: number) {
  if (n < 1e6) return Math.floor(n).toLocaleString('en-US');
  return n.toLocaleString('en-US', {
    notation: n < 1e15 ? 'compact' : 'scientific',
    maximumSignificantDigits: 4,
  });
}
