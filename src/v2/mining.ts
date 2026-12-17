import {
  spaceFraction,
} from '../sim/spaceCoordinates.ts';
import type {
  Game,
} from './game.ts';
import {
  discover,
} from './industry.ts';
import {
  goldCredits,
  mineralById,
  miningDamage,
  oreName,
  recordOre,
  survivalOre,
} from './minerals.ts';
import {
  botsPerTower,
  flies,
  type FlightTool,
  type Miner,
  mountPoint,
  starter,
  towerLimit,
} from './miners.ts';
import {
  canTarget,
} from './oreFilter.ts';
import {
  gain,
} from './progression.ts';
import {
  arc,
  openBearing,
  prospect,
  stagger,
  workPoint,
} from './prospectors.ts';
import {
  type Body,
  distance,
  isOre,
  type Ore,
  type Point,
  span,
  vicinity,
} from './space.ts';
import {
  botProfile,
  magnetRadius,
  profile,
  toolPerformance,
} from './toolStats.ts';
export function vein(g: Game, b: Body): Body {
  if (g.survival && b.originalOre) {
    const kind = survivalOre(spaceFraction(Math.round(b.x), Math.round(b.y), 863));
    // Roll separately from the ore so the four industrial resources retain their distribution.
    const gold =
      (kind === 'iron' || kind === 'copper') &&
      spaceFraction(Math.round(b.x), Math.round(b.y), 883) < 0.09;
    return { ...b, kind, gold, name: (gold ? 'Gold vein · ' : '') + oreName(kind) };
  }
  const kind = b.originalOre;
  return kind && g.oldVeins[b.id] ? { ...b, kind, name: oreName(kind) } : b;
}
export const remaining = (g: Game, b: Body) => g.remaining[b.id] ?? b.stock;

// All positions, cargo and countdowns live in the save, independent of renderer or frame rate.
export type MiningFlight = Point & {
  kind: FlightTool;
  drill?: boolean;
  launching?: number;
  landing?: number;
  slot: number;
  tier?: number;
  lane?: number;
  bearing?: number;
  lift?: number;
  body: Body;
  start: Point;
  phase: 'out' | 'work' | 'home';
  elapsed: number;
  duration: number;
  visited: string[];
  pulses: number;
  cargo: number;
  heading: number;
};
function collect(g: Game, item: Ore, count: number, gold = false) {
  if (!count) return;
  discover(g, item);
  g.stock[item] += count;
  const credits = g.survival && gold ? goldCredits * count : 0;
  g.credits += credits;
  g.career.earned += credits;
  recordOre(g.receipts, item, count, g.time, credits);
}
import {
  bonus,
} from './bots.ts';
function chip(g: Game, b: Body, requested: number, slot: number, tool: Miner, upgrades: number) {
  if (!isOre(b.kind) || !canTarget(g, tool, upgrades + 1, b.kind)) return 0;
  const before = remaining(g, b);
  if (!before) return 0;
  const effort = mineralById[b.kind].effort;
  const work = (g.work[b.id] ?? 0) + miningDamage(b.kind, requested, upgrades);
  const count = Math.min(before, Math.floor(work / effort));
  if (count === before || !(work % effort)) Reflect.deleteProperty(g.work, b.id);
  else g.work[b.id] = work % effort;
  g.hits.push({ body: b, time: g.time, slot, before, count, ...(tool ? { tool } : {}) });
  if (!count) return 0;
  g.remaining[b.id] = before - count;
  g.mined += count;
  if (g.survival) g.survival.flow.push({ time: g.survival.time, mined: count, sold: 0 });
  gain(g, count, count * 0.1);
  if (tool !== 'drone') {
    // A single recoverable stack per asteroid keeps uncollected fields compact in saves.
    const pile = g.fragments.find((bit) => !bit.caught && bit.source === b.id);
    if (pile) pile.count = (pile.count ?? 1) + count;
    else {
      const r = b.radius * 0.61 * rockSize(before / b.stock);
      g.fragments.push({
        item: b.kind,
        count,
        caught: false,
        source: b.id,
        x: b.x + r * Math.cos(g.time),
        y: b.y + r * Math.sin(g.time),
      });
    }
  }
  return count;
}

function flyTo(f: MiningFlight, b: Body) {
  f.start = { x: f.x, y: f.y };
  f.body = b;
  f.elapsed = 0;
  f.phase = 'out';
  const speeds = {
    bomb: 285,
    pellet: 810,
    bounce: 635,
    seeker: 395,
    drone: 305,
    dart: 520,
    saw: 440,
    vortex: 340,
  };
  const tier = f.tier ?? 0;
  const speed = f.kind === 'bounce' ? 1 + tier * 0.085 : f.kind === 'drone' ? 1 + tier * 0.045 : 1;
  f.duration = Math.max(0.24, distance(f, b) / (speeds[f.kind] * speed)) + (f.lane ?? 0) * 0.055;
  f.heading = Math.atan2(b.y - f.y, b.x - f.x);
}
import {
  sectionOrigin,
} from './layout.ts';
export function dockPoint(g: Game, slot: number) {
  const mount = mountPoint(slot, g.design);
  const index = g.survival ? g.bays.findIndex((b) => b.tower === slot) : -1;
  if (index >= 0) return sectionOrigin(g, index);
  const factor = g.survival ? 1 : 0.72;
  const dx = mount.x * factor,
    dy = -mount.y * factor;
  const c = Math.cos(g.angle),
    s = Math.sin(g.angle);
  return { x: g.position.x + c * dx - s * dy, y: g.position.y + s * dx + c * dy };
}
function fire(g: Game, kind: FlightTool, slot: number, body: Body, tier: number, lane: number) {
  const f: MiningFlight = {
    kind,
    slot,
    body,
    tier,
    lane,
    phase: 'out',
    start: g.position,
    elapsed: 0,
    duration: 0,
    visited: [],
    pulses: 0,
    cargo: 0,
    heading: 0,
    ...dockPoint(g, slot),
  };
  if (g.survival?.drillers.includes(slot)) {
    f.drill = true;
    f.launching = 0;
  }
  if (kind === 'drone') f.bearing = openBearing(g, body, slot, f.drill);
  flyTo(f, body);
  if (g.survival) f.duration /= 1 + 0.25 * g.survival.levels.botSpeed;
  g.flights.push(f);
}
function rocksNear(g: Game, origin: Point, radius: number, f: MiningFlight) {
  return vicinity(origin, Math.ceil(radius / span))
    .map((b) => vein(g, b))
    .filter(
      (b) =>
        canTarget(g, f.kind, (f.tier ?? 0) + 1, b.kind) &&
        remaining(g, b) > 0 &&
        distance(origin, b) <= radius,
    )
    .sort((a, b) => distance(origin, a) - distance(origin, b));
}
function updateFlight(g: Game, f: MiningFlight, dt: number) {
  const { kind, slot } = f;
  // Hold the bot in the moving lock until the shutters have cleared the opening.
  if (f.launching !== undefined) {
    f.launching += dt;
    const dock = dockPoint(g, slot);
    f.x = dock.x;
    f.y = dock.y;
    f.start = dock;
    if (f.launching < 0.44) return true;
    Reflect.deleteProperty(f, 'launching');
  }
  f.elapsed += dt;
  const stats = kind === 'drone' ? botProfile(g, f.tier ?? 0, f.drill) : profile(kind, f.tier ?? 0);
  const eligible = canTarget(g, kind, (f.tier ?? 0) + 1, f.body.kind);
  if (f.phase !== 'home' && !eligible) {
    if (kind === 'drone') f.phase = 'home';
    else if (kind !== 'seeker') return false;
  }
  if (kind === 'drone' && !remaining(g, f.body)) f.phase = 'home';
  if (f.phase === 'home') {
    const dock = dockPoint(g, slot);
    const d = distance(f, dock);
    const speed =
      480 *
      (1 + 0.25 * (g.survival?.levels.botSpeed ?? 0)) *
      (g.mounts.includes('drone') ? 1 + 0.12 * Math.cos(f.bearing ?? 0) : 1);
    // A drill can be several sectors away by the time the seam runs out.
    const step =
      dt * (f.drill ? Math.max(speed, 1.25 * Math.hypot(g.velocity.x, g.velocity.y)) : speed);
    if (d < 12 + step || f.landing !== undefined) {
      if (f.drill) {
        f.x = dock.x;
        f.y = dock.y;
        f.landing = (f.landing ?? 0) + dt;
        if (f.landing < 0.25) return true;
      }
      if (isOre(f.body.kind)) collect(g, f.body.kind, f.cargo, f.body.gold);
      return false;
    }
    f.heading = Math.atan2(dock.y - f.y, dock.x - f.x) + arc(f) * Math.min(1, d / 100);
    f.x += Math.cos(f.heading) * step;
    f.y += Math.sin(f.heading) * step;
    return true;
  }
  function drillRadius() {
    const b = f.body;
    return f.drill ? b.radius * rockSize(remaining(g, b) / b.stock) : b.radius;
  }
  if (f.phase === 'out') {
    if (
      kind === 'seeker' &&
      (!eligible ||
        remaining(g, f.body) === 0 ||
        (g.priority && g.priority !== f.body.id && !f.visited.includes(g.priority)))
    ) {
      const choices = rocksNear(g, f, stats.reach, f);
      const chosen =
        choices.find((b) => b.id === g.priority) ??
        (eligible && remaining(g, f.body) ? undefined : choices[0]);
      if (g.priority) f.visited.push(g.priority);
      if (chosen) {
        flyTo(f, chosen);
        return true;
      } else if (!eligible || !remaining(g, f.body)) return false;
    }
    const t = Math.min(1, f.elapsed / f.duration),
      a = f.start,
      b = f.body;
    const envelope = Math.sin(Math.PI * t);
    const lane = f.lane ?? 0;
    const phase = t * Math.PI * 3 + lane * 2.4;
    const curve =
      kind === 'seeker'
        ? envelope * (0.105 * Math.cos(phase) + (lane % 2 ? -1 : 1) * 0.12)
        : kind === 'drone'
          ? arc(f) * envelope
          : 0;
    if (kind === 'seeker') f.lift = 42 * envelope * Math.sin(phase);
    const target =
      kind === 'drone' ? workPoint(f, g.time + f.duration - f.elapsed, drillRadius()) : b;
    const x = a.x + (target.x - a.x) * t - (target.y - a.y) * curve,
      y = a.y + (target.y - a.y) * t + (target.x - a.x) * curve;
    f.heading = Math.atan2(y - f.y, x - f.x);
    f.x = x;
    f.y = y;
    if (t < 1) return true;
    f.elapsed = 0;
    f.phase = 'work';
    if (kind === 'pellet' || kind === 'seeker' || kind === 'bomb' || kind === 'bounce') {
      if (kind === 'bomb') blast();
      chip(g, b, stats.count, slot, kind, f.tier ?? 0);
      if (kind !== 'bounce') return false;
      f.visited.push(b.id);
      if (f.visited.length > stats.hops) return false;
      const options = rocksNear(g, b, stats.radius, f).filter((o) => o.id !== b.id);
      // Prefer fresh seams, then rebound between surviving rocks.
      const next = options.find((o) => !f.visited.includes(o.id)) ?? options[0];
      if (!next) return false;
      flyTo(f, next);
      return true;
    }
  }
  const b = f.body;
  function blast() {
    if (!stats.splash) return;
    for (const other of rocksNear(g, f.body, stats.radius, f))
      if (other.id !== f.body.id) chip(g, other, stats.splash, slot, kind, f.tier ?? 0);
  }
  if (kind === 'dart') {
    if (!remaining(g, b)) return false;
    if (f.elapsed + 1e-8 < 3) return true;
    blast();
    chip(g, b, stats.count, slot, kind, f.tier ?? 0);
    return false;
  }
  if (kind === 'drone') {
    const p = workPoint(f, g.time, drillRadius());
    f.x = p.x;
    f.y = p.y;
    f.heading = Math.atan2(b.y - f.y, b.x - f.x);
    if (f.elapsed < stats.interval) return true;
    f.cargo += chip(g, b, stats.count, slot, kind, f.tier ?? 0);
    if (f.drill && remaining(g, b)) {
      f.elapsed -= stats.interval;
      return true;
    }
    f.phase = 'home';
    f.elapsed = 0;
    return true;
  }
  if (kind === 'saw') {
    const a = f.elapsed * Math.PI,
      r = b.radius * rockSize(remaining(g, b) / b.stock) * 0.94;
    f.x = b.x + r * Math.cos(a);
    f.y = b.y + r * Math.sin(a);
    f.heading = a + Math.PI / 2;
    if (f.elapsed + 1e-8 >= (f.pulses + 1) * stats.interval) {
      chip(g, b, 1, slot, kind, f.tier ?? 0);
      f.pulses++;
    }
    return remaining(g, b) > 0 && f.pulses < stats.pulses;
  }
  if (kind === 'vortex' && f.elapsed + 1e-8 >= (f.pulses + 1) * stats.interval) {
    for (const nearby of rocksNear(g, b, stats.radius, f).slice(0, stats.targets))
      chip(g, nearby, 1, slot, kind, f.tier ?? 0);
    f.pulses++;
  }
  return f.pulses < stats.pulses;
}
export function targets(g: Game, depth = 1) {
  const scanning = g.missions.find((m) => m.target.kind === 'survey')?.target.id;
  return vicinity(g.position, depth, (id) => id === scanning || g.remaining[id] === 0)
    .map((b) => vein(g, b))
    .filter((b) => b.kind === 'survey' || remaining(g, b) > 0);
}
export function rockSize(fraction: number) {
  return fraction > 0 ? 0.12 + 0.88 * Math.pow(fraction, 0.64) : 0;
}
export { toolPerformance };
export function extract(g: Game, dt: number) {
  if (g.flights.length) g.flights = g.flights.filter((f) => updateFlight(g, f, dt));
  g.hits = g.hits.filter((h) => g.time - h.time < 0.82);
  g.receipts = g.receipts.filter((h) => g.time - h.time < 1.65);
  if (g.deployDelay) g.deployDelay = Math.max(0, g.deployDelay - dt);
  let nearby: Body[] | undefined;
  let depth = 0;
  const towers = [starter, ...g.mounts];
  // Each lane has its own cooldown. Keep lane zero at the original save indices.
  const lanes = g.survival ? botsPerTower(g.level.drone) : 1;
  const capacity = towers.length * lanes;
  const start = g.survival?.nextBot ?? 0;
  while (g.timers.length < capacity) g.timers.push(0);
  for (let j = 0; j < capacity; j++) {
    const clock = (start + j) % capacity;
    const i = clock % towers.length,
      lane = Math.floor(clock / towers.length),
      id = towers[i];
    if (!id || (g.survival && id !== starter)) continue;
    const left = (clock ? (g.timers[clock] ?? 0) : g.cooldown) - dt;
    if (clock) g.timers[clock] = left;
    else g.cooldown = left;
    if (
      left > 0 ||
      (flies(id) &&
        g.flights.some((f) => f.slot === i - 1 && (!g.survival || (f.lane ?? 0) === lane)))
    )
      continue;
    if (id === 'drone' && g.deployDelay) continue;
    if (g.survival && g.flights.length >= towerLimit * lanes) continue;
    const performance = toolPerformance(g, id, g.level, g.survival?.drillers.includes(i - 1));
    const needed = Math.ceil(performance.reach / span);
    if (!nearby || needed > depth) {
      depth = needed;
      nearby = targets(g, depth)
        .filter((b) => isOre(b.kind))
        .sort(
          (a, b) =>
            Number(b.id === g.priority) - Number(a.id === g.priority) ||
            distance(g.position, a) - distance(g.position, b),
        );
    }
    const candidates = nearby.filter(
      (b) =>
        canTarget(g, id, performance.n + 1, b.kind) &&
        remaining(g, b) > 0 &&
        distance(g.position, b) <= performance.reach,
    );
    const rocks =
      id === 'drone'
        ? prospect(g, candidates, i - 1)
        : candidates.slice(0, Math.max(performance.targets, performance.shots));
    if (!clock) g.aim = rocks[0] ?? null;
    if (flies(id)) {
      for (let shot = 0; shot < performance.shots && rocks.length; shot++) {
        const rock = rocks[shot % rocks.length];
        if (rock) fire(g, id, i - 1, rock, performance.n, g.survival ? lane : shot);
      }
    } else
      for (const b of rocks) {
        if (!isOre(b.kind)) continue;
        const element = mineralById[b.kind].metal;
        const special =
          (id === 'ferrous' && element === 'iron') ||
          (id === 'induction' && element === 'copper') ||
          (id === 'prism' && element === 'titanium');
        chip(g, b, special ? performance.bonus : performance.count, i - 1, id, performance.n);
      }
    // Carry fractional reload time so very fast upgrades still change throughput at 30 Hz.
    let delay = 0.2;
    if (rocks.length) {
      if (g.survival) g.survival.nextBot = (clock + 1) % capacity;
      const period = performance.period / (1 + bonus(g, 'miningDrone'));
      delay = (id === 'drone' ? stagger(g, i - 1, period) : period) + Math.max(left, -dt);
    }
    if (clock) g.timers[clock] = delay;
    else g.cooldown = delay;
  }
  for (let i = g.fragments.length - 1; i >= 0; i--) {
    const bit = g.fragments[i];
    if (!bit) continue;
    const d = distance(g.position, bit);
    if (!bit.caught && d > magnetRadius(g.level)) continue;
    bit.caught = true;
    if (d < 10 + dt * 530) {
      collect(g, bit.item, bit.count ?? 1);
      g.fragments.splice(i, 1);
    } else {
      bit.x += ((g.position.x - bit.x) * 530 * dt) / d;
      bit.y += ((g.position.y - bit.y) * 530 * dt) / d;
    }
  }
}
