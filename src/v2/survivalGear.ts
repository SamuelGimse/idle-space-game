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
  caliber: item(
    'Match ammo',
    'Common',
    'M3 12h18M13 4l8 8-8 8M3 6l6 6-6 6',
    (n) => `+${5 * n}% direct hit damage.`,
  ),
  eye: item(
    'Glass eye',
    'Uncommon',
    'M3 12Q12 1 21 12Q12 23 3 12ZM10 12h4',
    (n) => `Critical hits deal an extra ${25 * n}% of base damage.`,
  ),
  first: item(
    'Fresh paint',
    'Common',
    'M3 7h18v6H3ZM10 13v8h4v-8M5 4h14',
    (n) => `+${3 * n} damage on direct hits against full-health targets.`,
  ),
  hammer: item(
    'Rock hammer',
    'Common',
    'M4 8l6-5 11 3-6 6-4-2-5 11-3-2 5-11',
    (n) => `+${6 * n} direct damage against heavies and charging bosses.`,
  ),
  leash: item(
    'Dog whistle',
    'Common',
    'M3 14l6-5 5 4 6-6M4 18l5-4 6 4 6-6',
    (n) => `+${2 * n} direct damage against basic hunters and scouts.`,
  ),
  net: item(
    'Butterfly net',
    'Common',
    'M3 3l18 18M16 3v18M8 3v18M3 8h18M3 16h18',
    (n) => `+${4 * n} direct damage against flankers, patrols and drifters.`,
  ),
  giant: item(
    'Tiny slingshot',
    'Rare',
    'M4 3l8 11 8-11M12 14v8M5 5h14',
    (n) => `+${20 * n}% direct damage against bosses.`,
  ),
  frost: item(
    'Ice pick',
    'Uncommon',
    'M2 10l9-7 10 4-8 1-5 13-4-2 5-12',
    (n) => `+${4 * n} direct damage to chilled enemies.`,
  ),
  confetti: item(
    'Party popper',
    'Uncommon',
    'M4 20l4-13 9 9ZM12 6l2-4m3 7 4-4m-2 8h3',
    (n) => `+${15 * n}% explosion damage.`,
  ),
  cone: item(
    'Traffic cone',
    'Common',
    'M3 20h18L12 3ZM7 12h10M5 16h14',
    (n) => `+${10 * n}% explosion radius.`,
  ),
  mint: item(
    'Mint condition',
    'Common',
    'M12 3l8 3v6l-8 9-8-9V6ZM8 11h8M12 7v8',
    (n) => `+${12 * n}% attack speed at full hull.`,
  ),
  crowd: item(
    'Mosh pit',
    'Uncommon',
    'M3 7h18v13H3ZM9 7V4h6v3M3 12h18M12 11v3',
    (n) => `+${20 * n}% attack speed against groups of six or more.`,
  ),
  scope: item(
    'Reading glasses',
    'Common',
    'M3 12h18M12 3v18M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
    (n) => `+${3 * n} m targeting range for ranged weapons.`,
  ),
  sabot: item(
    'Hot brass',
    'Common',
    'M3 12h18M13 4l8 8-8 8M3 6l6 6-6 6',
    (n) => `+${2 * n} coil cannon damage.`,
  ),
  zip: item(
    'Zip ties',
    'Common',
    'M3 12Q12 1 21 12Q12 23 3 12ZM10 12h4',
    (n) => `+${10 * n}% coil cannon fire rate.`,
  ),
  tube: item(
    'Spare launch tube',
    'Rare',
    'M3 7h18v6H3ZM10 13v8h4v-8M5 4h14',
    (n) => `Launch ${1 * n} extra rockets per volley.`,
    6,
  ),
  tail: item(
    'Shark fins',
    'Common',
    'M4 8l6-5 11 3-6 6-4-2-5 11-3-2 5-11',
    (n) => `Rockets turn ${25 * n}% faster.`,
  ),
  flare: item(
    'Birthday candles',
    'Uncommon',
    'M3 14l6-5 5 4 6-6M4 18l5-4 6 4 6-6',
    (n) => `+${4 * n} rocket damage.`,
  ),
  focus: item(
    'Prism',
    'Uncommon',
    'M3 3l18 18M16 3v18M8 3v18M3 8h18M3 16h18',
    (n) => `Widen the lance beam by ${1 * n} m.`,
  ),
  filament: item(
    'Bulb filament',
    'Common',
    'M4 3l8 11 8-11M12 14v8M5 5h14',
    (n) => `+${6 * n} lance damage.`,
  ),
  socket: item(
    'Fork in a socket',
    'Uncommon',
    'M2 10l9-7 10 4-8 1-5 13-4-2 5-12',
    (n) => `Tesla jumps to ${1 * n} extra targets.`,
  ),
  cable: item(
    'Jumper cables',
    'Common',
    'M4 20l4-13 9 9ZM12 6l2-4m3 7 4-4m-2 8h3',
    (n) => `Tesla arcs jump ${5 * n} m farther.`,
  ),
  grit: item(
    'Sandpaper',
    'Common',
    'M3 20h18L12 3ZM7 12h10M5 16h14',
    (n) => `+${4 * n} orbital blade damage.`,
  ),
  teeth: item(
    'Pizza cutter',
    'Common',
    'M12 3l8 3v6l-8 9-8-9V6ZM8 11h8M12 7v8',
    (n) => `Orbital blades hit ${15 * n}% faster.`,
  ),
  shovel: item(
    'Trench shovel',
    'Common',
    'M3 7h18v13H3ZM9 7V4h6v3M3 12h18M12 11v3',
    (n) => `+${9 * n} mortar damage.`,
  ),
  fuse: item(
    'Short fuse',
    'Uncommon',
    'M3 12h18M12 3v18M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
    (n) => `Mortar shells land ${15 * n}% faster.`,
  ),
  cushion: item(
    'Bubble wrap',
    'Common',
    'M3 12h18M13 4l8 8-8 8M3 6l6 6-6 6',
    (n) => `Below half hull, block ${2 * n} more collision damage.`,
  ),
  spike: item(
    'Cactus',
    'Uncommon',
    'M3 12Q12 1 21 12Q12 23 3 12ZM10 12h4',
    (n) => `When hit, deal ${5 * n} damage in a 16 m blast.`,
  ),
  lunch: item(
    'Emergency sandwich',
    'Uncommon',
    'M3 7h18v6H3ZM10 13v8h4v-8M5 4h14',
    (n) => `Restore ${6 * n} hull each time the sales pod returns.`,
  ),
  heart: item(
    'Spare heart',
    'Rare',
    'M4 8l6-5 11 3-6 6-4-2-5 11-3-2 5-11',
    (n) => `Heal ${20 * n} hull after killing a boss.`,
  ),
  capacitor: item(
    'Nine-volt battery',
    'Common',
    'M3 14l6-5 5 4 6-6M4 18l5-4 6 4 6-6',
    (n) => `Recover ${3 * n} extra shield per second during recharge.`,
  ),
  bypass: item(
    'Paper clip',
    'Rare',
    'M3 3l18 18M16 3v18M8 3v18M3 8h18M3 16h18',
    (n) => `Regain ${2 * n} shield per kill, up to the shield limit.`,
  ),
  glue: item(
    'Superglue',
    'Uncommon',
    'M4 3l8 11 8-11M12 14v8M5 5h14',
    (n) => `Heal ${1 * n} hull for every XP core collected.`,
  ),
  hook: item(
    'Fishing hook',
    'Common',
    'M2 10l9-7 10 4-8 1-5 13-4-2 5-12',
    (n) => `Pull XP cores in ${20 * n}% faster.`,
  ),
  pocket: item(
    'Trouser pocket',
    'Common',
    'M4 20l4-13 9 9ZM12 6l2-4m3 7 4-4m-2 8h3',
    (n) => `XP cores remain in space ${10 * n} seconds longer.`,
  ),
  crown: item(
    'Paper crown',
    'Rare',
    'M3 20h18L12 3ZM7 12h10M5 16h14',
    (n) => `Boss cores grant ${5 * n} additional XP.`,
  ),
  tap: item(
    'Double espresso',
    'Common',
    'M12 3l8 3v6l-8 9-8-9V6ZM8 11h8M12 7v8',
    (n) => `+${10 * n}% steering speed.`,
    8,
  ),
  clutch: item(
    'Fuzzy dice',
    'Common',
    'M3 7h18v13H3ZM9 7V4h6v3M3 12h18M12 11v3',
    (n) => `+${10 * n}% engine acceleration.`,
  ),
  drillBit: item(
    'Diamond tip',
    'Common',
    'M3 12h18M12 3v18M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
    (n) => `Drill bots cut ${15 * n}% faster.`,
  ),
  basket: item(
    'Shopping basket',
    'Uncommon',
    'M3 12h18M13 4l8 8-8 8M3 6l6 6-6 6',
    (n) => `Cargo bots take ${1 * n} more units per pod delivery.`,
  ),
  kiln: item(
    'Oven mitt',
    'Common',
    'M3 12Q12 1 21 12Q12 23 3 12ZM10 12h4',
    (n) => `+${20 * n}% smelter speed.`,
  ),
  roller: item(
    'Rolling pin',
    'Common',
    'M3 7h18v6H3ZM10 13v8h4v-8M5 4h14',
    (n) => `+${20 * n}% press speed.`,
  ),
  glove: item(
    'Rubber gloves',
    'Common',
    'M4 8l6-5 11 3-6 6-4-2-5 11-3-2 5-11',
    (n) => `+${20 * n}% assembler speed.`,
  ),
  wrench: item(
    'Ratchet',
    'Common',
    'M3 14l6-5 5 4 6-6M4 18l5-4 6 4 6-6',
    (n) => `+${15 * n}% installation speed for all repair crews.`,
  ),
  coupon: item(
    'Loyalty card',
    'Uncommon',
    'M3 3l18 18M16 3v18M8 3v18M3 8h18M3 16h18',
    (n) => `+${2 * n} credits per unit on new shipments.`,
  ),
  copperWire: item(
    'Lucky horseshoe',
    'Uncommon',
    'M4 3l8 11 8-11M12 14v8M5 5h14',
    (n) => `+${3 * n} credits per unrefined ore sold.`,
  ),
  crate: item(
    'False bottom',
    'Common',
    'M2 10l9-7 10 4-8 1-5 13-4-2 5-12',
    (n) => `+${3 * n} maximum pod slots. Select Full to use all of them.`,
  ),
  spring: item(
    'Trigger spring',
    'Common',
    'M6 3h12L6 7l12 4-12 4 12 4-12 2',
    (n) => '+' + 5 * n + '% attack speed for all weapons.',
  ),
  shades: item(
    'Sunglasses',
    'Common',
    'M2 8h8v4a4 4 0 0 1-8 0ZM14 8h8v4a4 4 0 0 1-8 0ZM10 10h4M4 11l2-1M16 11l2-1',
    (n) => '+' + 5 * n + '% critical chance on direct hits. Critical hits deal triple damage.',
    12,
  ),
  powder: item(
    'Space Cocaine',
    'Uncommon',
    'M6 3h12v4l2 12-8 2-8-2L6 7ZM6 7h12M8 16l4-5 4 5Z',
    (n) => '+' + 15 * n + '% attack speed for 4 seconds after a kill. Kills refresh the timer.',
  ),
  patch: item(
    'Duct tape',
    'Common',
    'M4 7l13-4 3 14-13 4ZM7 12l10-3M8 15l10-3',
    (n) => 'Block ' + n + ' damage per collision, down to a minimum of 1.',
  ),
  canteen: item(
    'Vacuum flask',
    'Uncommon',
    'M9 2h6v5l3 4v10H6V11l3-4ZM9 6h6M6 13h12',
    (n) => 'Automatic repairs restore +' + n + ' extra hull per second.',
  ),
  pickup: item(
    'Lost keyring',
    'Common',
    'M14 10a5 5 0 1 0-4 4l-6 6h4v-2h2v-2l4-4ZM13 7h2',
    (n) => 'Attract XP cores from ' + 10 * n + ' m farther away.',
  ),
  belt: item(
    'Roller skates',
    'Common',
    'M3 4h7v6l10 3v3H3ZM5 20h1m5 0h1m5 0h1',
    (n) => 'Cargo bots complete deliveries ' + 12 * n + '% faster.',
  ),
  oil: item(
    'Machine oil',
    'Common',
    'M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13ZM8 15l2 3',
    (n) => '+' + 10 * n + '% crafting speed across all machines.',
  ),
  stamp: item(
    'Priority mail',
    'Rare',
    'M3 6h18v13H3ZM3 6l9 8 9-8M2 3h9',
    (n) => 'Sales pod travels ' + 10 * n + '% faster on new trips.',
  ),
  polish: item(
    'Lucky penny',
    'Uncommon',
    'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM9 9l3-2v10m-3 0h6',
    (n) => '+' + 5 * n + '% credits on new sales pod departures.',
  ),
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
export const miningItems: ItemId[] = [
  'miningSpeed',
  'botSpeed',
  'botReach',
  'botForce',
  'drillBit',
];
export const emptyItems = () =>
  Object.fromEntries(Object.keys(items).map((k) => [k, 0])) as Record<ItemId, number>;

export const arsenal = {
  coil: {
    name: 'Coil cannon',
    price: 70,
    period: 1.5,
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
const specialized: Partial<Record<ItemId, WeaponId>> = {
  tube: 'rockets',
  tail: 'rockets',
  flare: 'rockets',
  focus: 'lance',
  filament: 'lance',
  socket: 'tesla',
  cable: 'tesla',
  grit: 'saw',
  teeth: 'saw',
  shovel: 'mortar',
  fuse: 'mortar',
};
export function canOffer(r: Run, id: ItemId) {
  if (id === 'drillBit' && !r.drillers.length) return false;
  const weapon = specialized[id];
  if (weapon && !r.weapons[weapon]) return false;
  if (id === 'capacitor' || id === 'bypass') return !!r.levels.shield;
  if (id === 'frost') return !!r.levels.chill;
  return true;
}
export const weaponIds = Object.keys(arsenal) as WeaponId[];
export const newWeapons = () => ({ coil: 1, rockets: 0, lance: 0, saw: 0, tesla: 0, mortar: 0 });
export const maxRank = 10;
export const weaponLimit = 5;

// Bays own the physical installations. A rank without a bay belongs to a legacy run.
export function weaponMounts(r: Run, bays: readonly Bay[]) {
  const mounts: { id: WeaponId; bay: number; timer: WeaponId | number }[] = [];
  for (const id of weaponIds) {
    if (!r.weapons[id]) continue;
    let first = true;
    if (id === 'coil' || r.legacyWeapons?.includes(id)) {
      mounts.push({ id, bay: -1, timer: id });
      first = false;
    }
    for (const [bay, site] of bays.entries()) {
      if (site.weapon !== id) continue;
      mounts.push({ id, bay, timer: first ? id : bay });
      first = false;
    }
    if (first) mounts.push({ id, bay: -1, timer: id });
  }
  return mounts;
}
export function bladeCount(r: Run, bays: readonly Bay[]) {
  if (!r.weapons.saw) return 0;
  const copies = weaponMounts(r, bays).filter((mount) => mount.id === 'saw').length;
  return copies * Math.min(8, r.weapons.saw + 1);
}
export const weaponMenu = (r: Run, building: boolean) =>
  weaponIds.filter((id) => building || r.weapons[id] > 0);
export function weaponBuildPrice(r: Run, id: WeaponId, bays: readonly Bay[]) {
  const extras = weaponMounts(r, bays).length - 1;
  return Math.round(arsenal[id].price * (1 + 0.09 * extras * (extras + 3)));
}
export function weaponUpgradePrice(r: Run, id: WeaponId) {
  const rank = r.weapons[id];
  const base = arsenal[id].price;
  const n = rank - 1;
  const initial = id === 'coil' ? 1 : 1.35;
  return Math.round(base * (initial + 0.7 * n + 0.24 * n * n));
}
export function buyWeapon(g: Game, id: WeaponId, site?: Bay) {
  const r = g.survival;
  if (!r || r.hp <= 0 || r.offers.length) return false;
  const building = !!site || !r.weapons[id];
  if (building ? weaponMounts(r, g.bays).length >= weaponLimit : r.weapons[id] >= maxRank)
    return false;
  const cost = building ? weaponBuildPrice(r, id, g.bays) : weaponUpgradePrice(r, id);
  if (g.credits < cost) return false;
  if (building) {
    // Keep the original gun from pre-bay saves when its first physical copy is built.
    const legacy = id !== 'coil' && r.weapons[id] && !g.bays.some((b) => b.weapon === id);
    if (addSection(g, site, { weapon: id }) < 0) return false;
    if (legacy) (r.legacyWeapons ??= []).push(id);
  }
  g.credits -= cost;
  r.weapons[id] = building ? Math.max(1, r.weapons[id]) : r.weapons[id] + 1;
  return true;
}
export function weaponDamage(r: Run, id: WeaponId, n = r.weapons[id]) {
  const l = r.levels;
  switch (id) {
    case 'coil':
      return 3 * n + 2 * l.sabot;
    case 'rockets':
      return 7 + 2 * n + 4 * l.flare;
    case 'lance':
      return 13 + 7 * n + 6 * l.filament;
    case 'saw':
      return 6 + 4 * n + 4 * l.grit;
    case 'tesla':
      return 5 + 4 * n;
    case 'mortar':
      return 19 + 10 * n + 3 * l.rail + 9 * l.shovel;
  }
}
export function weaponStats(r: Run, id: WeaponId, n: number): Record<string, string | number> {
  const l = r.levels;
  const damage = weaponDamage(r, id, n);
  const hit =
    id === 'mortar'
      ? damage * (1 + 0.15 * l.confetti)
      : (damage + 3 * l.rail) * (1 + 0.05 * l.caliber);
  const base = { Damage: Number(hit.toFixed(2)), Interval: cadence(r, id, n).toFixed(2) + ' s' };
  switch (id) {
    case 'coil':
      return { ...base, Targets: 1 + l.split };
    case 'rockets':
      return { ...base, Rockets: 1 + n + l.tube };
    case 'lance':
      return { ...base, 'Beam width': (20 + 8 * n + 10 * l.focus) / 10 + ' m' };
    case 'saw':
      return { ...base, Blades: Math.min(8, n + 1) };
    case 'tesla':
      return { ...base, Targets: n + 2 + l.socket };
    case 'mortar':
      return { ...base, Radius: Number(((14 + 1.5 * n) * (1 + 0.1 * l.cone)).toFixed(2)) + ' m' };
  }
}
export function cadence(r: Run, id: WeaponId, rank = r.weapons[id]) {
  const speed =
    1 +
    (r.hp >= 100 + r.levels.hull * 25 ? 0.12 * r.levels.mint : 0) +
    (r.enemies.length >= 6 ? 0.2 * r.levels.crowd : 0) +
    (id === 'coil' ? 0.1 * r.levels.zip : id === 'saw' ? 0.15 * r.levels.teeth : 0) +
    0.05 * r.levels.spring +
    (r.rush > 0 ? 0.15 * r.levels.powder : 0) +
    0.22 * r.levels.reload +
    (r.hp < (100 + r.levels.hull * 25) / 2 ? 0.6 * r.levels.rage : 0) +
    (r.surge > 0 ? 0.45 * r.levels.surge : 0);
  return arsenal[id].period / (speed * (1 + 0.09 * Math.max(0, rank - 1)));
}
export const bladeAngle = (time: number, i: number, count: number) =>
  time * 2.8 + (i * 2 * Math.PI) / count;
