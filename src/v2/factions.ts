import {
  spaceFraction,
} from '../sim/spaceCoordinates.ts';
import type {
  Game,
} from './game.ts';
import {
  targets,
} from './mining.ts';
import {
  distance,
  isOre,
  type Point,
} from './space.ts';
import type {
  Enemy,
  Run,
} from './survival.ts';

// The run owns the faction. Enemies, reinforcements and bosses only store roles,
// so they can never choose a different faction from their neighbours.
export const factions = ['Orra', 'Kaar', 'Vael'] as const;
export type Faction = (typeof factions)[number];
export function chooseFaction(r: Run, faction: Faction) {
  if (r.time || r.serial || r.enemies.length || r.hp <= 0 || !factions.includes(faction))
    return false;
  r.faction = faction;
  return true;
}

// The first six roles match the order of the six portraits on every sprite sheet.
// Keep the original role IDs used by saves and damage bonuses.
export const roles = ['hound', 'scout', 'ray', 'ram', 'pattern', 'wander'] as const;
export type EnemyType = (typeof roles)[number] | 'warden' | 'brood';
export const roster = {
  Orra: ['Gløtt', 'Trilling', 'Glefs', 'Knute', 'Tvilling', 'Klase', 'THE MAW', 'BROOD MOTHER'],
  Kaar: ['Flint', 'Geode', 'Lagstein', 'Brudd', 'Ringstein', 'Skår', 'STONE WARDEN', 'MOONHEART'],
  Vael: ['Dart', 'Needle', 'Fork', 'Bastion', 'Glider', 'Orbit', 'TRIARCH', 'HIVE CARRIER'],
} as const;
export function bossName(faction: Faction, kind: EnemyType) {
  return roster[faction][kind === 'brood' ? 7 : 6];
}

// Eight pursuers for every slow pattern flyer and drifter. The opening four
// are always pursuers so the first level still arrives during wave one.
const rotation = [
  'hound',
  'scout',
  'hound',
  'ray',
  'pattern',
  'hound',
  'ram',
  'scout',
  'wander',
  'ray',
] as const;
export function nextRole(r: Run) {
  return rotation[r.arrivals++ % rotation.length] ?? 'hound';
}

export type Route = Point & { angle: number; phase: number; radius: number };
function startRoute(g: Game, e: Enemy, faction: Faction): Route {
  const angle = e.heading;
  if (faction === 'Kaar') {
    let rock;
    let nearest = 390;
    for (const b of targets(g)) {
      if (!isOre(b.kind)) continue;
      const d = distance(e, b);
      if (d < nearest) {
        nearest = d;
        rock = b;
      }
    }
    if (rock)
      return {
        x: rock.x,
        y: rock.y,
        angle: Math.atan2(e.y - rock.y, e.x - rock.x),
        radius: rock.radius + 72,
        phase: 0,
      };
    return {
      x: e.x + 98 * Math.cos(angle),
      y: e.y + 98 * Math.sin(angle),
      angle: angle + Math.PI,
      phase: 0,
      radius: 98,
    };
  }
  return { x: e.x, y: e.y, angle, phase: 0, radius: 145 };
}

// Advance a target along the path, limiting travel so entering an orbit and
// recovering from knockback never teleport a unit.
export function followRoute(g: Game, r: Run, e: Enemy, travel: number) {
  const path = (e.route ??= startRoute(g, e, r.faction));
  path.phase += travel / path.radius;
  const { x, y, angle, phase, radius } = path;
  const sign = e.id % 2 ? 1 : -1;
  let dx: number, dy: number;
  if (r.faction === 'Kaar') {
    dx = radius * Math.cos(angle + sign * phase);
    dy = radius * Math.sin(angle + sign * phase);
  } else {
    const along = r.faction === 'Orra' ? radius * Math.sin(phase) : radius * phase;
    const across = sign * (r.faction === 'Orra' ? 55 : 72) * Math.sin(phase * 2);
    dx = along * Math.cos(angle) - across * Math.sin(angle);
    dy = along * Math.sin(angle) + across * Math.cos(angle);
  }
  const tx = x + dx - e.x,
    ty = y + dy - e.y;
  e.heading = Math.atan2(ty, tx);
  return Math.min(Math.hypot(tx, ty), travel * 1.6);
}

export function drift(r: Run, e: Enemy, dt: number) {
  e.cool -= dt;
  if (e.cool <= 0) {
    const turn = spaceFraction(r.seed, e.id, Math.floor(r.time * 10));
    e.turn = e.heading + (turn < 0.5 ? -1 : 1) * (0.65 + 2.6 * Math.abs(turn - 0.5));
    e.cool = 2.4 + turn * 1.7;
  }
  const delta = (e.turn ?? e.heading) - e.heading;
  e.heading += Math.max(-dt, Math.min(dt, delta));
}
