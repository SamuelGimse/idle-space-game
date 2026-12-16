import {
  available,
  equipment,
  machine,
  needsSlot,
  type Order,
  price,
  type Upgrade,
} from './equipment.ts';
import {
  cargo,
  type Factory,
  items,
  manage,
  recipes,
  unload,
} from './industry.ts';
import {
  emptyMounts,
  isMiner,
  type Miner,
} from './miners.ts';
import {
  extract,
  type MiningFlight,
  remaining,
} from './mining.ts';
import type {
  Ore,
} from './space.ts';
import {
  type Body,
  cell,
  distance,
  isOre,
  type Point,
  sector,
} from './space.ts';
export { remaining, rockSize, targets } from './mining.ts';
type Mission = { target: Body; left: number; total: number };
export type Game = Factory & {
  version: 2;
  position: Point;
  velocity: Point;
  angle: number;
  spin: number;
  time: number;
  thrust: number;
  order: Order | null;
  queue: Order[];
  missions: Mission[];
  archive: string[];
  remaining: Record<string, number>;
  priority: string;
  aim: Body | null;
  cooldown: number;
  mined: number;
  design: number;
  odysseyEdition?: boolean;
  mounts: (Miner | null)[];
  stowed: Miner[];
  flights: MiningFlight[];
  timers: number[];
  hits: { tool?: Miner; body: Body; time: number; slot: number; before: number; count: number }[];
  receipts: { time: number; item: Ore; count: number }[];
  notice: string;
  until: number;
  visited: string[];
  zoom: number;
};
export const saveKey = 'idle-space-game.flight2.prototype.1';
export function newGame(): Game {
  return {
    version: 2,
    position: { x: 0, y: 0 },
    velocity: { x: 0, y: 0 },
    angle: 0,
    spin: 0,
    thrust: 0,
    time: 0,
    research: 0,
    quote: 0,
    order: null,
    queue: [],
    missions: [],
    archive: [],
    remaining: {},
    priority: '',
    aim: null,
    cooldown: 0,
    mined: 0,
    design: 0,
    odysseyEdition: true,
    mounts: emptyMounts(),
    flights: [],
    stowed: [],
    timers: Array<number>(emptyMounts().length + 1).fill(0),
    hits: [],
    receipts: [],
    notice: '',
    until: 0,
    visited: ['0,0'],
    zoom: 1,
    level: {
      smelter: 0,
      press: 0,
      assembly: 0,
      solar: 0,
      cells: 0,
      reactor: 0,
      engine: 0,
      cannon: 0,
      pellet: 0,
      bounce: 0,
      bomb: 0,
      seeker: 0,
      drone: 0,
      dart: 0,
      saw: 0,
      vortex: 0,
      beam: 0,
      lance: 0,
      splitter: 0,
      arc: 0,
      ferrous: 0,
      induction: 0,
      sonic: 0,
      prism: 0,
      flare: 0,
      rift: 0,
      magnet: 0,
      room: 0,
      pod: 0,
    },
    slots: [null, null],
    bots: [null],
    batches: {},
    stock: cargo(),
    pod: cargo(),
    trip: 0,
    sell: [...items],
    processed: 0,
    sales: 0,
    credits: 0,
    turn: 0,
    travelTime: 0,
    fragments: [],
  };
}
export function restore(raw: string | null) {
  if (raw) {
    const game = JSON.parse(raw) as Game;
    if (
      game.version !== 2 ||
      !game.position ||
      !game.level ||
      !Array.isArray(game.bots) ||
      !game.slots ||
      !game.stock
    )
      throw new Error('Unknown flight save');
    game.level = { ...newGame().level, ...game.level };
    if (!game.odysseyEdition) {
      game.design = 0;
      game.odysseyEdition = true;
    }
    game.design ??= 0;
    game.queue ??= [];
    if (!game.mounts) {
      game.mounts = emptyMounts();
      if (game.level.beam) game.mounts[0] = 'beam';
      if (game.order?.id === 'beam') game.order.bay = 0;
    }
    game.timers ??= Array<number>(game.mounts.length + 1).fill(0);
    game.flights ??= [];
    game.stowed ??= [];
    game.hits ??= [];
    game.receipts ??= [];
    game.spin = Math.max(-maxTurnRate, Math.min(maxTurnRate, game.spin));
    return game;
  }
  return newGame();
}
export function note(g: Game, text: string) {
  g.notice = text;
  g.until = g.time + 4;
}
type Layout = Pick<Game, 'level' | 'slots' | 'mounts'>;
function install(layout: Layout, { id, bay }: Order) {
  if (isMiner(id)) layout.mounts[bay] = id;
  if (id === 'room') layout.slots.push(null);
  if (machine(id) && !layout.level[id]) layout.slots[bay] = id;
  layout.level[id]++;
}
// Reserve against the layout the mechanics will find on arrival. Only
// production() changes live capacity or starts operating a new machine.
export function planned(g: Game): Layout {
  const layout = { level: { ...g.level }, slots: [...g.slots], mounts: [...g.mounts] };
  if (g.order) install(layout, g.order);
  for (const task of g.queue) install(layout, task);
  return layout;
}
export function stow(g: Game, bay: number) {
  const id = g.mounts[bay];
  if (!id) return;
  g.stowed.push(id);
  g.mounts[bay] = null;
  g.level[id] = 0;
  g.timers[bay + 1] = 0;
  note(g, equipment[id].name + ' stored · Refit for free in Build');
}
export function order(g: Game, id: Upgrade, bay: number) {
  const { level, slots, mounts } = planned(g);
  const stored = isMiner(id) && g.stowed.includes(id);
  if (available(level, slots, id, stored ? Infinity : g.credits)) return false;
  if (isMiner(id)) {
    if (mounts[bay] !== null) return false;
  } else if (needsSlot(level, id)) {
    if (id === 'room' ? bay !== slots.length : slots[bay] !== null) return false;
  } else if (machine(id) && slots[bay] !== id) return false;
  if (stored) g.stowed = g.stowed.filter((m) => m !== id);
  else g.credits -= price(level, id);
  const task = { id, bay, left: 12 };
  if (g.order) {
    g.queue.push(task);
    note(g, 'Queued · ' + equipment[id].name);
  } else {
    g.order = task;
    note(g, 'Mechanics inbound · ' + equipment[id].name);
  }
  return true;
}
export function wreckSignal(g: Game) {
  const c = cell(g.position);
  return sector(c.x, c.y).some((b) => b.kind === 'wreck' && remaining(g, b) > 0);
}
export function launch(g: Game, b: Body) {
  if (
    isOre(b.kind) ||
    !remaining(g, b) ||
    distance(g.position, b) > 460 ||
    g.missions.some((m) => m.target.kind === b.kind)
  )
    return false;
  const total = b.kind === 'planet' ? 75 : b.kind === 'wreck' ? 38 : 20;
  if (b.kind !== 'survey') g.remaining[b.id] = remaining(g, b) - 1;
  g.missions.push({ target: b, left: total, total });
  note(g, b.kind === 'planet' ? 'Planet probe launched' : 'Survey bot dispatched');
  return true;
}
function explore(g: Game, dt: number) {
  for (const mission of g.missions) {
    mission.left -= dt;
    if (mission.left > 0) continue;
    const b = mission.target;
    if (b.kind === 'wreck') {
      g.bots.push(null);
      note(g, 'Recovered a helper bot · Crew of ' + g.bots.length);
    } else if (b.kind === 'planet') {
      g.stock.copper += 12;
      g.stock.titanium += 6;
      note(g, 'Probe returned · 12 copper and 6 titanium');
    } else {
      g.remaining[b.id] = 0;
      g.research += 10;
      g.archive.push(b.name + ' · ' + b.id.split('/')[0]);
      note(g, 'Survey complete · ' + b.name);
    }
  }
  g.missions = g.missions.filter((m) => m.left > 0);
}
export const range = (g: Game) => 420 + g.level.magnet * 55;
export function surveyStatus(g: Game, b: Body) {
  if (b.kind !== 'survey') return '';
  const mission = g.missions.find((m) => m.target.id === b.id);
  if (mission) return 'Scanning · ' + Math.ceil(mission.left) + 's';
  return remaining(g, b) === 0 ? 'Surveyed' : '';
}
function production(g: Game, dt: number) {
  if (g.order) {
    g.order.left -= dt;
    if (g.order.left <= 0) {
      const { id } = g.order;
      install(g, g.order);
      const recipe = recipes.find((r) => r.id === id && r.min === g.level[id]);
      if (recipe) g.sell = g.sell.filter((i) => !recipe.input.includes(i));
      g.order = g.queue.shift() ?? null;
      unload(g);
      note(g, equipment[id].name + ' installed');
    }
  }
  const paid = manage(g, dt);
  if (paid) note(g, 'Pod returned  ·  +' + paid + ' credits');
}
export const maxTurnRate = 0.92;
export type Controls = { turn: number; throttle: number; brake: boolean; heading?: number };
export function tick(g: Game, input: Controls, dt: number) {
  g.time += dt;
  const speed = 155 + g.level.engine * 30;
  const delta = (input.heading ?? g.angle) - g.angle;
  const steer =
    input.heading === undefined
      ? input.turn
      : Math.max(-1, Math.min(1, Math.atan2(Math.sin(delta), Math.cos(delta)) * 2));
  // Ease into a turn, then settle promptly when the player lets go.
  const response = steer === 0 || Math.sign(steer) !== Math.sign(g.spin) ? 12 : 4.5;
  g.spin += (steer * maxTurnRate - g.spin) * (1 - Math.exp(-dt * response));
  g.spin = Math.max(-maxTurnRate, Math.min(maxTurnRate, g.spin));
  g.angle += g.spin * dt;
  g.thrust = input.brake ? 0 : input.throttle;
  if (input.brake) {
    const v = Math.hypot(g.velocity.x, g.velocity.y);
    const factor = v > 0 ? Math.max(0, 1 - (speed * 1.7 * dt) / v) : 0;
    g.velocity.x *= factor;
    g.velocity.y *= factor;
  } else {
    // Damp sideways slip faster than forward motion, including while coasting through a turn.
    const c = Math.cos(g.angle),
      s = Math.sin(g.angle);
    const forward = c * g.velocity.x + s * g.velocity.y;
    const sideways = (c * g.velocity.y - s * g.velocity.x) * Math.exp(-dt * 6.5);
    const along = g.thrust
      ? forward + (speed * g.thrust - forward) * (1 - Math.exp(-dt * 2.25))
      : Math.sign(forward) *
        Math.max(0, Math.abs(forward) * Math.exp(-dt * 0.65) - speed * dt * 0.07);
    g.velocity.x = along * c - sideways * s;
    g.velocity.y = along * s + sideways * c;
    if (!g.thrust && Math.hypot(g.velocity.x, g.velocity.y) < 0.05) {
      g.velocity.x = 0;
      g.velocity.y = 0;
    }
  }
  g.position.x += g.velocity.x * dt;
  g.position.y += g.velocity.y * dt;
  const c = cell(g.position);
  const key = c.x + ',' + c.y;
  if (!g.visited.includes(key)) g.visited.push(key);
  extract(g, dt);
  production(g, dt);
  explore(g, dt);
}
