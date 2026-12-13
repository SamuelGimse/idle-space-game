export const crewSkills = [
  'mechanics',
  'engineering',
  'crafting',
  'robotics',
  'farming',
  'piloting',
  'alienResearch',
] as const;
export type CrewSkill = (typeof crewSkills)[number];

export const engineeringBranches = ['shipwright', 'installer'] as const;
export type EngineeringBranch = (typeof engineeringBranches)[number];
export const engineeringBranchLevel = 3;

export function isEngineeringBranch(value: unknown): value is EngineeringBranch {
  return engineeringBranches.some((branch) => branch === value);
}
type CrewExperience = Record<CrewSkill, number>;
export type SavedCrewExperience = Omit<CrewExperience, 'farming' | 'piloting' | 'alienResearch'> &
  Partial<Pick<CrewExperience, 'farming' | 'piloting' | 'alienResearch'>>;

const experienceTolerance = 1e-8;

export function restoreCrewExperience(saved?: SavedCrewExperience): CrewExperience {
  const initial = {
    mechanics: 0,
    engineering: 0,
    crafting: 0,
    robotics: 0,
    farming: 0,
    piloting: 0,
    alienResearch: 0,
  };
  if (saved === undefined) return initial;
  if (
    !saved ||
    typeof saved !== 'object' ||
    Object.keys(saved).some((key) => !crewSkills.some((skill) => skill === key)) ||
    crewSkills.some((skill) => {
      const value = saved[skill];
      if (
        (skill === 'farming' || skill === 'piloting' || skill === 'alienResearch') &&
        value === undefined
      )
        return false;
      return !Number.isFinite(value) || (value ?? -1) < 0;
    }) ||
    crewSkills.reduce((total, skill) => total + (saved[skill] ?? 0), 0) > Number.MAX_SAFE_INTEGER
  )
    throw new Error('Invalid crew experience');
  return {
    ...initial,
    ...saved,
    farming: saved.farming ?? 0,
    piloting: saved.piloting ?? 0,
    alienResearch: saved.alienResearch ?? 0,
  };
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
