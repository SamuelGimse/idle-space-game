import type {
  Game,
} from './game.ts';
import {
  addSection,
  type Bay,
} from './layout.ts';
import type {
  Run,
} from './survival.ts';

type Rarity = 'Common' | 'Uncommon' | 'Rare';
function item(
  name: string,
  rarity: Rarity,
  path: string,
  detail: (n: number) => string,
  limit = Infinity,
) {
  return { name, rarity, path, detail, limit };
}
// Preserve the IDs from the first Survival saves and their pending choices.
export const items = {
  miningSpeed: item(
    'Carbide teeth',
    'Common',
    'M3 3h18v5H3ZM5 8v5l3 6 4-6 4 6 3-6V8M12 8v5',
    (n) => 'Mining and drill bots cut and reload ' + 25 * n + '% faster.',
  ),
  botSpeed: item(
    'Ion impeller',
    'Common',
    'M3 7h9M2 12h6M3 17h9M12 3l9 9-9 9 4-9Z',
    (n) => 'Bots fly ' + 25 * n + '% faster on both legs of every mining trip.',
  ),
  botReach: item(
    'Beacon array',
    'Uncommon',
    'M9 20l3-10 3 10M6 16a8 8 0 1 1 12 0M9 13a4 4 0 1 1 6 0M7 21h10',
    (n) => 'All mining and drill bots gain ' + 10 * n + ' m of range.',
  ),
  botForce: item(
    'Diamond bit',
    'Rare',
    'M2 9l5-6h10l5 6-10 12ZM2 9h20M7 3l5 18 5-18',
    (n) => 'Every mining or drilling cut gains +' + n + ' force.',
  ),
  rail: item(
    'Tungsten core',
    'Common',
    'M3 17 17 3l4 4-14 14Z M5 5h5M5 5v5M19 19h-5M19 19v-5',
    (n) => 'All direct hits deal +' + 3 * n + ' damage.',
  ),
  reload: item(
    'Flywheel',
    'Common',
    'M12 3a9 9 0 1 0 .01 0 M14 6 8 13h4l-1 5 6-8h-4Z',
    (n) => 'All weapons cycle ' + 22 * n + '% faster.',
  ),
  split: item(
    'Prism tooth',
    'Rare',
    'M12 22V8M3 4l6 1-5 5ZM21 4l-6 1 5 5ZM12 19 5 7M12 19l7-12M9 6l3-4 3 4',
    (n) => 'Coil shots split toward ' + n + ' extra targets.',
    5,
  ),
  chain: item(
    'Storm filament',
    'Rare',
    'M2 15l6-8 6 10 8-9M7 7h2v2H7ZM13 16h2v2h-2Z',
    (n) => 'Coil impacts arc to ' + n + ' nearby targets for 65% damage.',
    5,
  ),
  blast: item(
    'Volatile husk',
    'Rare',
    'M12 2l2 6 6-4-3 7 5 3-7 1-3 7-2-7-8-1 6-4-3-6 6 4Z',
    (n) => 'Kills rupture the husk for ' + 7 * n + ' damage within ' + (9.5 + 1.5 * n) + ' m.',
  ),
  hull: item(
    'Resin patch',
    'Common',
    'M12 2 3 6v6l3 6 6 4 6-4 3-6V6ZM8 12h8M12 8v8',
    (n) => 'Repair 40 hull now. Max hull +' + 25 * n + '.',
  ),
  shield: item(
    'Capacitor shell',
    'Uncommon',
    'M12 2 3 6v6l3 6 6 4 6-4 3-6V6ZM12 6v12',
    (n) => 'Absorb ' + 20 * n + ' damage. Recharge after 4s without a hit.',
  ),
  field: item(
    'Survey glass',
    'Common',
    'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
    (n) => 'Core pickup +' + 14 * n + ' m. Targeting range +' + 6 * n + ' m.',
  ),
  drive: item(
    'Inertial fin',
    'Common',
    'M4 21 12 3l8 18-8-4ZM12 17v5',
    (n) => 'Thrust +' + 14 * n + '%. Turning speed +' + 12 * n + '%.',
    5,
  ),
  critical: item(
    'Fractured lens',
    'Uncommon',
    'M12 2 3 7v10l9 5 9-5V7ZM14 3l-4 8h5l-6 10',
    (n) => 12 * n + '% chance for triple damage on direct hits.',
    8,
  ),
  siphon: item(
    'Marrow filter',
    'Uncommon',
    'M12 2Q4 12 5 16a7 7 0 0 0 14 0Q20 12 12 2ZM8 15l3 3',
    (n) => 'Every 5th kill restores ' + 4 * n + ' hull.',
  ),
  chill: item(
    'Cryo sac',
    'Uncommon',
    'M12 2v20M4 7l16 10M4 17 20 7M9 4l3 3 3-3M9 20l3-3 3 3',
    (n) => 'Hits slow enemies by ' + 15 * n + '% for 1.5s.',
    4,
  ),
  rage: item(
    'Panic gland',
    'Uncommon',
    'M2 12h5l3-8 4 16 3-8h5',
    (n) => 'Below half hull, all weapons cycle ' + 60 * n + '% faster.',
  ),
  execution: item(
    'Fossil fang',
    'Common',
    'M3 4Q13 0 21 6Q12 9 6 22Q8 11 3 4Z',
    (n) => 'Hits on wounded enemies below half health deal +' + 7 * n + ' damage.',
  ),
  surge: item(
    'Black salt',
    'Rare',
    'M12 2 4 9l4 10 9 2 4-9ZM4 9l8 3 9 0M12 12l5 9',
    (n) => 'Collecting a core boosts weapon speed by ' + 45 * n + '% for 3s.',
  ),
};
export type ItemId = keyof typeof items;
export const miningItems: ItemId[] = ['miningSpeed', 'botSpeed', 'botReach', 'botForce'];
export const emptyItems = () =>
  Object.fromEntries(Object.keys(items).map((k) => [k, 0])) as Record<ItemId, number>;

export const arsenal = {
  coil: {
    name: 'Coil cannon',
    price: 70,
    period: 0.88,
    range: 355,
    sound: 'pellet',
    color: '#a5d4e4',
    path: 'M2 10h7v4H2ZM9 8h5v8H9ZM14 11h8v2h-8ZM5 15l-2 5h10l-2-5',
    detail: (n: number) => 3 + 3 * (n - 1) + ' damage per shot. Faster reloads each rank.',
  },
  rockets: {
    name: 'Hornet rack',
    price: 140,
    period: 3.6,
    range: 540,
    sound: 'seeker',
    color: '#ffab63',
    path: 'M7 14l2-6 11-5-4 12-6 2ZM10 8H5L2 13h5M16 14v5l-5 3v-5M6 18l-4 4',
    detail: (n: number) =>
      n + 1 + ' homing rockets spiral out. ' + (7 + 2 * n) + ' damage each with splash.',
  },
  lance: {
    name: 'Aurora lance',
    price: 165,
    period: 2.8,
    range: 650,
    sound: 'lance',
    color: '#70deef',
    path: 'M3 17 17 3M7 21 21 7M2 22 22 2M4 9l11 11',
    detail: (n: number) =>
      'Pierce an entire line for ' +
      (13 + 7 * n) +
      ' damage. Beam width ' +
      (20 + 8 * n) / 10 +
      ' m.',
  },
  saw: {
    name: 'Razor halo',
    price: 190,
    period: 0.6,
    range: 175,
    sound: 'saw',
    color: '#d7c4ff',
    path: 'M12 3 16 6 21 6 19 12 22 16 16 18 13 22 9 18 4 19 5 13 2 9 8 7ZM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
    detail: (n: number) =>
      Math.min(8, n + 1) +
      ' orbiting blades cut through nearby enemies for ' +
      (6 + 4 * n) +
      ' damage.',
  },
  tesla: {
    name: 'Storm coil',
    price: 225,
    period: 2.25,
    range: 390,
    sound: 'arc',
    color: '#aaaaff',
    path: 'M14 2 4 14h7l-1 8 10-12h-7Z',
    detail: (n: number) =>
      'Lightning jumps across ' + (n + 2) + ' targets for ' + (5 + 4 * n) + ' damage each.',
  },
  mortar: {
    name: 'Caldera mortar',
    price: 260,
    period: 4.8,
    range: 510,
    sound: 'bomb',
    color: '#ff805f',
    path: 'M4 15a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 7V3h6M18 1v5M8 12l2-2',
    detail: (n: number) =>
      'Delayed blast in a ' + (14 + 1.5 * n) + ' m radius for ' + (19 + 10 * n) + ' damage.',
  },
} as const;
export type WeaponId = keyof typeof arsenal;
export const weaponIds = Object.keys(arsenal) as WeaponId[];
export const newWeapons = () => ({ coil: 1, rockets: 0, lance: 0, saw: 0, tesla: 0, mortar: 0 });
export const maxRank = 10;
export function weaponPrice(r: Run, id: WeaponId) {
  const rank = r.weapons[id];
  const base = arsenal[id].price;
  if (!rank) {
    // Adding simultaneous fire is a larger power spike than advancing one gun.
    const extras = weaponIds.filter((k) => k !== 'coil' && r.weapons[k] > 0).length;
    return Math.round(base * (1 + 0.09 * extras * (extras + 3)));
  }
  const n = rank - 1;
  const initial = id === 'coil' ? 1 : 1.35;
  return Math.round(base * (initial + 0.7 * n + 0.24 * n * n));
}
export function buyWeapon(g: Game, id: WeaponId, site?: Bay) {
  const r = g.survival;
  if (!r || r.hp <= 0 || r.offers.length || r.weapons[id] >= maxRank) return false;
  const cost = weaponPrice(r, id);
  if (g.credits < cost) return false;
  if (!r.weapons[id] && addSection(g, site, { weapon: id }) < 0) return false;
  g.credits -= cost;
  r.weapons[id]++;
  return true;
}
export function cadence(r: Run, id: WeaponId) {
  const speed =
    1 +
    0.22 * r.levels.reload +
    (r.hp < (100 + r.levels.hull * 25) / 2 ? 0.6 * r.levels.rage : 0) +
    (r.surge > 0 ? 0.45 * r.levels.surge : 0);
  return arsenal[id].period / (speed * (1 + 0.09 * Math.max(0, r.weapons[id] - 1)));
}
export const bladeAngle = (time: number, i: number, count: number) =>
  time * 2.8 + (i * 2 * Math.PI) / count;
