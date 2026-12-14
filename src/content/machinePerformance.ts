import {
  computerCapacity,
} from '../sim/equipment.ts';
import {
  change,
  type UpgradeEffect,
} from './upgradeBenefits.ts';

export const machineTracks: Readonly<Record<string, readonly string[]>> = {
  solarPanel: ['Solar Panel', 'Solar Array', 'Prism Array'],
  battery: ['Battery Bank'],
  engine: ['Electric Engine', 'Boost Engine'],
  driveReactor: ['Drive Reactor'],
  radar: ['Ship Scanner', 'Survey Radar', 'Deep Radar'],
  shipComputer: ['Ship Computer'],
};
export const installedMachineLevels: Readonly<Record<string, number>> = {
  'Solar Array': 3,
  'Prism Array': 5,
  'Boost Engine': 3,
  'Survey Radar': 2,
  'Deep Radar': 4,
  'Furnace II': 2,
  'Furnace III': 3,
};
export const upgradedKinds: Readonly<Record<string, string>> = {
  'Furnace II': 'Furnace',
  'Furnace III': 'Furnace II',
  'Survey Radar': 'Ship Scanner',
  'Deep Radar': 'Survey Radar',
  'Deep Rig': 'Mining Rig',
};

export const machineCannonProfiles: Readonly<
  Record<
    string,
    {
      range: number;
      damage: number;
      cooldownSeconds: number;
      watts: number;
      spreadDegrees: number;
    }
  >
> = {
  'Salvage Cutter': { range: 180, damage: 1, cooldownSeconds: 1, watts: 30, spreadDegrees: 0 },
  'Scrap Mining Cannon': {
    range: 250,
    damage: 1,
    cooldownSeconds: 3,
    watts: 30,
    spreadDegrees: 16,
  },
  'Light Mining Turret': {
    range: 220,
    damage: 0.6,
    cooldownSeconds: 1.5,
    watts: 30,
    spreadDegrees: 12,
  },
  'Heavy Mining Cannon': {
    range: 360,
    damage: 4,
    cooldownSeconds: 6,
    watts: 90,
    spreadDegrees: 20,
  },
  'Precision Mining Laser': {
    range: 400,
    damage: 1,
    cooldownSeconds: 2,
    watts: 60,
    spreadDegrees: 0,
  },
  'Pulse Mining Laser': { range: 450, damage: 3, cooldownSeconds: 4, watts: 120, spreadDegrees: 1 },
};
export function machineCannon(kind: string, level: number) {
  const profile = machineCannonProfiles[kind];
  return profile
    ? {
      ...profile,
      range: profile.range + (level - 1) * 30,
      damage: profile.damage * (1 + (level - 1) * 0.2),
    }
    : null;
}
export function machineGeneration(kind: string, level: number): number {
  const watts: Readonly<Record<string, number>> = {
    'Solar Panel': 90,
    'Solar Array': 180,
    'Prism Array': 600,
    'Fission Plant': 600,
    'Fusion Plant': 1500,
  };
  return (watts[kind] ?? 0) * (1 + (level - 1) * 0.5);
}
export function machineRadarRange(level: number): number {
  return [1800, 2700, 3600, 5040, 6480][level - 1] ?? 1800;
}
export function machineEngineSpeed(level: number, boost = false): number {
  return (boost ? [1, 1.2, 2.1, 2.5, 3] : [1, 1.2, 1.4, 1.65, 1.9])[level - 1] ?? 1;
}
export function machineReactorCapacity(level: number): number {
  return [1800, 2700, 3600, 5400, 7200][level - 1] ?? 1800;
}
export function machineReactorRate(level: number): number {
  return [45, 60, 75, 105, 135][level - 1] ?? 45;
}
export function machineCollector(kind: string, level: number) {
  return {
    range: (kind === 'Precision Collector' ? 480 : 320) + level * 30,
    speed: kind === 'Precision Collector' ? 100 : 60,
    watts: kind === 'Precision Collector' ? 45 : 30,
  };
}
export function machineBenefits(
  kind: string,
  level: number,
  nextLevel: number,
  native = false,
): readonly UpgradeEffect[] {
  const effect = (label: string, read: (rank: number) => number, unit = '') =>
    change(label, read(level), read(nextLevel), unit);
  if (machineCannonProfiles[kind])
    return [
      effect('Range', (rank) => machineCannon(kind, rank)?.range ?? 0, ' px'),
      effect('Damage', (rank) => machineCannon(kind, rank)?.damage ?? 0),
    ];
  if (['Magnetic Collector', 'Precision Collector'].includes(kind))
    return [effect('Range', (rank) => machineCollector(kind, rank).range, ' px')];
  if (machineGeneration(kind, level))
    return [effect('Rated output', (rank) => machineGeneration(kind, rank), ' W')];
  if (['Ship Scanner', 'Survey Radar', 'Deep Radar'].includes(kind))
    return [effect('Scan radius', machineRadarRange, ' px')];
  if (kind === 'Battery Bank')
    return [
      effect(
        native ? 'Additional storage' : 'Storage',
        (rank) => 3600 * (native ? rank - 1 : rank),
        ' J',
      ),
      effect('Charge / discharge', (rank) => 60 * rank, ' W'),
    ];
  if (kind === 'Drive Reactor')
    return [
      effect('Drive energy', machineReactorCapacity, ' J'),
      effect('Recharge', machineReactorRate, ' W'),
    ];
  if (['Electric Engine', 'Boost Engine'].includes(kind))
    return [
      effect('Electric speed limit', (rank) => machineEngineSpeed(rank), '×'),
      ...(kind === 'Boost Engine'
        ? [effect('Boost speed limit', (rank) => machineEngineSpeed(rank, true), '×')]
        : []),
    ];
  if (kind === 'Ship Computer') return [effect('Queued work slots', computerCapacity)];
  return [{ label: 'Output', after: 'No production change at this level' }];
}
