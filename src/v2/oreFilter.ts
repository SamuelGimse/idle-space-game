import type {
  Game,
} from './game.ts';
import {
  baseOres,
  isOre,
  mineralById,
  minerals,
  type Ore,
  survivalMinerals,
  survivalOres,
} from './minerals.ts';
import {
  type Miner,
  miners,
  starter,
} from './miners.ts';

// Tiers follow the same element order as the smelter. Every mineral of an
// element shares its unlock, but the captain may filter individual minerals.
const heavy: Miner[] = ['sonic', 'bomb', 'dart', 'saw', 'rift'];
const precision: Miner[] = ['prism', 'lance', 'flare', 'rift'];
const exotic: Miner[] = ['vortex', 'rift'];
export function requirement(item: Ore) {
  const { tier } = mineralById[item];
  const tools = tier >= 24 ? exotic : tier >= 22 ? precision : tier >= 19 ? heavy : null;
  const level =
    tier <= 2 ? 1 : tier <= 18 ? 2 + Math.floor((tier - 3) * 0.7) : 14 + 2 * (tier - 19);
  return { tools, level };
}
function botTier(item: Ore) {
  return item === 'gibbsite' ? 3 : requirement(item).level;
}
export function requirementText(item: Ore, survival = false) {
  if (survival) return 'Bot tower Mk ' + botTier(item);
  const { tools, level } = requirement(item);
  return (
    'Lv ' +
    level +
    ' · ' +
    (tools ? tools.map((id) => miners[id].name).join(' / ') : 'Any mining weapon')
  );
}
export function supportsOre(tool: Miner, level: number, item: Ore) {
  const req = requirement(item);
  return level >= req.level && (!req.tools || req.tools.includes(tool));
}
export function unlocked(g: Game, item: Ore) {
  if (g.survival) return survivalOres.includes(item) && g.level.drone >= botTier(item);
  return (
    supportsOre(starter, g.level[starter], item) ||
    g.mounts.some((id) => id && supportsOre(id, g.level[id], item))
  );
}
export function allowed(g: Game, item: Ore) {
  return !g.ignoredOres.includes(item) && unlocked(g, item);
}
export function canTarget(g: Game, id: Miner, level: number, kind: string) {
  return (
    isOre(kind) &&
    !g.ignoredOres.includes(kind) &&
    (g.survival
      ? id === starter && survivalOres.includes(kind) && level >= botTier(kind)
      : supportsOre(id, level, kind))
  );
}
export function filterOres(g: Game, items: Ore[], action: 'on' | 'off' | 'only') {
  const ignored = new Set(g.ignoredOres);
  if (action === 'only') for (const m of minerals) ignored.add(m.id);
  for (const item of items)
    if (action === 'off') ignored.add(item);
    else ignored.delete(item);
  g.ignoredOres = [...ignored];
  if (g.aim && !canTarget(g, starter, g.level[starter], g.aim.kind)) g.aim = null;
  if (action !== 'on') g.priority = '';
}
export function beltOres(g: Game) {
  return baseOres.filter((id) => allowed(g, id));
}
export function probeOres(g: Game) {
  return (['copper', 'titanium'] as const).filter((id) => allowed(g, id));
}
export function yieldHint(tool: Miner, level: number, survival = false) {
  if (survival) {
    const next = survivalMinerals.find((m) => botTier(m.id) > level);
    return next ? 'Mk ' + botTier(next.id) + ' unlocks ' + next.symbol : 'All four ores unlocked';
  }
  const catalog = minerals;
  const next = catalog.find((m) => !supportsOre(tool, level, m.id) && supportsOre(tool, 31, m.id));
  if (!next) return 'All compatible ores unlocked';
  const threshold = requirement(next.id).level;
  const list = catalog.filter(
    (m) => requirement(m.id).level === threshold && supportsOre(tool, threshold, m.id),
  );
  return 'Lv ' + threshold + ' unlocks ' + [...new Set(list.map((m) => m.symbol))].join(' + ');
}
