import {
  equipmentMaxLevel,
  equipmentTier,
  equipmentUpgradeCost,
  validEquipmentLevel,
} from './equipmentProgression.ts';

// The original levels preserve combat tuning and in-progress upgrades from old saves.
export type CannonLevel = {
  readonly level: number;
  readonly range: number;
  readonly cooldownSeconds: number;
  readonly spreadDegrees: number;
  readonly damage: number;
  readonly watts: number;
  readonly upgradeBars: number;
  readonly upgradeSeconds: number;
};

export const cannonLevels: readonly CannonLevel[] = [
  {
    level: 1,
    range: 160,
    cooldownSeconds: 15,
    spreadDegrees: 65,
    damage: 1,
    watts: 30,
    upgradeBars: 0,
    upgradeSeconds: 0,
  },
  {
    level: 2,
    range: 210,
    cooldownSeconds: 13,
    spreadDegrees: 55,
    damage: 1,
    watts: 30,
    upgradeBars: 2,
    upgradeSeconds: 30,
  },
  {
    level: 3,
    range: 270,
    cooldownSeconds: 11,
    spreadDegrees: 45,
    damage: 1,
    watts: 30,
    upgradeBars: 4,
    upgradeSeconds: 60,
  },
  {
    level: 4,
    range: 340,
    cooldownSeconds: 9.5,
    spreadDegrees: 38,
    damage: 2,
    watts: 35,
    upgradeBars: 7,
    upgradeSeconds: 100,
  },
  {
    level: 5,
    range: 420,
    cooldownSeconds: 8,
    spreadDegrees: 30,
    damage: 2,
    watts: 35,
    upgradeBars: 11,
    upgradeSeconds: 150,
  },
  {
    level: 6,
    range: 510,
    cooldownSeconds: 6.5,
    spreadDegrees: 24,
    damage: 2,
    watts: 40,
    upgradeBars: 16,
    upgradeSeconds: 220,
  },
  {
    level: 7,
    range: 610,
    cooldownSeconds: 5.5,
    spreadDegrees: 18,
    damage: 3,
    watts: 40,
    upgradeBars: 22,
    upgradeSeconds: 310,
  },
  {
    level: 8,
    range: 720,
    cooldownSeconds: 4.5,
    spreadDegrees: 13,
    damage: 3,
    watts: 45,
    upgradeBars: 29,
    upgradeSeconds: 420,
  },
  {
    level: 9,
    range: 840,
    cooldownSeconds: 3.5,
    spreadDegrees: 9,
    damage: 4,
    watts: 45,
    upgradeBars: 37,
    upgradeSeconds: 560,
  },
  {
    level: 10,
    range: 970,
    cooldownSeconds: 3,
    spreadDegrees: 5,
    damage: 4,
    watts: 50,
    upgradeBars: 46,
    upgradeSeconds: 720,
  },
];

const compactSpread = [16, 15, 14, 13, 12, 11, 10, 8, 6, 5] as const;

export function cannonMaxLevel(expanded: boolean): number {
  return expanded ? equipmentMaxLevel : cannonLevels.length;
}

export function cannonLevel(level: number, expanded = false) {
  if (!validEquipmentLevel(level) || level > cannonMaxLevel(expanded))
    throw new Error('Invalid cannon level');
  const entry = cannonLevels[level - 1];
  const tier = equipmentTier(level);
  const salvo = expanded ? 1 + tier : 1;
  const compactCooldown = 2 + 1 / (1 + (level - 1) * 0.12);
  if (entry) {
    const range = expanded && level < 4 ? entry.range + (4 - level) * 30 : entry.range;
    const spreadDegrees = expanded
      ? (compactSpread[level - 1] ?? entry.spreadDegrees)
      : entry.spreadDegrees;
    return {
      ...entry,
      range,
      cooldownSeconds: expanded ? compactCooldown : entry.cooldownSeconds,
      spreadDegrees,
      salvo,
      upgradeMaterial: 'ironBar' as const,
    };
  }
  const cost = equipmentUpgradeCost(level);
  const beyondOriginal = level - cannonLevels.length;
  return {
    level,
    salvo,
    range: 970 + 12 * beyondOriginal + 20 * (tier - 1),
    cooldownSeconds: compactCooldown,
    spreadDegrees: 1 + 4 / (1 + beyondOriginal * 0.06),
    damage: 3 + tier,
    watts: 50 + 2 * (tier - 1),
    upgradeBars: cost.quantity + Math.ceil(beyondOriginal / 3),
    upgradeMaterial: cost.material,
    upgradeSeconds: 90 + level * 3 + 25 * tier,
  };
}
