import {
  equipmentBatch,
  equipmentMaxLevel,
  equipmentSpeed,
  equipmentTier,
  type StationEquipmentId,
} from './equipmentProgression.ts';
import {
  smeltingRecipes,
} from './recipes.ts';

export type UpgradeEffect = {
  readonly label: string;
  readonly before?: string;
  readonly after: string;
};

export function change(label: string, before: number, after: number, unit = ''): UpgradeEffect {
  const format = (value: number) => `${Number(value.toFixed(unit === '×' ? 3 : 2))}${unit}`;
  return { label, before: format(before), after: format(after) };
}

export function equipmentBenefits(
  kind: StationEquipmentId,
  level: number,
  farmingSpeed = 1,
  advancedProbe = false,
): readonly UpgradeEffect[] {
  if (level >= equipmentMaxLevel) return [];
  const next = level + 1;
  if (kind === 'probe') {
    const range = (rank: number) =>
      (advancedProbe ? 960 : 600) + (rank - 1) * 12 + equipmentTier(rank) * 30;
    const effects = [change('Probe range', range(level), range(next), ' px')];
    if (equipmentTier(next) !== equipmentTier(level))
      effects.push(
        change(
          'Samples / trip',
          (advancedProbe ? 3 : 1) + equipmentTier(level),
          (advancedProbe ? 3 : 1) + equipmentTier(next),
        ),
      );
    return effects;
  }
  const effects =
    kind === 'greenhouse'
      ? [
        change(
          'Growth cycle',
          120 / (equipmentSpeed(level) + farmingSpeed - 1),
          120 / (equipmentSpeed(next) + farmingSpeed - 1),
          ' s',
        ),
      ]
      : [change('Equipment speed', equipmentSpeed(level), equipmentSpeed(next), '×')];
  if (equipmentBatch(next) !== equipmentBatch(level))
    effects.push(
      change(
        kind === 'greenhouse' ? 'Harvest capacity' : 'Batch capacity',
        equipmentBatch(level),
        equipmentBatch(next),
      ),
    );
  if (kind === 'smelter')
    for (const recipe of smeltingRecipes)
      if (recipe.level === next) effects.push({ label: 'Unlocks', after: recipe.label });
  return effects;
}

type CannonStats = {
  range: number;
  cooldownSeconds: number;
  spreadDegrees: number;
  damage: number;
  watts: number;
  salvo?: number;
};
export function cannonBenefits(
  current: CannonStats,
  next: CannonStats | null,
): readonly UpgradeEffect[] {
  if (!next) return [];
  return [
    change('Range', current.range, next.range, ' px'),
    change('Shot interval', current.cooldownSeconds, next.cooldownSeconds, ' s'),
    change('Spread', current.spreadDegrees, next.spreadDegrees, '°'),
    ...(current.damage === next.damage ? [] : [change('Damage', current.damage, next.damage)]),
    ...((current.salvo ?? 1) === (next.salvo ?? 1)
      ? []
      : [change('Shots / salvo', current.salvo ?? 1, next.salvo ?? 1)]),
    ...(current.watts === next.watts
      ? []
      : [change('Power draw', current.watts, next.watts, ' W')]),
  ];
}

type CollectorStats = {
  range: number;
  speed: number;
  watts: number;
  unloadBatch: number;
};
export function collectorBenefits(
  current: CollectorStats,
  next: CollectorStats | null,
): readonly UpgradeEffect[] {
  if (!next) return [];
  return [
    change('Range', current.range, next.range, ' px'),
    change('Pull speed', current.speed, next.speed, ' px/s'),
    ...(current.unloadBatch === next.unloadBatch
      ? []
      : [change('Unload / 2 s', current.unloadBatch, next.unloadBatch)]),
    ...(current.watts === next.watts
      ? []
      : [change('Power draw', current.watts, next.watts, ' W')]),
  ];
}
