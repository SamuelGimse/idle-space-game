export const crewSkills = ['mechanics', 'engineering', 'crafting', 'robotics'] as const;
export type CrewSkill = (typeof crewSkills)[number];

export const engineeringBranches = ['shipwright', 'installer'] as const;
export type EngineeringBranch = (typeof engineeringBranches)[number];
export const engineeringBranchLevel = 3;

export function isEngineeringBranch(value: unknown): value is EngineeringBranch {
  return engineeringBranches.some((branch) => branch === value);
}
type CrewExperience = Record<CrewSkill, number>;

const experienceTolerance = 1e-8;

export function restoreCrewExperience(saved?: CrewExperience): CrewExperience {
  if (saved === undefined) return { mechanics: 0, engineering: 0, crafting: 0, robotics: 0 };
  if (
    !saved ||
    typeof saved !== 'object' ||
    Object.keys(saved).length !== crewSkills.length ||
    crewSkills.some(
      (skill) => !Object.hasOwn(saved, skill) || !Number.isFinite(saved[skill]) || saved[skill] < 0,
    ) ||
    crewSkills.reduce((total, skill) => total + saved[skill], 0) > Number.MAX_SAFE_INTEGER
  )
    throw new Error('Invalid crew experience');
  return { ...saved };
}

export function experienceLevel(xp: number): number {
  return Math.floor((Math.sqrt(9 + (4 * (xp + experienceTolerance)) / 30) - 1) / 2);
}

export function rankProgress(xp: number) {
  const level = experienceLevel(xp);
  const required = 60 * (level + 1);
  const earned = Math.max(0, xp - 30 * (level - 1) * (level + 2));
  return { level, earned, required };
}

export function workSpeed(xp: number, maximumBonus: number): number {
  const level = experienceLevel(xp);
  return 1 + (maximumBonus * (level - 1)) / (level + 19);
}
