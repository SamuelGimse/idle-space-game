import {
  available,
  bridgeBonus,
  copies,
  engineSpeed,
  equipment,
  needsSlot,
  type Order,
  power,
  price,
  retiredSurvivalUpgrades,
  room,
  scanBonus,
  specialists,
  type Upgrade,
} from './equipment.ts';
import {
  cargo,
  type Factory,
  manage,
  migrateSurvivalLine,
  unload,
  unlockProduction,
} from './industry.ts';
import {
  emptyMounts,
  isMiner,
  type Miner,
  starter,
  towerCount,
  towerLimit,
} from './miners.ts';
import {
  extract,
  type MiningFlight,
  remaining,
} from './mining.ts';
import {
  advanceCareer,
  expeditions,
  gain,
  migrateProgress,
  newCareer,
  rank,
  stage,
  trained,
} from './progression.ts';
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
import {
  toolPerformance,
} from './toolStats.ts';
export { remaining, rockSize, targets } from './mining.ts';
import {
  bonus,
  botAt,
  frameBonus,
} from './bots.ts';
type Mission = { target: Body; left: number; total: number };
import {
  addSection,
  baseBay,
  type Bay,
  extensions,
  pairRoot,
  same,
} from './layout.ts';
import {
  blocked,
  hull,
  newRun,
  restoreSwarm,
  type Run,
  type SpawnDistance,
  survivalTick,
} from './survival.ts';
export type Game = Factory & {
  survival?: Run;
  awaitingLaunch?: boolean;
  bays: Bay[];
  solarSides: number[];
  deck: number;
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
  lastProbe?: string;
  archive: string[];
  log: import('./rewards.ts').Reward[];
  moments: import('./family.ts').Moment[];
  remaining: Record<string, number>;
  work: Record<string, number>;
  oldVeins: Record<string, boolean>;
  ignoredOres: Ore[];
  priority: string;
  aim: Body | null;
  cooldown: number;
  deployDelay?: number;
  mined: number;
  design: number;
  odysseyEdition?: boolean;
  mounts: (Miner | null)[];
  stowed: Miner[];
  storedLevels: Partial<Record<Miner, number>>;
  flights: MiningFlight[];
  timers: number[];
  hits: { tool?: Miner; body: Body; time: number; slot: number; before: number; count: number }[];
  receipts: import('./minerals.ts').Receipt[];
  notice: string;
  until: number;
  visited: string[];
  zoom: number;
};
import {
  fleetCost,
  newFleet,
  newLegacy,
  settle,
  supply,
} from './legacy.ts';
import {
  canTarget,
  probeOres,
} from './oreFilter.ts';
export const saveKey = 'idle-space-game.flight2.prototype.1';
export function survivalGame(previous?: Game): Game {
  const g = newGame();
  g.slots = [];
  g.bays = [];
  g.survival = newRun(previous?.survival);
  if (previous) g.design = previous.design;
  g.zoom = 0.59;
  g.sell = ['iron', 'copper', 'titanium', 'gibbsite'];
  g.dispatchAt = 6;
  return g;
}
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
    work: {},
    oldVeins: {},
    discovered: [],
    ignoredOres: [],
    priority: '',
    aim: null,
    cooldown: 0,
    mined: 0,
    design: 0,
    odysseyEdition: true,
    mounts: emptyMounts(),
    flights: [],
    stowed: [],
    storedLevels: {},
    career: newCareer(),
    legacy: newLegacy(),
    fleet: newFleet(),
    timers: Array<number>(emptyMounts().length + 1).fill(0),
    hits: [],
    receipts: [],
    notice: '',
    until: 0,
    visited: ['0,0'],
    zoom: 1,
    level: {
      smelter: 0,
      winder: 0,
      chamber: 0,
      forge: 0,
      auxiliary: 0,
      garden: 0,
      lab: 0,
      workshop: 0,
      hangar: 0,
      observatory: 0,
      freight: 0,
      pip: 0,
      quarters: 0,
      bridge: 0,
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
      drone: 1,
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
    bays: [baseBay(0), baseBay(1)],
    solarSides: [1],
    garden: { phase: 'plant', left: 0, meals: 0, buff: 0 },
    deck: 0,
    bots: [null],
    patrol: [0],
    firstTrips: [],
    log: [],
    moments: [],
    batches: {},
    stock: cargo(),
    pod: cargo(),
    trip: 0,
    sell: ['iron', 'copper', 'titanium', 'ironBar', 'copperBar', 'titaniumBar', 'circuit', 'core'],
    processed: 0,
    sales: 0,
    credits: 0,
    turn: 0,
    travelTime: 0,
    fragments: [],
  };
}
// Build the replacement separately. A failed save must leave the current ship intact.
export function nextExpedition(g: Game) {
  const legacy = settle(g);
  if (!legacy) return null;
  const next = newGame();
  next.legacy = legacy;
  next.credits = 180 * legacy.perks.grant;
  next.design = g.design;
  note(next, 'Expedition ' + (legacy.departures + 1) + ' · Prestige stars ready in Research');
  return next;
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
    const oldRun = game.survival && !game.survival.weapons;
    if (game.survival) restoreSwarm(game.survival);
    const oldLevel = game.level as typeof game.level & { drill?: number };
    game.level = { ...newGame().level, ...game.level };
    if (oldLevel.drill !== undefined) {
      game.level.drone = Math.max(
        game.level.drone,
        oldLevel.drill + 1,
        game.storedLevels?.drone ?? 0,
      );
      Reflect.deleteProperty(game.level, 'drill');
      for (const task of [game.order, ...(game.queue ?? [])]) {
        if (task && String(task.id) === 'drill') {
          task.id = starter;
          task.bay = -1;
        }
      }
    }
    if (!game.work) {
      // Existing partial seams and incoming projectiles must keep their original mineral.
      const ids = [
        ...Object.keys(game.remaining).filter((id) => game.remaining[id]),
        ...(game.flights ?? []).map((f) => f.body.id),
        game.priority,
        game.aim?.id,
      ];
      game.oldVeins = Object.fromEntries(ids.filter(Boolean).map((id) => [id, true]));
      game.work = {};
    }
    game.ignoredOres ??= [];
    game.oldVeins ??= {};
    game.discovered ??= [];
    game.stock = { ...cargo(), ...game.stock };
    game.pod = { ...cargo(), ...game.pod };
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
    game.bays ??= game.slots.map((_, i) => baseBay(i));
    game.deck ??= 0;
    game.patrol ??= [];
    game.firstTrips ??= [];
    game.log ??= [];
    game.moments ??= [];
    if (!game.solarSides) {
      game.solarSides = Array.from({ length: game.level.solar + 1 }, (_, i) => (i % 2 ? -1 : 1));
      // Remap old bow sites and the indices in any outstanding installation orders.
      const bases = [
        ...game.bays,
        ...[game.order, ...game.queue].flatMap((j) => (j?.site ? [j.site] : [])),
      ];
      const roots = [...new Set(bases.map((b) => b.root).filter((r) => r >= 5))].sort(
        (a, b) => a - b,
      );
      for (const b of bases) if (b.root >= 5) b.root = 5 + roots.indexOf(b.root);
      let offset = 0;
      for (const b of [...game.bays]) {
        const pair = pairRoot(b);
        if (pair !== null) {
          game.bays.push(baseBay(pair));
          game.slots.push(null);
          offset++;
        }
      }
      const shift = new Map<number, number>();
      for (const order of [game.order, ...game.queue]) {
        if (!order) continue;
        if (order.id === 'room') {
          shift.set(order.bay, order.bay + offset);
          order.bay += offset;
          if (order.site && pairRoot(order.site) !== null) offset++;
        } else if (room(order.id)) order.bay = shift.get(order.bay) ?? order.bay;
      }
    }
    game.garden ??= { phase: 'plant', left: 0, meals: 0, buff: 0 };
    game.storedLevels ??= {};
    game.legacy ??= newLegacy();
    game.fleet ??= newFleet();
    const legacyProgress = !game.career?.trainingCredit;
    if (!game.career) {
      game.career = newCareer();
      game.career.surveys = game.archive.length;
      game.career.deliveries = game.processed;
      game.career.recovered = Math.max(0, game.bots.length - 1);
      gain(
        game,
        game.mined + game.processed * 3 + game.sales * 5 + game.visited.length - 1,
        Math.floor(game.mined / 10) + game.processed + game.sales,
      );
    }
    game.career.freightCores ??= game.career.runs * 20;
    if (legacyProgress) migrateProgress(game);
    // Older saves already had every loose fragment in transit.
    game.fragments ??= [];
    for (const bit of game.fragments) bit.caught ??= true;
    game.hits ??= [];
    game.receipts ??= [];
    if (game.survival) {
      game.research = 0;
      game.career.points = newCareer().points;
      if (oldRun) migrateSurvivalLine(game);
      // Retire mining guns in existing runs without taking away purchased bays.
      for (const [i, id] of game.mounts.entries()) {
        if (!id || id === starter) continue;
        game.level.drone = Math.max(game.level.drone, game.level[id]);
        game.mounts[i] = starter;
        game.survival.drillers.push(i);
      }
      for (const job of [game.order, ...game.queue]) {
        if (job && isMiner(job.id)) job.id = starter;
      }
      // Legacy runs used two invisible starter slots and allowed extra towers.
      if (
        !game.order &&
        game.bays.length === 2 &&
        game.bays.every((b, i) => !b.built && b.root === i && !game.slots[i])
      ) {
        game.slots = [];
        game.bays = [];
      }
      while (game.fleet.routes > 0) {
        game.fleet.routes--;
        game.credits += fleetCost(game, 'routes');
      }
      const priorLevel = { ...game.level };
      for (const id of retiredSurvivalUpgrades) {
        while (game.level[id] > 0) {
          game.level[id]--;
          game.credits += price(game.level, id, false, true);
        }
        game.slots.forEach((slot, i) => {
          if (slot === id) game.slots[i] = null;
        });
      }
      let towers = towerCount(game.mounts);
      for (let i = game.mounts.length - 1; towers > towerLimit && i >= 0; i--) {
        if (!game.mounts[i]) continue;
        game.mounts[i] = null;
        game.stowed.push(starter);
        towers--;
      }
      const jobs = [...(game.order ? [game.order] : []), ...game.queue].filter((job) => {
        if (retiredSurvivalUpgrades.some((id) => id === job.id)) {
          game.credits += price(priorLevel, job.id, false, true);
          priorLevel[job.id]++;
          return false;
        }
        if (job.id === 'room' && !job.reserved && addSection(game, job.site) >= 0)
          job.reserved = true;
        if (job.id === starter && job.bay >= 0 && !game.mounts[job.bay] && ++towers > towerLimit) {
          game.stowed.push(starter);
          return false;
        }
        return true;
      });
      game.order = jobs.shift() ?? null;
      game.queue = jobs;
      if (priorLevel.reactor) {
        // Preserve installed and pending equipment on old ships. Replace only
        // the power shortfall with panels, leaving space for future arrays.
        const required = planned(game);
        while (
          power(required.level, required.slots, required.mounts).free < 0 &&
          required.level.solar < equipment.solar.limit
        ) {
          game.level.solar++;
          required.level.solar++;
          game.solarSides.push(game.level.solar % 2 ? -1 : 1);
        }
      }
      game.stowed = game.stowed.map(() => starter);
      game.flights = game.flights.filter((f) => f.kind === starter);
    }
    const maxSpin =
      maxTurnRate *
      (1 + 0.12 * (game.survival?.levels.drive ?? 0) + 0.1 * (game.survival?.levels.tap ?? 0));
    game.spin = Math.max(-maxSpin, Math.min(maxSpin, game.spin));
    if (game.aim && !canTarget(game, starter, game.level[starter], game.aim.kind)) game.aim = null;
    dispatch(game);
    return game;
  }
  return newGame();
}
export function note(g: Game, text: string) {
  g.notice = text;
  g.until = g.time + 4;
}
type Layout = Pick<Game, 'level' | 'slots' | 'mounts' | 'bays' | 'solarSides'>;
function install(layout: Layout, { id, bay, refitLevel, site, reserved }: Order) {
  if (isMiner(id) && layout.mounts[bay] === null) {
    layout.mounts[bay] = id;
    if (layout.level[id]) return;
  }
  if (id === 'room' && !reserved) {
    layout.slots.push(null);
    const target = site ?? baseBay(bay);
    layout.bays.push(target);
    const pair = pairRoot(target);
    if (pair !== null) {
      layout.slots.push(null);
      layout.bays.push(baseBay(pair));
    }
  }
  if (id === 'solar') layout.solarSides.push(bay < 0 ? -1 : 1);
  if (room(id) && layout.slots[bay] === null) {
    layout.slots[bay] = id;
    if (layout.level[id]) return;
  }
  layout.level[id] = refitLevel ?? layout.level[id] + 1;
}
// Reserve against the layout the mechanics will find on arrival. Only
// production() changes live capacity or starts operating a new machine.
export function planned(g: Game): Layout {
  const layout = {
    level: { ...g.level },
    slots: [...g.slots],
    bays: [...g.bays],
    solarSides: [...g.solarSides],
    mounts: [...g.mounts],
  };
  if (g.order) install(layout, g.order);
  for (const task of g.queue) install(layout, task);
  return layout;
}
export const repairLimit = 7;
export function workingOrders(g: Game) {
  return g.order ? [g.order, ...g.queue.filter((task) => task.ship !== undefined)] : [];
}
function worksite({ id, bay }: Order) {
  if (isMiner(id)) return 'mount' + bay;
  if (id === 'cannon') return 'mount-1';
  if (room(id)) return 'bay' + bay;
  if (id === 'room') return 'extension' + bay;
  return id;
}
// Assign stable ships without changing purchase order. Queued generators and
// unfinished bays cannot supply a new installation before they come online.
function dispatch(g: Game) {
  if (!g.order) return;
  const tasks = [g.order, ...g.queue];
  const busy = new Set(tasks.map((task) => task.ship));
  const sites = new Set<string>();
  let watts = power(g.level, g.slots, g.mounts).free;
  let blockedHull = false;
  for (const task of tasks) {
    const { id, bay } = task;
    const site = worksite(task);
    const target = task.site;
    const occupied = sites.has(site);
    sites.add(site);
    const adding = room(id)
      ? g.slots[bay] === null
      : isMiner(id) && bay >= 0 && g.mounts[bay] === null;
    if (!occupied && adding) watts -= equipment[id].watts;
    if (task.ship !== undefined) continue;
    if (occupied || (adding && watts < 0)) continue;
    if (room(id) && g.slots[bay] === undefined) continue;
    if (
      id === 'room' &&
      !task.reserved &&
      (blockedHull ||
        (target &&
          !extensions(g.bays).some((o) => same(o.site, target) && o.site.via === target.via)))
    ) {
      // Hull slots are appended in purchase order, including paired sections.
      blockedHull = true;
      continue;
    }
    if (
      room(id) &&
      available(g.level, g.slots, id, Infinity, adding && !!g.level[id], g.mounts, !!g.survival)
    )
      continue;
    let ship = 0;
    while (busy.has(ship)) ship++;
    if (ship >= repairLimit) break;
    task.ship = ship;
    busy.add(ship);
  }
}
export function setDrill(g: Game, slot: number, drill: boolean) {
  const r = g.survival;
  if (!r || (slot !== -1 && g.mounts[slot] !== starter)) return;
  r.drillers = r.drillers.filter((i) => i !== slot);
  if (drill) r.drillers.push(slot);
}
export function stow(g: Game, bay: number) {
  const id = g.mounts[bay];
  if (!id || g.order?.id === id || g.queue.some((o) => o.id === id)) return;
  g.storedLevels[id] = g.level[id];
  g.stowed.push(id);
  setDrill(g, bay, false);
  g.mounts[bay] = null;
  const section = g.bays.find((b) => b.tower === bay);
  if (section) Reflect.deleteProperty(section, 'tower');
  if (id !== starter && !g.mounts.includes(id)) g.level[id] = 0;
  g.timers[bay + 1] = 0;
  note(g, equipment[id].name + ' stored · Refit for free in Build');
}
export function order(g: Game, id: Upgrade, bay: number, tune = false, site?: Bay, drill = false) {
  const { level, slots, mounts, bays } = planned(g);
  const stored = isMiner(id) && !tune && g.stowed.includes(id);
  const expand = !!g.survival && room(id) && !tune && (!!site || bay === slots.length);
  const copy = level[id] > 0 && (isMiner(id) ? !tune : room(id) && (expand || slots[bay] === null));
  if (available(level, slots, id, stored ? Infinity : g.credits, copy, mounts, !!g.survival))
    return false;
  if (isMiner(id)) {
    if (tune ? (bay === -1 ? starter : mounts[bay]) !== id : mounts[bay] !== null) return false;
  } else if (expand) {
    bay = slots.length;
  } else if (copy || needsSlot(level, id)) {
    if (g.survival && room(id)) return false;
    if (id === 'room' ? bay !== slots.length : slots[bay] !== null) return false;
  } else if (room(id) && slots[bay] !== id) return false;
  const task: Order = { id, bay, left: 12 };
  if (id === 'room') {
    const locations = extensions(bays, !!g.survival);
    const target =
      site ??
      (g.survival
        ? locations[0]?.site
        : locations.find((o) => o.mode === 'Along hull' || o.mode === 'Lengthen')?.site);
    if (!target) return false;
    const option = locations.find((o) => same(o.site, target) && o.site.via === target.via);
    if (!option) return false;
    task.site = { ...option.site };
  }
  if (g.survival && (expand || id === 'room' || (id === starter && !tune))) {
    const section = addSection(g, task.site ?? site, id === starter ? { tower: bay } : {});
    if (section < 0) return false;
    const target = g.bays[section];
    if (target) task.site = target;
    if (id === 'room') task.reserved = true;
    if (id === starter) task.drill = drill;
  }
  if (stored && isMiner(id)) {
    task.refitLevel = level[id] || g.storedLevels[id] || 1;
    g.stowed.splice(g.stowed.indexOf(id), 1);
    if (!g.stowed.includes(id)) Reflect.deleteProperty(g.storedLevels, id);
  } else g.credits -= price(level, id, copy, !!g.survival, mounts);
  if (g.order) g.queue.push(task);
  else g.order = task;
  dispatch(g);
  note(g, (task.ship === undefined ? 'Queued' : 'Mechanics inbound') + ' · ' + equipment[id].name);
  return true;
}
export function wreckSignal(g: Game) {
  const c = cell(g.position);
  return sector(c.x, c.y).some((b) => b.kind === 'wreck' && remaining(g, b) > 0);
}
export function missionRange(g: Game) {
  return (
    460 +
    scanBonus(g.level.observatory) * copies(g.slots, 'observatory') +
    50 * stage(g.career.points.navigation)
  );
}
export function fieldSite(g: Game): Body {
  const c = cell(g.position);
  return {
    id: c.x + ',' + c.y + '/field',
    kind: 'field',
    name: 'Sector samples',
    x: g.position.x + 230,
    y: g.position.y - 125,
    stock: 1,
    radius: 4,
  };
}
export function launch(g: Game, b: Body) {
  if (
    isOre(b.kind) ||
    b.kind === 'planet' ||
    (g.survival && b.kind === 'field') ||
    (b.kind === 'field' &&
      (!probeOres(g).length || g.missions.some((m) => m.target.kind === 'planet'))) ||
    !remaining(g, b) ||
    distance(g.position, b) > missionRange(g) ||
    g.missions.some((m) => m.target.kind === b.kind)
  )
    return false;
  const total =
    (b.kind === 'field' ? 75 : b.kind === 'wreck' ? 38 : 20) /
    (1 +
      bridgeBonus(g.level.bridge) / 100 +
      0.05 * trained('survey', expeditions(g.career), g.career) +
      (b.kind === 'wreck' ? bonus(g, 'salvageDrone') : frameBonus(g, 'survey')));
  if (b.kind !== 'survey') g.remaining[b.id] = remaining(g, b) - 1;
  g.missions.push({ target: b, left: total, total });
  note(g, b.kind === 'field' ? 'Sector probe launched' : 'Survey bot dispatched');
  return true;
}
export function wreckTitanium(g: Game) {
  return Math.round(25 * frameBonus(g, 'restored'));
}
function explore(g: Game, dt: number) {
  for (const mission of g.missions) {
    mission.left -= dt;
    if (mission.left > 0) continue;
    const b = mission.target;
    gain(g, 35, 10);
    if (b.kind === 'wreck') {
      g.stock.titanium += wreckTitanium(g);
      g.career.recovered++;
      g.bots.push(null);
      note(g, 'Recovered ' + botAt(g.bots.length - 1).name + ' · Crew of ' + g.bots.length);
    } else if (b.kind === 'field' || b.kind === 'planet') {
      g.career.probes++;
      const units = 6 + 2 * g.level.hangar * copies(g.slots, 'hangar');
      // Honor probes still returning from the retired planet system.
      const cargo = b.kind === 'planet' ? (['copper', 'titanium'] as const) : probeOres(g);
      const delivered = cargo.map((item) => {
        const count = item === 'copper' ? units * 2 : units;
        g.stock[item] += count;
        return '+' + count + (item === 'copper' ? ' Cu' : ' Ti');
      });
      g.lastProbe = delivered.join(' · ') || 'No selected samples';
      note(g, 'Probe returned · ' + g.lastProbe);
    } else {
      g.remaining[b.id] = 0;
      g.career.surveys++;
      if (!g.survival) g.research += 10;
      g.archive.push(b.name + ' · ' + b.id.split('/')[0]);
      note(g, 'Survey complete · ' + b.name);
    }
  }
  g.missions = g.missions.filter((m) => m.left > 0);
}

export const range = (g: Game) => toolPerformance(g, starter).reach;
export function surveyStatus(g: Game, b: Body) {
  if (b.kind !== 'survey') return '';
  const mission = g.missions.find((m) => m.target.id === b.id);
  if (mission) return 'Scanning · ' + Math.ceil(mission.left) + 's';
  return remaining(g, b) === 0 ? 'Surveyed' : '';
}
function production(g: Game, dt: number) {
  let completed = false;
  for (const job of workingOrders(g)) {
    job.left -=
      dt *
      (1 +
        0.15 * (g.survival?.levels.wrench ?? 0) +
        bonus(g, job.id === 'room' || room(job.id) ? 'buildBot' : 'repairBot'));
    if (job.left <= 0) {
      const { id } = job;
      const copy = room(id) && g.level[id] > 0 && g.slots[job.bay] === null;
      install(g, job);
      if (job.drill !== undefined) setDrill(g, job.bay, job.drill);
      if (job.site) g.deck = job.site.deck;
      else if (room(id)) g.deck = g.bays[job.bay]?.deck ?? 0;
      if (id === 'workshop') {
        const current = specialists(g.level.workshop);
        const count = copy
          ? current
          : (current - specialists(g.level.workshop - 1)) *
            g.slots.filter((id) => id === 'workshop').length;
        for (let i = 0; i < count; i++) g.bots.push(null);
      }
      if (!job.refitLevel) {
        g.career.installs++;
        gain(g, 10, 2);
      }
      if (!copy) unlockProduction(g, id);
      completed = true;
      unload(g);
      note(g, equipment[id].name + ' installed');
    }
  }
  if (completed && g.order) {
    const remaining = [g.order, ...g.queue].filter((job) => job.left > 0);
    g.order = remaining.shift() ?? null;
    g.queue = remaining;
    dispatch(g);
  }
  const before = g.processed;
  if (g.garden.meals > 0 && g.garden.buff === 0) {
    const t = dayTime(g.time).t;
    if ((t >= 212 && t < 232) || (t >= 668 && t < 692) || (t >= 1181 && t < 1200)) {
      g.garden.meals--;
      g.garden.buff = 240;
      note(g, 'Garden meal · +25% XP and +15% production for 4 min');
    }
  }
  const paid = manage(g, dt);
  if (g.processed > before) gain(g, 3 * (g.processed - before), g.processed - before);
  if (paid) gain(g, 5, 1);
  if (paid && g.survival?.levels.lunch && g.survival.hp > 0)
    g.survival.hp = Math.min(hull(g.survival), g.survival.hp + 6 * g.survival.levels.lunch);
  if (paid) note(g, 'Pod returned  ·  +' + paid + ' credits');
}
export function cargoBotPrice(g: Game) {
  return Math.round(110 * 1.65 ** (g.bots.length - 1));
}
export function addCargoBot(g: Game) {
  const cost = cargoBotPrice(g);
  if (!g.survival || blocked(g.survival) || g.credits < cost) return false;
  g.credits -= cost;
  g.bots.push(null);
  g.patrol[g.bots.length - 1] = 0;
  return true;
}
export const maxTurnRate = 0.92;
export type Controls = { turn: number; throttle: number; brake: boolean; heading?: number };
import {
  dayTime,
  rememberFamily,
} from './family.ts';
export { watch } from './family.ts';
export function tick(g: Game, input: Controls, dt: number, edge?: SpawnDistance) {
  if (g.survival && blocked(g.survival)) return;
  const beforeLevel = rank(g.career.xp).level;
  g.time += dt;
  if (!g.survival) rememberFamily(g);
  const drive = g.survival?.levels.drive ?? 0;
  const speed = engineSpeed(g.level.engine) * (1 + 0.14 * drive);
  const turnRate = maxTurnRate * (1 + 0.12 * drive + 0.1 * (g.survival?.levels.tap ?? 0));
  const delta = (input.heading ?? g.angle) - g.angle;
  const steer =
    input.heading === undefined
      ? input.turn
      : Math.max(-1, Math.min(1, Math.atan2(Math.sin(delta), Math.cos(delta)) * 2));
  // Ease into a turn, then settle promptly when the player lets go.
  const response = steer === 0 || Math.sign(steer) !== Math.sign(g.spin) ? 12 : 4.5;
  g.spin += (steer * turnRate - g.spin) * (1 - Math.exp(-dt * response));
  g.spin = Math.max(-turnRate, Math.min(turnRate, g.spin));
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
      ? forward +
        (speed * g.thrust - forward) *
          (1 -
            Math.exp(
              -dt *
                2.25 *
                (1 +
                  0.1 * (g.survival?.levels.clutch ?? 0) +
                  0.05 * trained('flight', g.visited.length - 1, g.career)),
            ))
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
  if (!g.visited.includes(key)) {
    g.visited.push(key);
    gain(g, 3, 0.5);
  }
  if (g.survival) survivalTick(g, g.survival, dt, edge);
  extract(g, dt);
  supply(g, dt);
  production(g, dt);
  explore(g, dt);
  const completed = advanceCareer(g, dt);
  if (completed) note(g, completed);
  const newLevel = rank(g.career.xp).level;
  if (!g.survival && newLevel > beforeLevel)
    note(g, 'Level ' + newLevel + ' · +' + (newLevel - beforeLevel) * 5 + ' research points');
}
