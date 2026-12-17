import {
  botAt,
  frameAt,
  frames,
  specialties,
} from './bots.ts';
import {
  copies,
  equipment,
} from './equipment.ts';
import {
  type Game,
  workingOrders,
  wreckTitanium,
} from './game.ts';
import {
  prestige,
} from './legacy.ts';
import {
  fields,
  freight,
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
  story?: string;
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
    trips: g.firstTrips.length,
    moments: g.moments.length,
    wreckCargo: wreckTitanium(g),
    archive: g.archive.length,
    probes: g.career.probes,
    completed: g.career.completed,
    runs: g.career.runs,
    jobs: workingOrders(g),
    hasSmelter: !!g.level.smelter,
    earned: g.career.earned,
    pendingStars: prestige(g).pending,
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
    const i = g.bots.length - 1;
    const bot = botAt(i),
      frame = frameAt(i);
    const salvage = before.wreckCargo ? ' · +' + before.wreckCargo + ' titanium ore (rutile)' : '';
    add(
      'Salvage complete',
      bot.name + ' joined the crew',
      specialties[bot.role].join(' · ') +
        (frame ? ' · ' + frames[frame].join(' · ') : '') +
        salvage,
      bot.serial,
      'mint',
    );
    const find = cards.at(-1);
    if (find) find.story = bot.origin + '  /  “' + bot.history + '”';
  }
  if (after.level > before.level)
    add(
      'Level up',
      'Flight level ' + after.level,
      '+' + (after.level - before.level) * 5 + ' research points · Applied automatically',
      String(after.level),
    );
  for (let i = before.completed; i < after.completed; i++)
    add(
      'Objective complete',
      goals[i]?.name ?? 'Odyssey',
      '+' + (20 + 10 * i) + ' base XP · Research awarded',
      '✓',
    );
  if (after.pendingStars > 0 && !before.pendingStars)
    add(
      'Prestige available',
      'A new expedition',
      'Research → Prestige · Keep flying or start again with permanent bonuses',
      '✦',
    );
  if (after.runs > before.runs) {
    const contract = freight(after.runs - 1);
    add(
      'Freight contract',
      '+' + contract.credits.toLocaleString() + ' credits',
      contract.need + ' cores or derivatives delivered · +' + contract.xp + ' base XP',
      '⬡',
    );
  }
  if (after.probes > before.probes) {
    const n = 6 + g.level.hangar * 2 * copies(g.slots, 'hangar');
    add(
      'Probe returned',
      'Sector samples',
      '+' + n * 2 + ' chalcopyrite · +' + n + ' rutile',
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
  for (const job of before.jobs) {
    if (after.jobs.includes(job)) continue;
    const { id, bay } = job;
    const detail =
      id === 'room'
        ? g.bays.length === bay + 2
          ? 'Two rooms ready · Port & starboard'
          : 'Bay ' + (bay + 1) + ' ready for equipment'
        : id === 'workshop'
          ? g.bots.length + ' bots now on duty'
          : equipment[id].name + ' · Tier ' + g.level[id];
    add('Installation complete', equipment[id].name, detail + ' · Online', '✓', 'mint');
    if (
      id === 'smelter' &&
      !before.hasSmelter &&
      job === before.jobs.find((j) => j.id === 'smelter' && !after.jobs.includes(j))
    )
      add(
        'Fleet unlocked',
        'Belt drones & trade routes',
        'Upgrade → Fleet · Keep producing while stationary',
        '✦',
        'ice',
      );
  }
  for (const m of g.moments.slice(before.moments))
    add('Family memory', m.title, 'Callum & Ellie · Day ' + m.day + ' · ' + m.clock, '♥', 'gold');
  const arrivals = g.firstTrips.slice(before.trips);
  if (arrivals.length)
    add(
      'First delivery',
      arrivals.map((n) => botAt(n).name).join(' & '),
      'First cargo delivered · Medal added to the crew log',
      '★',
      'mint',
    );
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
export function remember(g: Game, cards: Reward[]) {
  if (cards.length) g.log = [...cards, ...g.log].slice(0, 48);
}
