import {
  metals,
  productName,
} from './minerals.ts';
import {
  isMiner,
  miners,
  starter,
  towerCount,
  towerLimit,
} from './miners.ts';
export const equipment = {
  smelter: {
    name: 'Smelter',
    cost: 720,
    watts: 3,
    limit: 25,
    info: [
      'Refine iron ore into bars',
      'Iron & copper · 2 per batch · +40% speed',
      'Iron, copper & titanium · 3 per batch · +80% speed',
    ],
  },
  press: {
    name: 'Component press',
    cost: 2100,
    watts: 4,
    limit: 25,
    info: ['Iron bar + copper bar → circuit', '40% faster press', '80% faster press'],
  },
  assembly: {
    name: 'Assembler',
    cost: 3200,
    watts: 5,
    limit: 25,
    info: ['Circuit + titanium bar → drive core', '40% faster assembly', '80% faster assembly'],
  },
  winder: {
    name: 'Flux winder',
    cost: 6400,
    watts: 6,
    limit: 25,
    info: ['Drive core → Flux coil'],
  },
  chamber: {
    name: 'Ion chamber',
    cost: 14500,
    watts: 8,
    limit: 25,
    info: ['Flux coil → Ion drive'],
  },
  forge: {
    name: 'Jump forge',
    cost: 32000,
    watts: 10,
    limit: 25,
    info: ['Ion drive → Jump drive'],
  },
  lab: {
    name: 'Research lab',
    cost: 260,
    watts: 2,
    limit: 25,
    info: [
      '+50% research and 5 RP/min',
      'Double research and 10 RP/min',
      '+150% research and 15 RP/min',
    ],
  },
  garden: {
    name: 'Hydroponic garden',
    cost: 300,
    watts: 2,
    limit: 25,
    info: [
      'Bots grow food · family meals boost XP and speed',
      'Double harvest · faster growth',
      'Triple harvest · faster growth',
    ],
  },
  workshop: {
    name: 'Bot workshop',
    cost: 460,
    watts: 2,
    limit: 25,
    info: [
      'One specialist per workshop',
      '2 specialists per workshop · +20% service speed',
      '3 specialists per workshop · +40% service speed',
    ],
  },
  observatory: {
    name: 'Observatory',
    cost: 230,
    watts: 1,
    limit: 25,
    info: ['Scan and launch 12 m farther per level'],
  },
  hangar: {
    name: 'Probe hangar',
    cost: 350,
    watts: 2,
    limit: 25,
    info: ['+4 chalcopyrite and +2 rutile per probe per level'],
  },
  freight: {
    name: 'Freight terminal',
    cost: 390,
    watts: 1,
    limit: 25,
    info: ['+2 pod slots and +5% sale value per level'],
  },
  pip: {
    name: 'Bot actuators',
    cost: 110,
    watts: 0,
    limit: 30,
    info: ['+15% carrying speed for every bot per level'],
  },
  quarters: {
    name: 'Crew quarters',
    cost: 160,
    watts: 0,
    limit: 25,
    info: ['+15% expedition XP per level'],
  },
  bridge: {
    name: 'Flight computer',
    cost: 135,
    watts: 0,
    limit: 25,
    info: ['10% faster probe, salvage and scan cycles per level'],
  },
  solar: {
    name: 'Solar array',
    cost: 35,
    watts: -4,
    limit: 14,
    info: ['Choose port or starboard'],
  },
  cells: {
    name: 'Solar efficiency',
    cost: 85,
    watts: 0,
    limit: 25,
    info: ['+1 kW from every panel'],
  },
  reactor: { name: 'Reactor', cost: 54, watts: -6, limit: 30, info: ['+6 kW capacity'] },
  engine: {
    name: 'Engine',
    cost: 46,
    watts: 0,
    limit: 30,
    info: ['Install a second engine · +3 m/s', 'Faster travel and acceleration'],
  },
  cannon: {
    name: 'Mining cycle',
    cost: 38,
    watts: 0,
    limit: 40,
    info: ['Speed up all mining cannons'],
  },
  ...miners,
  magnet: {
    name: 'Magnet',
    cost: 35,
    watts: 0,
    limit: 40,
    info: ['Extend the pickup field by 2.5 m'],
  },
  room: {
    name: 'Hull extension',
    cost: 85,
    watts: 0,
    limit: 48,
    info: ['48 extensions · full-width sections add two rooms'],
  },
  pod: {
    name: 'Sales pod',
    cost: 45,
    watts: 0,
    limit: 120,
    info: ['Bigger loads, shorter trips and higher sale prices'],
  },
} as const;
export type Upgrade = keyof typeof equipment;
export const machines = ['smelter', 'press', 'assembly', 'winder', 'chamber', 'forge'] as const;
export type Machine = (typeof machines)[number];
export const facilities = [
  'lab',
  'workshop',
  'observatory',
  'hangar',
  'freight',
  'garden',
] as const;
export type Facility = (typeof facilities)[number];
export type Room = Machine | Facility;
export function room(id: Upgrade): id is Room {
  return machine(id) || facilities.some((k) => id === k);
}
export const upgrades = Object.keys(equipment) as Upgrade[];
export function machine(id: Upgrade): id is Machine {
  return machines.some((k) => k === id);
}
export type Level = Record<Upgrade, number>;
import type {
  Bay,
} from './layout.ts';
export type Order = {
  ship?: number;
  site?: Bay;
  id: Upgrade;
  bay: number;
  left: number;
  refitLevel?: number;
  drill?: boolean;
  reserved?: boolean;
};
export const repeatable = (id: Upgrade) => room(id) || isMiner(id);
export function copies(slots: readonly (Room | null)[], id: Room) {
  return Math.max(1, slots.filter((slot) => slot === id).length);
}
// Production and ship upgrades keep the original first tiers. Later purchases
// alternate capacity milestones with smaller improvements to throughput.
export function batchSize(tier: number) {
  return Math.min(tier, 3) + Math.floor(Math.max(0, tier - 3) / 3);
}
export function productionSpeed(tier: number) {
  return 40 * Math.max(0, Math.min(tier, 3) - 1) + 8 * Math.max(0, tier - 3);
}
export function specialists(tier: number) {
  return Math.min(tier, 3) + Math.floor(Math.max(0, tier - 3) / 7);
}
export function serviceSpeed(tier: number) {
  return 20 * Math.max(0, Math.min(tier, 3) - 1) + 3 * Math.max(0, tier - 3);
}
export function actuatorSpeed(tier: number) {
  return 15 * Math.min(tier, 4) + 3 * Math.max(0, tier - 4);
}
export function engineSpeed(tier: number) {
  return 155 + Math.min(5, tier) * 30 + Math.max(0, tier - 5) * 6;
}
export function labBoost(tier: number) {
  return 50 * Math.min(3, tier) + 10 * Math.max(0, tier - 3);
}
export function plantingRate(tier: number) {
  return Math.min(3, tier) + Math.max(0, tier - 3) * 0.25;
}
export function gardenCapacity(tier: number) {
  return 6 + Math.max(0, tier - 3);
}
export function crewBonus(tier: number) {
  return 15 * Math.min(3, tier) + 3 * Math.max(0, tier - 3);
}
export function bridgeBonus(tier: number) {
  return 10 * Math.min(3, tier) + 3 * Math.max(0, tier - 3);
}
export function scanBonus(tier: number) {
  return 120 * Math.min(3, tier) + 30 * Math.max(0, tier - 3);
}
export function panelPower(tier: number) {
  return 4 + Math.min(3, tier) + 0.25 * Math.max(0, tier - 3);
}
export function reactorPower(tier: number) {
  return 6 * Math.min(5, tier) + 2 * Math.max(0, tier - 5);
}
export function roomStats(id: Upgrade, n: number) {
  if (!n) return '';
  if (machine(id)) {
    const unlock =
      id === 'smelter'
        ? n + ' / ' + metals.length + ' · +' + metals[n - 1]?.symbol + ' · '
        : productName(id, n)
          ? '+' + productName(id, n) + ' · '
          : '';
    return unlock + batchSize(n) + ' per batch · +' + productionSpeed(n) + '% speed';
  }
  switch (id) {
    case 'workshop':
      return specialists(n) + ' bots per workshop · +' + serviceSpeed(n) + '% service speed';
    case 'garden':
      return (
        batchSize(n) +
        ' meals · ' +
        Math.round(72 / plantingRate(n)) +
        ' s growth · ' +
        gardenCapacity(n) +
        ' stored'
      );
    case 'lab':
      return '+' + labBoost(n) + '% RP · ' + 5 * n + ' RP/min';
    case 'freight':
      return '+' + 2 * n + ' slots · +' + n * 5 + '% sales';
    case 'observatory':
      return '+' + scanBonus(n) / 10 + ' m scan & launch range';
    case 'hangar':
      return '+' + 4 * n + ' chalcopyrite · +' + 2 * n + ' rutile';
    case 'engine':
      return (engineSpeed(n) / 10).toFixed(1) + ' m/s · Twin drive';
    case 'cells':
      return panelPower(n) + ' kW per panel';
    case 'reactor':
      return '+' + reactorPower(n) + ' kW total';
    case 'pip':
      return '+' + actuatorSpeed(n) + '% carrying speed';
    case 'quarters':
      return '+' + crewBonus(n) + '% XP';
    case 'bridge':
      return '+' + bridgeBonus(n) + '% mission speed';
    default:
      return '';
  }
}
export function power(
  level: Level,
  slots: readonly (Room | null)[] = [],
  mounts: readonly (string | null)[] = [],
) {
  const total = (1 + level.solar) * panelPower(level.cells) + reactorPower(level.reactor);
  const used = upgrades.reduce(
    (sum, id) =>
      sum +
      (level[id] > 0
        ? Math.max(0, equipment[id].watts) *
          (room(id)
            ? copies(slots, id)
            : isMiner(id)
              ? Math.max(id === starter ? 0 : 1, mounts.filter((m) => m === id).length)
              : 1)
        : 0),
    0,
  );
  return { used, total, free: total - used };
}
export const machineLimit = 5;
export const survivalLine = ['smelter', 'press', 'assembly'] as const;
export function lineMachine(id: Upgrade): id is (typeof survivalLine)[number] {
  return survivalLine.some((x) => x === id);
}
export const lineInfo = {
  smelter: '1 · All four ores → bars',
  press: '2 · Bars → plates',
  assembly: '3 · Plates → finished parts',
};
// Survival uses a single wallet. A standard opening pod earns 72 credits.
// Compare utility upgrades with a load of ore, not a discount on Friendly prices.
const lineCost = { smelter: 135, press: 330, assembly: 650 };
const refits: Partial<Record<Upgrade, number>> = {
  solar: 60,
  engine: 105,
  cells: 110,
  pod: 80,
  room: 65,
};
export function price(
  level: Level,
  id: Upgrade,
  copy = false,
  survival = false,
  mounts: readonly (string | null)[] = [],
): number {
  if (survival && lineMachine(id)) return Math.round(lineCost[id] * 1.75 ** level[id]);
  if (survival && id === starter) {
    if (copy) {
      const extra = towerCount(mounts) - 1;
      return 240 + 120 * extra + 60 * extra ** 2;
    }
    const n = Math.max(0, level.drone - 1);
    // All towers gain a lane at Mk 4 and Mk 9.
    return 95 + 65 * n + 12 * n * n + (n >= 2 ? 75 : 0) + (n >= 7 ? 250 : 0);
  }
  const base = refits[id];
  if (survival && base) {
    const n = level[id];
    return Math.round(base * (1 + 0.7 * n + 0.2 * n * n));
  }
  // Legacy facilities use their original purchase price for migration refunds.
  if (survival && !isMiner(id)) return Math.max(1, Math.round(price(level, id, copy) * 0.15));
  if (isMiner(id)) {
    const tier = level[id];
    const upgrade = Math.round(
      (id === starter ? 58 : equipment[id].cost) * tier * (1 + Math.max(0, tier - 4) ** 2 / 160),
    );
    // A fresh hardpoint buys another independent weapon at the shared level.
    if (!tier || copy) return 5000 + 20 * equipment[id].cost + (tier > 1 ? 3 * upgrade : 0);
    return upgrade;
  }
  if (copy && repeatable(id)) return equipment[id].cost * Math.max(1, level[id]);
  const n = level[id];
  const ramp =
    id === 'pod'
      ? 2200
      : room(id) ||
          ['engine', 'cells', 'reactor', 'solar', 'quarters', 'pip', 'bridge'].includes(id)
        ? 32
        : 160;
  const extra = equipment[id].limit > 10 ? Math.max(0, n - 4) ** 2 / ramp : 0;
  return Math.round(equipment[id].cost * (n + 1) * (1 + extra));
}
export function needsSlot(level: Level, id: Upgrade) {
  return id === 'room' || ((room(id) || isMiner(id)) && !level[id]);
}
export const retiredSurvivalUpgrades = [
  ...facilities,
  'pip',
  'quarters',
  'bridge',
  'reactor',
] as const;
export function survivalEquipment(id: Upgrade) {
  return (
    (!isMiner(id) || id === starter) &&
    id !== 'cannon' &&
    id !== 'magnet' &&
    !retiredSurvivalUpgrades.some((k) => k === id) &&
    (!machine(id) || lineMachine(id))
  );
}
export function available(
  level: Level,
  slots: readonly (Room | null)[],
  id: Upgrade,
  credits: number,
  copy = false,
  mounts: readonly (string | null)[] = [],
  survival = false,
) {
  const data = equipment[id];
  if (survival && id === starter && copy && towerCount(mounts) >= towerLimit)
    return 'All five towers installed or queued';
  if (survival && !survivalEquipment(id)) return 'Unavailable in Survival';
  if (survival && machine(id)) {
    if (copy && slots.filter((slot) => slot === id).length >= machineLimit)
      return 'Five installed or queued';
    if (id === 'press' && !level.smelter) return 'Needs smelter';
    if (id === 'assembly' && !level.press) return 'Needs component press';
  } else if (!copy && level[id] >= data.limit) return 'Complete';
  if (!survival && id === 'press' && level.smelter < 2) return 'Needs smelter II';
  if (!survival && id === 'assembly' && (!level.press || level.smelter < 3))
    return 'Needs press and smelter III';
  if (id === 'winder' && !level.assembly) return 'Needs assembler';
  if (id === 'chamber' && !level.winder) return 'Needs flux winder';
  if (id === 'forge' && !level.chamber) return 'Needs ion chamber';
  if ((!level[id] || copy) && data.watts > power(level, slots, mounts).free)
    return 'Needs ' + data.watts + ' kW free';
  if (!survival && room(id) && (!level[id] || copy) && !slots.includes(null))
    return level.room >= equipment.room.limit ? 'All bays occupied' : 'Build a hull extension';
  const cost = price(level, id, copy, survival, mounts);
  if (credits < cost) return 'Need ' + (cost - credits) + ' more credits';
  return '';
}
