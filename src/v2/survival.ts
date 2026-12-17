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
    '+3 damage per hit',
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
export type EnemyType = 'hound' | 'ray' | 'ram' | 'warden' | 'brood';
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
  target: number;
};
type Effect = Point & {
  kind: 'burst' | 'pulse' | 'arc' | 'hit';
  source?: EnemyType;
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
    nextBoss: 180,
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
export const wave = (r: Run) => 1 + Math.floor(r.time / 30);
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
export function unlockLevel(id: ModuleId) {
  return id === 'split' ? 4 : id === 'chain' ? 5 : id === 'blast' ? 6 : 1;
}
function levelUp(r: Run) {
  if (r.xp < needed(r) || blocked(r)) return;
  r.xp -= needed(r);
  r.level++;
  const pool = (Object.keys(modules) as ModuleId[]).filter(
    (id) => r.level >= unlockLevel(id) && !maxed(r, id),
  );
  // Always give the pilot a way to improve single-target damage early on.
  if (r.level <= 3) r.offers.push(...pool.splice(pool.indexOf('rail'), 1));
  for (let i = r.offers.length; i < 3; i++) {
    const index = Math.floor(pool.length * spaceFraction(r.seed, r.level, 452 + i));
    const pick = pool.splice(index, 1)[0];
    if (pick) r.offers.push(pick);
  }
}
export function equip(r: Run, id: ModuleId) {
  if (!r.offers.includes(id) || r.hp <= 0) return;
  applyModule(r, id);
  r.offers = [];
  levelUp(r);
}

export function maxed(r: Run, id: ModuleId) {
  return (id === 'split' || id === 'drive' || id === 'chain') && r.levels[id] >= 5;
}
export function combatPrice(r: Run, id: ModuleId) {
  const tier = r.levels[id] + 1;
  return (id === 'split' || id === 'chain' || id === 'blast' ? 220 : 120) * tier * tier;
}
export function buyModule(g: Game, id: ModuleId) {
  const r = g.survival;
  if (!r || blocked(r) || r.level < unlockLevel(id) || maxed(r, id)) return false;
  const cost = combatPrice(r, id);
  if (g.credits < cost) return false;
  g.credits -= cost;
  applyModule(r, id);
  return true;
}
function applyModule(r: Run, id: ModuleId) {
  r.levels[id]++;
  if (id === 'hull') r.hp = Math.min(hull(r), r.hp + 40);
  if (id === 'shield') r.shield = 20 * r.levels.shield;
  if (id === 'blast') r.pulse = 0;
}
export const isBoss = (kind: EnemyType) => kind === 'warden' || kind === 'brood';
export const stone = (kind: EnemyType) => kind === 'ram' || kind === 'warden';
export const nextBossType = (at: number) => (at % 120 === 0 ? 'brood' : 'warden');
export const bossName = (kind: EnemyType) => (kind === 'brood' ? 'BROOD MOTHER' : 'STONE WARDEN');
export const warningTime = 0.72;

// Keep existing runs, including player shots in transit, when retiring the armed vessels.
export function restoreSwarm(r: Run) {
  r.shots = r.shots.filter((s) => !('enemy' in s && s.enemy));
  for (const e of r.enemies) if (String(e.kind) === 'lancer') e.kind = 'ray';
}
const anatomy = {
  hound: { radius: 18, hp: 8, speed: 71, damage: 8, xp: 1 },
  ray: { radius: 23, hp: 11, speed: 96, damage: 10, xp: 1 },
  ram: { radius: 32, hp: 35, speed: 65, damage: 18, xp: 3 },
  warden: { radius: 65, hp: 183, speed: 83, damage: 25, xp: 12 },
  brood: { radius: 56, hp: 165, speed: 86, damage: 21, xp: 12 },
};
function spawn(r: Run, p: Point, kind: EnemyType, angle: number, d: number) {
  const id = ++r.serial;
  const form = anatomy[kind];
  const hp = Math.round(form.hp * (1 + 0.075 * (wave(r) - 1)));
  const radius = form.radius * (isBoss(kind) ? 1 : 0.89 + 0.22 * spaceFraction(r.seed, id, 920));
  r.enemies.push({
    id,
    kind,
    hp,
    max: hp,
    radius,
    heading: angle + Math.PI,
    cool: 1.4 + spaceFraction(r.seed, id, 923),
    flash: 0,
    x: p.x + Math.cos(angle) * d,
    y: p.y + Math.sin(angle) * d,
  });
}

function pack(r: Run, p: Point) {
  const axis = spaceFraction(r.seed, r.serial, 919) * Math.PI * 2;
  const count = Math.min(11, wave(r));
  for (let i = 0; i < count && r.enemies.length < 78; i++) {
    const roll = spaceFraction(r.seed, r.serial, 915);
    const kind =
      i === 0 && r.time >= 105 && roll < 0.32
        ? 'ram'
        : r.time >= 35 && roll < 0.27
          ? 'ray'
          : 'hound';
    const angle =
      axis + (i - (count - 1) / 2) * 0.135 + 0.052 * spaceFraction(r.seed, r.serial, 916);
    const range =
      (r.serial === 0 ? 410 : 540) + (i % 2) * 55 + spaceFraction(r.seed, r.serial, 917) * 65;
    spawn(r, p, kind, angle, range);
  }
  r.spawn = Math.max(0.65, 6.5 / (1 + 0.007 * r.time));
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
const muzzleSpeed = 610;
function fire(r: Run, p: Point, a: number, target: number) {
  r.shots.push({
    x: p.x + Math.cos(a) * 24,
    y: p.y + Math.sin(a) * 24,
    vx: muzzleSpeed * Math.cos(a),
    vy: muzzleSpeed * Math.sin(a),
    life: 1.1 + 0.12 * r.levels.field,
    damage: 3 + r.levels.rail * 3,
    target,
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
      .filter((e) => e.hp > 0 && distance(e, p) < 355 + 60 * r.levels.field)
      .sort((a, b) => distance(a, p) - distance(b, p))
      .slice(0, 1 + r.levels.split);
    for (const e of targets) {
      const a = Math.atan2(e.y - p.y, e.x - p.x);
      if (targets[0] === e) r.bearing = a;
      fire(r, p, a, e.id);
    }
    if (targets.length) r.reload = 0.88 / (1 + 0.22 * r.levels.reload);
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
  const form = anatomy[e.kind];
  e.flash = Math.max(0, e.flash - dt);
  const rhythm = r.time * (e.kind === 'ray' ? 2.3 : 3.8) + e.id * 2.4;
  let speed = form.speed + Math.min(180, wave(r) * 5);
  const catchup = isBoss(e.kind) ? Math.max(0, d - 465) * 0.65 : 0;
  if (stone(e.kind)) {
    // Commit to the direction before lunging so a pilot can dodge across it.
    if (e.cool > warningTime) e.heading = a;
    if (d < 470 || e.cool <= warningTime) e.cool -= dt;
    if (e.cool <= -0.7) e.cool = 2.4;
    else if (e.cool <= 0) speed = 610;
    else if (e.cool <= warningTime) speed = 0;
  } else if (e.kind === 'brood') {
    e.heading = a;
    if (d < 420) e.cool -= dt;
    if (e.cool <= 0) {
      for (let i = 0; i < 6 && r.enemies.length < 78; i++)
        spawn(r, e, 'hound', a + (i * Math.PI) / 3, 94);
      e.cool = 4;
    }
  } else {
    const flank = e.kind === 'ray' ? (e.id % 2 ? 1 : -1) * Math.min(0.94, d / 420) : 0;
    e.heading = a + flank + 0.32 * Math.sin(rhythm);
    speed *= 1 + 0.19 * Math.sin(rhythm * 0.67);
  }
  e.x += dt * (speed + catchup) * Math.cos(e.heading);
  e.y += dt * (speed + catchup) * Math.sin(e.heading);
  if (d < contact(g, a) + e.radius) {
    hurt(g, r, form.damage + Math.floor(wave(r) * 0.7));
    e.x -= Math.cos(a) * 95;
    e.y -= Math.sin(a) * 95;
    if (stone(e.kind)) e.cool = 2.4;
  }
}

// A local grid avoids a full all-pairs pass as packs converge on the hull.
function spread(r: Run) {
  const cells = new Map<string, Enemy[]>();
  for (const e of r.enemies) {
    const x = Math.floor(e.x / 100),
      y = Math.floor(e.y / 100);
    for (let i = x - 1; i <= x + 1; i++)
      for (let j = y - 1; j <= y + 1; j++) {
        const neighbours = cells.get(i + ',' + j);
        if (!neighbours) continue;
        for (const other of neighbours) {
          const d = distance(e, other);
          const gap = 0.86 * (e.radius + other.radius) - d;
          if (gap <= 0) continue;
          const a = Math.atan2(e.y - other.y, e.x - other.x);
          const weight = other.radius / (e.radius + other.radius);
          const dx = gap * Math.cos(a),
            dy = gap * Math.sin(a);
          e.x += dx * weight;
          e.y += dy * weight;
          other.x -= dx * (1 - weight);
          other.y -= dy * (1 - weight);
        }
      }
    const key = x + ',' + y;
    const bucket = cells.get(key);
    if (bucket) bucket.push(e);
    else cells.set(key, [e]);
  }
}
function contact(g: Game, a: number) {
  return 1 / Math.hypot(Math.cos(a - g.angle) / 136, Math.sin(a - g.angle) / 57);
}

function bolts(r: Run, dt: number) {
  r.shots = r.shots.filter((s) => {
    if (s.target) {
      const lock = r.enemies.find((e) => e.id === s.target && e.hp > 0);
      if (lock) {
        const a = Math.atan2(lock.y - s.y, lock.x - s.x);
        s.vx = muzzleSpeed * Math.cos(a);
        s.vy = muzzleSpeed * Math.sin(a);
      }
    }
    s.x += dt * s.vx;
    s.y += dt * s.vy;
    s.life -= dt;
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
    spawn(r, p, nextBossType(r.nextBoss), spaceFraction(r.seed, r.serial, 928) * Math.PI * 2, 710);
    r.nextBoss += 60;
  }
  if (r.spawn <= 0) pack(r, p);
  for (const e of r.enemies) moveEnemy(g, r, e, dt);
  spread(r);
  attack(g, r);
  bolts(r, dt);
  r.enemies = r.enemies.filter((e) => {
    if (e.hp > 0) return isBoss(e.kind) || distance(e, p) < 1800;
    const value = anatomy[e.kind].xp;
    r.kills++;
    g.credits += value * 12;
    r.effects.push({
      kind: 'burst',
      source: e.kind,
      x: e.x,
      y: e.y,
      radius: e.radius * 2.4,
      life: 0.38,
    });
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
