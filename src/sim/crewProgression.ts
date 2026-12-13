export const crewSkills = [
  'mechanics',
  'engineering',
  'crafting',
  'robotics',
  'farming',
  'piloting',
  'alienResearch',
  'mining',
  'exploration',
  'logistics',
  'research',
] as const;
export type CrewSkill = (typeof crewSkills)[number];
export const engineeringBranches = ['shipwright', 'installer'] as const;
export type EngineeringBranch = (typeof engineeringBranches)[number];
export const engineeringBranchLevel = 3;
export function isEngineeringBranch(value: unknown): value is EngineeringBranch {
  return engineeringBranches.some((branch) => branch === value);
}
type CrewExperience = Record<CrewSkill, number>;
export type SavedCrewExperience = Partial<CrewExperience> &
  Record<'mechanics' | 'engineering' | 'crafting' | 'robotics', number>;
const experienceTolerance = 1e-8;
export function restoreCrewExperience(saved?: SavedCrewExperience): CrewExperience {
  const initial = Object.fromEntries(crewSkills.map((skill) => [skill, 0])) as CrewExperience;
  if (saved === undefined) return initial;
  if (
    !saved ||
    typeof saved !== 'object' ||
    ['mechanics', 'engineering', 'crafting', 'robotics'].some(
      (skill) => !Object.hasOwn(saved, skill),
    ) ||
    Object.keys(saved).some((key) => !crewSkills.some((skill) => skill === key)) ||
    crewSkills.some((skill) => !Number.isFinite(saved[skill] ?? 0) || (saved[skill] ?? 0) < 0) ||
    crewSkills.reduce((sum, skill) => sum + (saved[skill] ?? 0), 0) > Number.MAX_SAFE_INTEGER
  )
    throw new Error('Invalid crew experience');
  return Object.fromEntries(
    crewSkills.map((skill) => [skill, saved[skill] ?? 0]),
  ) as CrewExperience;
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
