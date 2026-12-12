// Candidate values for #23. Do not activate in the live session before acceptance.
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

export function cannonLevel(level: number): CannonLevel {
  const entry = cannonLevels[level - 1];
  if (!Number.isInteger(level) || !entry) throw new Error('Invalid cannon level');
  return entry;
}
