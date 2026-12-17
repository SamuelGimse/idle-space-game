import {
  spaceFraction,
} from '../sim/spaceCoordinates.ts';
import type {
  Game,
} from './game.ts';
import {
  mineralById,
  miningDamage,
} from './minerals.ts';
import {
  botsPerTower,
  towerCount,
} from './miners.ts';
import type {
  MiningFlight,
} from './mining.ts';
import {
  type Body,
  bodySpin,
  isOre,
} from './space.ts';
import {
  botProfile,
} from './toolStats.ts';
const turn = Math.PI * 2;
// World Y increases downwards, opposite the rendered model's rotation.
const drift = (drill?: boolean) => (drill ? -bodySpin : 0.72);

// Leave room for each bay in a reload cycle, even on fast late-game ships.
export function stagger(g: Game, slot: number, period: number) {
  const bays = towerCount(g.mounts) * (g.survival ? botsPerTower(g.level.drone) : 1);
  if (bays === 1) return period;
  const frame = Math.round(g.time * 30);
  const spacing = g.survival ? Math.min(period, 2.6) : period;
  g.deployDelay = Math.min(1, spacing / bays) * (0.36 + 0.34 * spaceFraction(slot, frame, 9431));
  return period * (0.96 + 0.08 * spaceFraction(slot, frame, 9432));
}

function assigned(g: Game, rock: Body) {
  return g.flights.filter((f) => f.kind === 'drone' && f.phase !== 'home' && f.body.id === rock.id);
}

// The list is already filtered for range, ore selection and tool level.
// Spread the fleet before doubling up. A clicked target gets first claim.
export function prospect(g: Game, candidates: Body[], slot: number) {
  if (!g.mounts.includes('drone') && (!g.survival || botsPerTower(g.level.drone) === 1))
    return candidates.slice(0, 1);
  let best: Body | undefined;
  let score = Infinity;
  for (const [i, b] of candidates.entries()) {
    if (!isOre(b.kind)) continue;
    const crew = assigned(g, b);
    let needed = (g.remaining[b.id] ?? b.stock) * mineralById[b.kind].effort - (g.work[b.id] ?? 0);
    for (const f of crew) {
      const tier = f.tier ?? 0;
      // Reserve only the next cut so idle bots can help on a large deposit.
      needed -= miningDamage(b.kind, botProfile(g, tier).count, tier);
    }
    if (needed <= 0) continue;
    if (b.id === g.priority) return [b];
    // Seed once per launch, so a resumed game takes the same route.
    const rank = crew.length + spaceFraction(slot, Math.round(g.time * 30), 9231 + i);
    if (rank < score) {
      score = rank;
      best = b;
    }
  }
  return best ? [best] : [];
}

function bearing(f: MiningFlight) {
  // Flights from older saves only had a mount number.
  return f.bearing ?? ((f.slot + 1) * 2.4) % turn;
}

// Take the midpoint of the widest gap in a slowly rotating ring. Existing
// workers keep their positions as others join and leave.
export function openBearing(g: Game, b: Body, slot: number, drill?: boolean) {
  const angles = assigned(g, b)
    .map((f) => (((bearing(f) + g.time * (drift(f.drill) - drift(drill))) % turn) + turn) % turn)
    .sort((a, b) => a - b);
  const first = angles[0];
  if (first === undefined) return turn * spaceFraction(slot, Math.round(g.time * 30), 9412);
  let widest = 0,
    result = 0;
  for (const [i, start] of angles.entries()) {
    const gap = (angles[i + 1] ?? first + turn) - start;
    if (gap > widest) {
      widest = gap;
      result = (start + gap / 2) % turn;
    }
  }
  return result;
}

export const orbitRadius = (b: Body) => Math.max(54, b.radius + 30);

export function workPoint(f: MiningFlight, time: number, rockRadius = f.body.radius) {
  const a = bearing(f) + time * drift(f.drill);
  const radius = f.drill ? rockRadius + 19 : orbitRadius(f.body);
  return { x: f.body.x + Math.cos(a) * radius, y: f.body.y + Math.sin(a) * radius };
}

export function arc(f: MiningFlight) {
  return 0.22 * Math.sin(bearing(f) + 1.1);
}
