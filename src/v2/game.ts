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
  miners,
  starter,
} from './miners.ts';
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
  vicinity,
} from './space.ts';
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
  timers: number[];
  hits: { body: Body; time: number; slot: number; before: number; count: number }[];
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
export function order(g: Game, id: Upgrade, bay: number) {
  const { level, slots, mounts } = planned(g);
  if (available(level, slots, id, g.credits)) return false;
  if (isMiner(id)) {
    if (mounts[bay] !== null) return false;
  } else if (needsSlot(level, id)) {
    if (id === 'room' ? bay !== slots.length : slots[bay] !== null) return false;
  } else if (machine(id) && slots[bay] !== id) return false;
  g.credits -= price(level, id);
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
export const remaining = (g: Game, b: Body) => g.remaining[b.id] ?? b.stock;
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
export function targets(g: Game) {
  return vicinity(g.position).filter((b) => b.kind === 'survey' || remaining(g, b) > 0);
}
export function rockSize(fraction: number) {
  return fraction > 0 ? 0.12 + 0.88 * Math.pow(fraction, 0.64) : 0;
}
function extract(g: Game, dt: number) {
  g.hits = g.hits.filter((h) => g.time - h.time < 0.82);
  g.receipts = g.receipts.filter((h) => g.time - h.time < 1.65);
  let nearby: Body[] | undefined;
  for (const [i, id] of [null, ...g.mounts].entries()) {
    if (i && !id) continue;
    const left = (i ? (g.timers[i] ?? 0) : g.cooldown) - dt;
    if (i) g.timers[i] = left;
    else g.cooldown = left;
    if (left > 0) continue;
    const tool = id ? miners[id] : starter;
    nearby ??= targets(g)
      .filter((b) => isOre(b.kind))
      .sort(
        (a, b) =>
          Number(b.id === g.priority) - Number(a.id === g.priority) ||
          distance(g.position, a) - distance(g.position, b),
      );
    const rocks = nearby
      .filter(
        (b) => remaining(g, b) > 0 && distance(g.position, b) <= tool.reach + g.level.magnet * 55,
      )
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
      const before = remaining(g, b);
      const count = Math.min(before, requested);
      g.hits.push({ body: b, time: g.time, slot: i - 1, before, count });
      g.remaining[b.id] = before - count;
      g.mined += count;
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
    const delay = rocks.length
      ? tool.period / (1 + 0.2 * g.level.cannon + Math.min(0.4, Math.floor(g.mined / 100) * 0.05))
      : 0.2;
    if (i) g.timers[i] = delay;
    else g.cooldown = delay;
  }
  for (let i = g.fragments.length - 1; i >= 0; i--) {
    const bit = g.fragments[i];
    if (!bit) continue;
    const d = distance(g.position, bit);
    if (d < 10 + dt * 530) {
      g.stock[bit.item]++;
      const recent = g.receipts.find((r) => r.item === bit.item && g.time - r.time < 0.32);
      if (recent) recent.count++;
      else g.receipts.push({ time: g.time, item: bit.item, count: 1 });
      g.fragments.splice(i, 1);
    } else {
      bit.x += ((g.position.x - bit.x) * 530 * dt) / d;
      bit.y += ((g.position.y - bit.y) * 530 * dt) / d;
    }
  }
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
  const response = steer === 0 || Math.sign(steer) !== Math.sign(g.spin) ? 8 : 4.5;
  g.spin += (steer * maxTurnRate - g.spin) * (1 - Math.exp(-dt * response));
  g.spin = Math.max(-maxTurnRate, Math.min(maxTurnRate, g.spin));
  g.angle += g.spin * dt;
  g.thrust = input.brake ? 0 : input.throttle;
  if (input.brake) {
    const v = Math.hypot(g.velocity.x, g.velocity.y);
    const factor = v > 0 ? Math.max(0, 1 - (speed * 1.7 * dt) / v) : 0;
    g.velocity.x *= factor;
    g.velocity.y *= factor;
  } else if (g.thrust) {
    const gain = 1 - Math.exp(-dt * 1.65);
    g.velocity.x += (speed * g.thrust * Math.cos(g.angle) - g.velocity.x) * gain;
    g.velocity.y += (speed * g.thrust * Math.sin(g.angle) - g.velocity.y) * gain;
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
