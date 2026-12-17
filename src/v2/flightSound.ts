import type {
  FeedbackKind,
} from '../sim/gameFeedback.ts';
import {
  type Game,
  watch,
  workingOrders,
  wreckSignal,
} from './game.ts';
import {
  shown,
} from './layout.ts';
import type {
  Miner,
} from './miners.ts';
import {
  metallurgy,
  rank,
  stage,
} from './progression.ts';
import type {
  Body,
} from './space.ts';

// Only the presentation layer remembers edges. Restores, visibility changes and
// enabling audio all start with a fresh snapshot, even mid-flight.
export function soundState(g: Game, inside: boolean) {
  const jobs = workingOrders(g);
  const furnaces = Object.entries(g.batches).filter(
    ([key, b]) => key.startsWith('smelter') && b.left > 0,
  );
  const adult = watch(g, false),
    child = watch(g, true);
  const walking = adult.pace > 0.25 || child.pace > 0.25 || child.act === 'run-circle';
  return {
    time: g.time,
    inside,
    thrust: Math.abs(g.thrust),
    movingShip: Math.hypot(g.velocity.x, g.velocity.y) > 15,
    processed: g.processed,
    working: furnaces.length > 0,
    hot: furnaces.some(([, b]) => {
      const i = b.bay ?? g.slots.indexOf('smelter');
      return i >= 0 && shown(g.bays, i, g.deck);
    }),
    moving: g.bots.some(Boolean),
    foot: walking ? Math.floor(g.time * (adult.pace > 0.25 ? 2 : 3)) : -1,
    pod: g.trip > 0,
    sales: g.sales,
    flights: g.flights.map((f) => f.slot),
    mission: g.missions.map((m) => m.target.id),
    probes: g.career.probes,
    surveys: g.career.surveys,
    recovered: g.career.recovered,
    signal: wreckSignal(g),
    jobs,
    welding: jobs.some((job) => job.left <= 7 && job.left > 4),
    level: rank(g.career.xp).level,
    goals: g.career.completed + g.career.runs,
    research:
      Object.values(g.career.points).reduce((n, x) => n + stage(x), 0) + metallurgy(g.research),
  };
}
type State = ReturnType<typeof soundState>;
export type Loop =
  'amb_cabin_24s' | 'engine_idle_loop_8s' | 'furnace_work_loop_8s' | 'robot_roll_loop_4s';
const intervals = [
  ['radar_ping', 60],
  ['radar_interesting_signal', 60],
  ['engine_start', 20],
  ['engine_accelerate', 10],
  ['furnace_ignite', 15],
  ['door_slide_open', 4],
  ['door_slide_close', 4],
  ['solar_panel_deploy', 10],
  ['eva_weld_contact', 3],
  ['airlock_outer_open', 5],
  ['robot_dock', 12],
  ['step_metal_a', 0.35],
  ['step_metal_b', 0.35],
  ['step_metal_c', 0.35],
  ['step_metal_d', 0.35],
] as const;
export type Sample = (typeof intervals)[number][0];
export const minimumInterval = new Map<Sample, number>(intervals);
export function rewardCue(category: string): FeedbackKind {
  switch (category) {
    case 'Salvage complete':
      return 'salvage';
    case 'Prestige available':
    case 'Level up':
      return 'level';
    case 'Family memory':
    case 'Family meal':
      return 'family';
    case 'First delivery':
      return 'robot';
    case 'First batch':
      return 'craft';
    case 'Freight contract':
      return 'harvest';
    case 'Skill improved':
      return 'branch';
    case 'Installation complete':
      return 'upgrade';
    case 'Quality improved':
    case 'Research complete':
      return 'research';
    case 'Objective complete':
      return 'analysis';
    case 'Survey complete':
    case 'Probe returned':
      return 'expedition';
    default:
      return 'harvest';
  }
}
export type SoundFrame = {
  cabin: boolean;
  machine: Loop | null;
  rolling: boolean;
  shots: Sample[];
  feedback?: FeedbackKind;
  tool?: Miner;
  launched?: Miner;
};
export function soundFrame(
  g: Game,
  now: State,
  prev: State | null,
  visible: (b: Body) => boolean,
): SoundFrame {
  const furnace = now.inside && now.hot && now.working;
  const frame: SoundFrame = {
    cabin: now.inside,
    rolling: now.inside && now.moving,
    machine: !now.inside
      ? null
      : now.thrust > 0.04
        ? 'engine_idle_loop_8s'
        : furnace
          ? 'furnace_work_loop_8s'
          : null,
    shots: [],
  };
  if (!prev || now.time < prev.time) return frame;
  const shots = frame.shots;
  const cabin = prev.inside && now.inside;
  if (now.thrust > 0.04 && prev.thrust <= 0.04)
    shots.push(prev.movingShip ? 'engine_accelerate' : 'engine_start');
  else if (now.thrust >= 0.85 && prev.thrust < 0.85) shots.push('engine_accelerate');
  if (!prev.signal && now.signal) shots.push('radar_interesting_signal');
  const completed = prev.jobs.filter((job) => !now.jobs.includes(job));
  if (now.recovered > prev.recovered) frame.feedback = 'salvage';
  else if (now.surveys > prev.surveys || now.probes > prev.probes) frame.feedback = 'expedition';
  else if (completed.length) {
    if (cabin && completed.some((job) => job.id === 'solar')) shots.push('solar_panel_deploy');
    frame.feedback = completed.some((job) => job.id === 'room') ? 'room' : 'upgrade';
  } else if (now.level > prev.level) frame.feedback = 'level';
  else if (now.research > prev.research) frame.feedback = 'research';
  else if (now.goals > prev.goals) frame.feedback = 'analysis';
  if (now.sales > prev.sales) {
    if (cabin) shots.push('door_slide_close');
    frame.feedback ??= 'harvest';
  } else if (!prev.pod && now.pod) {
    if (cabin) shots.push('door_slide_open');
    else frame.feedback ??= 'launch';
  }
  if (now.mission.some((id) => !prev.mission.includes(id))) {
    if (cabin) shots.push('airlock_outer_open');
    else frame.feedback ??= 'launch';
  }
  if (cabin) {
    if (now.welding && !prev.welding) shots.push('eva_weld_contact');
    if (furnace && !prev.working) shots.push('furnace_ignite');
    if (now.recovered > prev.recovered) shots.push('robot_dock');
    if (now.foot >= 0 && now.foot !== prev.foot) {
      const step = (['step_metal_a', 'step_metal_b', 'step_metal_c', 'step_metal_d'] as const)[
        now.foot % 4
      ];
      if (step) shots.push(step);
    }
  }
  if (!frame.feedback) {
    const hits = g.hits.filter((h) => h.time > prev.time && visible(h.body));
    if (hits.some((h) => h.before === h.count)) frame.feedback = 'shatter';
    else if (g.receipts.some((r) => r.time > prev.time)) frame.feedback = 'capture';
    else if (hits.length) {
      const tool = hits.find((h) => h.tool)?.tool;
      if (tool) frame.tool = tool;
      else frame.feedback = 'hit';
    } else {
      const launch = g.flights.find((f) => f.phase === 'out' && !prev.flights.includes(f.slot));
      if (launch) frame.launched = launch.kind;
    }
  }
  return frame;
}
