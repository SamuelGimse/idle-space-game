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
  tile: number,
  detail: (n: number) => string,
  limit = Infinity,
) {
  return { name, rarity, tile, detail, limit };
}
// Preserve the IDs from the first Survival saves and their pending choices.
export const items = {
  caliber: item('Match ammo', 'Common', 0, (n) => `+${5 * n}% direct hit damage.`),
  eye: item(
    'Glass eye',
    'Uncommon',
    1,
    (n) => `Critical hits deal an extra ${25 * n}% of base damage.`,
  ),
  first: item(
    'Fresh paint',
    'Common',
    2,
    (n) => `+${3 * n} damage on direct hits against full-health targets.`,
  ),
  hammer: item(
    'Rock hammer',
    'Common',
    3,
    (n) => `+${6 * n} direct damage against heavies and charging bosses.`,
  ),
  leash: item(
    'Dog whistle',
    'Common',
    4,
    (n) => `+${2 * n} direct damage against basic hunters and scouts.`,
  ),
  net: item(
    'Butterfly net',
    'Common',
    5,
    (n) => `+${4 * n} direct damage against flankers, patrols and drifters.`,
  ),
  giant: item('Tiny slingshot', 'Rare', 6, (n) => `+${20 * n}% direct damage against bosses.`),
  frost: item('Ice pick', 'Uncommon', 7, (n) => `+${4 * n} direct damage to chilled enemies.`),
  confetti: item('Party popper', 'Uncommon', 8, (n) => `+${15 * n}% explosion damage.`),
  cone: item('Traffic cone', 'Common', 9, (n) => `+${10 * n}% explosion radius.`),
  mint: item('Mint condition', 'Common', 10, (n) => `+${12 * n}% attack speed at full hull.`),
  crowd: item(
    'Mosh pit',
    'Uncommon',
    11,
    (n) => `+${20 * n}% attack speed against groups of six or more.`,
  ),
  scope: item(
    'Reading glasses',
    'Common',
    12,
    (n) => `+${3 * n} m targeting range for ranged weapons.`,
  ),
  sabot: item('Hot brass', 'Common', 13, (n) => `+${2 * n} coil cannon damage.`),
  zip: item('Zip ties', 'Common', 14, (n) => `+${10 * n}% coil cannon fire rate.`),
  tube: item(
    'Spare launch tube',
    'Rare',
    15,
    (n) => `Launch ${1 * n} extra rockets per volley.`,
    6,
  ),
  tail: item('Shark fins', 'Common', 16, (n) => `Rockets turn ${25 * n}% faster.`),
  flare: item('Birthday candles', 'Uncommon', 17, (n) => `+${4 * n} rocket damage.`),
  focus: item('Prism', 'Uncommon', 18, (n) => `Widen the lance beam by ${1 * n} m.`),
  filament: item('Bulb filament', 'Common', 19, (n) => `+${6 * n} lance damage.`),
  socket: item('Fork in a socket', 'Uncommon', 20, (n) => `Tesla jumps to ${1 * n} extra targets.`),
  cable: item('Jumper cables', 'Common', 21, (n) => `Tesla arcs jump ${5 * n} m farther.`),
  grit: item('Sandpaper', 'Common', 22, (n) => `+${4 * n} orbital blade damage.`),
  teeth: item('Pizza cutter', 'Common', 23, (n) => `Orbital blades hit ${15 * n}% faster.`),
  shovel: item('Trench shovel', 'Common', 24, (n) => `+${9 * n} mortar damage.`),
  fuse: item('Short fuse', 'Uncommon', 25, (n) => `Mortar shells land ${15 * n}% faster.`),
  cushion: item(
    'Bubble wrap',
    'Common',
    26,
    (n) => `Below half hull, block ${2 * n} more collision damage.`,
  ),
  spike: item('Cactus', 'Uncommon', 27, (n) => `When hit, deal ${5 * n} damage in a 16 m blast.`),
  lunch: item(
    'Emergency sandwich',
    'Uncommon',
    28,
    (n) => `Restore ${6 * n} hull each time the sales pod returns.`,
  ),
  heart: item('Spare heart', 'Rare', 29, (n) => `Heal ${20 * n} hull after killing a boss.`),
  capacitor: item(
    'Nine-volt battery',
    'Common',
    30,
    (n) => `Recover ${3 * n} extra shield per second during recharge.`,
  ),
  bypass: item(
    'Paper clip',
    'Rare',
    31,
    (n) => `Regain ${2 * n} shield per kill, up to the shield limit.`,
  ),
  glue: item('Superglue', 'Uncommon', 32, (n) => `Heal ${1 * n} hull for every XP core collected.`),
  hook: item('Fishing hook', 'Common', 33, (n) => `Pull XP cores in ${20 * n}% faster.`),
  pocket: item(
    'Trouser pocket',
    'Common',
    34,
    (n) => `XP cores remain in space ${10 * n} seconds longer.`,
  ),
  crown: item('Paper crown', 'Rare', 35, (n) => `Boss cores grant ${5 * n} additional XP.`),
  tap: item('Double espresso', 'Common', 36, (n) => `+${10 * n}% steering speed.`, 8),
  clutch: item('Fuzzy dice', 'Common', 37, (n) => `+${10 * n}% engine acceleration.`),
  drillBit: item('Diamond tip', 'Common', 38, (n) => `Drill bots cut ${15 * n}% faster.`),
  basket: item(
    'Shopping basket',
    'Uncommon',
    39,
    (n) => `Cargo bots take ${1 * n} more units per pod delivery.`,
  ),
  kiln: item('Oven mitt', 'Common', 40, (n) => `+${20 * n}% smelter speed.`),
  roller: item('Rolling pin', 'Common', 41, (n) => `+${20 * n}% press speed.`),
  glove: item('Rubber gloves', 'Common', 42, (n) => `+${20 * n}% assembler speed.`),
  wrench: item(
    'Ratchet',
    'Common',
    43,
    (n) => `+${15 * n}% installation speed for all repair crews.`,
  ),
  coupon: item(
    'Loyalty card',
    'Uncommon',
    44,
    (n) => `+${2 * n} credits per unit on new shipments.`,
  ),
  copperWire: item(
    'Lucky horseshoe',
    'Uncommon',
    45,
    (n) => `+${3 * n} credits per unrefined ore sold.`,
  ),
  crate: item(
    'False bottom',
    'Common',
    46,
    (n) => `+${3 * n} maximum pod slots. Select Full to use all of them.`,
  ),
  spring: item(
    'Trigger spring',
    'Common',
    47,
    (n) => '+' + 5 * n + '% attack speed for all weapons.',
  ),
  shades: item(
    'Sunglasses',
    'Common',
    48,
    (n) => '+' + 5 * n + '% critical chance on direct hits. Critical hits deal triple damage.',
    12,
  ),
  powder: item(
    'Space Cocaine',
    'Uncommon',
    49,
    (n) => '+' + 15 * n + '% attack speed for 4 seconds after a kill. Kills refresh the timer.',
  ),
  patch: item(
    'Duct tape',
    'Common',
    50,
    (n) => 'Block ' + n + ' damage per collision, down to a minimum of 1.',
  ),
  canteen: item(
    'Vacuum flask',
    'Uncommon',
    51,
    (n) => 'Automatic repairs restore +' + n + ' extra hull per second.',
  ),
  pickup: item(
    'Lost keyring',
    'Common',
    52,
    (n) => 'Attract XP cores from ' + 10 * n + ' m farther away.',
  ),
  belt: item(
    'Roller skates',
    'Common',
    53,
    (n) => 'Cargo bots complete deliveries ' + 12 * n + '% faster.',
  ),
  oil: item(
    'Machine oil',
    'Common',
    54,
    (n) => '+' + 10 * n + '% crafting speed across all machines.',
  ),
  stamp: item(
    'Priority mail',
    'Rare',
    55,
    (n) => 'Sales pod travels ' + 10 * n + '% faster on new trips.',
  ),
  polish: item(
    'Lucky penny',
    'Uncommon',
    56,
    (n) => '+' + 5 * n + '% credits on new sales pod departures.',
  ),
  miningSpeed: item(
    'Carbide teeth',
    'Common',
    57,
    (n) => 'Mining and drill bots cut and reload ' + 25 * n + '% faster.',
  ),
  botSpeed: item(
    'Ion impeller',
    'Common',
    58,
    (n) => 'Bots fly ' + 25 * n + '% faster on both legs of every mining trip.',
  ),
  botReach: item(
    'Beacon array',
    'Uncommon',
    59,
    (n) => 'All mining and drill bots gain ' + 10 * n + ' m of range.',
  ),
  botForce: item(
    'Diamond bit',
    'Rare',
    60,
    (n) => 'Every mining or drilling cut gains +' + n + ' force.',
  ),
  rail: item('Tungsten core', 'Common', 61, (n) => 'All direct hits deal +' + 3 * n + ' damage.'),
  reload: item('Flywheel', 'Common', 62, (n) => 'All weapons cycle ' + 22 * n + '% faster.'),
  split: item(
    'Prism tooth',
    'Rare',
    63,
    (n) => 'Coil shots split toward ' + n + ' extra targets.',
    5,
  ),
  chain: item(
    'Storm filament',
    'Rare',
    64,
    (n) => 'Coil impacts arc to ' + n + ' nearby targets for 65% damage.',
    5,
  ),
  blast: item(
    'Volatile husk',
    'Rare',
    65,
    (n) => 'Kills rupture the husk for ' + 7 * n + ' damage within ' + (9.5 + 1.5 * n) + ' m.',
  ),
  hull: item('Resin patch', 'Common', 66, (n) => 'Repair 40 hull now. Max hull +' + 25 * n + '.'),
  shield: item(
    'Capacitor shell',
    'Uncommon',
    67,
    (n) => 'Absorb ' + 20 * n + ' damage. Recharge after 4s without a hit.',
  ),
  field: item(
    'Survey glass',
    'Common',
    68,
    (n) => 'Core pickup +' + 14 * n + ' m. Targeting range +' + 6 * n + ' m.',
  ),
  drive: item(
    'Inertial fin',
    'Common',
    69,
    (n) => 'Thrust +' + 14 * n + '%. Turning speed +' + 12 * n + '%.',
    5,
  ),
  critical: item(
    'Fractured lens',
    'Uncommon',
    70,
    (n) => 12 * n + '% chance for triple damage on direct hits.',
    8,
  ),
  siphon: item(
    'Marrow filter',
    'Uncommon',
    71,
    (n) => 'Every 5th kill restores ' + 4 * n + ' hull.',
  ),
  chill: item(
    'Cryo sac',
    'Uncommon',
    72,
    (n) => 'Hits slow enemies by ' + 15 * n + '% for 1.5s.',
    4,
  ),
  rage: item(
    'Panic gland',
    'Uncommon',
    73,
    (n) => 'Below half hull, all weapons cycle ' + 60 * n + '% faster.',
  ),
  execution: item(
    'Fossil fang',
    'Common',
    74,
    (n) => 'Hits on wounded enemies below half health deal +' + 7 * n + ' damage.',
  ),
  surge: item(
    'Black salt',
    'Rare',
    75,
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
    tile: 76,
    detail: (n: number) => 3 + 3 * (n - 1) + ' damage per shot. Faster reloads each rank.',
  },
  rockets: {
    name: 'Hornet rack',
    price: 140,
    period: 3.6,
    range: 540,
    sound: 'seeker',
    tile: 77,
    detail: (n: number) =>
      n + 1 + ' homing rockets spiral out. ' + (7 + 2 * n) + ' damage each with splash.',
  },
  lance: {
    name: 'Aurora lance',
    price: 165,
    period: 2.8,
    range: 650,
    sound: 'lance',
    tile: 78,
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
    tile: 79,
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
    tile: 80,
    detail: (n: number) =>
      'Lightning jumps across ' + (n + 2) + ' targets for ' + (5 + 4 * n) + ' damage each.',
  },
  bots: {
    name: 'Attack bots',
    price: 180,
    period: 1.45,
    range: 500,
    sound: 'pellet',
    tile: 82,
    detail: (n: number) =>
      'Two escorts hunt nearby enemies. ' + (2 + 2 * n) + ' damage per bot per shot.',
  },
  mortar: {
    name: 'Caldera mortar',
    price: 260,
    period: 4.8,
    range: 510,
    sound: 'bomb',
    tile: 81,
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
export const newWeapons = () => ({
  coil: 1,
  rockets: 0,
  lance: 0,
  saw: 0,
  tesla: 0,
  bots: 0,
  mortar: 0,
});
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
    case 'bots':
      return 2 + 2 * n;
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
    case 'bots':
      return { ...base, Bots: 2 };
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
