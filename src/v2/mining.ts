import type {
  Game,
} from './game.ts';
import {
  flies,
  type FlightTool,
  type Miner,
  miners,
  points,
  starter,
} from './miners.ts';
import {
  gain,
  stage,
  trained,
} from './progression.ts';
import {
  type Body,
  distance,
  isOre,
  type Ore,
  type Point,
  vicinity,
} from './space.ts';
export const remaining = (g: Game, b: Body) => g.remaining[b.id] ?? b.stock;

// All positions, cargo and countdowns live in the save, independent of renderer or frame rate.
export type MiningFlight = Point & {
  kind: FlightTool;
  slot: number;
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
function collect(g: Game, item: Ore, count: number) {
  if (!count) return;
  g.stock[item] += count;
  const recent = g.receipts.find((r) => r.item === item && g.time - r.time < 0.32);
  if (recent) recent.count += count;
  else g.receipts.push({ time: g.time, item, count });
}
function chip(g: Game, b: Body, requested: number, slot: number, tool: Miner | null) {
  if (!isOre(b.kind)) return 0;
  const before = remaining(g, b),
    count = Math.min(before, requested);
  if (!count) return 0;
  g.hits.push({ body: b, time: g.time, slot, before, count, ...(tool ? { tool } : {}) });
  g.remaining[b.id] = before - count;
  g.mined += count;
  gain(g, count, count * 0.1);
  if (tool !== 'drone') {
    for (let n = 0; n < count; n++) {
      const angle = n * 2.4 + g.time,
        r = b.radius * 0.61 * rockSize(before / b.stock);
      g.fragments.push({
        item: b.kind,
        x: b.x + r * Math.cos(angle),
        y: b.y + r * Math.sin(angle),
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
  f.duration = Math.max(0.24, distance(f, b) / speeds[f.kind]);
  f.heading = Math.atan2(b.y - f.y, b.x - f.x);
}
function fire(g: Game, kind: FlightTool, slot: number, body: Body) {
  const mount = points[slot];
  if (!mount) return;
  const dx = mount.x * 0.72 * (g.design ? 0.75 : 0.84),
    dy = -mount.y * 0.72 * (g.design ? 0.46 : 0.51);
  const c = Math.cos(g.angle),
    s = Math.sin(g.angle);
  const f: MiningFlight = {
    kind,
    slot,
    body,
    phase: 'out',
    start: g.position,
    elapsed: 0,
    duration: 0,
    visited: [],
    pulses: 0,
    cargo: 0,
    heading: 0,
    x: g.position.x + c * dx - s * dy,
    y: g.position.y + s * dx + c * dy,
  };
  flyTo(f, body);
  g.flights.push(f);
}
function rocksNear(g: Game, origin: Point, radius: number) {
  return vicinity(origin)
    .filter((b) => isOre(b.kind) && remaining(g, b) > 0 && distance(origin, b) <= radius)
    .sort((a, b) => distance(origin, a) - distance(origin, b));
}
function updateFlight(g: Game, f: MiningFlight, dt: number) {
  f.elapsed += dt;
  const { kind, slot } = f;
  if (f.phase === 'home') {
    const d = distance(f, g.position);
    if (d < 12 + dt * 480) {
      if (isOre(f.body.kind)) collect(g, f.body.kind, f.cargo);
      return false;
    }
    f.heading = Math.atan2(g.position.y - f.y, g.position.x - f.x);
    f.x += Math.cos(f.heading) * dt * 480;
    f.y += Math.sin(f.heading) * dt * 480;
    return true;
  }
  if (f.phase === 'out') {
    if (
      kind === 'seeker' &&
      (remaining(g, f.body) === 0 ||
        (g.priority && g.priority !== f.body.id && !f.visited.includes(g.priority)))
    ) {
      const choices = rocksNear(g, f, toolPerformance(g, 'seeker').reach);
      const chosen =
        choices.find((b) => b.id === g.priority) ?? (remaining(g, f.body) ? undefined : choices[0]);
      if (g.priority) f.visited.push(g.priority);
      if (chosen) flyTo(f, chosen);
      else if (!remaining(g, f.body)) return false;
    }
    const t = Math.min(1, f.elapsed / f.duration),
      a = f.start,
      b = f.body;
    const curve =
      kind === 'seeker'
        ? 0.23 * Math.sin(Math.PI * t)
        : kind === 'drone'
          ? -0.1 * Math.sin(Math.PI * t)
          : 0;
    const x = a.x + (b.x - a.x) * t - (b.y - a.y) * curve,
      y = a.y + (b.y - a.y) * t + (b.x - a.x) * curve;
    f.heading = Math.atan2(y - f.y, x - f.x);
    f.x = x;
    f.y = y;
    if (t < 1) return true;
    f.elapsed = 0;
    f.phase = 'work';
    if (kind === 'bomb') {
      for (const other of rocksNear(g, b, 480))
        if (other.id !== b.id) chip(g, other, 3, slot, kind);
    }
    if (kind === 'pellet' || kind === 'seeker' || kind === 'bomb' || kind === 'bounce') {
      chip(g, b, miners[kind].count, slot, kind);
      if (kind !== 'bounce') return false;
      f.visited.push(b.id);
      const next = rocksNear(g, b, 810).find((o) => !f.visited.includes(o.id));
      if (!next || f.visited.length >= 3) return false;
      flyTo(f, next);
      return true;
    }
  }
  const b = f.body;
  if (kind === 'dart') {
    if (!remaining(g, b)) return false;
    if (f.elapsed + 1e-8 < 3) return true;
    chip(g, b, miners.dart.count, slot, kind);
    return false;
  }
  if (kind === 'drone') {
    if (f.elapsed < 1.35 && remaining(g, b) > 0) return true;
    f.cargo = chip(g, b, miners.drone.count, slot, kind);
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
    if (f.elapsed + 1e-8 >= (f.pulses + 1) * 0.5) {
      chip(g, b, 1, slot, kind);
      f.pulses++;
    }
    return remaining(g, b) > 0 && f.pulses < 4;
  }
  if (kind === 'vortex' && f.elapsed + 1e-8 >= (f.pulses + 1) * 0.72) {
    for (const nearby of rocksNear(g, b, 530).slice(0, 4)) chip(g, nearby, 1, slot, kind);
    f.pulses++;
  }
  return f.pulses < 3;
}
export function targets(g: Game, depth = 1) {
  const scanning = g.missions.find((m) => m.target.kind === 'survey')?.target.id;
  return vicinity(g.position, depth, (id) => id === scanning || g.remaining[id] === 0).filter(
    (b) => b.kind === 'survey' || remaining(g, b) > 0,
  );
}
export function rockSize(fraction: number) {
  return fraction > 0 ? 0.12 + 0.88 * Math.pow(fraction, 0.64) : 0;
}
export function toolPerformance(g: Game, id: Miner | null) {
  const tool = id ? miners[id] : starter;
  const tier = id ? Math.max(0, g.level[id] - 1) : g.level.drill;
  return {
    reach: tool.reach + g.level.magnet * 55 + tier * 30,
    period:
      tool.period /
      (1 +
        0.2 * g.level.cannon +
        trained('mining', g.mined) * 0.05 +
        stage(g.career.points.extraction) * 0.05 +
        tier * 0.18),
  };
}
export function extract(g: Game, dt: number) {
  if (g.flights.length) g.flights = g.flights.filter((f) => updateFlight(g, f, dt));
  g.hits = g.hits.filter((h) => g.time - h.time < 0.82);
  g.receipts = g.receipts.filter((h) => g.time - h.time < 1.65);
  let nearby: Body[] | undefined;
  for (const [i, id] of [null, ...g.mounts].entries()) {
    if (i && !id) continue;
    const left = (i ? (g.timers[i] ?? 0) : g.cooldown) - dt;
    if (i) g.timers[i] = left;
    else g.cooldown = left;
    if (left > 0 || (id && flies(id) && g.flights.some((f) => f.slot === i - 1))) continue;
    const tool = id ? miners[id] : starter;
    const performance = toolPerformance(g, id);
    nearby ??= targets(g)
      .filter((b) => isOre(b.kind))
      .sort(
        (a, b) =>
          Number(b.id === g.priority) - Number(a.id === g.priority) ||
          distance(g.position, a) - distance(g.position, b),
      );
    const rocks = nearby
      .filter((b) => remaining(g, b) > 0 && distance(g.position, b) <= performance.reach)
      .slice(0, id === 'rift' ? 3 : id === 'arc' ? 2 : 1);
    if (!i) g.aim = rocks[0] ?? null;
    for (const b of rocks) {
      if (!isOre(b.kind)) continue;
      const special =
        (id === 'ferrous' && b.kind === 'iron') ||
        (id === 'induction' && b.kind === 'copper') ||
        (id === 'prism' && b.kind === 'titanium');
      const requested = special
        ? 4
        : tool.count + (id === 'flare' ? Math.floor(g.level.solar / 2) : 0);
      if (id && flies(id)) fire(g, id, i - 1, b);
      else chip(g, b, requested, i - 1, id);
    }
    const delay = rocks.length ? performance.period : 0.2;
    if (i) g.timers[i] = delay;
    else g.cooldown = delay;
  }
  for (let i = g.fragments.length - 1; i >= 0; i--) {
    const bit = g.fragments[i];
    if (!bit) continue;
    const d = distance(g.position, bit);
    if (d < 10 + dt * 530) {
      collect(g, bit.item, 1);
      g.fragments.splice(i, 1);
    } else {
      bit.x += ((g.position.x - bit.x) * 530 * dt) / d;
      bit.y += ((g.position.y - bit.y) * 530 * dt) / d;
    }
  }
}
