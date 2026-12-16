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
    info: ['Refine iron ore into bars', 'Unlock copper bars', 'Unlock titanium bars'],
  },
  press: {
    name: 'Component press',
    cost: 2100,
    watts: 4,
    limit: 1,
    info: ['Iron bar + copper bar → circuit'],
  },
  assembly: {
    name: 'Assembler',
    cost: 3200,
    watts: 5,
    limit: 1,
    info: ['Circuit + titanium bar → drive core'],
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
    limit: 5,
    info: ['Speed up all mining cannons'],
  },
  ...miners,
  magnet: {
    name: 'Magnet',
    cost: 35,
    watts: 0,
    limit: 4,
    info: ['Extend collection and mining range'],
  },
  room: {
    name: 'Hull extension',
    cost: 85,
    watts: 0,
    limit: 1,
    info: ['Build an extra machine bay'],
  },
  pod: {
    name: 'Sales pod',
    cost: 45,
    watts: 0,
    limit: 4,
    info: ['Bigger loads and shorter trips'],
  },
} as const;
export type Upgrade = keyof typeof equipment;
export type Machine = 'smelter' | 'press' | 'assembly';
export const upgrades = Object.keys(equipment) as Upgrade[];
export function machine(id: Upgrade): id is Machine {
  return id === 'smelter' || id === 'press' || id === 'assembly';
}
export type Level = Record<Upgrade, number>;
export type Order = { id: Upgrade; bay: number; left: number };
export function power(level: Level) {
  const total = (1 + level.solar) * (4 + level.cells) + level.reactor * 6;
  const used = upgrades.reduce(
    (sum, id) => sum + (level[id] > 0 ? Math.max(0, equipment[id].watts) : 0),
    0,
  );
  return { used, total, free: total - used };
}
export function price(level: Level, id: Upgrade) {
  return equipment[id].cost * (level[id] + 1);
}
export function needsSlot(level: Level, id: Upgrade) {
  return isMiner(id) || id === 'room' || (machine(id) && !level[id]);
}
export function available(
  level: Level,
  slots: readonly (Machine | null)[],
  id: Upgrade,
  credits: number,
) {
  const data = equipment[id];
  if (level[id] >= data.limit) return 'Complete';
  if (id === 'press' && level.smelter < 2) return 'Needs smelter II';
  if (id === 'assembly' && (!level.press || level.smelter < 3))
    return 'Needs press and smelter III';
  if (!level[id] && data.watts > power(level).free) return 'Needs ' + data.watts + ' kW free';
  if (machine(id) && !level[id] && !slots.includes(null)) return 'Build a hull extension';
  if (credits < price(level, id)) return 'Need ' + (price(level, id) - credits) + ' more credits';
  return '';
}
