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
  missions: Mission[];
  archive: string[];
  remaining: Record<string, number>;
  priority: string;
  aim: Body | null;
  cooldown: number;
  mined: number;
  flash: number;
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
    missions: [],
    archive: [],
    remaining: {},
    priority: '',
    aim: null,
    cooldown: 0,
    mined: 0,
    flash: 0,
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
    game.level.cells ??= 0;
    return game;
  }
  return newGame();
}
export function note(g: Game, text: string) {
  g.notice = text;
  g.until = g.time + 4;
}
export function order(g: Game, id: Upgrade, bay: number) {
  if (g.order || available(g.level, g.slots, id, g.credits)) return false;
  if (needsSlot(g.level, id)) {
    if (id === 'room' ? bay !== g.slots.length : g.slots[bay] !== null) return false;
  }
  g.credits -= price(g.level, id);
  g.order = { id, bay, left: 12 };
  note(g, 'Mechanics inbound · ' + equipment[id].name);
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
  g.remaining[b.id] = remaining(g, b) - 1;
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
      g.research += 10;
      g.archive.push(b.name + ' · ' + b.id.split('/')[0]);
      note(g, 'Survey complete · ' + b.name);
    }
  }
  g.missions = g.missions.filter((m) => m.left > 0);
}
export const range = (g: Game) => 420 + g.level.magnet * 55;
export function targets(g: Game) {
  return vicinity(g.position).filter((b) => remaining(g, b) > 0);
}
function extract(g: Game, dt: number) {
  g.flash = Math.max(0, g.flash - dt);
  g.cooldown -= dt;
  if (g.cooldown <= 0) {
    const nearby = targets(g)
      .filter((b) => isOre(b.kind) && distance(g.position, b) <= range(g))
      .sort((a, b) => distance(g.position, a) - distance(g.position, b));
    const b = nearby.find((a) => a.id === g.priority) ?? nearby[0];
    g.aim = b ?? null;
    if (b && isOre(b.kind)) {
      g.flash = 0.38;
      const count = Math.min(remaining(g, b), 1 + g.level.beam);
      g.remaining[b.id] = remaining(g, b) - count;
      g.mined += count;
      for (let n = 0; n < count; n++)
        g.fragments.push({ item: b.kind, x: b.x + n * 16, y: b.y - n * 16 });
      g.cooldown =
        1.85 / (1 + 0.2 * g.level.cannon + Math.min(0.4, Math.floor(g.mined / 100) * 0.05));
    } else g.cooldown = 0.2;
  }
  for (let i = g.fragments.length - 1; i >= 0; i--) {
    const bit = g.fragments[i];
    if (!bit) continue;
    const d = distance(g.position, bit);
    if (d < 10 + dt * 530) {
      g.stock[bit.item]++;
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
      const { id, bay } = g.order;
      if (id === 'room') g.slots.push(null);
      if (machine(id) && !g.level[id]) g.slots[bay] = id;
      g.level[id]++;
      const recipe = recipes.find((r) => r.id === id && r.min === g.level[id]);
      if (recipe) g.sell = g.sell.filter((i) => !recipe.input.includes(i));
      g.order = null;
      unload(g);
      note(g, equipment[id].name + ' installed');
    }
  }
  const paid = manage(g, dt);
  if (paid) note(g, 'Pod returned  ·  +' + paid + ' credits');
}
export type Controls = { turn: number; throttle: number; brake: boolean; heading?: number };
export function tick(g: Game, input: Controls, dt: number) {
  g.time += dt;
  const speed = 155 + g.level.engine * 30;
  const delta = (input.heading ?? g.angle) - g.angle;
  const steer =
    input.heading === undefined
      ? input.turn
      : Math.max(-1, Math.min(1, Math.atan2(Math.sin(delta), Math.cos(delta)) * 2));
  g.spin += (steer * 2.15 - g.spin) * (1 - Math.exp(-dt * 9));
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
