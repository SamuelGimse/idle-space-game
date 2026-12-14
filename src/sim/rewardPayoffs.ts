import {
  materialNames,
} from './inventoryGrid.ts';
import type {
  CrewSession,
} from './session.ts';
import type {
  Ship,
} from './ship.ts';

export type RewardGoal = {
  id: string;
  target: 'room' | 'collector' | 'equipment';
  title: string;
  benefit: string;
  detail: string;
  progress: number;
  ready: boolean;
};
export type Keepsake = {
  id: string;
  name: string;
  kind: 'sample' | 'artifact' | 'relic' | 'milestone';
  detail: string;
};
export type RewardPayoffs = {
  goal: RewardGoal | null;
  keepsakes: readonly Keepsake[];
  shelf: string | null;
  levels: Readonly<Record<string, number>>;
  robots: readonly {
    id: string;
    name: string;
    feet: { x: number; y: number };
    firstTrip: boolean;
    delivered: boolean;
  }[];
  ellieAdmiring: boolean;
};

export function nextRewardGoal(session: CrewSession): RewardGoal | null {
  for (const id of ['storage', 'smelter', 'makerLab', 'pip']) {
    const room = session.roomReadout(id);
    if (!room.supported || !room.locked) continue;
    const costs = room.costs;
    const required = costs.reduce((sum, cost) => sum + cost.quantity, 0);
    const available = costs.reduce((sum, cost) => sum + Math.min(cost.quantity, cost.available), 0);
    const missing = costs
      .filter((cost) => cost.available < cost.quantity)
      .map((cost) => cost.quantity - cost.available + ' ' + materialNames[cost.material]);
    return {
      id,
      target: 'room',
      title: id === 'pip' ? 'Bring Pip online' : 'Restore ' + room.name,
      benefit: room.service,
      detail: room.queued
        ? 'Work underway'
        : room.prerequisites.length
          ? 'First: ' + room.prerequisites.join(', ')
          : missing.length
            ? missing.join(' · ') + ' to go'
            : 'Materials ready',
      progress: room.queued ? room.progress : required ? available / required : 0,
      ready: room.canOrder,
    };
  }
  const next = session.mining?.collectorNext;
  if (next && session.mining) {
    const available = session.materialStock[next.material].available;
    const missing = Math.max(0, next.bars - available);
    return {
      id: 'collector',
      target: 'collector',
      title: 'Magnet L' + next.level,
      benefit: next.range + ' px reach · faster collection',
      detail: missing
        ? missing + ' ' + materialNames[next.material] + ' to go'
        : 'Materials ready · inspect upgrade',
      progress: Math.min(1, available / Math.max(1, next.bars)),
      ready: missing === 0,
    };
  }
  const option = session.equipmentOptions.find(
    (entry) => entry.level < entry.maximum && entry.cost,
  );
  if (!option?.cost) return null;
  const missing = Math.max(0, option.cost.quantity - option.cost.available);
  return {
    id: option.id,
    target: 'equipment',
    title: option.label,
    benefit: option.benefit,
    detail: missing
      ? missing + ' ' + materialNames[option.cost.material] + ' to go'
      : 'Materials ready · inspect upgrade',
    progress: Math.min(1, option.cost.available / Math.max(1, option.cost.quantity)),
    ready: option.canOrder,
  };
}

export function rewardPayoffs(session: CrewSession, world: Ship): RewardPayoffs {
  const keepsakes: Keepsake[] = [];
  for (const sample of session.alienReadout.samples)
    keepsakes.push({
      id: sample.id,
      name: sample.name,
      kind: 'sample',
      detail: sample.analyzed
        ? '+' + sample.bonus + '% ' + sample.stat + ' · analyzed specimen'
        : 'Returned specimen · ready for analysis',
    });
  for (const entry of session.deepSpace?.archive.entries ?? []) {
    if (entry.kind === 'artifact' && entry.findings.some((finding) => finding.method === 'eva'))
      keepsakes.push({
        id: entry.id,
        name: entry.name,
        kind: 'artifact',
        detail: 'Recovered by EVA · expedition keepsake',
      });
  }
  for (const item of session.industry.items)
    if (!['Common', 'Uncommon'].includes(item.rarity))
      keepsakes.push({
        id: item.id,
        name: item.name,
        kind: 'relic',
        detail:
          item.rarity + ' · ' + Math.round(item.quality * 100) + '% quality · recovery plaque',
      });
  if (session.cargoRestored)
    keepsakes.push({
      id: 'milestone:cargo',
      name: 'A ship of our own',
      kind: 'milestone',
      detail: 'Cargo Hold restored · the first chapter aboard',
    });
  const completed = (id: string) =>
    session.industry.hasDiscovery('automation-delivered:' + id) ||
    session.feedback.remembered('first-delivery:' + id);
  const robots = [
    ...(session.botAvailable
      ? [
        {
          id: 'primary',
          name: 'Pip',
          feet: session.bot.travel.feet,
          firstTrip: !completed('primary') && !!session.botCargo,
          delivered: completed('primary'),
        },
      ]
      : []),
    ...session.industryRobots.readout.map((robot) => ({
      id: robot.id,
      name: robot.name,
      feet: robot.feet,
      firstTrip: !completed(robot.id) && !!robot.cargo,
      delivered: completed(robot.id),
    })),
  ];
  const milestones = new Map(session.industry.deliveryKeepsakes.map((robot) => [robot.id, robot]));
  for (const robot of robots)
    if (robot.delivered && !milestones.has(robot.id)) milestones.set(robot.id, robot);
  for (const robot of milestones.values())
    keepsakes.push({
      id: 'milestone:delivery:' + robot.id,
      name: robot.name + ' · first delivery',
      kind: 'milestone',
      detail: 'First physical automated cargo delivery',
    });
  const levels: Record<string, number> = {
    desk: session.director.level,
    collectorIntake: session.mining?.collector.level ?? 1,
  };
  const stations: Record<string, string> = {
    smelter: 'furnace',
    greenhouse: 'garden',
    workshop: 'makerBench',
    probe: 'probeCradle',
  };
  for (const option of session.equipmentOptions)
    levels[stations[option.id] ?? option.id] = option.level;
  for (const machine of session.industry.installed)
    if (machine.installed) levels[machine.id] = machine.level;
  return {
    goal: nextRewardGoal(session),
    keepsakes: keepsakes.slice(-48),
    shelf: world.fixtures.some((fixture) => fixture.id === 'garden') ? 'garden' : null,
    levels,
    ellieAdmiring: session.ellie.watchingKeepsake && session.ellie.arrived,
    robots,
  };
}
