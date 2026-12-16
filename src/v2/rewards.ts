import {
  botAt,
  specialties,
} from './bots.ts';
import {
  equipment,
} from './equipment.ts';
import type {
  Game,
} from './game.ts';
import {
  fields,
  goals,
  metallurgy,
  projectName,
  rank,
  skillEffect,
  skillList,
  stage,
  studies,
} from './progression.ts';

export type Reward = {
  category: string;
  title: string;
  detail: string;
  badge: string;
  tone: 'gold' | 'mint' | 'ice';
};
export function snapshot(g: Game) {
  return {
    level: rank(g.career.xp).level,
    skills: skillList(g).map((s) => s.tier),
    research: fields.map((k) => stage(g.career.points[k])),
    grade: metallurgy(g.research),
    recovered: g.career.recovered,
    archive: g.archive.length,
    probes: g.career.probes,
    completed: g.career.completed,
    runs: g.career.runs,
    job: g.order,
    earned: g.career.earned,
    sales: g.sales,
    processed: g.processed,
    fed: g.garden.buff > 0,
  };
}
export function rewards(g: Game, before: ReturnType<typeof snapshot>, after = snapshot(g)) {
  const cards: Reward[] = [];
  function add(
    category: string,
    title: string,
    detail: string,
    badge: string,
    tone: Reward['tone'] = 'gold',
  ) {
    cards.push({ category, title, detail, badge, tone });
  }
  if (after.recovered > before.recovered) {
    const bot = botAt(g.bots.length - 1);
    add(
      'Salvage complete',
      bot.name + ' joined the crew',
      bot.origin + ' · ' + specialties[bot.role][0] + ' · ' + specialties[bot.role][1],
      bot.serial,
      'mint',
    );
  }
  if (after.level > before.level)
    add(
      'Level up',
      'Flight level ' + after.level,
      '+' + (after.level - before.level) * 5 + ' research points · Applied automatically',
      String(after.level),
    );
  if (after.completed > before.completed)
    add(
      'Objective complete',
      goals[before.completed]?.name ?? 'Odyssey',
      '+' + (20 + 10 * before.completed) + ' base XP · Research awarded',
      '✓',
    );
  if (after.runs > before.runs)
    add('Freight contract', '+600 credits', '20 drive cores delivered · +200 base XP', '⬡');
  if (after.probes > before.probes) {
    const n = 6 + g.level.hangar * 2;
    add(
      'Probe returned',
      'Sector samples',
      '+' + n * 2 + ' copper · +' + n + ' titanium',
      '+',
      'ice',
    );
  }
  if (after.archive > before.archive)
    add(
      'Survey complete',
      g.archive.at(-1) ?? 'Signal logged',
      'Archived · +10 materials research',
      '✧',
      'ice',
    );
  if (before.job && before.job !== after.job) {
    const { id, bay } = before.job;
    const detail =
      id === 'room'
        ? g.bays.length === bay + 2
          ? 'Two rooms ready · Port & starboard'
          : 'Bay ' + (bay + 1) + ' ready for equipment'
        : id === 'workshop'
          ? g.bots.length + ' bots now on duty'
          : equipment[id].name + ' · Tier ' + g.level[id];
    add('Installation complete', equipment[id].name, detail + ' · Online', '✓', 'mint');
  }
  if (!before.fed && after.fed)
    add(
      'Family meal',
      'Fresh from the garden',
      '+25% XP and +15% production for 4 minutes',
      '✦',
      'mint',
    );
  if (!before.processed && after.processed)
    add('First batch', 'Production online', 'Your first tray arrived in storage', '01', 'mint');
  if (after.grade > before.grade)
    add(
      'Quality improved',
      'Refined goods Mk ' + (1 + after.grade),
      '+25% base value · Same materials',
      '↑',
    );
  for (const [i, s] of skillList(g).entries())
    if (s.tier > (before.skills[i] ?? 0))
      add(
        'Skill improved',
        s.name + ' ' + s.tier,
        skillEffect(s.id, s.tier),
        String(s.tier),
        'ice',
      );
  for (const [i, id] of fields.entries()) {
    const n = after.research[i] ?? 0;
    if (n > (before.research[i] ?? 0))
      add('Research complete', projectName(id, n - 1), studies[id].effect, String(n), 'ice');
  }
  if (after.sales > before.sales && (after.sales === 1 || after.sales % 10 === 0))
    add(
      'Pod delivery ' + after.sales,
      '+' + (after.earned - before.earned) + ' credits',
      after.earned.toLocaleString() + ' credits earned in total',
      '⬡',
    );
  return cards;
}
