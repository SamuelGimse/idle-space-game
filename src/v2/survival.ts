import {
  spaceFraction,
} from '../sim/spaceCoordinates.ts';
import type {
  Game,
} from './game.ts';
import {
  distance,
  type Point,
} from './space.ts';

export const modules = {
  rail: [
    'Coil accelerator',
    '+6 damage per hit',
    'M3 17 17 3l4 4-14 14Z M5 5h5M5 5v5M19 19h-5M19 19v-5',
  ],
  reload: ['Flux capacitor', 'Fire 22% faster', 'M14 2 4 14h7l-1 8 10-12h-7Z'],
  split: [
    'Split barrel',
    '+1 target per volley',
    'M12 22V8M3 4l6 1-5 5ZM21 4l-6 1 5 5ZM12 19 5 7M12 19l7-12M9 6l3-4 3 4',
  ],
  blast: [
    'Shock ring',
    'Release a damaging pulse every 5s. Higher tiers increase damage and reach.',
    'M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3 3M16 16l3 3M5 19l3-3M16 8l3-3',
  ],
  chain: [
    'Arc relay',
    'Bolt hits arc to one more nearby enemy',
    'M2 15l6-8 6 10 8-9M7 7h2v2H7ZM13 16h2v2h-2Z',
  ],
  hull: [
    'Hull plating',
    '+25 max hull and repair 40 HP',
    'M12 2 3 6v6l3 6 6 4 6-4 3-6V6ZM8 12h8M12 8v8',
  ],
  shield: [
    'Ion shield',
    'Absorb 20 more damage. Recharges after 4s without a hit.',
    'M12 2 3 6v6l3 6 6 4 6-4 3-6V6ZM12 6v12',
  ],
  field: [
    'Tractor lens',
    '+140 collection range and +60 firing range',
    'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M12 8l4 4-4 4-4-4Z',
  ],
  drive: ['Vector drive', '+14% thrust speed and +12% turn speed', 'M4 21 12 3l8 18-8-4ZM12 17v5'],
} as const;
export type ModuleId = keyof typeof modules;
export type EnemyType = 'hound' | 'lancer' | 'ram' | 'warden';
export type Enemy = Point & {
  id: number;
  kind: EnemyType;
  hp: number;
  max: number;
  radius: number;
  heading: number;
  cool: number;
  flash: number;
};
type Shot = Point & {
  vx: number;
  vy: number;
  life: number;
  damage: number;
  enemy: boolean;
  target?: number;
};
type Effect = Point & {
  kind: 'burst' | 'pulse' | 'arc' | 'hit';
  life: number;
  radius: number;
  end?: Point;
};
export type Run = {
  time: number;
  kills: number;
  best: number;
  bestKills: number;
  round: number;
  level: number;
  xp: number;
  hp: number;
  shield: number;
  hurt: number;
  spawn: number;
  serial: number;
  seed: number;
  bearing: number;
  reload: number;
  pulse: number;
  nextBoss: number;
  levels: Record<ModuleId, number>;
  offers: ModuleId[];
  enemies: Enemy[];
  shots: Shot[];
  scrap: (Point & { value: number; age: number })[];
  effects: Effect[];
};
export function newRun(previous?: Run): Run {
  return {
    time: 0,
    kills: 0,
    best: previous?.best ?? 0,
    bestKills: previous?.bestKills ?? 0,
    round: (previous?.round ?? 0) + 1,
    level: 1,
    xp: 0,
    hp: 100,
    shield: 0,
    hurt: 0,
    spawn: 0,
    serial: 0,
    seed: Math.floor(Math.random() * 1e8),
    bearing: 0,
    reload: 0,
    pulse: 0,
    nextBoss: 60,
    levels: {
      rail: 0,
      reload: 0,
      split: 0,
      blast: 0,
      chain: 0,
      hull: 0,
      shield: 0,
      field: 0,
      drive: 0,
    },
    offers: [],
    enemies: [],
    shots: [],
    scrap: [],
    effects: [],
  };
}
export const wave = (r: Run) => 1 + Math.floor(r.time / 20);
export const hull = (r: Run) => 100 + 25 * r.levels.hull;
export const needed = (r: Run) => 4 + Math.floor((r.level - 1) * 1.65);
export const clock = (t: number) =>
  Math.floor(t / 60)
    .toString()
    .padStart(2, '0') +
  '∶' +
  Math.floor(t % 60)
    .toString()
    .padStart(2, '0');
export const blocked = (r: Run) => r.hp <= 0 || !!r.offers.length;
function levelUp(r: Run) {
  if (r.xp < needed(r) || blocked(r)) return;
  r.xp -= needed(r);
  r.level++;
  const pool = (Object.keys(modules) as ModuleId[]).filter(
    (id) => !((id === 'split' || id === 'drive' || id === 'chain') && r.levels[id] >= 5),
  );
  for (let i = 0; i < 3; i++) {
    const index = Math.floor(pool.length * spaceFraction(r.seed, r.level, 452 + i));
    const pick = pool.splice(index, 1)[0];
    if (pick) r.offers.push(pick);
  }
}
export function equip(r: Run, id: ModuleId) {
  if (!r.offers.includes(id) || r.hp <= 0) return;
  r.levels[id]++;
  if (id === 'hull') r.hp = Math.min(hull(r), r.hp + 40);
  if (id === 'shield') r.shield = 20 * r.levels.shield;
  if (id === 'blast') r.pulse = 0;
  r.offers = [];
  levelUp(r);
}
function spawn(r: Run, p: Point, boss: boolean) {
  const id = ++r.serial;
  const n = wave(r);
  const type = spaceFraction(r.seed, id, 915);
  const kind = boss
    ? 'warden'
    : n >= 2 && type < 0.25
      ? 'lancer'
      : n >= 3 && type > 0.79
        ? 'ram'
        : 'hound';
  const angle =
    (id <= 6
      ? spaceFraction(r.seed, 0, 919) + id / 6 + 0.08 * spaceFraction(r.seed, id, 918)
      : spaceFraction(r.seed, id, 919)) *
    Math.PI *
    2;
  const radius = kind === 'warden' ? 60 : kind === 'ram' ? 32 : kind === 'lancer' ? 22 : 18;
  const hp = Math.round(
    (kind === 'warden' ? 215 : kind === 'ram' ? 51 : kind === 'lancer' ? 24 : 12) *
      (1 + 0.16 * (n - 1)),
  );
  const d = id <= 6 ? 435 + id * 30 : 740;
  r.enemies.push({
    id,
    kind,
    hp,
    max: hp,
    radius,
    heading: angle + Math.PI,
    cool: 2,
    flash: 0,
    x: p.x + Math.cos(angle) * d,
    y: p.y + Math.sin(angle) * d,
  });
}
function effect(r: Run, p: Point, kind: Effect['kind'], radius: number, end?: Point) {
  r.effects.push({
    x: p.x,
    y: p.y,
    kind,
    radius,
    life: kind === 'arc' ? 0.14 : 0.38,
    ...(end ? { end: { x: end.x, y: end.y } } : {}),
  });
}
function hurt(g: Game, r: Run, damage: number) {
  if (r.hurt > 3.32 || !r.hp) return;
  const absorbed = Math.min(damage, r.shield);
  r.shield -= absorbed;
  r.hp = Math.max(0, r.hp - damage + absorbed);
  r.hurt = 4;
  effect(r, g.position, 'hit', 135);
}
function fire(r: Run, p: Point, a: number, damage: number, enemy: boolean, target?: number) {
  const v = enemy ? 235 : 850;
  r.shots.push({
    x: p.x,
    y: p.y,
    vx: v * Math.cos(a),
    vy: v * Math.sin(a),
    life: enemy ? 4 : 1.1 + 0.08 * r.levels.field,
    damage,
    enemy,
    ...(target ? { target } : {}),
  });
}
function hit(e: Enemy, damage: number) {
  e.hp -= damage;
  e.flash = 0.11;
}
function attack(g: Game, r: Run) {
  const p = g.position;
  if (r.reload <= 0) {
    const targets = r.enemies
      .filter((e) => e.hp > 0 && distance(e, p) < 445 + 60 * r.levels.field)
      .sort((a, b) => distance(a, p) - distance(b, p))
      .slice(0, 1 + r.levels.split);
    for (const e of targets) {
      const a = Math.atan2(e.y - p.y, e.x - p.x);
      if (targets[0] === e) r.bearing = a;
      const length = 24;
      fire(
        r,
        { x: p.x + Math.cos(a) * length, y: p.y + Math.sin(a) * length },
        a,
        12 + r.levels.rail * 6,
        false,
        e.id,
      );
    }
    if (targets.length) r.reload = 0.37 / (1 + 0.22 * r.levels.reload);
  }
  if (r.levels.blast && r.pulse <= 0) {
    const range = 230 + 40 * r.levels.blast;
    for (const e of r.enemies) if (distance(e, p) < range) hit(e, 26 * r.levels.blast);
    effect(r, p, 'pulse', range);
    r.pulse = 5;
  }
}
function moveEnemy(g: Game, r: Run, e: Enemy, dt: number) {
  const p = g.position,
    d = distance(p, e);
  const a = Math.atan2(p.y - e.y, p.x - e.x);
  const boss = e.kind === 'warden',
    gun = boss || e.kind === 'lancer';
  e.heading = a;
  e.flash = Math.max(0, e.flash - dt);
  const speed =
    (boss ? 105 + Math.max(0, d - 500) * 0.45 : e.kind === 'ram' ? 81 : 112) +
    Math.min(210, wave(r) * 6);
  const turn =
    gun && d < 380 ? (Math.PI / 2) * (e.id % 2 ? 1 : -1) : 0.23 * Math.sin(e.id + r.time * 2);
  e.x += dt * speed * Math.cos(a + turn);
  e.y += dt * speed * Math.sin(a + turn);
  if (gun && d < 560) {
    e.cool -= dt;
    if (e.cool <= 0) {
      for (let k = boss ? -2 : 0; k <= (boss ? 2 : 0); k++)
        fire(r, e, a + k * 0.21, 12 + wave(r), true);
      e.cool = boss ? 1.95 : 2.65;
    }
  }
  if (d < contact(g, a) + e.radius) {
    hurt(g, r, (e.kind === 'ram' ? 24 : 13) + wave(r));
    e.x -= Math.cos(a) * 100;
    e.y -= Math.sin(a) * 100;
  }
}
function contact(g: Game, a: number) {
  return 1 / Math.hypot(Math.cos(a - g.angle) / 136, Math.sin(a - g.angle) / 57);
}

function bolts(g: Game, r: Run, dt: number) {
  const p = g.position;
  r.shots = r.shots.filter((s) => {
    if (s.target) {
      const lock = r.enemies.find((e) => e.id === s.target && e.hp > 0);
      if (lock) {
        const a = Math.atan2(lock.y - s.y, lock.x - s.x);
        s.vx = 850 * Math.cos(a);
        s.vy = 850 * Math.sin(a);
      }
    }
    s.x += dt * s.vx;
    s.y += dt * s.vy;
    s.life -= dt;
    if (s.enemy) {
      const a = Math.atan2(s.y - p.y, s.x - p.x);
      if (distance(s, p) > contact(g, a)) return s.life > 0;
      hurt(g, r, s.damage);
    } else {
      const target = r.enemies.find((e) => e.hp > 0 && distance(e, s) < e.radius + 6);
      if (!target) return s.life > 0;
      hit(target, s.damage);
      let arcs = r.levels.chain;
      if (arcs)
        for (const e of r.enemies) {
          if (e === target || e.hp <= 0 || distance(target, e) > 255) continue;
          hit(e, s.damage * 0.65);
          effect(r, target, 'arc', 0, e);
          if (--arcs <= 0) break;
        }
    }
    return false;
  });
}
export function survivalTick(g: Game, r: Run, dt: number) {
  if (blocked(r)) return;
  const p = g.position;
  r.time += dt;
  r.hurt = Math.max(0, r.hurt - dt);
  if (!r.hurt) r.shield = Math.min(20 * r.levels.shield, r.shield + dt * 6);
  r.reload -= dt;
  r.pulse -= dt;
  r.spawn -= dt;
  r.effects = r.effects.filter((f) => {
    f.life -= dt;
    return f.life > 0;
  });
  if (r.time >= r.nextBoss) {
    spawn(r, p, true);
    r.nextBoss += 60;
  }
  if (r.spawn <= 0) {
    const count = r.serial === 0 ? 6 : 2 + Math.floor(wave(r) / 5);
    for (let i = 0; i < count && r.enemies.length < 70; i++) spawn(r, p, false);
    r.spawn = Math.max(0.24, 1.55 / (1 + 0.09 * (wave(r) - 1)));
  }
  for (const e of r.enemies) moveEnemy(g, r, e, dt);
  attack(g, r);
  bolts(g, r, dt);
  r.enemies = r.enemies.filter((e) => {
    if (e.hp > 0) return e.kind === 'warden' || distance(e, p) < 1800;
    const value = e.kind === 'warden' ? 12 : e.kind === 'ram' ? 3 : e.kind === 'lancer' ? 2 : 1;
    r.kills++;
    g.credits += value * 12;
    effect(r, e, 'burst', e.radius * 2.4);
    r.scrap.push({ x: e.x, y: e.y, value, age: 0 });
    return false;
  });
  r.scrap = r.scrap.filter((bit) => {
    bit.age += dt;
    const d = distance(bit, p);
    if (d < 88 + dt * 600) {
      r.xp += bit.value;
      return false;
    }
    if (d < 355 + r.levels.field * 140 || bit.value >= 12) {
      bit.x += (dt * 600 * (p.x - bit.x)) / d;
      bit.y += (dt * 600 * (p.y - bit.y)) / d;
    }
    return bit.age < 42;
  });
  r.best = Math.max(r.best, r.time);
  r.bestKills = Math.max(r.bestKills, r.kills);
  levelUp(r);
}
