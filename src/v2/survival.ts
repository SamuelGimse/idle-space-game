import {
  spaceFraction,
} from '../sim/spaceCoordinates.ts';
import {
  drift,
  type EnemyType,
  type Faction,
  factions,
  followRoute,
  nextRole,
  type Route,
} from './factions.ts';
import type {
  Game,
} from './game.ts';
import {
  sectionOrigin,
} from './layout.ts';
import {
  distance,
  type Point,
} from './space.ts';
import {
  arsenal,
  bladeAngle,
  bladeCount,
  cadence,
  canOffer,
  emptyItems,
  type ItemId,
  items,
  maxRank,
  miningItems,
  newWeapons,
  weaponDamage,
  type WeaponId,
  weaponIds,
  weaponMounts,
} from './survivalGear.ts';
export type LevelChoice = ItemId | WeaponId;
export function isWeaponChoice(id: LevelChoice): id is WeaponId {
  return Object.hasOwn(arsenal, id);
}
export type { EnemyType };
export type Enemy = Point & {
  id: number;
  kind: EnemyType;
  hp: number;
  max: number;
  radius: number;
  heading: number;
  cool: number;
  flash: number;
  chilled?: number;
  bladeHit?: number;
  route?: Route;
  turn?: number;
};
type Shot = Point & {
  vx: number;
  vy: number;
  life: number;
  damage: number;
  target: number;
  rocket?: number;
  age?: number;
};
type Escort = Point & { heading: number; target: number };
type Effect = Point & {
  kind: 'burst' | 'pulse' | 'arc' | 'hit' | 'beam' | 'pulseLaser' | 'explosion' | 'critical';
  source?: EnemyType;
  life: number;
  radius: number;
  end?: Point;
};
export type Run = {
  faction: Faction;
  arrivals: number;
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
  drillers: number[];
  nextBot: number;
  weapons: Record<WeaponId, number>;
  legacyWeapons?: WeaponId[];
  timers: Partial<Record<WeaponId | number | `wing-${number}`, number>>;
  shells: (Point & { origin?: Point; delay: number; radius: number; damage: number })[];
  strikes: number;
  rush: number;
  flow: { time: number; mined: number; sold: number }[];
  surge: number;
  fired: number;
  lastWeapon: WeaponId;
  nextBoss: number;
  levels: Record<ItemId, number>;
  fittings: ItemId[];
  offers: LevelChoice[];
  enemies: Enemy[];
  escorts: Escort[];
  shots: Shot[];
  scrap: (Point & { value: number; age: number })[];
  effects: Effect[];
};
export function newRun(previous?: Run): Run {
  return {
    faction: previous?.faction ?? 'Orra',
    arrivals: 0,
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
    spawn: 5,
    serial: 0,
    seed: Math.floor(Math.random() * 1e8),
    bearing: 0,
    reload: 0,
    drillers: [],
    nextBot: 0,
    weapons: newWeapons(),
    timers: {},
    shells: [],
    strikes: 0,
    surge: 0,
    rush: 0,
    flow: [],
    fired: 0,
    lastWeapon: 'coil',
    nextBoss: 420,
    levels: emptyItems(),
    fittings: [],
    offers: [],
    enemies: [],
    escorts: [],
    shots: [],
    scrap: [],
    effects: [],
  };
}
export const wave = (r: Run) => 1 + Math.floor(r.time / 70);
export const hull = (r: Run) => 100 + 25 * r.levels.hull;
export const repairRate = (r: Run) => 1 + r.levels.canteen;
// Keep the opening four kills. Each subsequent level increases the cost
// by two more XP than the previous increase as the swarm grows.
export function needed(r: Run) {
  const n = r.level - 1;
  return 4 + n * (n + 3);
}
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
  const pool: LevelChoice[] = (Object.keys(items) as ItemId[]).filter(
    (id) =>
      canOffer(r, id) &&
      r.levels[id] < items[id].limit &&
      (items[id].rarity !== 'Rare' || r.level >= 4),
  );
  for (const id of weaponIds) {
    if (r.weapons[id] > 0 && r.weapons[id] < maxRank) pool.push(id);
  }
  if (r.level <= 3) r.offers.push(...pool.splice(pool.indexOf('rail'), 1));
  if (r.level === 2) r.offers.push(...pool.splice(pool.indexOf('miningSpeed'), 1));
  const weights = { Common: 6, Uncommon: 4, Rare: 2 };
  const weight = (id: LevelChoice) => weights[isWeaponChoice(id) ? 'Common' : items[id].rarity];
  const isMining = (id: LevelChoice) => !isWeaponChoice(id) && miningItems.includes(id);
  while (r.offers.length < 3) {
    // One mining option at most, with a guaranteed one every third level.
    const mining = r.offers.some(isMining);
    const guarantee = !mining && r.level % 3 === 2 && r.offers.length === 2;
    const candidates = pool.filter((id) => (mining ? !isMining(id) : !guarantee || isMining(id)));
    let roll =
      spaceFraction(r.seed, r.level, 452 + r.offers.length) *
      candidates.reduce((sum, id) => sum + weight(id), 0);
    const i = candidates.findIndex((id) => (roll -= weight(id)) < 0);
    const pick = candidates[i];
    if (!pick) break;
    r.offers.push(pick);
    pool.splice(pool.indexOf(pick), 1);
  }
}
export function equip(r: Run, id: LevelChoice) {
  if (!r.offers.includes(id) || r.hp <= 0) return;
  if (isWeaponChoice(id)) {
    if (!r.weapons[id] || r.weapons[id] >= maxRank) return;
    r.weapons[id]++;
  } else {
    if (!r.levels[id]) r.fittings.push(id);
    r.levels[id]++;
    if (id === 'hull') r.hp = Math.min(hull(r), r.hp + 40);
    if (id === 'shield') r.shield = 20 * r.levels.shield;
  }
  r.offers.length = 0;
  levelUp(r);
}
export const isBoss = (kind: EnemyType) => kind === 'warden' || kind === 'brood';
export const heavy = (kind: EnemyType) => kind === 'ram' || kind === 'warden';
export const nextBossType = (at: number) => (at % 120 === 0 ? 'brood' : 'warden');
export const swarmLimit = 78;
export const warningTime = 0.72;

// Keep existing runs, including player shots in transit, when retiring the armed vessels.
export function restoreSwarm(r: Run) {
  if (!factions.includes(r.faction)) r.faction = 'Orra';
  r.arrivals ??= r.serial;
  r.levels = { ...emptyItems(), ...r.levels };
  r.fittings ??= (Object.keys(items) as ItemId[]).filter((id) => r.levels[id] > 0);
  r.drillers ??= [];
  r.nextBot ??= 0;
  r.weapons = { ...newWeapons(), ...r.weapons };
  r.escorts ??= [];
  r.timers ??= {};
  r.shells ??= [];
  r.strikes ??= 0;
  r.surge ??= 0;
  r.rush ??= 0;
  r.flow ??= [];
  r.fired ??= 0;
  r.lastWeapon ??= 'coil';
  r.shots = r.shots.filter((s) => !('enemy' in s && s.enemy));
  for (const e of r.enemies) if (String(e.kind) === 'lancer') e.kind = 'ray';
}
const anatomy = {
  hound: { radius: 18, hp: 8, speed: 71, damage: 8, xp: 1 },
  scout: { radius: 18, hp: 8, speed: 74, damage: 8, xp: 1 },
  ray: { radius: 21, hp: 11, speed: 88, damage: 10, xp: 1 },
  pattern: { radius: 21, hp: 8, speed: 50, damage: 7, xp: 1 },
  wander: { radius: 19, hp: 6, speed: 43, damage: 6, xp: 1 },
  ram: { radius: 25, hp: 35, speed: 48, damage: 14, xp: 3 },
  warden: { radius: 65, hp: 183, speed: 83, damage: 25, xp: 12 },
  brood: { radius: 56, hp: 165, speed: 86, damage: 21, xp: 12 },
};
export type SpawnDistance = (angle: number, radius: number) => number;
function spawn(
  r: Run,
  p: Point,
  kind: EnemyType,
  angle: number,
  range: number,
  edge?: SpawnDistance,
  spacing = 0,
) {
  const id = ++r.serial;
  const form = anatomy[kind];
  // After the first boss, scale durability to the combined fire of the paid weapons.
  const stage = wave(r) - 1;
  const baseHp = kind === 'ram' && r.time < 245 ? 12 : kind === 'ray' && r.time < 105 ? 8 : form.hp;
  const hp = Math.round(baseHp * (1 + 0.075 * stage + 0.1 * Math.max(0, stage - 6) ** 2));
  const radius = form.radius * (isBoss(kind) ? 1 : 0.89 + 0.22 * spaceFraction(r.seed, id, 920));
  const d = Math.max(range, edge?.(angle, radius) ?? 0) + spacing;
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

function pack(r: Run, p: Point, edge?: SpawnDistance) {
  const axis = spaceFraction(r.seed, r.serial, 919) * Math.PI * 2;
  const count = Math.min(11, wave(r));
  // Give the starter cannon time to switch targets when pairs first appear.
  const spacing = count === 2 ? 125 : 55;
  for (let i = 0; i < count && r.enemies.length < swarmLimit; i++) {
    const kind = nextRole(r);
    const angle =
      axis + (i - (count - 1) / 2) * 0.135 + 0.052 * spaceFraction(r.seed, r.serial, 916);
    const offset = (i % 2) * spacing + spaceFraction(r.seed, r.serial, 917) * 65;
    spawn(r, p, kind, angle, r.serial === 0 ? 410 : 540, edge, offset);
  }
  r.spawn = Math.max(0.65, 12 / (1 + 0.004 * r.time));
}
function effect(r: Run, p: Point, kind: Effect['kind'], radius: number, end?: Point) {
  r.effects.push({
    x: p.x,
    y: p.y,
    kind,
    radius,
    life: kind === 'arc' || kind === 'pulseLaser' ? 0.14 : 0.38,
    ...(end ? { end: { x: end.x, y: end.y } } : {}),
  });
}
function hurt(g: Game, r: Run, damage: number) {
  if (r.hurt > 3.32 || !r.hp) return;
  damage = Math.max(1, damage - r.levels.patch - (r.hp < hull(r) / 2 ? 2 * r.levels.cushion : 0));
  const absorbed = Math.min(damage, r.shield);
  r.shield -= absorbed;
  r.hp = Math.max(0, r.hp - damage + absorbed);
  r.hurt = 4;
  if (r.levels.spike) explosion(r, g.position, 160, 5 * r.levels.spike);
  effect(r, g.position, 'hit', 135);
}
const muzzleSpeed = 610;
function impact(r: Run, e: Enemy, base: number) {
  if (e.hp <= 0) return;
  const l = r.levels;
  let damage = base + 3 * l.rail + (e.hp < e.max / 2 ? 7 * l.execution : 0);
  if (e.hp === e.max) damage += 3 * l.first;
  if (heavy(e.kind)) damage += 6 * l.hammer;
  if (e.kind === 'hound' || e.kind === 'scout') damage += 2 * l.leash;
  if (e.kind === 'ray' || e.kind === 'pattern' || e.kind === 'wander') damage += 4 * l.net;
  if (e.chilled && e.chilled > 0) damage += 4 * l.frost;
  damage *= 1 + 0.05 * l.caliber + (isBoss(e.kind) ? 0.2 * l.giant : 0);
  const crit = 0.12 * l.critical + 0.05 * l.shades;
  if (crit && spaceFraction(r.seed, ++r.strikes, 1035) < crit) {
    damage *= 3 + 0.25 * l.eye;
    effect(r, e, 'critical', e.radius * 1.65);
  }
  if (l.chill) e.chilled = 1.5;
  e.hp -= damage;
  e.flash = 0.11;
}
function explosion(r: Run, center: Point, radius: number, damage: number) {
  radius *= 1 + 0.1 * r.levels.cone;
  damage *= 1 + 0.15 * r.levels.confetti;
  effect(r, center, 'explosion', radius);
  for (const e of r.enemies)
    if (e.hp > 0 && distance(center, e) <= radius + e.radius) {
      e.hp -= damage;
      e.flash = 0.11;
    }
}
function squared(a: Point, b: Point) {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
}
function nearest(enemies: Enemy[], target: Point, range: number, used?: Set<number>) {
  let best: Enemy | undefined,
    limit = range * range;
  for (const e of enemies) {
    if (e.hp <= 0 || used?.has(e.id)) continue;
    const d = squared(e, target);
    if (d < limit) {
      limit = d;
      best = e;
    }
  }
  return best;
}
// One pair per bay. Split across enemies when possible, then concentrate fire
// on the last survivor. Keep the patrol radius relative to the ship.
function flyEscorts(
  g: Game,
  r: Run,
  mount: ReturnType<typeof weaponMounts>[number],
  slot: number,
  range: number,
  dt: number,
  claimed: Set<number>,
) {
  const ship = g.position;
  const { bay, timer } = mount;
  for (let i = slot; i < slot + 2; i++) {
    const side = i % 2 ? 1 : -1;
    const bot = (r.escorts[i] ??= {
      ...sectionOrigin(g, bay),
      heading: g.angle,
      target: 0,
    });
    const lock =
      bot.target &&
      !claimed.has(bot.target) &&
      r.enemies.find((e) => e.id === bot.target && e.hp > 0 && squared(e, ship) < range * range);
    const target =
      lock || nearest(r.enemies, ship, range, claimed) || nearest(r.enemies, ship, range);
    bot.target = target?.id ?? 0;
    if (target) claimed.add(target.id);
    const orbit = g.angle + side * (1.08 + 0.3 * slot + Math.sin(r.time * 1.4 + i) * 0.14);
    const flank = target
      ? Math.atan2(ship.y - target.y, ship.x - target.x) + side * (0.6 + slot * 0.2)
      : orbit;
    const center = target ?? ship;
    const radius = target ? 110 + target.radius : 145;
    const dx = center.x + radius * Math.cos(flank) - bot.x;
    const dy = center.y + radius * Math.sin(flank) - bot.y;
    const d = Math.hypot(dx, dy);
    const step = Math.min(1, 7 * dt, (dt * (420 + Math.max(0, d - 400) * 2)) / Math.max(1, d));
    bot.x += dx * step;
    bot.y += dy * step;
    bot.heading = target
      ? Math.atan2(target.y - bot.y, target.x - bot.x)
      : d > 65
        ? Math.atan2(dy, dx)
        : g.angle;
    // Stagger the wing bot so an escort still closing in never loses its shot.
    const key = i === slot ? timer : (`wing-${bay}` as const);
    const wait = Math.max(0, (r.timers[key] ?? (i === slot ? 0 : 0.22)) - dt);
    r.timers[key] = wait;
    if (!target || wait > 0 || squared(bot, target) > 350 ** 2) continue;
    effect(r, bot, 'pulseLaser', 0, target);
    impact(r, target, weaponDamage(r, 'bots'));
    r.timers[key] = cadence(r, 'bots');
    fired(r, 'bots');
  }
}
function attack(g: Game, r: Run, dt: number) {
  const p = g.position,
    extra = 60 * r.levels.field + 30 * r.levels.scope;
  for (const shell of r.shells) {
    shell.delay -= dt;
    if (shell.delay <= 0) explosion(r, shell, shell.radius, shell.damage);
  }
  if (r.shells.length) r.shells = r.shells.filter((s) => s.delay > 0);
  const count = bladeCount(r, g.bays);
  if (count) {
    for (let i = 0; i < count; i++) {
      const a = bladeAngle(r.time, i, count);
      const blade = { x: p.x + 175 * Math.cos(a), y: p.y + 175 * Math.sin(a) };
      for (const e of r.enemies)
        if (e.hp > 0 && (e.bladeHit ?? 0) <= r.time && squared(e, blade) < (e.radius + 32) ** 2) {
          impact(r, e, weaponDamage(r, 'saw'));
          e.bladeHit = r.time + (cadence(r, 'saw') * Math.min(8, r.weapons.saw + 1)) / count;
          fired(r, 'saw');
        }
    }
  }
  // Most ticks have no gun ready. Sort just once on firing ticks.
  let live: Enemy[] | undefined;
  let escortSlot = 0;
  let claimed: Set<number> | undefined;
  for (const mount of weaponMounts(r, g.bays)) {
    const { id, bay, timer } = mount;
    if (id === 'bots') {
      flyEscorts(g, r, mount, escortSlot, arsenal.bots.range + extra, dt, (claimed ??= new Set()));
      escortSlot += 2;
      continue;
    }
    if (id === 'saw') continue;
    if (timer === 'coil') {
      if (r.reload > 0) continue;
    } else {
      const wait = Math.max(0, (r.timers[timer] ?? 0) - dt);
      r.timers[timer] = wait;
      if (wait > 0) continue;
    }
    const rank = r.weapons[id];
    const origin = sectionOrigin(g, bay);
    const range = arsenal[id].range + extra;
    live ??= r.enemies.filter((e) => e.hp > 0).sort((a, b) => squared(a, p) - squared(b, p));
    const targets = live.filter((e) => e.hp > 0 && squared(e, origin) < range * range);
    const first = targets[0];
    if (!first) continue;
    if (timer === 'coil') r.reload = cadence(r, id);
    else r.timers[timer] = cadence(r, id);
    fired(r, id);
    if (id === 'coil') {
      for (const e of targets.slice(0, 1 + r.levels.split)) {
        const a = Math.atan2(e.y - origin.y, e.x - origin.x);
        if (e === first && bay < 0) r.bearing = a;
        r.shots.push({
          x: origin.x + 24 * Math.cos(a),
          y: origin.y + 24 * Math.sin(a),
          vx: muzzleSpeed * Math.cos(a),
          vy: muzzleSpeed * Math.sin(a),
          life: 1.1 + 0.12 * r.levels.field + 0.06 * r.levels.scope,
          damage: weaponDamage(r, 'coil'),
          target: e.id,
        });
      }
    } else if (id === 'rockets') {
      for (let i = 0; i <= rank + r.levels.tube; i++) {
        const target = targets[i % targets.length] ?? first;
        const side = i % 2 ? 1 : -1,
          a = g.angle + side * (1.6 + 0.18 * i);
        r.shots.push({
          x: origin.x + 9 * Math.cos(a),
          y: origin.y + 9 * Math.sin(a),
          vx: 300 * Math.cos(a),
          vy: 300 * Math.sin(a),
          life: 3 + extra / 450,
          damage: weaponDamage(r, 'rockets'),
          target: target.id,
          rocket: side * (i + 1),
          age: 0,
        });
      }
    } else if (id === 'lance') {
      const a = Math.atan2(first.y - origin.y, first.x - origin.x),
        c = Math.cos(a),
        s = Math.sin(a);
      const beamWidth = 10 + 4 * rank + 5 * r.levels.focus;
      effect(r, origin, 'beam', beamWidth, {
        x: origin.x + range * c,
        y: origin.y + range * s,
      });
      for (const e of targets) {
        const dx = e.x - origin.x,
          dy = e.y - origin.y;
        if (dx * c + dy * s >= 0 && Math.abs(dx * s - dy * c) < e.radius + beamWidth)
          impact(r, e, weaponDamage(r, 'lance'));
      }
    } else if (id === 'tesla') {
      let prev: Point = origin;
      const used = new Set<number>();
      for (let i = 0; i < rank + 2 + r.levels.socket; i++) {
        const last = prev;
        const target = i === 0 ? first : nearest(live, last, 280 + 50 * r.levels.cable, used);
        if (!target) break;
        effect(r, prev, 'arc', 0, target);
        impact(r, target, weaponDamage(r, 'tesla'));
        prev = target;
        used.add(target.id);
      }
    } else {
      let group = first,
        best = 0;
      const radius = 140 + 15 * rank;
      for (const candidate of targets) {
        let density = 0;
        for (const e of targets) if (squared(e, candidate) < radius * radius) density++;
        if (density > best) {
          group = candidate;
          best = density;
        }
      }
      const x = group.x + Math.cos(group.heading) * 50,
        y = group.y + Math.sin(group.heading) * 50;
      r.shells.push({
        origin: { ...origin },
        x,
        y,
        radius,
        delay: 0.65 / (1 + 0.15 * r.levels.fuse),
        damage: weaponDamage(r, 'mortar'),
      });
    }
  }
  if (r.escorts.length > escortSlot) r.escorts.length = escortSlot;
}
function fired(r: Run, id: WeaponId) {
  r.fired++;
  r.lastWeapon = id;
}
function moveEnemy(g: Game, r: Run, e: Enemy, dt: number, edge?: SpawnDistance) {
  const p = g.position,
    d = distance(p, e);
  const a = Math.atan2(p.y - e.y, p.x - e.x);
  const form = anatomy[e.kind];
  e.flash = Math.max(0, e.flash - dt);
  const roaming = e.kind === 'wander' || e.kind === 'pattern';
  let speed = form.speed + (roaming ? 0 : Math.min(180, wave(r) * 5));
  if (e.kind === 'hound' || e.kind === 'scout') speed *= Math.min(1, 0.67 + (0.33 * r.time) / 155);
  if (e.kind === 'scout') speed *= r.faction === 'Vael' ? 1.18 : 0.82;
  // Wide screens can put the entry point several thousand units out.
  // Ease back to ordinary movement before the pack reaches combat range.
  const catchup = isBoss(e.kind) ? Math.max(0, d - 465) * 0.65 : Math.max(0, d - 620) * 0.45;
  if (e.kind === 'warden') {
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
      for (let i = 0; i < 6 && r.enemies.length < swarmLimit; i++)
        spawn(r, p, 'hound', a + (i * Math.PI) / 3, 410, edge);
      e.cool = 4;
    }
  } else if (e.kind === 'wander' && (e.turn !== undefined || d < 370)) {
    e.turn ??= e.heading;
    drift(r, e, dt);
  } else {
    e.heading = a;
  }
  if (e.chilled && e.chilled > 0) {
    e.chilled -= dt;
    speed *= 1 - 0.15 * r.levels.chill;
  }
  const travel =
    e.kind === 'pattern' && (e.route || d < 365)
      ? followRoute(g, r, e, dt * speed)
      : dt * (speed + (e.turn === undefined ? catchup : 0));
  e.x += travel * Math.cos(e.heading);
  e.y += travel * Math.sin(e.heading);
  if (d < contact(g, a) + e.radius) {
    const stage = wave(r);
    const relief = Math.max(0, 3 - stage);
    hurt(g, r, form.damage + Math.floor(stage * 0.7) - relief);
    e.x -= Math.cos(a) * 95;
    e.y -= Math.sin(a) * 95;
    if (e.kind === 'warden') e.cool = 2.4;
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
    let lock = r.enemies.find((e) => e.id === s.target && e.hp > 0);
    if (s.rocket) {
      if (!lock) {
        lock = nearest(r.enemies, s, 660);
        if (lock) s.target = lock.id;
      }
      const age = (s.age = (s.age ?? 0) + dt);
      if (lock) {
        const heading = Math.atan2(s.vy, s.vx),
          side = Math.sign(s.rocket);
        const wave = 0.75 * Math.sin(age * 10 + s.rocket) * Math.max(0, 1 - age);
        const turn =
          Math.atan2(lock.y - s.y, lock.x - s.x) + side * Math.max(0, 1 - age * 3) + wave - heading;
        const limit = dt * (1 + 0.25 * r.levels.tail) * (age < 0.25 ? 5 : 12);
        const a =
          heading + Math.max(-limit, Math.min(limit, Math.atan2(Math.sin(turn), Math.cos(turn))));
        const speed = Math.min(680, 280 + age * 510);
        s.vx = speed * Math.cos(a);
        s.vy = speed * Math.sin(a);
      }
    } else if (lock) {
      const a = Math.atan2(lock.y - s.y, lock.x - s.x);
      s.vx = muzzleSpeed * Math.cos(a);
      s.vy = muzzleSpeed * Math.sin(a);
    }
    s.x += dt * s.vx;
    s.y += dt * s.vy;
    s.life -= dt;
    const target = r.enemies.find((e) => e.hp > 0 && distance(e, s) < e.radius + 6);
    if (!target) return s.life > 0;
    impact(r, target, s.damage);
    if (s.rocket) {
      explosion(r, s, 80, Math.ceil(s.damage * 0.45));
      return false;
    }
    let arcs = r.levels.chain;
    if (arcs)
      for (const e of r.enemies) {
        if (e === target || e.hp <= 0 || distance(target, e) > 255) continue;
        impact(r, e, s.damage * 0.65);
        effect(r, target, 'arc', 0, e);
        if (--arcs <= 0) break;
      }
    return false;
  });
}
export function survivalTick(g: Game, r: Run, dt: number, edge?: SpawnDistance) {
  if (blocked(r)) return;
  const p = g.position;
  r.time += dt;
  while (r.flow[0] && r.flow[0].time <= r.time - 60) r.flow.shift();
  r.rush = Math.max(0, r.rush - dt);
  const repairTime = Math.max(0, dt - r.hurt);
  if (repairTime && r.hp < hull(r)) r.hp = Math.min(hull(r), r.hp + repairTime * repairRate(r));
  r.hurt = Math.max(0, r.hurt - dt);
  if (!r.hurt)
    r.shield = Math.min(20 * r.levels.shield, r.shield + dt * (6 + 3 * r.levels.capacitor));
  r.reload -= dt;
  r.surge = Math.max(0, r.surge - dt);
  r.spawn -= dt;
  r.effects = r.effects.filter((f) => {
    f.life -= dt;
    return f.life > 0;
  });
  if (r.time >= r.nextBoss) {
    spawn(
      r,
      p,
      nextBossType(r.nextBoss),
      spaceFraction(r.seed, r.serial, 928) * Math.PI * 2,
      710,
      edge,
    );
    r.nextBoss += 60;
  }
  if (r.spawn <= 0) pack(r, p, edge);
  for (const e of r.enemies) moveEnemy(g, r, e, dt, edge);
  spread(r);
  attack(g, r, dt);
  bolts(r, dt);
  if (r.levels.blast) {
    const dead = r.enemies.filter((e) => e.hp <= 0);
    for (const e of dead) explosion(r, e, 95 + 15 * r.levels.blast, 7 * r.levels.blast);
  }
  r.enemies = r.enemies.filter((e) => {
    if (e.hp > 0) {
      const d = distance(e, p);
      if (isBoss(e.kind) || d < 1800) return true;
      return !!edge && d < edge(Math.atan2(e.y - p.y, e.x - p.x), e.radius) + 300;
    }
    const value = anatomy[e.kind].xp + (isBoss(e.kind) ? 5 * r.levels.crown : 0);
    if (isBoss(e.kind) && r.hp > 0) r.hp = Math.min(hull(r), r.hp + 20 * r.levels.heart);
    if (r.levels.bypass) r.shield = Math.min(20 * r.levels.shield, r.shield + 2 * r.levels.bypass);
    r.kills++;
    if (r.levels.powder) r.rush = 4;
    if (r.levels.siphon && r.kills % 5 === 0 && r.hp > 0)
      r.hp = Math.min(hull(r), r.hp + 4 * r.levels.siphon);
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
    const pull = 600 * (1 + 0.2 * r.levels.hook);
    if (d < 88 + dt * pull) {
      if (r.levels.glue && r.hp > 0) r.hp = Math.min(hull(r), r.hp + r.levels.glue);
      r.xp += bit.value;
      if (r.levels.surge) r.surge = 3;
      return false;
    }
    if (d < 355 + r.levels.field * 140 + 100 * r.levels.pickup || bit.value >= 12) {
      bit.x += (dt * pull * (p.x - bit.x)) / d;
      bit.y += (dt * pull * (p.y - bit.y)) / d;
    }
    return bit.age < 42 + 10 * r.levels.pocket;
  });
  r.best = Math.max(r.best, r.time);
  r.bestKills = Math.max(r.bestKills, r.kills);
  levelUp(r);
}
