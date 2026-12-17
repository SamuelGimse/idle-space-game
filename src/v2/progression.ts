import type {
  Game,
} from './game.ts';

export const studies = {
  extraction: {
    name: 'Extraction',
    effect: '+5% mining speed',
    titles: ['Ore mapping', 'Crystal analysis', 'Seam tracking', 'Core resonance'],
  },
  automation: {
    name: 'Automation',
    effect: '+10% production speed',
    titles: ['Heat recovery', 'Adaptive dies', 'Precision tooling', 'Closed cycle'],
  },
  transport: {
    name: 'Logistics',
    effect: '+10% bot speed',
    titles: ['Route planning', 'Shared inventory', 'Load balancing', 'Fleet coordination'],
  },
  navigation: {
    name: 'Exploration',
    effect: '+5 m mission range',
    titles: ['Spectral filters', 'Deep telemetry', 'Relay network', 'Parallax survey'],
  },
  commerce: {
    name: 'Trade',
    effect: '+8% refined goods value',
    titles: ['Quality control', 'Alloy grading', 'Certified circuits', 'Core certification'],
  },
} as const;
export type Study = keyof typeof studies;
export const fields = Object.keys(studies) as Study[];
import {
  copies,
  crewBonus,
  labBoost,
} from './equipment.ts';
const studyScale = 4,
  gradeScale = 3;
export const thresholds = (
  [
    25,
    75,
    175,
    350,
    650,
    1100,
    1800,
    2900,
    4600,
    7200,
    11000,
    16500,
    24500,
    36000,
    52500,
    76000,
  ] as const
).map((n) => n * studyScale);
export function projectName(id: Study, index: number) {
  return studies[id].titles[index] ?? studies[id].name + ' · ' + (index + 1);
}
export const gradeThresholds = (
  [
    50,
    100,
    150,
    250,
    400,
    650,
    1000,
    1500,
    2250,
    3400,
    5100,
    7600,
    11400,
    17100,
    25700,
    38500,
    57800,
    86700,
    130000,
  ] as const
).map((n) => n * gradeScale);
export function metallurgy(points: number) {
  return gradeThresholds.filter((n) => n <= points).length;
}
export const maxPoints = thresholds[thresholds.length - 1] ?? 350 * studyScale;
export function newCareer() {
  return {
    trainingCredit: { mining: 0, carrying: 0, flight: 0, trading: 0, survey: 0 },
    xp: 0,
    deliveries: 0,
    focus: 'extraction' as Study,
    points: { extraction: 0, automation: 0, transport: 0, navigation: 0, commerce: 0 },
    completed: 0,
    installs: 0,
    probes: 0,
    surveys: 0,
    recovered: 0,
    earned: 0,
    cores: 0,
    runs: 0,
    freightCores: 0,
    labClock: 0,
  };
}
export type Career = ReturnType<typeof newCareer>;
export function stage(points: number) {
  return thresholds.filter((n) => points >= n).length;
}
export function rank(xp: number) {
  const n = Math.floor((Math.sqrt(9 + xp / 5) - 3) / 2);
  const base = 20 * n * (n + 3);
  return { level: 1 + n, within: xp - base, needed: 40 * (n + 2) };
}
export const skills = {
  mining: { name: 'Mining', unit: 'ore mined', step: 400, basic: 8, effect: '+5% mining rate' },
  carrying: { name: 'Hauling', unit: 'deliveries', step: 200, basic: 5, effect: '+10% bot speed' },
  flight: { name: 'Piloting', unit: 'new sectors', step: 48, basic: 6, effect: '+5% acceleration' },
  trading: { name: 'Trading', unit: 'sales', step: 20, basic: 5, effect: '−5% pod travel time' },
  survey: { name: 'Surveying', unit: 'missions', step: 6, basic: 6, effect: '+5% mission speed' },
} as const;
export type Skill = keyof typeof skills;
export const skillCap = 30;
const trainingScale = { mining: 4, carrying: 4, flight: 4, trading: 2, survey: 2 };
export function skillTarget(id: Skill, tier: number) {
  const { basic, step } = skills[id];
  const extra = Math.max(0, tier - basic);
  // Round in the original units so a veteran exactly on a tier keeps that tier.
  const factor = trainingScale[id];
  return (
    factor * Math.round((step / factor) * (tier + (extra * (extra + 1) * (2 * extra + 1)) / 24))
  );
}
export function trained(id: Skill, amount: number, career?: Career) {
  amount += career?.trainingCredit[id] ?? 0;
  let lo = 0,
    hi = skillCap;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (amount >= skillTarget(id, mid)) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}
export function skillEffect(id: Skill, tier: number) {
  return id === 'trading' && tier > skills.trading.basic ? '+2% sale value' : skills[id].effect;
}
function skillCounts(g: Game) {
  return {
    mining: g.mined,
    carrying: g.career.deliveries,
    flight: g.visited.length - 1,
    trading: g.sales,
    survey: expeditions(g.career),
  };
}
// One-time credit keeps level and fractional progress, without changing production
// totals, mission objectives, sale counts or the price of cargo in flight.
export function migrateProgress(g: Game) {
  const c = g.career;
  const count = skillCounts(g);
  c.trainingCredit = newCareer().trainingCredit;
  for (const id of Object.keys(skills) as Skill[])
    c.trainingCredit[id] = count[id] * (trainingScale[id] - 1);
  for (const field of fields) c.points[field] *= studyScale;
  g.research *= gradeScale;
}
export function skillList(g: Game) {
  const count = skillCounts(g);
  return (Object.keys(skills) as Skill[]).map((id) => {
    const data = skills[id],
      value = count[id],
      tier = trained(id, value, g.career);
    const start = skillTarget(id, tier);
    const step = skillTarget(id, tier + 1) - start;
    return {
      id,
      ...data,
      value,
      tier,
      step,
      cap: skillCap,
      effect: skillEffect(id, Math.min(skillCap, tier + 1)),
      progress: tier === skillCap ? step : value + g.career.trainingCredit[id] - start,
    };
  });
}
export function expeditions(c: Career) {
  return c.probes + c.recovered + c.surveys;
}
export function research(g: Game, points: number) {
  if (g.survival) return;
  const c = g.career;
  for (let i = 0; i < fields.length && points > 0; i++) {
    if (c.points[c.focus] >= maxPoints) {
      const next = fields.find((id) => c.points[id] < maxPoints);
      if (!next) return;
      c.focus = next;
    }
    const room = maxPoints - c.points[c.focus],
      applied = Math.min(points, room);
    c.points[c.focus] += applied;
    points -= applied;
  }
  if (c.points[c.focus] >= maxPoints)
    c.focus = fields.find((id) => c.points[id] < maxPoints) ?? c.focus;
}
import {
  bonus,
} from './bots.ts';
export function gain(g: Game, xp: number, rp: number) {
  if (g.survival) return;
  const c = g.career,
    previous = rank(c.xp).level;
  c.xp +=
    Math.round(
      xp * (1 + crewBonus(g.level.quarters) / 100 + (g.garden.buff > 0 ? 0.25 : 0)) * 100,
    ) / 100;
  const levels = rank(c.xp).level - previous;
  research(
    g,
    rp *
      (1 + labBoost(g.level.lab) / 100 + bonus(g, 'researchBot') + 0.15 * g.legacy.perks.science) +
      levels * 5,
  );
}
type Goal = { name: string; hint: string; need: number; value: (g: Game) => number };
export const goals: Goal[] = [
  {
    name: 'First contact',
    hint: 'Collect ore with the Mining Cannon',
    need: 10,
    value: (g) => g.mined,
  },
  { name: 'A paying run', hint: 'Let a loaded sales pod return', need: 1, value: (g) => g.sales },
  { name: 'Beyond home', hint: 'Visit three sectors', need: 3, value: (g) => g.visited.length },
  {
    name: 'New capacity',
    hint: 'Build a solar array or upgrade the reactor',
    need: 1,
    value: (g) => g.level.solar + g.level.reactor,
  },
  {
    name: 'First light',
    hint: 'Build the smelter for 720 credits',
    need: 1,
    value: (g) => g.level.smelter,
  },
  {
    name: 'Ironworks',
    hint: 'Finish ten batches of refined goods',
    need: 10,
    value: (g) => g.processed,
  },
  { name: 'Field science', hint: 'Build a research lab', need: 1, value: (g) => g.level.lab },
  {
    name: 'Survey crew',
    hint: 'Send a sector probe from Radar and recover it',
    need: 1,
    value: (g) => g.career.probes,
  },
  {
    name: 'Pressure test',
    hint: 'Expand the hull to four bays',
    need: 2,
    value: (g) => g.level.room,
  },
  {
    name: 'Copper line',
    hint: 'Upgrade the smelter to II and install a press',
    need: 1,
    value: (g) => g.level.press,
  },
  {
    name: 'Machine shop',
    hint: 'Build a bot workshop for an extra helper',
    need: 1,
    value: (g) => g.level.workshop,
  },
  {
    name: 'Titanium line',
    hint: 'Upgrade the smelter to III and build an assembler',
    need: 1,
    value: (g) => g.level.assembly,
  },
  {
    name: 'Deep range',
    hint: 'Sell ten drive cores or their finished upgrades',
    need: 10,
    value: (g) => g.career.cores,
  },
  {
    name: 'Independent ship',
    hint: 'Install eight different room types',
    need: 8,
    value: (g) => new Set(g.slots.filter(Boolean)).size,
  },
  {
    name: 'Odyssey',
    hint: 'Reach tier 4 in a research field',
    need: thresholds[3] ?? 350 * studyScale,
    value: (g) => Math.max(...Object.values(g.career.points)),
  },
];
// Survival has no probes, facility rooms or freight contracts. Keep the
// early milestone order so existing runs can continue at the same index.
const survivalGoals: Goal[] = [
  { name: 'First contact', hint: 'Mine ten ore units with bots', need: 10, value: (g) => g.mined },
  { name: 'A paying run', hint: 'Let a loaded sales pod return', need: 1, value: (g) => g.sales },
  { name: 'Beyond home', hint: 'Visit three sectors', need: 3, value: (g) => g.visited.length },
  { name: 'New capacity', hint: 'Build a solar array', need: 1, value: (g) => g.level.solar },
  { name: 'First light', hint: 'Install a smelter', need: 1, value: (g) => g.level.smelter },
  { name: 'Ironworks', hint: 'Refine ten units of cargo', need: 10, value: (g) => g.processed },
  {
    name: 'Titanium access',
    hint: 'Upgrade bot towers to Mk 2',
    need: 2,
    value: (g) => g.level.drone,
  },
  {
    name: 'Crossfire',
    hint: 'Install two additional combat weapons',
    need: 2,
    value: (g) => Object.values(g.survival?.weapons ?? {}).filter(Boolean).length - 1,
  },
  { name: 'Side by side', hint: 'Build four side sections', need: 4, value: (g) => g.bays.length },
  { name: 'Plate mill', hint: 'Build a component press', need: 1, value: (g) => g.level.press },
  {
    name: 'Parallel mining',
    hint: 'Install a second mining or drill tower',
    need: 1,
    value: (g) => g.mounts.filter(Boolean).length,
  },
  { name: 'Final assembly', hint: 'Build an assembler', need: 1, value: (g) => g.level.assembly },
  {
    name: 'Double shift',
    hint: 'Upgrade bot towers to Mk 4',
    need: 4,
    value: (g) => g.level.drone,
  },
  {
    name: 'Full crew',
    hint: 'Reach five bot towers including the starter',
    need: 4,
    value: (g) => g.mounts.filter(Boolean).length,
  },
  {
    name: 'Maximum deployment',
    hint: 'Upgrade bot towers to Mk 9',
    need: 9,
    value: (g) => g.level.drone,
  },
];
export const goalsFor = (g: Game) => (g.survival ? survivalGoals : goals);
export function freight(runs: number) {
  const extra = Math.max(0, runs - 1);
  const need = 20 + extra * 5;
  return { need, credits: need * (30 + extra * 2), xp: need * 10 };
}
export function objective(g: Game) {
  const index = g.career.completed;
  const goal = goalsFor(g)[index];
  if (goal)
    return { ...goal, current: Math.min(goal.need, goal.value(g)), reward: 20 + index * 10 };
  if (g.survival)
    return {
      name: 'All missions complete',
      hint: 'Survive the swarm',
      need: survivalGoals.length,
      current: survivalGoals.length,
      reward: 0,
    };
  const contract = freight(g.career.runs);
  return {
    name: 'Freight ' + (g.career.runs + 1),
    hint:
      'Sell ' +
      contract.need +
      ' cores or derivatives for ' +
      contract.credits.toLocaleString() +
      ' credits',
    need: contract.need,
    current: Math.max(0, g.career.cores - 10 - g.career.freightCores),
    reward: contract.xp,
  };
}
export function advanceCareer(g: Game, dt: number) {
  const c = g.career;
  if (g.level.lab) {
    c.labClock += dt * g.level.lab * copies(g.slots, 'lab');
    if (c.labClock >= 12) {
      const earned = Math.floor(c.labClock / 12);
      c.labClock %= 12;
      research(g, earned);
    }
  }
  const list = goalsFor(g);
  const goal = list[c.completed];
  if (goal && goal.value(g) >= goal.need) {
    gain(g, 20 + c.completed * 10, 3);
    c.completed++;
    if (g.survival)
      return c.completed === list.length
        ? 'All Survival missions complete'
        : goal.name + ' complete';
    return c.completed === list.length
      ? 'Odyssey complete · Deep-range contracts available'
      : goal.name + ' complete · +' + (10 + c.completed * 10) + ' XP';
  }
  if (!goal && !g.survival) {
    const contract = freight(c.runs);
    if (c.cores >= 10 + c.freightCores + contract.need) {
      c.runs++;
      c.freightCores += contract.need;
      g.credits += contract.credits;
      gain(g, contract.xp, 10);
      return 'Freight contract · +' + contract.credits.toLocaleString() + ' credits';
    }
  }
  return '';
}
