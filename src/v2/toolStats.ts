import type {
  Level,
} from './equipment.ts';
import type {
  Game,
} from './game.ts';
import {
  type Miner,
  miners,
} from './miners.ts';
import {
  stage,
  trained,
} from './progression.ts';

export const magnetRadius = (level: Level) => 180 + 25 * level.magnet;
export const cycleBonus = (n: number) => 20 * Math.min(n, 5) + 5 * Math.max(0, n - 5);

// All weapons, including the built-in bay, start at level 1.
// Each extra level adds a permanent improvement, with larger milestones interleaved.
export function profile(id: Miner, n: number) {
  const base = miners[id];
  const every = (steps: number) => Math.floor(n / steps);
  let rate = 0,
    reach = base.reach,
    count = base.count;
  let shots = 1,
    targets = 1,
    hops = 0,
    radius = 0,
    splash = 0,
    pulses = 1,
    interval = 0,
    bonus = 0;
  switch (id) {
    case 'auxiliary':
      rate = 10 * n;
      reach += 10 * n;
      count += every(4);
      break;
    case 'pellet':
      rate = 8 * n;
      count += every(2);
      break;
    case 'bounce':
      hops = 2 + n;
      radius = 810 + n * 10;
      break;
    case 'seeker':
      shots += Math.min(2, n) + Math.floor(Math.max(0, n - 2) / 3);
      reach += n * 10;
      rate = 4 * n;
      break;
    case 'bomb':
      radius = 480 + n * 20;
      splash = 3 + every(3);
      rate = n * 4;
      break;
    case 'drone':
      count += Math.ceil(n / 2);
      interval = 1.35 / (1 + n * 0.08);
      rate = 6 * n;
      break;
    case 'dart':
      count += every(3);
      reach += 10 * n;
      radius = n ? 370 + n * 20 : 0;
      splash = Math.ceil(n / 4);
      break;
    case 'saw':
      pulses = 4 + every(2);
      interval = 2 / pulses;
      rate = n * 6;
      break;
    case 'vortex':
      pulses = 3 + every(4);
      interval = 2.16 / pulses;
      radius = 530 + n * 18;
      targets = 4 + every(5);
      break;
    case 'beam':
      rate = n * 25;
      break;
    case 'lance':
      reach += n * 30;
      count += every(4);
      break;
    case 'splitter':
      count += Math.ceil(n / 3);
      reach += 8 * n;
      break;
    case 'arc':
      targets += 1 + every(3);
      reach += 18 * n;
      break;
    case 'ferrous':
      bonus = 4 + every(2);
      rate = n * 12;
      break;
    case 'induction':
      bonus = 4 + every(2);
      reach += 16 * n;
      break;
    case 'prism':
      bonus = 4 + every(3);
      count += every(6);
      rate = n * 9;
      break;
    case 'sonic':
      count += every(3);
      rate = 5 * n;
      break;
    case 'flare':
      rate = n * 10;
      bonus = 1 + every(6);
      break;
    case 'rift':
      targets = 3 + every(6);
      count += every(5);
      reach += 14 * n;
      break;
  }
  return { rate, reach, count, shots, targets, hops, radius, splash, pulses, interval, bonus };
}
export function botProfile(g: Game, tier: number, drill = false) {
  const stats = profile('drone', tier);
  const perks = g.survival?.levels;
  const speed = 1 + 0.25 * (perks?.miningSpeed ?? 0);
  stats.count += perks?.botForce ?? 0;
  stats.reach = (drill ? 420 : stats.reach) + 100 * (perks?.botReach ?? 0);
  stats.interval *= (drill ? 1.45 / (1 + 0.15 * (perks?.drillBit ?? 0)) : 1) / speed;
  return stats;
}
export function toolPerformance(g: Game, id: Miner, level = g.level, drill = false) {
  const n = Math.max(0, level[id] - 1);
  const stats = id === 'drone' ? botProfile(g, n, drill) : profile(id, n);
  if (id === 'flare') stats.count += Math.floor(level.solar / 2) * stats.bonus;
  const rate =
    stats.rate +
    cycleBonus(level.cannon) +
    trained('mining', g.mined, g.career) * 5 +
    stage(g.career.points.extraction) * 5;
  const speed = id === 'drone' ? 1 + 0.25 * (g.survival?.levels.miningSpeed ?? 0) : 1;
  return { ...stats, n, period: miners[id].period / (1 + rate / 100) / speed };
}
export function toolSummary(id: Miner, s: ReturnType<typeof toolPerformance>) {
  const power = s.count + ' force';
  const area = s.radius / 10 + ' m';
  const effect = () => {
    switch (id) {
      case 'bounce':
        return s.hops + ' bounces';
      case 'seeker':
        return s.shots + (s.shots === 1 ? ' rocket' : ' rockets') + ' × ' + power;
      case 'bomb':
        return power + ' + ' + s.splash + ' within ' + area;
      case 'drone':
        return power + ' · ' + s.interval.toFixed(2) + ' s mining';
      case 'dart':
        return power + ' after 3 s' + (s.splash ? ' + ' + s.splash + ' within ' + area : '');
      case 'saw':
        return s.pulses + ' cuts in 2 s';
      case 'vortex':
        return s.pulses + ' pulses · ' + area + ' field';
      case 'arc':
      case 'rift':
        return s.targets + ' rocks × ' + power;
      case 'ferrous':
        return s.bonus + ' force on Fe';
      case 'induction':
        return s.bonus + ' force on Cu';
      case 'prism':
        return s.bonus + ' force on Ti · ' + power + ' otherwise';
      case 'flare':
        return power + ' · +' + s.bonus + ' per panel pair';
      default:
        return power;
    }
  };
  const reload = s.period < 1 ? Math.round(s.period * 1000) + ' ms' : s.period.toFixed(2) + ' s';
  return effect() + ' · ' + s.reach / 10 + ' m · ' + reload + ' reload';
}

// Surface the next quantity milestone even on levels that improve speed or range.
export function milestone(id: Miner, tier: number) {
  const stat = (n: number) => {
    const s = profile(id, n);
    switch (id) {
      case 'seeker':
        return [s.shots, 'rockets'] as const;
      case 'arc':
      case 'rift':
        return [s.targets, 'targets'] as const;
      case 'bomb':
      case 'dart':
        return [s.splash, 'splash force'] as const;
      case 'vortex':
        return [s.pulses, 'pulses'] as const;
      case 'saw':
        return [s.pulses, 'cuts'] as const;
      case 'ferrous':
        return [s.bonus, 'force on Fe'] as const;
      case 'induction':
        return [s.bonus, 'force on Cu'] as const;
      case 'prism':
        return [s.bonus, 'force on Ti'] as const;
      case 'flare':
        return [s.bonus, 'force per panel pair'] as const;
      default:
        return [s.count, 'force'] as const;
    }
  };
  const n = tier - 1;
  const [current] = stat(n);
  for (let i = n + 1; i <= 30; i++) {
    const [amount, label] = stat(i);
    if (amount > current)
      return i === n + 1 ? '' : 'Lv ' + (tier + i - n) + ' · ' + amount + ' ' + label;
  }
  return '';
}
