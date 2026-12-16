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
  crewBonus,
  labBoost,
} from './equipment.ts';
export const thresholds = [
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
] as const;
export function projectName(id: Study, index: number) {
  return studies[id].titles[index] ?? studies[id].name + ' · ' + (index + 1);
}
export const gradeThresholds = [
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
] as const;
export function metallurgy(points: number) {
  return gradeThresholds.filter((n) => n <= points).length;
}
export const maxPoints = thresholds[thresholds.length - 1] ?? 350;
export function newCareer() {
  return {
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
  mining: { name: 'Mining', unit: 'ore mined', step: 100, basic: 8, effect: '+5% mining rate' },
  carrying: { name: 'Hauling', unit: 'deliveries', step: 50, basic: 5, effect: '+10% bot speed' },
  flight: { name: 'Piloting', unit: 'new sectors', step: 12, basic: 6, effect: '+5% acceleration' },
  trading: { name: 'Trading', unit: 'sales', step: 10, basic: 5, effect: '−5% pod travel time' },
  survey: { name: 'Surveying', unit: 'missions', step: 3, basic: 6, effect: '+5% mission speed' },
} as const;
export type Skill = keyof typeof skills;
export const skillCap = 30;
export function skillTarget(id: Skill, tier: number) {
  const { basic, step } = skills[id];
  const extra = Math.max(0, tier - basic);
  return Math.round(step * (tier + (extra * (extra + 1) * (2 * extra + 1)) / 24));
}
export function trained(id: Skill, amount: number) {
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
export function skillList(g: Game) {
  const count = {
    mining: g.mined,
    carrying: g.career.deliveries,
    flight: g.visited.length - 1,
    trading: g.sales,
    survey: expeditions(g.career),
  };
  return (Object.keys(skills) as Skill[]).map((id) => {
    const data = skills[id],
      value = count[id],
      tier = trained(id, value);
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
      progress: tier === skillCap ? step : value - start,
    };
  });
}
export function expeditions(c: Career) {
  return c.probes + c.recovered + c.surveys;
}
export function research(g: Game, points: number) {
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
  const c = g.career,
    previous = rank(c.xp).level;
  c.xp +=
    Math.round(
      xp * (1 + crewBonus(g.level.quarters) / 100 + (g.garden.buff > 0 ? 0.25 : 0)) * 100,
    ) / 100;
  const levels = rank(c.xp).level - previous;
  research(g, rp * (1 + labBoost(g.level.lab) / 100 + bonus(g, 'researchBot')) + levels * 5);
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
    hint: 'Sell ten drive cores and recover the pods',
    need: 10,
    value: (g) => g.career.cores,
  },
  {
    name: 'Independent ship',
    hint: 'Install all eight room types',
    need: 8,
    value: (g) => g.slots.filter(Boolean).length,
  },
  {
    name: 'Odyssey',
    hint: 'Reach tier 4 in a research field',
    need: thresholds[3],
    value: (g) => Math.max(...Object.values(g.career.points)),
  },
];
export function objective(g: Game) {
  const index = g.career.completed;
  const goal = goals[index];
  if (goal)
    return { ...goal, current: Math.min(goal.need, goal.value(g)), reward: 20 + index * 10 };
  return {
    name: 'Deep-range freight',
    hint: 'Sell another 20 drive cores for 600 credits',
    need: 20,
    current: Math.max(0, g.career.cores - 10 - g.career.runs * 20),
    reward: 200,
  };
}
export function advanceCareer(g: Game, dt: number) {
  const c = g.career;
  if (g.level.lab) {
    c.labClock += dt * g.level.lab;
    if (c.labClock >= 12) {
      c.labClock -= 12;
      research(g, 1);
    }
  }
  const goal = goals[c.completed];
  if (goal && goal.value(g) >= goal.need) {
    gain(g, 20 + c.completed * 10, 3);
    c.completed++;
    return c.completed === goals.length
      ? 'Odyssey complete · Deep-range contracts available'
      : goal.name + ' complete · +' + (10 + c.completed * 10) + ' XP';
  }
  if (!goal && c.cores >= 30 + c.runs * 20) {
    c.runs++;
    g.credits += 600;
    gain(g, 200, 10);
    return 'Freight contract · +600 credits';
  }
  return '';
}
