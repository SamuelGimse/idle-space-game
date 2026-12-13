export const crewSkills = [
  'mechanics',
  'engineering',
  'crafting',
  'robotics',
  'piloting',
  'mining',
  'exploration',
  'logistics',
  'research',
] as const;
export type CrewSkill = (typeof crewSkills)[number];
type CrewExperience = Partial<Record<CrewSkill, number>> &
  Record<'mechanics' | 'engineering' | 'crafting' | 'robotics', number>;
type CompleteExperience = Record<CrewSkill, number>;

const experienceTolerance = 1e-8;

export function restoreCrewExperience(saved?: CrewExperience): CompleteExperience {
  if (saved === undefined)
    return Object.fromEntries(crewSkills.map((skill) => [skill, 0])) as CompleteExperience;
  if (
    !saved ||
    typeof saved !== 'object' ||
    ['mechanics', 'engineering', 'crafting', 'robotics'].some(
      (skill) => !Object.hasOwn(saved, skill),
    ) ||
    Object.keys(saved).some((key) => !crewSkills.includes(key as CrewSkill)) ||
    crewSkills.some((skill) => !Number.isFinite(saved[skill] ?? 0) || (saved[skill] ?? 0) < 0) ||
    crewSkills.reduce((total, skill) => total + (saved[skill] ?? 0), 0) > Number.MAX_SAFE_INTEGER
  )
    throw new Error('Invalid crew experience');
  return Object.fromEntries(
    crewSkills.map((skill) => [skill, saved[skill] ?? 0]),
  ) as CompleteExperience;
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
