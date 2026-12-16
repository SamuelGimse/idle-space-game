import {
  isMiner,
  miners,
} from './miners.ts';
export const equipment = {
  smelter: {
    name: 'Smelter',
    cost: 720,
    watts: 3,
    limit: 3,
    info: [
      'Refine iron ore into bars',
      'Iron & copper · 2 per batch · +40% speed',
      'All metals · 3 per batch · +80% speed',
    ],
  },
  press: {
    name: 'Component press',
    cost: 2100,
    watts: 4,
    limit: 3,
    info: ['Iron bar + copper bar → circuit', '40% faster press', '80% faster press'],
  },
  assembly: {
    name: 'Assembler',
    cost: 3200,
    watts: 5,
    limit: 3,
    info: ['Circuit + titanium bar → drive core', '40% faster assembly', '80% faster assembly'],
  },
  lab: {
    name: 'Research lab',
    cost: 260,
    watts: 2,
    limit: 3,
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
    limit: 3,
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
    limit: 3,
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
    limit: 3,
    info: ['Scan and launch 12 m farther per level'],
  },
  hangar: {
    name: 'Probe hangar',
    cost: 350,
    watts: 2,
    limit: 3,
    info: ['+4 copper and +2 titanium per probe per level'],
  },
  freight: {
    name: 'Freight terminal',
    cost: 390,
    watts: 1,
    limit: 3,
    info: ['+2 pod slots and +5% sale value per level'],
  },
  drill: {
    name: 'Mining Cannon',
    cost: 58,
    watts: 0,
    limit: 30,
    info: ['Faster shots, more reach and extra ore every five levels'],
  },
  pip: {
    name: 'Bot actuators',
    cost: 110,
    watts: 0,
    limit: 4,
    info: ['+15% carrying speed for every bot per level'],
  },
  quarters: {
    name: 'Crew quarters',
    cost: 160,
    watts: 0,
    limit: 3,
    info: ['+15% expedition XP per level'],
  },
  bridge: {
    name: 'Flight computer',
    cost: 135,
    watts: 0,
    limit: 3,
    info: ['10% faster probe, salvage and scan cycles per level'],
  },
  solar: {
    name: 'Solar array',
    cost: 35,
    watts: -4,
    limit: 6,
    info: ['Mount an extra panel · +4 kW'],
  },
  cells: {
    name: 'Solar efficiency',
    cost: 85,
    watts: 0,
    limit: 3,
    info: ['+1 kW from every panel'],
  },
  reactor: { name: 'Reactor', cost: 54, watts: -6, limit: 5, info: ['+6 kW capacity'] },
  engine: {
    name: 'Engine',
    cost: 46,
    watts: 0,
    limit: 5,
    info: ['Install a second engine · +3 m/s', 'Faster travel and acceleration'],
  },
  cannon: {
    name: 'Mining cycle',
    cost: 38,
    watts: 0,
    limit: 20,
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
export type Machine = 'smelter' | 'press' | 'assembly';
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
  return id === 'smelter' || id === 'press' || id === 'assembly';
}
export type Level = Record<Upgrade, number>;
import type {
  Bay,
} from './layout.ts';
export type Order = { site?: Bay; id: Upgrade; bay: number; left: number; refitLevel?: number };
export const repeatable = (id: Upgrade) => id === 'smelter' || id === 'workshop';
export function power(level: Level, slots: readonly (Room | null)[] = []) {
  const total = (1 + level.solar) * (4 + level.cells) + level.reactor * 6;
  const used = upgrades.reduce(
    (sum, id) =>
      sum +
      (level[id] > 0
        ? Math.max(0, equipment[id].watts) *
          (repeatable(id) ? Math.max(1, slots.filter((s) => s === id).length) : 1)
        : 0),
    0,
  );
  return { used, total, free: total - used };
}
export function price(level: Level, id: Upgrade, copy = false) {
  if (copy && repeatable(id)) return equipment[id].cost * Math.max(1, level[id]);
  const n = level[id];
  const ramp = id === 'pod' ? 2200 : 160;
  const extra = equipment[id].limit > 10 ? Math.max(0, n - 4) ** 2 / ramp : 0;
  return Math.round(equipment[id].cost * (n + 1) * (1 + extra));
}
export function needsSlot(level: Level, id: Upgrade) {
  return id === 'room' || ((room(id) || isMiner(id)) && !level[id]);
}
export function available(
  level: Level,
  slots: readonly (Room | null)[],
  id: Upgrade,
  credits: number,
  copy = false,
) {
  const data = equipment[id];
  if (!copy && level[id] >= data.limit) return 'Complete';
  if (id === 'press' && level.smelter < 2) return 'Needs smelter II';
  if (id === 'assembly' && (!level.press || level.smelter < 3))
    return 'Needs press and smelter III';
  if ((!level[id] || copy) && data.watts > power(level, slots).free)
    return 'Needs ' + data.watts + ' kW free';
  if (room(id) && (!level[id] || copy) && !slots.includes(null))
    return level.room >= equipment.room.limit ? 'All bays occupied' : 'Build a hull extension';
  if (credits < price(level, id, copy))
    return 'Need ' + (price(level, id, copy) - credits) + ' more credits';
  return '';
}
