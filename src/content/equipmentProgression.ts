import type {
  MaterialId,
} from '../sim/inventory.ts';

export const equipmentMaxLevel = 100;
export const evolutionInterval = 10;
export const stationEquipmentIds = ['smelter', 'greenhouse', 'workshop', 'probe'] as const;
export type StationEquipmentId = (typeof stationEquipmentIds)[number];

export function validEquipmentLevel(level: number): boolean {
  return Number.isSafeInteger(level) && level >= 1 && level <= equipmentMaxLevel;
}

export function equipmentTier(level: number): number {
  return Math.floor(level / evolutionInterval);
}

export function equipmentBatch(level: number): number {
  return 1 + equipmentTier(level);
}

export function equipmentSpeed(level: number): number {
  return 1 + (level - 1) * 0.045 + equipmentTier(level) * 0.12;
}

export function exteriorEquipmentScale(level: number): number {
  return 0.58 + equipmentTier(level) * 0.042;
}

export function equipmentUpgradeCost(targetLevel: number): {
  readonly material: MaterialId;
  readonly quantity: number;
  readonly seconds: number;
} {
  const material = targetLevel >= 31 ? 'titaniumBar' : targetLevel >= 16 ? 'copperBar' : 'ironBar';
  return {
    material,
    quantity: Math.ceil(1 + (targetLevel - 2) * 0.18 + equipmentTier(targetLevel) * 0.6),
    seconds: 7 + targetLevel * 2 + equipmentTier(targetLevel) * 8,
  };
}
