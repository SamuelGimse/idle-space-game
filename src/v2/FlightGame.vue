<script setup lang="ts">
import {
  computed,
  onMounted,
  onUnmounted,
  onUpdated,
  reactive,
  ref,
  shallowReactive,
  toRaw,
} from 'vue';

import {
  type Channel,
  channels,
  defaultMix,
  FlightAudio,
} from './audio.ts';
import {
  botAt,
  frameAt,
  frames,
  specialties,
} from './bots.ts';
import {
  default as CrewPortrait,
} from './CrewPortrait.vue';
import {
  designAt,
  designs,
} from './designs.ts';
import {
  available,
  batchSize,
  copies,
  engineSpeed,
  equipment,
  gardenCapacity,
  type Level,
  lineInfo,
  lineMachine,
  machineLimit,
  needsSlot,
  panelPower,
  power,
  price,
  productionSpeed,
  repeatable,
  type Room,
  room,
  roomStats,
  scanBonus,
  survivalEquipment,
  type Upgrade,
  upgrades,
} from './equipment.ts';
import {
  chooseFaction,
  type Faction,
} from './factions.ts';
import {
  addCargoBot,
  cargoBotPrice,
  type Controls,
  fieldSite,
  launch,
  missionRange,
  newGame,
  nextExpedition,
  note,
  order,
  planned,
  remaining,
  repairLimit,
  restore,
  saveKey as friendlyKey,
  setDrill,
  stow,
  surveyStatus,
  survivalGame,
  targets,
  tick,
  watch,
  workingOrders,
  wreckSignal,
} from './game.ts';
import {
  gearSheet,
} from './gearArt.ts';
import {
  default as GearIcon,
} from './GearIcon.vue';
import {
  amount,
  capacity,
  deliveryBonus,
  duration,
  type Item,
  knownProducts,
  nameOf,
  premium,
  quote,
  recipesFor,
  send,
  starterRate,
  starterSales,
  starterUnits,
  unit,
  unload,
} from './industry.ts';
import {
  amountText,
  buyFleet,
  type FleetItem,
  type Perk,
  perks,
  prestige,
  saleMultiplier,
  unlockPerk,
} from './legacy.ts';
import {
  default as LegacyPanel,
} from './LegacyPanel.vue';
import {
  default as MineralPanel,
} from './MineralPanel.vue';
import type {
  Ore,
} from './minerals.ts';
import {
  baseOres,
  goldCredits,
  metalName,
  mineralById,
  survivalOres,
} from './minerals.ts';
import {
  botMilestones,
  botsPerTower,
  isMiner,
  miners,
  mountPoint,
  points,
  starter,
  towerCount,
  towerLimit,
  towerName,
} from './miners.ts';
import {
  allowed,
  filterOres,
  probeOres,
  requirementText,
  unlocked,
  yieldHint,
} from './oreFilter.ts';
import {
  default as OreFilter,
} from './OreFilter.vue';
import {
  objective,
  rank,
} from './progression.ts';
import {
  default as ProgressPanel,
} from './ProgressPanel.vue';
import {
  frameClock,
  mobileDisplay,
} from './renderBudget.ts';
import {
  type Body,
  cell,
  distance,
  isOre,
  profile,
  span,
} from './space.ts';
import {
  blocked,
  equip,
  type LevelChoice,
} from './survival.ts';
import {
  arsenal,
  buyWeapon,
  cadence,
  type ItemId,
  items,
  maxRank,
  weaponBuildPrice,
  type WeaponId,
  weaponLimit,
  weaponMenu,
  weaponMounts,
  weaponStats,
  weaponUpgradePrice,
} from './survivalGear.ts';
import {
  default as SurvivalHud,
} from './SurvivalHud.vue';
import {
  cycleBonus,
  magnetRadius,
  milestone,
  toolPerformance,
  toolSummary,
} from './toolStats.ts';
import {
  createView,
} from './view.ts';
const props = defineProps<{ survival: boolean }>();
const saveKey = props.survival ? friendlyKey + '.survival' : friendlyKey;
const paused = ref(props.survival);
const radarTab = ref<'map' | 'survey' | 'filter'>('map');
function changeFilter(items: Ore[], action: 'on' | 'off' | 'only') {
  filterOres(g, items, action);
  save();
}
function openFilter() {
  if (panel.value !== 'Radar') toggle('Radar');
  radarTab.value = 'filter';
}
function oreStatus(item: Ore) {
  if (!unlocked(g, item)) return 'Locked · ' + requirementText(item, !!g.survival);
  return g.ignoredOres.includes(item) ? 'Off · Radar → Ore filter' : '';
}
const freshChoice = ref(false);
const cargoQuery = ref('');
const emit = defineEmits<{ relaunch: [] }>();
const canvas = ref<HTMLCanvasElement>(),
  overlay = ref<HTMLCanvasElement>();
const warning = ref('');
function load() {
  try {
    const raw = localStorage.getItem(saveKey);
    freshChoice.value =
      window.location.protocol === 'file:' && !!raw && !raw.includes('"ignoredOres"');
    return restore(raw);
  } catch {
    warning.value = 'Could not open this save. Playing without saving.';
    return newGame();
  }
}
const loadedGame = load();
const initial = props.survival && !loadedGame.survival ? survivalGame() : loadedGame;
if (initial.survival) {
  // The renderer reads moving enemies, effects and projectiles directly. Only
  // observe top-level run changes and the nested collections used by the HUD.
  const run = initial.survival;
  initial.survival = shallowReactive({
    ...run,
    weapons: reactive(run.weapons),
    levels: reactive(run.levels),
    offers: reactive(run.offers),
    flow: reactive(run.flow),
    fittings: reactive(run.fittings),
  });
}
const g = reactive(initial);
function changeMode(survival: boolean) {
  reset();
  save();
  window.location.hash = survival ? 'survival' : 'friendly';
}
function selectFaction(faction: Faction) {
  if (paused.value && g.survival && chooseFaction(g.survival, faction)) save();
}
function pauseRun(value: boolean) {
  reset();
  paused.value = value;
  last = 0;
  save();
}
function purchaseWeapon(id: WeaponId) {
  if (g.survival && panel.value === 'Build') return beginAddition({ kind: 'weapon', id });
  if (!buyWeapon(g, id)) return;
  audio.play('solar_panel_deploy');
  save();
}
function chooseItem(id: LevelChoice) {
  if (!g.survival) return;
  equip(g.survival, id);
  pauseRun(false);
}
function retry() {
  if (!g.survival || (g.survival.hp > 0 && !paused.value)) return;
  replaceFlight(survivalGame(g));
}
const crews = computed(() => workingOrders(g));
const waiting = computed(() => g.queue.filter((task) => task.ship === undefined));
import {
  remember,
  type Reward,
  rewards,
  snapshot,
} from './rewards.ts';
let previous = snapshot(g);
const pending = ref<Reward[]>([]);
function botFrame(i: number) {
  const frame = frameAt(i);
  return frame ? frames[frame].join(' · ') : 'First crew member';
}
function replay(r: Reward) {
  panel.value = null;
  pending.value.unshift(r);
  revealTime = g.time;
}
let revealTime = 0;
function dismiss() {
  pending.value.shift();
  revealTime = g.time;
}
function milestones() {
  const now = snapshot(g);
  const batch = rewards(g, previous, now);
  previous = now;
  if (batch.length) {
    if (!pending.value.length) revealTime = g.time;
    pending.value.push(...batch);
    remember(g, batch);
  }
  const hold = pending.value[0]?.story ? 7 : pending.value.length > 1 ? 3.4 : 5;
  if (pending.value.length && g.time - revealTime > hold) dismiss();
  return batch.length > 0;
}
const audio = new FlightAudio();
const soundKey = 'idle-space-game.flight2.sound';
const mix = reactive(defaultMix());
const audible = ref(false),
  volume = ref(80);
let resumeOnGesture = false;
try {
  for (const channel of channels) {
    const entry = localStorage.getItem(soundKey + '.' + channel);
    if (entry !== null && /^([0-9]{1,2}|100)$/.test(entry)) mix[channel] = Number(entry);
    audio.setChannel(channel, mix[channel]);
  }
  const saved = Number(localStorage.getItem(soundKey));
  if (Number.isInteger(saved) && Math.abs(saved) > 0 && Math.abs(saved) <= 100) {
    volume.value = Math.abs(saved);
    resumeOnGesture = saved > 0;
  }
} catch {
  /* Storage can be unavailable on a local file. */
}
function adjustChannel(channel: Channel, event: Event) {
  const value = (event.target as InstanceType<typeof window.HTMLInputElement>).valueAsNumber;
  mix[channel] = value;
  audio.setChannel(channel, value);
  try {
    localStorage.setItem(soundKey + '.' + channel, String(value));
  } catch {
    /* Use the live mixer without storage. */
  }
}
function storeSound() {
  try {
    localStorage.setItem(soundKey, String((audible.value ? 1 : -1) * volume.value));
  } catch {
    /* Keep session controls working. */
  }
}
function setSound(enabled: boolean) {
  resumeOnGesture = false;
  audible.value = enabled;
  if (enabled) {
    audio.setVolume(volume.value / 100);
    void audio.enable().catch(() => {
      audible.value = false;
      audio.mute();
      storeSound();
      note(g, 'Sound unavailable in this browser');
    });
  } else audio.mute();
  storeSound();
}
function unlock() {
  if (resumeOnGesture) setSound(true);
}
function changeVolume(event: Event) {
  const value = (event.target as InstanceType<typeof window.HTMLInputElement>).valueAsNumber;
  if (!value) {
    setSound(false);
    return;
  }
  volume.value = value;
  if (!audible.value) setSound(true);
  else {
    audio.setVolume(value / 100);
    storeSound();
  }
}
const friendlyTabs = ['Radar', 'Sales pod', 'Build', 'Upgrade', 'Research', 'Crew'] as const;
const survivalTabs = ['Radar', 'Sales pod', 'Inventory', 'Build', 'Upgrade', 'Items'] as const;
const tabs = g.survival ? survivalTabs : friendlyTabs;
type Panel = (typeof friendlyTabs)[number] | (typeof survivalTabs)[number];
const paths = {
  Inventory: 'M3 5h18v15H3ZM3 10h18M8 5v5m8-5v5M9 14h6',
  Items: 'M12 2l9 6v8l-9 6-9-6V8ZM3 8l9 6 9-6M12 14v8M8 5l9 6',
  Research: 'M9 3h6M10 3v6l-6 10q-1 2 2 2h12q3 0 2-2L14 9V3M8 14h8M12 17v.1',
  Radar: 'M20 12a8 8 0 1 1-8-8 M16 12a4 4 0 1 1-4-4 M12 12 21 3 M17 3h4v4',
  'Sales pod': 'M3 7 12 2 21 7v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M8 5l9 5',
  Upgrade: 'M12 21V4m-7 7 7-7 7 7M5 18l7-7 7 7',
  Build: 'M3 12h18M12 3v18M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  Crew: 'M8 20h8a4 4 0 0 0 4-4v-6a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v6a4 4 0 0 0 4 4M12 6V2M9 12v2M15 12v2M2 12v3M22 12v3',
};
const panel = ref<Panel | null>(null);
import {
  aftLength,
  baseBay,
  type Bay,
  bayName,
  bayPoint,
  deckLabel,
  directions,
  extensions,
  pairRoot,
} from './layout.ts';
const direction = ref<(typeof directions)[number]>('Along hull');
const options = computed(() => extensions(plan.value.bays, !!g.survival));
const mountsAvailable = computed(() =>
  g.survival ? options.value : options.value.filter((o) => o.mode === direction.value));
const preview = ref<Bay | null>(null);
const mapSite = computed(
  () =>
    mountsAvailable.value.find((o) => o.site === preview.value)?.site ??
    mountsAvailable.value[0]?.site,
);
const blueprint = computed(() => {
  const target = mapSite.value;
  const roots = plan.value.bays;
  const pair = target ? pairRoot(target) : null;
  const sites = target ? [...roots, target, ...(pair === null ? [] : [baseBay(pair)])] : roots;
  const length = aftLength(sites);
  const tiles = sites.map((site, i) => ({
    ...bayPoint(i, 0, sites),
    site,
    candidate: i >= roots.length,
  }));
  const half = Math.max(128, ...tiles.map((t) => Math.abs(t.y) + 45));
  return { length, tiles, viewBox: [-length - 219, -half, length + 480, 2 * half].join(' ') };
});
const decks = computed(() => [...new Set(g.bays.map((b) => b.deck))].sort((a, b) => b - a));
function address(i: number) {
  return bayName(plan.value.bays[i] ?? baseBay(i));
}
type Addition =
  | { kind: 'weapon'; id: WeaponId }
  | { kind: 'tower'; drill: boolean }
  | { kind: 'machine'; id: Room };
const addition = ref<Addition | null>(null);
const placement = computed(() => {
  const a = addition.value;
  if (a?.kind === 'weapon' && g.survival)
    return { name: arsenal[a.id].name, cost: weaponBuildPrice(g.survival, a.id, g.bays) };
  if (a?.kind === 'tower') return { name: towerName(a.drill), cost: cost(starter) };
  const id = a?.kind === 'machine' ? a.id : (placing.value ?? 'room');
  return { name: equipment[id].name, cost: cost(id) };
});
function beginAddition(a: Addition | null) {
  addition.value = a;
  g.deck = 0;
  placing.value = 'room';
  compactBuild.value = false;
  chooseDirection(options.value[0]?.mode ?? 'Along hull');
}
function cancelPlacement() {
  placing.value = null;
  addition.value = null;
}
function placeRoom(site: Bay) {
  const a = addition.value;
  const placed =
    a?.kind === 'weapon'
      ? buyWeapon(g, a.id, site)
      : a?.kind === 'tower'
        ? order(g, starter, plan.value.mounts.indexOf(null), false, site, a.drill)
        : order(g, a?.id ?? 'room', plan.value.slots.length, false, site);
  if (!placed) return;
  if (a) {
    audio.play('solar_panel_deploy');
    g.deck = site.deck;
  }
  cancelPlacement();
  save();
}
function sectionLabel(i: number) {
  const b = plan.value.bays[i];
  if (b?.weapon) return arsenal[b.weapon].name;
  if (b?.tower !== undefined) return towerName(g.survival?.drillers.includes(b.tower));
  const id = plan.value.slots[i];
  return id ? equipment[id].name : 'Empty bay';
}
function towerLocation(slot: number) {
  if (slot === -1) return 'Starter tower';
  const i = g.bays.findIndex((b) => b.tower === slot);
  return i < 0 ? points[slot]?.name : address(i);
}
function botStats(drill: boolean, stats: Level) {
  const t = toolPerformance(g, starter, stats, drill);
  return (
    (t.reach / 10).toFixed(1) +
    ' m · ' +
    t.count +
    ' force · ' +
    t.interval.toFixed(2) +
    ' s per cut · ' +
    (drill ? 'Returns when depleted' : 'Returns after one cut')
  );
}
const category = ref('Ship');
const inspection = computed(
  () => !!g.survival && (panel.value === 'Upgrade' || panel.value === 'Items' || !!placing.value),
);
const shopPanel = ref<InstanceType<typeof window.HTMLElement>>();
const categories = computed(() =>
  panel.value === 'Build'
    ? g.survival
      ? ['Mining', 'Crafting', 'Ship', 'Combat']
      : ['Rooms', 'Mining', 'Hull']
    : g.survival
      ? ['Combat', 'Ship', 'Crafting', 'Mining']
      : ['Ship', 'Rooms', 'Mining', 'Fleet']);
const equipped = computed(() => (g.survival ? weaponMounts(g.survival, g.bays) : []));
const combatOptions = computed(() => {
  const r = g.survival;
  if (!r) return [];
  const build = panel.value === 'Build';
  return weaponMenu(r, build).map((id) => ({
    id,
    weapon: arsenal[id],
    installed: equipped.value.filter((m) => m.id === id).length,
    weaponCost: build ? weaponBuildPrice(r, id, g.bays) : weaponUpgradePrice(r, id),
    maxed: !build && r.weapons[id] >= maxRank,
    previewRank: build ? Math.max(1, r.weapons[id]) : Math.min(maxRank, r.weapons[id] + 1),
  }));
});
const equippedCount = computed(() => equipped.value.length);
const workforce = computed(() => {
  const flow = g.survival?.flow ?? [];
  const mined = flow.reduce((a, v) => a + v.mined, 0),
    sold = flow.reduce((a, v) => a + v.sold, 0);
  return {
    mined,
    sold,
    net: mined - sold,
    stock: amount(g.stock),
    hauling: g.bots.filter(Boolean).length,
    miners: towerCount(g.mounts) * botsPerTower(g.level.drone),
    active: g.flights.filter((f) => f.kind === 'drone').length,
    held: g.flights.reduce((sum, f) => sum + f.cargo, 0),
  };
});
function hireBot() {
  if (addCargoBot(g)) {
    audio.play('solar_panel_deploy');
    save();
  }
}
const level = computed(() => rank(g.career.xp));
const goal = computed(() => objective(g));
const stars = computed(() => prestige(g));
const mapOffset = reactive({ x: 0, y: 0 });
const mark = ref<{ x: number; y: number; title: string; rock?: Body } | null>(null);
function track(rock: Body) {
  mark.value = { ...cell(rock), title: rock.name, rock };
  if (isOre(rock.kind) && allowed(g, rock.kind)) g.priority = rock.id;
  toggle(null);
}
const course = computed(() => {
  const target = mark.value;
  if (!target) return '';
  if (target.rock && !remaining(g, target.rock)) return target.title + ' · Depleted';
  const dx = (target.rock?.x ?? target.x * span) - g.position.x,
    dy = (target.rock?.y ?? target.y * span) - g.position.y;
  return (
    target.title +
    '  ·  ' +
    Math.round(Math.hypot(dx, dy) / 10) +
    ' m  ·  ' +
    (Math.round(((Math.atan2(dy, dx) * 180) / Math.PI + 450) % 360) % 360) +
    '°'
  );
});
const revealZoom = 1.4;
import {
  agenda,
  dayTime,
  shipClock,
} from './family.ts';
const onboard = computed(() => dayTime(g.time));
const inside = ref(g.zoom >= revealZoom);
const graphicsKey = saveKey + '.graphics';
const pixel = ref(false);
try {
  pixel.value = localStorage.getItem(graphicsKey) === 'pixel';
} catch {
  // Storage can be disabled for local files.
}
function toggleGraphics() {
  pixel.value = !pixel.value;
  try {
    localStorage.setItem(graphicsKey, pixel.value ? 'pixel' : '3d');
  } catch {
    // Keep the switch usable for this session.
  }
}
function resetView() {
  g.zoom = 1;
  view?.resetCamera();
  orbitMode.value = false;
  cutaway(false);
}
function cutaway(value: boolean) {
  inside.value = value;
  view?.setRoof(!value);
}
function moveStarter() {
  g.solarSides[0] = g.solarSides[0] === 1 ? -1 : 1;
  audio.play('solar_panel_deploy');
  note(g, 'Starter panel · ' + (g.solarSides[0] === 1 ? 'Port' : 'Starboard'));
}
function designStep(delta: number) {
  g.design = (g.design + delta + designs.length) % designs.length;
  cutaway(false);
}
const placing = ref<Upgrade | null>(null);
const sectorId = computed(() => {
  const p = cell(g.position);
  return p.x + ',' + p.y;
});
const here = computed(() => {
  const [x = 0, y = 0] = sectorId.value.split(',').map(Number);
  return { x, y };
});
const biome = computed(() => profile(here.value.x, here.value.y));
const watts = computed(() => power(g.level, g.slots, g.mounts));
const plan = computed(() => planned(g));
const free = computed(() => power(plan.value.level, plan.value.slots, plan.value.mounts).free);
const speed = computed(() => Math.hypot(g.velocity.x, g.velocity.y) / 10);
const loadCount = computed(() => amount(g.pod));
const known = computed(() => knownProducts(g));
const manifest = computed(() =>
  known.value.filter((i) => {
    const q = cargoQuery.value.trim().toLowerCase();
    return (
      !q || nameOf(g, i).toLowerCase().includes(q) || (isOre(i) && mineralById[i].metal.includes(q))
    );
  }));
const lines = computed(() =>
  recipesFor(g)
    .slice()
    .reverse()
    .filter((r) => {
      if (g.survival && !cargoQuery.value) return true;
      const first = r.input[0];
      if (first && isOre(first))
        return (!cargoQuery.value && baseOres.includes(first)) || manifest.value.includes(first);
      return (
        (!cargoQuery.value && r.min === 1) ||
        manifest.value.includes(r.output) ||
        r.input.some((i) => manifest.value.includes(i))
      );
    }));
const contacts = computed(() =>
  targets(g)
    .filter(
      (b) =>
        distance(b, g.position) < Math.max(b.gold ? 1450 : 620, missionRange(g) + 100) &&
        (b.kind !== 'wreck' ||
          distance(b, g.position) <
            330 + scanBonus(g.level.observatory) * copies(g.slots, 'observatory')),
    )
    .sort((a, b) => distance(a, g.position) - distance(b, g.position)));
const map = computed(() => {
  const list = [];
  for (let i = 0; i < 25; i++) {
    const x = here.value.x + mapOffset.x + (i % 5) - 2,
      y = here.value.y + mapOffset.y + Math.floor(i / 5) - 2;
    const place = profile(x, y),
      visited = g.visited.includes(x + ',' + y);
    const current = x === here.value.x && y === here.value.y;
    list.push({
      x,
      y,
      title: place.name,
      current,
      visited,
      label: current ? '◆' : visited ? '•' : place.name.slice(0, 2),
    });
  }
  return list;
});
const probe = computed(() =>
  g.missions.find((m) => m.target.kind === 'field' || m.target.kind === 'planet'));
const miningStatus = computed(() => {
  const active = g.flights.length;
  const working = g.flights.filter((f) => f.drill && f.phase === 'work');
  if (working.length)
    return working.length + ' drilling · ' + working.reduce((sum, f) => sum + f.cargo, 0) + ' held';
  if (active)
    return active + ' / ' + towerCount(g.mounts) * botsPerTower(g.level.drone) + ' deployed';
  if (g.cooldown > 0.2) return 'Reloading';
  if (!survivalOres.some((i) => allowed(g, i))) return 'Check ore filter';
  return 'Seeking ore';
});
const bonusTrips = computed(() => (g.survival ? starterSales - g.sales - Number(g.trip > 0) : 0));
const status = computed(() =>
  g.trip
    ? (g.survival ? '+' + amountText(quote(g)) + ' in ' : 'Returning in ') + Math.ceil(g.trip) + 's'
    : loadCount.value +
      ' / ' +
      (g.dispatchAt ? Math.min(g.dispatchAt, capacity(g)) : capacity(g)) +
      ' loaded');
const selection = computed(() =>
  placing.value && isMiner(placing.value)
    ? points.flatMap((_, i) => (plan.value.mounts[i] ? [] : [i]))
    : placing.value === 'room' || placing.value === 'solar'
      ? []
      : plan.value.slots.flatMap((slot, i) => (slot ? [] : [i])));
import {
  panelCenter,
} from './odyssey.ts';
const pinLayer = ref<HTMLDivElement>();
const compactBuild = ref(false);
type Stats = Record<string, string | number>;
function compareStats(level: number, stats: (n: number) => Stats, complete: boolean) {
  const before = stats(level),
    after = complete ? before : stats(level + 1);
  return Object.entries({ Level: level, ...before }).map(([label, value]) => ({
    label,
    before: value,
    after: complete ? '—' : label === 'Level' ? level + 1 : after[label],
  }));
}
function shipStats(id: Upgrade, n: number, slot: number): Stats {
  const p = plan.value;
  const stats = { ...p.level, [id]: n };
  if (id === starter) {
    const drill = g.survival?.drillers.includes(slot) ?? false;
    const t = toolPerformance(g, starter, stats, drill);
    return {
      'Bots / tower': botsPerTower(n),
      Force: t.count,
      'Cut time': t.interval.toFixed(2) + ' s',
      Reload: t.period.toFixed(2) + ' s',
    };
  }
  if (id === 'engine')
    return {
      Engines: n ? 2 : 1,
      'Top speed':
        ((engineSpeed(n) * (1 + 0.14 * (g.survival?.levels.drive ?? 0))) / 10).toFixed(1) + ' m/s',
    };
  if (id === 'cells')
    return {
      'Per panel': panelPower(n) + ' kW',
      'Free power': power(stats, p.slots, p.mounts).free + ' kW',
    };
  if (id === 'pod')
    return {
      Capacity: capacity(g, stats),
      Trip: duration(g, stats).toFixed(2) + ' s',
      Premium: premium(stats, g.sales, g.career, p.slots) + '%',
    };
  return { 'Batch size': batchSize(n) * 3, 'Speed bonus': '+' + productionSpeed(n) + '%' };
}
type BuildPin = {
  stats?: ReturnType<typeof compareStats>;
  queued?: boolean;
  x: number;
  y: number;
  z?: number;
  label: string;
  name: string;
  place: () => void;
  reason?: string;
  price?: number;
  group?: string;
};
import {
  podPort,
} from './pod.ts';
const selectedItem = ref<ItemId>();
const selectedPin = ref('');
function upgradePins(): BuildPin[] {
  const r = g.survival;
  if (!r || panel.value !== 'Upgrade') return [];
  const result: BuildPin[] = [];
  function hardware(
    id: Upgrade,
    point: { x: number; y: number; z?: number },
    suffix = '',
    slot = -1,
  ) {
    const p = plan.value;
    result.push({
      ...point,
      label: '↑',
      name: (id === starter ? 'Bot towers' : equipment[id].name) + suffix,
      group: group(id),
      queued: p.level[id] !== g.level[id],
      stats: compareStats(
        p.level[id],
        (n) => shipStats(id, n, slot),
        !lineMachine(id) && p.level[id] >= equipment[id].limit,
      ),
      reason: available(p.level, p.slots, id, g.credits, false, p.mounts, true),
      price: cost(id),
      place: () => {
        buy(id);
        save();
      },
    });
  }
  hardware('engine', { x: -198 - aftLength(g.bays), y: 0, z: 10 });
  hardware('cells', panelCenter(0, g.level.cells, g.bays, g.solarSides));
  hardware('pod', podPort);
  hardware(starter, { ...mountPoint(-1, g.design), z: 18 }, ' · Starter');
  for (const [i, site] of g.bays.entries()) {
    if (site.deck !== g.deck) continue;
    const pt = bayPoint(i, g.design, g.bays);
    pt.z += 17;
    const id = g.slots[i];
    if (id && lineMachine(id)) hardware(id, pt, ' · ' + address(i));
    if (site.tower !== undefined && g.mounts[site.tower] === starter)
      hardware(starter, pt, ' · ' + address(i), site.tower);
  }
  for (const { id, bay: i } of weaponMounts(r, g.bays)) {
    if (i >= 0 && g.bays[i]?.deck !== g.deck) continue;
    const pt = i < 0 ? { x: 0, y: 0, z: 70 } : bayPoint(i, g.design, g.bays);
    const price = weaponUpgradePrice(r, id);
    result.push({
      ...pt,
      label: '↑',
      name: arsenal[id].name + (i < 0 ? '' : ' · ' + address(i)),
      price,
      group: 'Combat',
      stats: compareStats(r.weapons[id], (n) => weaponStats(r, id, n), r.weapons[id] >= maxRank),
      reason:
        r.weapons[id] >= maxRank
          ? 'Complete'
          : price > g.credits
            ? 'Need ' + (price - g.credits) + ' more credits'
            : '',
      place: () => purchaseWeapon(id),
    });
  }
  return result;
}
const pins = computed<BuildPin[]>(() => {
  const id = placing.value;
  if (!id) return upgradePins();
  const { bays, level, solarSides } = plan.value;
  if (id === 'room')
    return mountsAvailable.value.flatMap(({ site, parent }) => {
      const at = parent < 0 ? site : (bays[parent] ?? site);
      if (at.deck !== g.deck) return [];
      const pt = bayPoint(-1, g.design, bays, site);
      const vertical = direction.value === 'Stack' || direction.value === 'Below';
      return [
        {
          ...pt,
          z: (vertical ? at.deck * 61 : pt.z) + 14,
          label: direction.value === 'Stack' ? '↑' : direction.value === 'Below' ? '↓' : '+',
          name: 'Extend ' + bayName(site),
          place: () => placeRoom(site),
        },
      ];
    });
  if (id === 'solar')
    return [1, -1].map((side) => ({
      ...panelCenter(level.solar + 1, level.cells, bays, [...solarSides, side]),
      label: '+',
      name: side === 1 ? 'Add port array' : 'Add starboard array',
      place: () => buy('solar', side),
    }));
  return selection.value.flatMap((i) => {
    const weapon = isMiner(id);
    if (!weapon && bays[i]?.deck !== g.deck) return [];
    const point = points[i];
    const pt =
      weapon && point ? { ...mountPoint(i, g.design), z: 48 } : bayPoint(i, g.design, bays);
    return [
      {
        ...pt,
        z: pt.z + 10,
        label: String(i + 1),
        name: 'Install ' + equipment[id].name + ' at ' + (weapon ? point?.name : address(i)),
        place: () => buy(id, i),
      },
    ];
  });
});
function chooseDirection(mode: typeof direction.value) {
  direction.value = mode;
  if (!pins.value.length)
    g.deck = plan.value.bays[mountsAvailable.value[0]?.parent ?? -1]?.deck ?? 0;
}
function alignPins() {
  if (!pinLayer.value || !view) return;
  for (const [i, pin] of pins.value.entries()) {
    const el = pinLayer.value.children.item(i) as HTMLButtonElement | null;
    if (!el) continue;
    const p = view.projectSite(pin);
    if (pin.name === selectedPin.value) {
      const card = el.querySelector('.pin-detail');
      if (card instanceof window.HTMLElement) {
        const limit =
          window.innerWidth >= 760
            ? (shopPanel.value?.getBoundingClientRect().left ?? window.innerWidth)
            : window.innerWidth;
        const bottom =
          window.innerWidth < 760
            ? (shopPanel.value?.getBoundingClientRect().top ?? window.innerHeight)
            : window.innerHeight - 100;
        const dx =
          Math.max(card.offsetWidth / 2 + 6, Math.min(limit - card.offsetWidth / 2 - 6, p.x)) - p.x;
        const top = Math.min(
          bottom - card.offsetHeight - 5,
          p.y + card.offsetHeight + 30 > bottom ? p.y - card.offsetHeight - 23 : p.y + 23,
        );
        card.style.left = 'calc(50% + ' + dx + 'px)';
        card.style.top = 'calc(50% + ' + (Math.max(4, top) - p.y) + 'px)';
      }
    }
    el.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px) translate(-50%,-50%)';
    el.style.visibility = 'visible';
  }
}
function toggle(tab: Panel | null) {
  selectedPin.value = '';
  panel.value = panel.value === tab ? null : tab;
  if (panel.value === 'Radar') {
    audio.play('radar_ping');
    radarTab.value = 'map';
  }
  cargoQuery.value = '';
  if (g.survival) {
    reset();
    last = 0;
    save();
  }
  category.value =
    tab === 'Build'
      ? g.survival
        ? 'Mining'
        : 'Rooms'
      : g.survival && tab === 'Upgrade'
        ? 'Combat'
        : 'Ship';
  cancelPlacement();
}
function choose(i: Item) {
  g.sell = g.sell.includes(i) ? g.sell.filter((x) => x !== i) : [...g.sell, i];
  unload(g);
}
function buy(id: Upgrade, bay?: number) {
  if (g.survival && id === 'room') return beginAddition(null);
  if (g.survival && panel.value === 'Build' && room(id))
    return beginAddition({ kind: 'machine', id });
  if (panel.value === 'Upgrade' && isMiner(id) && plan.value.level[id]) {
    order(g, id, id === starter ? -1 : plan.value.mounts.indexOf(id), true);
    return;
  }
  if ((needsSlot(plan.value.level, id) || id === 'solar' || copyOf(id)) && bay === undefined) {
    if (!g.survival) cutaway(!isMiner(id));
    if (id === 'room' && !mountsAvailable.value.length)
      direction.value = options.value[0]?.mode ?? 'Along hull';
    compactBuild.value = false;
    placing.value = id;
    if (id === 'solar') g.deck = 0;
    if (id === 'room' && !pins.value.length)
      g.deck = plan.value.bays[mountsAvailable.value[0]?.parent ?? -1]?.deck ?? 0;
    if (!pins.value.length && room(id))
      g.deck = plan.value.bays[selection.value[0] ?? 0]?.deck ?? 0;
    return;
  }
  if (
    order(
      g,
      id,
      bay ??
        Math.max(
          0,
          plan.value.slots.findIndex((slot) => slot === id),
        ),
    )
  )
    placing.value = null;
}
function interact(b: Body) {
  const state = surveyStatus(g, b);
  if (state) {
    note(g, b.name + ' · ' + state);
    return;
  }
  if (isOre(b.kind)) {
    const reason = oreStatus(b.kind);
    if (reason) {
      note(g, reason);
      if (panel.value === 'Radar') openFilter();
      return;
    }
    g.priority = b.id;
    note(g, 'Priority · ' + b.name);
    toggle(null);
  } else if (launch(g, b)) toggle(null);
  else note(g, 'Move within ' + missionRange(g) / 10 + ' m and wait for the bot to return');
}
const action = (b: Body) =>
  isOre(b.kind)
    ? !unlocked(g, b.kind)
      ? 'Locked'
      : g.ignoredOres.includes(b.kind)
        ? 'Off'
        : 'Target'
    : b.kind === 'field'
      ? 'Send probe'
      : b.kind === 'wreck'
        ? 'Salvage'
        : 'Scan';
const stored = (id: Upgrade) => panel.value === 'Build' && isMiner(id) && g.stowed.includes(id);
const copyOf = (id: Upgrade) =>
  panel.value === 'Build' && repeatable(id) && plan.value.level[id] > 0;
const cost = (id: Upgrade) =>
  stored(id) ? 0 : price(plan.value.level, id, copyOf(id), !!g.survival, plan.value.mounts);
function group(id: Upgrade) {
  if (isMiner(id) || id === 'cannon') return 'Mining';
  if (room(id)) return g.survival ? 'Crafting' : 'Rooms';
  if (id === 'solar' || id === 'room') return g.survival ? 'Ship' : 'Hull';
  return 'Ship';
}
function describeLevel(id: Upgrade, stats: Level) {
  if (g.survival && id === 'engine' && !stats.engine) return 'Single drive';
  if (id === 'solar') return panelPower(stats.cells) + ' kW per panel';
  if (id === 'magnet') return magnetRadius(stats) / 10 + ' m pickup radius';
  if (id === 'pod')
    return (
      capacity(g, stats) +
      ' slots · ' +
      duration(g, stats).toFixed(2) +
      ' s · +' +
      premium(stats, g.sales, g.career, plan.value.slots) +
      '% sales'
    );
  if (id === 'cannon') return '+' + cycleBonus(stats.cannon) + '% reload rate for all tools';
  if (isMiner(id)) {
    if (g.survival && id === starter)
      return botsPerTower(stats.drone) + ' per tower · ' + botStats(false, stats);
    return toolSummary(id, toolPerformance(g, id, stats));
  }
  if (g.survival && lineMachine(id))
    return stats[id]
      ? lineInfo[id] +
          ' · ' +
          batchSize(stats[id]) * 3 +
          ' per batch · +' +
          productionSpeed(stats[id]) +
          '% speed'
      : '';
  return roomStats(id, stats[id]);
}
const choices = computed(() =>
  upgrades
    .filter((id) => {
      if (g.survival && !survivalEquipment(id)) return false;
      if (group(id) !== category.value) return false;
      if (g.survival && id === 'engine' && panel.value === 'Build') return !plan.value.level.engine;
      const build =
        id === 'solar' || id === 'room' || ((isMiner(id) || room(id)) && !plan.value.level[id]);
      return copyOf(id) || build === (panel.value === 'Build');
    })
    .sort((a, b) => (isMiner(a) && isMiner(b) ? cost(a) - cost(b) : 0))
    .map((id) => {
      const unlimited = !!g.survival && lineMachine(id);
      const e = equipment[id],
        tier = plan.value.level[id];
      const current = plan.value.level;
      const stats = describeLevel(
        id,
        isMiner(id) && stored(id) && !tier
          ? { ...current, [id]: g.storedLevels[id] ?? 1 }
          : current,
      );
      const next =
        stats && id !== 'solar' && (tier || !isMiner(id)) && (unlimited || tier < e.limit)
          ? describeLevel(id, { ...current, [id]: tier + 1 })
          : '';
      const info =
        g.survival && id === 'room'
          ? 'Extend either side of the main deck'
          : g.survival && lineMachine(id) && !tier
            ? lineInfo[id] + ' · ' + e.watts + ' kW'
            : next
              ? 'Next · ' + next
              : (e.info[tier] ?? e.info.at(-1)) +
                (e.watts > 0 && !tier ? ' · ' + e.watts + ' kW' : '');
      const reason =
        isMiner(id) && panel.value === 'Build' && !plan.value.mounts.includes(null)
          ? g.survival
            ? 'Store a bay in Upgrade to free a mount'
            : 'Store a cannon in Upgrade to free a mount'
          : available(
            plan.value.level,
            plan.value.slots,
            id,
            stored(id) ? Infinity : g.credits,
            copyOf(id),
            plan.value.mounts,
            !!g.survival,
          );
      const bay = isMiner(id) ? g.mounts.indexOf(id) : room(id) ? plan.value.slots.indexOf(id) : -1;
      const position = bay < 0 ? '' : isMiner(id) ? points[bay]?.name : address(bay);
      return {
        id,
        level: tier,
        name:
          g.survival && id === 'engine' && !tier
            ? 'Second engine'
            : g.survival && id === starter
              ? 'Bot towers'
              : copyOf(id)
                ? 'Additional ' + e.name.toLowerCase()
                : e.name,
        limit: unlimited ? Infinity : e.limit,
        bay,
        position: unlimited
          ? plan.value.slots.filter((s) => s === id).length +
            ' / ' +
            machineLimit +
            ' installed or queued'
          : repeatable(id) && tier
            ? Number(id === starter) +
              (isMiner(id) ? plan.value.mounts : plan.value.slots).filter((s) => s === id).length +
              ' installed or queued · shared tier ' +
              tier
            : position,
        info: copyOf(id)
          ? (isMiner(id)
            ? g.survival
              ? 'Independent bot'
              : 'Independent fire'
            : 'Additional capacity') +
            ' · ' +
            e.watts +
            ' kW · Shared upgrades'
          : info,
        reason,
        cost: cost(id),
        color: isMiner(id) ? miners[id].color : '',
        stats,
        milestone: !g.survival && isMiner(id) && tier ? milestone(id, tier) : '',
      };
    }));
let view: ReturnType<typeof createView> | undefined;
const keys = new Set<string>();
const orbitMode = ref(false);
let drag: { x: number; y: number; id: number; orbit: boolean } | null = null;
let heading: number | undefined;
let throttle = 0;
function key(e: KeyboardEvent) {
  if (freshChoice.value) return;
  if (g.survival) {
    if (e.type === 'keydown' && !e.repeat) {
      const offer = g.survival.offers[Number(e.key) - 1];
      if (offer) {
        chooseItem(offer);
        return;
      }
      if (e.code === 'Escape' && !panel.value && !blocked(g.survival)) {
        pauseRun(!paused.value);
        return;
      }
    }
    if (paused.value || blocked(g.survival)) {
      if (panel.value && e.code === 'Escape' && e.type === 'keydown') toggle(null);
      return;
    }
  }
  if (
    e.target instanceof window.HTMLInputElement &&
    e.target.type === 'range' &&
    (e.code.startsWith('Arrow') || e.code === 'Space') &&
    e.type === 'keydown'
  )
    return;
  if (e.type === 'keydown' && !e.repeat) {
    if (
      ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
        e.code,
      )
    )
      beginFlight();
    if (e.code === 'KeyM' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      setSound(!audible.value);
      return;
    }
    unlock();
    if (e.code === 'KeyG' && !e.ctrlKey && !e.metaKey && !e.altKey) toggleGraphics();
    if (inspection.value) return;
    if (e.code === 'KeyV') cutaway(!inside.value);
    if (e.code === 'BracketLeft') designStep(-1);
    if (e.code === 'BracketRight') designStep(1);
  }
  if (e.code === 'KeyR' && e.type === 'keydown') resetView();
  if (e.code === 'Escape') toggle(null);
  if (
    [
      'Space',
      'ArrowUp',
      'ArrowDown',
      'ArrowRight',
      'ArrowLeft',
      'KeyQ',
      'KeyE',
      'KeyW',
      'KeyS',
      'KeyA',
      'KeyD',
    ].includes(e.code)
  ) {
    e.preventDefault();
    if (e.type === 'keydown') keys.add(e.code);
    else keys.delete(e.code);
  }
}
function start(e: InstanceType<typeof window.PointerEvent>) {
  beginFlight();
  if (drag || inspection.value) return;
  canvas.value?.setPointerCapture(e.pointerId);
  drag = {
    x: e.clientX,
    y: e.clientY,
    id: e.pointerId,
    orbit: orbitMode.value || e.button === 2 || e.shiftKey,
  };
}
function move(e: InstanceType<typeof window.PointerEvent>) {
  if (!drag || drag.id !== e.pointerId) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (drag.orbit) {
    view?.orbit(-dx * 0.008);
    refreshStillView();
    drag.x = e.clientX;
    drag.y = e.clientY;
    return;
  }
  if (Math.hypot(dx, dy) > 8) {
    heading = view?.bearing(dx, dy);
    throttle = Math.min(1, Math.hypot(dx, dy) / 75);
  }
}
function stop(e: InstanceType<typeof window.PointerEvent>) {
  if (!drag || drag.id !== e.pointerId) return;
  if (!drag.orbit && e.type === 'pointerup' && heading === undefined) {
    const hit = view?.hit(drag);
    if (hit === 'pod') toggle('Sales pod');
    else if (hit) interact(hit);
    else toggle(null);
  }
  drag = null;
  heading = undefined;
  throttle = 0;
}
function reset() {
  keys.clear();
  drag = null;
  heading = undefined;
  throttle = 0;
}
function controls(): Controls {
  const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
  return {
    turn: held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft'),
    throttle:
      heading === undefined ? held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown') * 0.55 : throttle,
    brake: keys.has('Space'),
    ...(heading === undefined ? {} : { heading }),
  };
}
function zoom(delta: number) {
  if (inspection.value) return;
  refreshStillView();
  const step = delta * (g.zoom < 0.6 || (g.zoom === 0.6 && delta < 0) ? 0.5 : 1);
  g.zoom = Math.round(Math.min(2.6, Math.max(0.25, g.zoom + step)) * 100) / 100;
  if (delta > 0 && g.zoom >= revealZoom) cutaway(true);
  else if (delta < 0 && g.zoom <= 1.25) cutaway(false);
}
let raf = 0,
  last = 0,
  savedAt = 0;
function hire(id: FleetItem) {
  if (!buyFleet(g, id)) return;
  note(g, id === 'drones' ? 'Belt drone online' : 'Trade route opened');
  audio.play('solar_panel_deploy');
  save();
}
function unlockLegacy(id: Perk) {
  if (!unlockPerk(g, id)) return;
  note(g, perks[id][0] + ' · Permanent upgrade');
  audio.play('solar_panel_deploy');
  save();
}
let relaunching = false;
function depart() {
  if (g.survival || warning.value || relaunching) return;
  const next = nextExpedition(g);
  if (next) replaceFlight(next);
}
function eraseProgress() {
  replaceFlight({ ...newGame(), awaitingLaunch: true });
}
function beginFlight() {
  if (!g.awaitingLaunch) return;
  delete g.awaitingLaunch;
  last = 0;
  save();
}
function replaceFlight(next: typeof g) {
  if (relaunching) return;
  try {
    localStorage.setItem(saveKey, JSON.stringify(next));
  } catch {
    note(g, 'Could not save the new expedition · Current ship kept');
    return;
  }
  relaunching = true;
  emit('relaunch');
}
function save() {
  if (warning.value || relaunching || freshChoice.value) return;
  try {
    localStorage.setItem(saveKey, JSON.stringify(toRaw(g)));
    savedAt = g.time;
  } catch {
    warning.value = 'Storage unavailable · this flight is temporary';
  }
}
let pageAway = false;
function pageState(event: Event) {
  pageAway = event.type === 'pagehide';
  if (pageAway) visibility();
  else {
    clock.reset();
    last = 0;
  }
}
function visibility() {
  clock.reset();
  audio.reset();
  reset();
  last = 0;
  save();
}
const combatReward = { category: 'Level up' };
const clock = frameClock();
const flightRate = mobileDisplay() ? 30 : Infinity;
let still = false;
function refreshStillView() {
  if (still) clock.reset();
}
// Changes to the shop, selection and layout need a new frame even though
// simulation time is stopped. Never let paused time accrue as flight time.
onUpdated(refreshStillView);
function draw(now: number) {
  if (!window.document.hidden && !pageAway) {
    const run = g.survival;
    still = !!(
      g.awaitingLaunch ||
      freshChoice.value ||
      (run && (paused.value || panel.value || blocked(run)))
    );
    if (still) last = 0;
    if (!clock.ready(now, still ? 0 : flightRate)) {
      raf = window.requestAnimationFrame(draw);
      return;
    }
    const priorKills = run?.kills ?? 0,
      priorHp = run?.hp ?? 0,
      priorShots = run?.fired ?? 0;
    let remaining = last ? Math.min(0.45, (now - last) / 1000) : 0;
    const input = controls();
    while (
      remaining > 0 &&
      !g.awaitingLaunch &&
      !freshChoice.value &&
      !(run && (paused.value || panel.value || blocked(run)))
    ) {
      const dt = Math.min(remaining, 1 / 30);
      const turn = Number(keys.has('KeyE')) - Number(keys.has('KeyQ'));
      if (turn) view?.orbit(turn * dt * 1.6);
      tick(g, input, dt, view?.spawnDistance);
      if (run && blocked(run)) {
        reset();
        save();
      }
      remaining -= dt;
    }
    last = still ? 0 : now;
    if (run && audible.value) audio.combat(run, priorKills, priorHp, priorShots);
    const earned = milestones();
    const inspect = inspection.value;
    const open = inspect ? !placing.value && panel.value === 'Upgrade' : inside.value;
    view?.setRoof(!open);
    const bounds = inspect ? shopPanel.value?.getBoundingClientRect() : undefined;
    const stacked = window.innerWidth < 760;
    view?.render(
      pixel.value,
      inspect
        ? {
          open,
          items: panel.value === 'Items',
          selected: selectedItem.value ?? g.survival?.fittings.at(-1),
          right: bounds && !stacked ? window.innerWidth - bounds.left - 64 : 0,
          bottom: bounds && stacked ? window.innerHeight - bounds.top - 42 : 30,
          extent: Math.max(
            225,
            ...[...pins.value, ...g.bays.map((_, i) => bayPoint(i, g.design, g.bays))].map(
              (p) => Math.abs(p.y) * 1.48 + 78,
            ),
          ),
        }
        : undefined,
    );
    alignPins();
    if (view && audible.value) {
      const reward = run ? (run.offers.length ? combatReward : undefined) : pending.value[0];
      audio.update(g, inside.value, view.onScreen, reward, earned, still);
    }
    if (g.time - savedAt > 3) save();
  }
  raf = window.requestAnimationFrame(draw);
}
onMounted(() => {
  if (!canvas.value || !overlay.value) return;
  try {
    view = createView(canvas.value, overlay.value, toRaw(g));
    cutaway(inside.value);
  } catch {
    warning.value = 'Three.js requires WebGL 2. Enable hardware acceleration to play.';
    return;
  }
  window.addEventListener('resize', refreshStillView);
  window.addEventListener('keydown', key);
  window.addEventListener('keyup', key);
  window.addEventListener('blur', reset);
  window.document.addEventListener('visibilitychange', visibility);
  window.addEventListener('pagehide', pageState);
  window.addEventListener('pageshow', pageState);
  raf = window.requestAnimationFrame(draw);
});
onUnmounted(() => {
  save();
  window.cancelAnimationFrame(raf);
  audio.dispose();
  view?.dispose();
  window.removeEventListener('resize', refreshStillView);
  window.removeEventListener('keydown', key);
  window.removeEventListener('keyup', key);
  window.removeEventListener('blur', reset);
  window.document.removeEventListener('visibilitychange', visibility);
  window.removeEventListener('pagehide', pageState);
  window.removeEventListener('pageshow', pageState);
});
</script>
<template>
  <main
    :class="{ combat: !!g.survival }"
    @pointerdown="unlock"
    @click="refreshStillView"
  >
    <svg
      v-if="g.survival"
      width="0"
      height="0"
      aria-hidden="true"
      class="gear-source"
    >
      <defs>
        <image
          id="survival-gear"
          :href="gearSheet.sheet"
          :width="gearSheet.columns"
          :height="gearSheet.rows"
        />
      </defs>
    </svg>
    <canvas
      ref="canvas"
      :class="{ pixel }"
      aria-label="Flight deck. Drag to steer or use WASD. Space brakes."
      @contextmenu.prevent
      @pointerdown="start"
      @pointermove="move"
      @pointerup="stop"
      @pointercancel="stop"
      @wheel.prevent="zoom($event.deltaY < 0 ? 0.1 : -0.1)"
    />
    <canvas
      ref="overlay"
      class="overlay"
    />
    <SurvivalHud
      v-if="g.survival && !panel"
      :run="g.survival"
      :mounts="equipped"
      :paused="paused"
      :credits="amountText(g.credits)"
      :mining="miningStatus"
      @faction="selectFaction"
      @shop="toggle('Upgrade')"
      @choose="chooseItem"
      @pause="pauseRun(true)"
      @resume="pauseRun(false)"
      @friendly="changeMode(false)"
      @retry="retry"
    />
    <button
      v-if="!g.survival && !panel && !freshChoice"
      class="modes"
      aria-label="Switch from Friendly to Survival"
      @click="changeMode(true)"
    >
      <span>∞ Friendly</span><b>Survival ↗</b>
    </button>
    <div
      v-if="freshChoice"
      class="fresh"
      role="dialog"
      aria-modal="true"
      aria-label="New flight"
      @keydown.stop
    >
      <section>
        <small>ODYSSEY / V2</small>
        <h2>New flight</h2>
        <p>
          Start with Prospector Bay, iron and copper. This erases the old V2 flight and all prestige
          in this browser. Sound and graphics stay the same.
        </p>
        <button
          class="primary"
          @click="replaceFlight(newGame())"
        >
          Erase old V2 save and start
        </button>
        <button
          class="line"
          @click="
            freshChoice = false;
            save();
          "
        >
          Continue existing flight
        </button>
      </section>
    </div>
    <button
      v-if="g.awaitingLaunch && !panel"
      class="launch"
      @click="beginFlight"
    >
      Start flight · Prospector Bay
    </button>
    <section
      v-if="pending[0] && !g.survival"
      :key="pending[0].category + pending[0].title"
      class="reward"
      :class="[
        pending[0].tone,
        { milestone: pending[0].story || pending[0].category === 'Level up' },
      ]"
      role="dialog"
      :aria-label="pending[0].category"
      aria-live="polite"
    >
      <div
        class="medal"
      >
        <svg
          v-if="pending[0].story"
          viewBox="0 0 100 100"
          aria-hidden="true"
        >
          <path
            d="M13 71V45L22 32H78L87 45V71L73 82H27Z M21 60V44H79V60L72 66H28Z M35 32V23H65V32 M50 23V12 M8 47V68 M92 47V68 M34 75H66"
          />
          <circle
            cx="50"
            cy="11"
            r="3"
          />
          <circle
            cx="38"
            cy="54"
            r="5"
          />
          <circle
            cx="62"
            cy="54"
            r="5"
          />
        </svg>
        <svg
          v-else
          viewBox="0 0 100 100"
          aria-hidden="true"
        >
          <path
            d="M50 5 89 27V73L50 95 11 73V27Z M50 10 85 30V70L50 90 15 70V30Z"
            fill-rule="evenodd"
          />
          <path
            d="M7 42V24L28 12 M72 12 93 24V42 M93 58V76L72 88 M28 88 7 76V58"
          />
          <path
            d="M33 65 50 74 67 65M38 71 50 78 62 71M45 26H55"
          />
        </svg>
        <b
          :class="{ serial: pending[0].badge.length > 3 }"
        >{{ pending[0].badge }}</b>
      </div>
      <div>
        <small>{{ pending[0].category }}</small><strong>{{ pending[0].title }}</strong><span>{{ pending[0].detail }}</span>
        <em
          v-if="pending[0].story"
        >{{ pending[0].story }}</em>
        <div
          v-if="pending[0].category === 'Level up'"
          class="rays"
          aria-hidden="true"
        />
      </div>
      <button
        aria-label="Dismiss reward"
        @click="dismiss"
      >
        ×
      </button>
    </section>
    <header>
      <button
        class="place"
        @click="toggle('Radar')"
      >
        <svg
          viewBox="0 0 40 40"
        >
          <path
            d="M20 3l14 8v18l-14 8-14-8V11zM12 24l6-10 10 9M6 11l6 5m22-5-6 5M20 37v-7"
          />
          <circle
            cx="12"
            cy="24"
            r="2"
          />
          <circle
            cx="18"
            cy="14"
            r="2"
          />
          <circle
            cx="28"
            cy="23"
            r="2"
          />
        </svg>
        <span><small>SECTOR {{ here.x }} / {{ here.y }} · {{ shipClock(onboard.t) }}</small><strong>{{ biome.name }}</strong></span>
      </button>
      <button
        class="wallet"
        @click="toggle('Build')"
      >
        <span><small>POWER</small>{{ watts.used }} / {{ watts.total }} kW</span><span><small>CREDITS</small><b>⬡</b> {{ amountText(g.credits) }}</span>
      </button>
      <button
        v-if="!g.survival && !warning && g.until <= g.time && !wreckSignal(g)"
        class="xp"
        @click="toggle('Research')"
      >
        <small><b>LV {{ level.level }}</b> · {{ Math.floor(level.within) }} /
          {{ level.needed }} XP</small>
        <span
          class="rail"
        ><svg
          viewBox="0 0 100 1"
          preserveAspectRatio="none"
        >
          <rect
            :width="(level.within / level.needed) * 100 + '%'"
            height="1"
          /></svg></span>
        {{ goal.name }} · {{ Math.floor(goal.current) }} / {{ goal.need }}
      </button>
    </header>
    <button
      v-if="course && !panel && !g.survival"
      class="course"
      @click="toggle('Radar')"
    >
      ◇ {{ course }}
    </button>
    <div
      v-if="(!g.survival || !panel) && (warning || g.until > g.time || wreckSignal(g))"
      class="message"
      :class="{ open: panel }"
      role="status"
    >
      {{ warning || (g.until > g.time ? g.notice : 'Derelict signal · Search this sector') }}
    </div>
    <button
      class="graphics"
      aria-label="Pixel graphics"
      aria-keyshortcuts="G"
      :aria-pressed="pixel"
      :title="pixel ? 'Switch to 3D · G' : 'Switch to pixel graphics · G'"
      @click="toggleGraphics"
    >
      <span
        :class="{ chosen: !pixel }"
      >3D</span>
      <span
        :class="{ chosen: pixel }"
      >PIXEL</span>
    </button>
    <div
      v-if="!inspection"
      class="zoom"
    >
      <button
        title="Show inside or outside · V"
        :aria-pressed="inside"
        aria-label="Toggle cutaway"
        :class="{ active: inside }"
        @click="cutaway(!inside)"
      >
        <svg
          viewBox="0 0 24 24"
        >
          <path
            d="m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"
          />
        </svg>
      </button>
      <button
        title="Rotate overhead view · Right drag or Q / E"
        aria-label="Turn map"
        :aria-pressed="orbitMode"
        :class="{ active: orbitMode }"
        @click="orbitMode = !orbitMode"
      >
        <svg
          viewBox="0 0 24 24"
        >
          <path
            d="M3 8h4l2-3h6l2 3h4v12H3z"
          />
          <circle
            cx="12"
            cy="13"
            r="4"
          />
        </svg>
      </button>
      <button
        aria-label="Reset camera"
        title="Reset view · R"
        @click="resetView"
      >
        ↺
      </button>
      <button
        aria-label="Zoom in"
        @click="zoom(0.2)"
      >
        +
      </button><button
        aria-label="Zoom out"
        @click="zoom(-0.2)"
      >
        −
      </button>
    </div>
    <div
      class="sound"
    >
      <button
        :aria-pressed="audible"
        aria-label="Sound"
        :title="audible ? 'Mute sound · M' : 'Enable sound · M'"
        @pointerdown.stop
        @click="setSound(!audible)"
      >
        <svg
          viewBox="0 0 24 24"
        >
          <path
            d="M3 9h4l5-5v16l-5-5H3Z"
          />
          <path
            :d="audible ? 'M16 8q4 4 0 8M19 5q7 7 0 14' : 'M16 9l6 6m0-6-6 6'"
          />
        </svg>
      </button>
      <div
        class="mixer"
      >
        <label><small>{{ audible ? 'Volume' : 'Muted' }}</small>
          <input
            aria-label="Volume"
            type="range"
            min="0"
            max="100"
            :value="audible ? volume : 0"
            @pointerdown.stop
            @input="changeVolume"
          >
          <small>{{ audible ? volume : 0 }}%</small></label>
        <label
          v-for="channel in channels"
          :key="channel"
        >
          <small>{{ channel }}</small>
          <input
            :aria-label="channel + ' volume'"
            type="range"
            min="0"
            max="100"
            :value="mix[channel]"
            @pointerdown.stop
            @input="adjustChannel(channel, $event)"
          >
          <small>{{ mix[channel] }}%</small>
        </label>
      </div>
    </div>
    <div
      v-if="decks.length > 1 && inside"
      class="decks"
    >
      <small>DECK</small>
      <button
        v-for="n in decks"
        :key="n"
        :class="{ active: g.deck === n }"
        :aria-label="'Deck ' + deckLabel(n)"
        @click="g.deck = n"
      >
        {{ deckLabel(n) }}
      </button>
    </div>
    <div
      v-if="placing || (inspection && panel === 'Upgrade')"
      ref="pinLayer"
      class="build-pins"
      :class="{ upgrading: !placing }"
    >
      <div
        v-for="pin in pins"
        :key="pin.name"
        class="anchor"
        :class="{ selected: selectedPin === pin.name }"
      >
        <button
          :title="pin.name"
          :class="{ match: !placing && category === pin.group }"
          :aria-label="placing ? pin.name : 'Inspect ' + pin.name"
          @click="placing ? pin.place() : (selectedPin = selectedPin === pin.name ? '' : pin.name)"
        >
          {{ pin.label }}
        </button>
        <div
          v-if="!placing && selectedPin === pin.name"
          class="pin-detail"
        >
          <strong>{{ pin.name }}</strong>
          <div
            class="compare"
          >
            <small>{{ pin.queued ? 'Queued' : 'Stat' }}</small><small>Before</small><small>After</small>
            <template
              v-for="row in pin.stats"
              :key="row.label"
            >
              <span>{{ row.label }}</span><span>{{ row.before }}</span><b
                :class="{ changed: row.before !== row.after }"
              >{{ row.after }}</b>
            </template>
          </div>
          <small
            v-if="pin.reason && pin.reason !== 'Complete'"
          >Cost · ⬡ {{ amountText(pin.price ?? 0) }}</small>
          <button
            :disabled="!!pin.reason"
            @click="pin.place()"
          >
            {{ pin.reason || 'Upgrade · ⬡ ' + amountText(pin.price ?? 0) }}
          </button>
        </div>
      </div>
    </div>
    <button
      v-if="placing && compactBuild"
      class="open-list"
      @click="compactBuild = false"
    >
      Show build list
    </button>
    <aside
      v-if="panel && !(placing && compactBuild)"
      ref="shopPanel"
      :key="panel + category + (placing ?? '')"
      :class="{ inspecting: inspection }"
    >
      <div
        class="row title"
      >
        <h2>
          <svg
            viewBox="0 0 24 24"
          ><path
            :d="paths[panel]"
          /></svg>{{ panel }}
        </h2>
        <b
          v-if="g.survival"
          class="balance"
        >⬡ {{ amountText(g.credits) }}</b>
        <button
          aria-label="Close"
          @click="toggle(null)"
        >
          ×
        </button>
      </div>
      <ProgressPanel
        v-if="!g.survival && panel === 'Research'"
        :game="g"
        @focus="g.career.focus = $event"
        @depart="depart"
        @unlock="unlockLegacy"
      />
      <template
        v-else-if="panel === 'Items' && g.survival"
      >
        <div
          class="metrics"
        >
          <span>Mounted<b>{{ g.survival.fittings.length }} types</b></span><span>Stacks<b>{{ Object.values(g.survival.levels).reduce((a, b) => a + b, 0) }}</b></span>
        </div>
        <p>
          {{
            g.survival.fittings.length
              ? 'Select an item to locate it on the front pod. Copies share a socket.'
              : 'Collect XP cores and level up to mount your first item on the front pod.'
          }}
        </p>
        <button
          v-for="id in g.survival.fittings"
          :key="id"
          :aria-pressed="id === (selectedItem ?? g.survival.fittings.at(-1))"
          class="line find"
          :class="items[id].rarity"
          @click="selectedItem = id"
        >
          <GearIcon
            :gear="id"
          />
          <span
            class="detail"
          ><strong>{{ items[id].name }}</strong><small>{{ items[id].detail(g.survival.levels[id]) }}</small></span><b>×{{ g.survival.levels[id] }}</b>
        </button>
        <details
          :open="!g.survival.fittings.length"
        >
          <summary>Undiscovered items</summary>
          <template
            v-for="(item, id) in items"
            :key="id"
          >
            <div
              v-if="!g.survival.levels[id]"
              class="line find"
              :class="item.rarity"
            >
              <GearIcon
                :gear="id"
              />
              <span
                class="detail"
              ><strong>{{ item.name }}</strong><small>{{ item.detail(1) }}</small></span><small>{{ item.rarity }}</small>
            </div>
          </template>
        </details>
      </template>
      <template
        v-else-if="panel === 'Inventory' && g.survival"
      >
        <h3>Last 60 seconds · units</h3>
        <div
          class="metrics"
        >
          <span>Mined<b>{{ workforce.mined }}</b></span><span>Sold<b>{{ workforce.sold }}</b></span><span>Balance<b
            :class="{ growing: workforce.net > 0 }"
          >{{ workforce.net > 0 ? '+' : '' }}{{ workforce.net }}</b></span>
        </div>
        <p>
          {{
            workforce.net > 0
              ? 'Mining exceeds sales. Check cargo bots, pod size and reserved goods.'
              : workforce.net < 0
                ? 'Sales are drawing down stored goods.'
                : 'Mining and sales are even.'
          }}
          Sales count on return.
        </p>
        <h3>Workforce</h3>
        <div
          class="metrics"
        >
          <span>Mining bots<b>{{ workforce.active }} / {{ workforce.miners }} out</b></span><span>Cargo bots<b>{{ workforce.hauling }} / {{ g.bots.length }} busy</b></span><span>In flight<b>{{ workforce.held }} ore</b></span>
        </div>
        <h3>Storage · {{ workforce.stock }} units</h3>
        <div
          class="inventory headings"
        >
          <span>GOODS</span><span>HOLD</span><span>POD</span><span>EACH</span>
        </div>
        <div
          v-for="i in known"
          :key="i"
          class="inventory"
        >
          <span>{{ nameOf(g, i) }}</span><b>{{ g.stock[i] }}</b><span>{{ g.pod[i] }}</span><span>⬡ {{ unit(g, i) }}</span>
        </div>
        <button
          class="primary"
          @click="toggle('Sales pod')"
        >
          Manage sales →
        </button>
      </template>
      <template
        v-else-if="panel === 'Sales pod'"
      >
        <div
          class="row"
        >
          <strong>{{
            g.trip ? 'In transit' : loadCount + ' / ' + capacity(g) + ' slots'
          }}</strong><b>⬡ {{ amountText(quote(g)) }}</b>
        </div>
        <small
          v-if="bonusTrips > 0"
          class="starter-bonus"
        >
          Starter bonus · {{ bonusTrips }} {{ bonusTrips === 1 ? 'trip' : 'trips' }} left · +{{
            starterRate
          }}
          per unit up to {{ starterUnits }} units
          <b
            v-if="!g.trip && deliveryBonus(g)"
          >+{{ deliveryBonus(g) }} included</b>
        </small>
        <p>
          {{
            g.survival
              ? 'Base prices for six units · Fe ore ' +
                6 * unit(g, 'iron') +
                ' credits · Fe bars ' +
                6 * unit(g, 'ironBar') +
                ' credits. Uncheck goods to reserve them for processing.'
              : 'Choose what Pip loads. Clear a check to keep that item for production.'
          }}
        </p>
        <small>Auto-send · {{ duration(g).toFixed(1) }} s round trip · +{{
          premium(g.level, g.sales, g.career, g.slots)
        }}% sale premium</small>
        <small
          v-if="!g.survival && saleMultiplier(g) > 1"
        >Fleet &amp; prestige · ×{{ saleMultiplier(g).toFixed(2) }} on new departures</small>
        <div
          class="switch"
        >
          <button
            v-for="size in [0, 6, 12, 18, 24, 48].filter((n) => n < capacity(g))"
            :key="size"
            :class="{ active: (g.dispatchAt ?? 0) === size }"
            @click="g.dispatchAt = size"
          >
            {{ size || 'Full' }}
          </button>
        </div>
        <input
          v-if="known.length > 8"
          v-model="cargoQuery"
          aria-label="Filter cargo"
          class="search-cargo"
          type="search"
          placeholder="Filter cargo by mineral or element"
          @keydown.stop
          @keydown.esc="cargoQuery = ''"
        >
        <div
          class="cargo labels"
        >
          <span>SELL</span><span>ITEM</span><span>HOLD</span><span>POD</span><span>EACH</span>
        </div>
        <label
          v-for="i in manifest"
          :key="i"
          class="cargo"
        >
          <input
            type="checkbox"
            :checked="g.sell.includes(i)"
            @change="choose(i)"
          ><span>{{ nameOf(g, i)
          }}<small
            v-if="isOre(i)"
          >{{ metalName(mineralById[i].metal) }} · Smelter
            {{ g.survival ? 1 : mineralById[i].tier }}</small></span><span>{{ g.stock[i] }}</span><span>{{ g.pod[i] }}</span><b>{{ unit(g, i) }}</b>
        </label>
        <button
          class="primary"
          :disabled="!!g.trip || !loadCount"
          @click="send(g)"
        >
          {{ g.trip ? 'Returns in ' + Math.ceil(g.trip) + 's' : 'Send now' }}
        </button>
        <h3>Production</h3>
        <button
          class="line"
          @click="
            toggle('Radar');
            radarTab = 'survey';
          "
        >
          Browse all {{ recipesFor(g).length }} recipes <b>Minerals →</b>
        </button>
        <p>
          Each step runs automatically. New machines reserve their inputs by default. Check a
          product above to sell it instead.
        </p>
        <div
          v-for="r in lines"
          :key="r.input.join()"
          class="line"
        >
          <span>{{ nameOf(g, r.output)
          }}<small>{{ r.input.map((i) => nameOf(g, i)).join(' + ') }}</small></span>
          <small>{{
            g.level[r.id] < r.min
              ? equipment[r.id].name + ' ' + r.min
              : Object.values(g.batches).some(
                (b) => b.output === r.output && (!b.input || b.input[0] === r.input[0]),
              )
                ? 'Processing'
                : g.bots.some(
                  (j) => j?.item === r.output && (!j.input || j.input[0] === r.input[0]),
                )
                  ? 'In transfer'
                  : r.input.every((i) => g.stock[i])
                    ? 'Ready'
                    : 'Awaiting input'
          }}</small>
        </div>
      </template>
      <template
        v-else-if="panel === 'Build' || panel === 'Upgrade'"
      >
        <div
          class="metrics"
        >
          <span>Free power<b>{{ free }} kW</b></span><template
            v-if="g.survival"
          >
            <span>Sections<b>{{ plan.bays.length }}</b></span><span>Towers<b>{{ towerCount(plan.mounts) }} / {{ towerLimit }}</b></span>
          </template><template
            v-else
          >
            <span>Rooms<b>{{ plan.slots.filter(Boolean).length }} / {{ plan.slots.length }}</b></span><span>Mounts<b>{{ plan.mounts.filter(Boolean).length }} / {{ plan.mounts.length }}</b></span>
          </template>
        </div>
        <div
          v-for="job in placing ? [] : crews"
          :key="job.ship"
          class="install"
        >
          <div
            class="row"
          >
            <span>#{{ (job.ship ?? 0) + 1 }} ·
              {{ job.drill === undefined ? equipment[job.id].name : towerName(job.drill) }}</span><b>Installing · {{ Math.ceil(job.left) }}s</b>
          </div>
          <span
            class="rail"
          ><svg
            viewBox="0 0 100 1"
            preserveAspectRatio="none"
          >
            <rect
              :width="100 * (1 - job.left / 12) + '%'"
              height="1"
            /></svg></span>
        </div>
        <details
          v-if="g.order && !placing"
        >
          <summary>
            {{ crews.length }} / {{ repairLimit }} repair ships · {{ waiting.length }} waiting
          </summary>
          <p
            v-for="(job, i) in waiting"
            :key="i"
          >
            {{ i + 1 }} ·
            {{ job.drill === undefined ? equipment[job.id].name : towerName(job.drill) }}
          </p>
        </details>
        <template
          v-if="placing"
        >
          <h3>Place {{ placement.name }} · ⬡ {{ placement.cost }}</h3>
          <p>
            {{ addition ? 'Hull section included. ' : '' }}Click a marker on the ship or pick a
            location below.
          </p>
          <button
            class="line"
            @click="compactBuild = true"
          >
            Hide list to see the ship
          </button>
          <template
            v-if="placing === 'solar'"
          >
            <p>Arrays fold out at right angles to the hull.</p>
            <button
              v-for="side in [1, -1]"
              :key="side"
              class="line"
              @click="buy('solar', side)"
            >
              <span>{{ side > 0 ? 'Port' : 'Starboard'
              }}<small>{{ plan.solarSides.filter((s) => s === side).length }} installed or queued</small></span><b>+{{ panelPower(plan.level.cells) }} kW</b>
            </button>
          </template>
          <div
            v-if="isMiner(placing)"
            class="schematic"
          >
            <svg
              viewBox="0 0 360 190"
            >
              <path
                d="M26 74 95 32H228L270 53 335 68 350 94 335 120 270 137 228 158H95L26 116ZM40 95H340M85 54V135H231V54Z"
              />
            </svg>
            <button
              v-for="(pt, i) in points"
              :key="pt.name"
              :aria-label="pt.name"
              :title="pt.name"
              :disabled="!!plan.mounts[i]"
              :class="'point-' + i"
              @click="buy(placing, i)"
            >
              {{ i + 1 }}
            </button>
          </div>
          <template
            v-if="placing === 'room'"
          >
            <div
              v-if="!g.survival"
              class="switch"
            >
              <button
                v-for="mode in directions"
                :key="mode"
                :disabled="!options.some((o) => o.mode === mode)"
                :class="{ active: direction === mode }"
                @click="chooseDirection(mode)"
              >
                {{ mode === 'Stack' ? 'Above' : mode === 'Outward' ? 'Beside' : mode }}
              </button>
            </div>
            <p
              v-if="g.survival"
            >
              Choose a port or starboard marker. Each section extends that side outward.
            </p>
            <p
              v-else
            >
              {{
                direction === 'Stack'
                  ? 'Add a deck above a bay. Switch decks in interior view.'
                  : direction === 'Below'
                    ? 'Add a lower deck beneath a bay. Use B1 or B2 to see inside.'
                    : direction === 'Link'
                      ? 'Connect a side wing lengthwise, parallel to the main corridor. Extend two or more adjacent sections first.'
                      : direction === 'Outward'
                        ? 'Extend a bay sideways on the same deck.'
                        : direction === 'Lengthen'
                          ? 'Two rooms and a central corridor per section. ' +
                            plan.bays.filter((b) => b.root >= 5 && b.root < 12 && !b.deck && !b.row)
                              .length +
                            '/7 installed.'
                          : 'Attach directly to the hull.'
              }}
            </p>
            <svg
              class="blueprint"
              :viewBox="blueprint.viewBox"
              role="img"
              aria-label="Planned hull and highlighted new rooms"
            >
              <path
                d="M-150 -44 H50 L102 -62 L225 -22 V22 L102 62 L50 44 H-150Z"
              />
              <rect
                :x="-blueprint.length - 180"
                y="-19"
                :width="blueprint.length + 90"
                height="38"
                rx="9"
              />
              <rect
                v-for="(tile, i) in blueprint.tiles"
                :key="i"
                :x="tile.x - 31"
                :y="-tile.y - 21"
                width="62"
                height="42"
                rx="10"
                :class="{
                  target: tile.candidate,
                  ghost: tile.site.deck !== (mapSite?.deck ?? 0) && !tile.candidate,
                }"
              />
              <path
                class="axis"
                :d="'M' + (-blueprint.length - 112) + ' 0 H168'"
              />
            </svg>
            <button
              v-for="o in mountsAvailable"
              :key="o.parent + bayName(o.site)"
              class="line"
              @mouseenter="preview = o.site"
              @focus="preview = o.site"
              @click="placeRoom(o.site)"
            >
              <svg
                v-if="direction !== 'Lengthen'"
                class="cross"
                viewBox="0 0 80 84"
              >
                <path
                  d="M3 50H78M3 50V35H14V50"
                />
                <rect
                  v-for="(placed, j) in plan.bays.filter((b) => b.root === o.site.root)"
                  :key="j"
                  :x="16 + placed.row * 15"
                  :y="36 - placed.deck * 16"
                  width="13"
                  height="12"
                />
                <rect
                  class="target"
                  :x="16 + o.site.row * 15"
                  :y="36 - o.site.deck * 16"
                  width="13"
                  height="12"
                />
              </svg>
              <svg
                v-else
                class="cross"
                viewBox="0 0 80 55"
              >
                <path
                  d="M3 5H62L76 17V38L62 50H3ZM3 22H62M3 33H62"
                />
                <rect
                  class="target"
                  x="5"
                  y="7"
                  width="29"
                  height="13"
                />
                <rect
                  class="target"
                  x="5"
                  y="35"
                  width="29"
                  height="13"
                />
              </svg>
              <span
                class="position"
              >{{
                 o.parent >= 0
                   ? (direction === 'Stack'
                     ? 'Above '
                     : direction === 'Below'
                       ? 'Below '
                       : 'Beside ') +
                     'bay ' +
                     (o.parent + 1)
                   : direction === 'Lengthen'
                     ? 'Bays ' + (plan.slots.length + 1) + ' & ' + (plan.slots.length + 2)
                     : 'Bay ' + (plan.slots.length + 1)
               }}<small>{{
                 direction === 'Lengthen' ? 'Port + starboard · Deck 1' : bayName(o.site)
               }}</small>
                <small
                  v-if="o.parent >= 0"
                >{{ sectionLabel(o.parent) }}</small> </span><b>⬡ {{ placement.cost }}</b>
            </button>
          </template>
          <button
            v-for="bay in selection"
            :key="bay"
            class="line"
            @click="buy(placing, bay)"
          >
            <span
              v-if="isMiner(placing)"
            >{{ bay + 1 }} · {{ points[bay]?.name }}</span>
            <span
              v-else
            >Bay {{ bay + 1 }} · {{ address(bay) }}</span>
            <b>⬡ {{ cost(placing) }}</b>
          </button>
          <button
            class="primary"
            @click="cancelPlacement"
          >
            Back
          </button>
        </template>
        <template
          v-else
        >
          <div
            class="switch"
          >
            <button
              v-for="cat in categories"
              :key="cat"
              :class="{ active: category === cat }"
              @click="
                category = cat;
                selectedPin = '';
              "
            >
              {{ cat }}
            </button>
          </div>
          <button
            v-if="
              category === 'Rooms' &&
                panel === 'Build' &&
                !g.survival &&
                !plan.slots.includes(null) &&
                plan.level.room < equipment.room.limit
            "
            class="line"
            :disabled="g.credits < cost('room')"
            @click="buy('room')"
          >
            <span>+ Hull extension<small>Lengthen, stack or extend a bay</small></span><b>⬡ {{ cost('room') }}</b>
          </button>
          <p
            v-if="category === 'Rooms' || category === 'Crafting'"
          >
            {{
              panel === 'Build'
                ? g.survival
                  ? 'Build up to five of each machine. Each gets a hull section and shares upgrades with its type.'
                  : 'Select equipment to place in a free bay. Expand the ship under Hull.'
                : 'Upgrades improve production speed. Batch size grows at milestones.'
            }}
          </p>
          <button
            v-if="category === 'Mining'"
            class="line"
            aria-label="Ore filter"
            @click="openFilter"
          >
            Ore filter <b>Choose targets →</b>
          </button>
          <p
            v-if="category === 'Mining'"
          >
            {{
              g.survival
                ? 'Shared level · MK ' +
                  botMilestones[0] +
                  ' unlocks 2 bots per tower · MK ' +
                  botMilestones[1] +
                  ' unlocks 3. ' +
                  g.flights.length +
                  ' / ' +
                  towerCount(g.mounts) * botsPerTower(g.level.drone) +
                  ' bots deployed. Each extra tower costs more.'
                : panel === 'Build'
                  ? 'Upgrade your Prospector Bay first. New weapons cost much more than upgrades.'
                  : 'The built-in Prospector Bay returns ore directly. Upgrades improve every matching weapon and penetrate harder minerals. Refit stored weapons for free.'
            }}
          </p>
          <template
            v-if="g.survival && category === 'Combat'"
          >
            <p>
              <b>{{ equippedCount }} / {{ weaponLimit }} weapons</b> ·
              <template
                v-if="panel === 'Upgrade'"
              >
                Upgrades apply to every copy of that weapon.
              </template>
              <template
                v-else-if="equippedCount >= weaponLimit"
              >
                All slots filled. Improve installed weapons in Upgrade → Combat.
              </template>
              <template
                v-else
              >
                The starter cannon counts as one. You can build multiple copies.
              </template>
            </p>
            <button
              v-for="{ weapon, id, installed, weaponCost, maxed, previewRank } in combatOptions"
              :key="id"
              class="line armament"
              :class="{ owned: g.survival.weapons[id] }"
              :disabled="
                (panel === 'Build' && equippedCount >= weaponLimit) ||
                  maxed ||
                  g.credits < weaponCost
              "
              @click="purchaseWeapon(id)"
            >
              <GearIcon
                :gear="id"
              />
              <span
                class="detail"
              ><strong>{{ weapon.name }}{{ installed ? ' ×' + installed : '' }}</strong><small
                class="spec"
              >{{ g.survival.weapons[id] ? 'MK ' + g.survival.weapons[id] + ' · ' : ''
              }}{{
                id === 'saw'
                  ? 'Close defense'
                  : (weapon.range +
                    60 * g.survival.levels.field +
                    30 * g.survival.levels.scope) /
                    10 +
                    ' m'
              }}
                · {{ cadence(g.survival, id).toFixed(2) }} s</small>
                <small>{{ panel === 'Upgrade' && !maxed ? 'Next · ' : ''
                }}{{ weapon.detail(previewRank) }}</small></span>
              <b
                class="price"
              >{{ maxed ? 'Max' : '⬡ ' + amountText(weaponCost)
              }}<small
                v-if="!maxed"
              >{{
                panel === 'Upgrade'
                  ? 'Upgrade'
                  : equippedCount >= weaponLimit
                    ? 'Full'
                    : installed
                      ? 'Add'
                      : 'Buy'
              }}</small></b>
            </button>
          </template>
          <LegacyPanel
            v-else-if="!g.survival && category === 'Fleet'"
            :game="g"
            fleet
            @hire="hire"
          />
          <p
            v-else-if="!choices.length"
          >
            {{
              panel === 'Build'
                ? 'All installed. Visit Upgrade to improve them.'
                : 'Build a room to unlock its upgrades.'
            }}
          </p>
          <div
            v-if="category === 'Hull'"
            class="hull"
          >
            <button
              aria-label="Previous hull"
              @click="designStep(-1)"
            >
              ‹
            </button>
            <span><small>HULL · {{ g.design + 1 }} / {{ designs.length }}</small>{{ designAt(g.design).name }}</span>
            <button
              aria-label="Next hull"
              @click="designStep(1)"
            >
              ›
            </button>
          </div>
          <button
            v-if="(category === 'Hull' || (g.survival && category === 'Ship')) && panel === 'Build'"
            class="line"
            @click="moveStarter"
          >
            <span>Starter panel<small>{{ g.solarSides[0] === 1 ? 'Port' : 'Starboard' }} ·
              {{ panelPower(g.level.cells) }} kW</small></span>
            <b>Move to {{ g.solarSides[0] === 1 ? 'starboard' : 'port' }}</b>
          </button>
          <button
            v-if="g.survival && category === 'Ship' && panel === 'Build'"
            class="line shop"
            :disabled="g.credits < cargoBotPrice(g)"
            @click="hireBot"
          >
            <span
              class="detail"
            ><span
              class="name"
            >Cargo bot</span><small>{{ g.bots.length }} on board · Carries goods between storage, machines and the
              sales pod.</small></span>
            <b>⬡ {{ amountText(cargoBotPrice(g)) }}</b>
          </button>
          <template
            v-for="e in choices"
            :key="e.id"
          >
            <template
              v-if="g.survival && panel === 'Build' && e.id === starter"
            >
              <button
                v-for="drill in [false, true]"
                :key="Number(drill)"
                class="line shop"
                :disabled="!!e.reason"
                @click="beginAddition({ kind: 'tower', drill })"
              >
                <span
                  class="detail"
                ><span
                   class="name"
                 >{{ towerName(drill) }}</span>
                  <small>{{ botStats(drill, plan.level) }}</small>
                  <small>{{ botsPerTower(plan.level.drone) }} per tower · {{ equipment.drone.watts }} kW
                    · Hull included</small>
                  <small
                    v-if="e.reason"
                  >{{ e.reason }}</small></span>
                <b>{{ stored(starter) ? 'Refit' : '⬡ ' + e.cost }}</b>
              </button>
            </template>
            <button
              v-else
              class="line shop"
              :disabled="!!e.reason"
              @click="buy(e.id)"
            >
              <span
                class="detail"
              >
                <span
                  class="name"
                ><svg
                   v-if="e.color"
                   class="swatch"
                   viewBox="0 0 6 10"
                 >
                   <rect
                     width="6"
                     height="10"
                     :fill="e.color"
                   /></svg>{{ e.name }}
                  <b
                    v-if="stored(e.id) && isMiner(e.id)"
                  >Stored · {{ g.storedLevels[e.id] ?? 1 }}</b></span>
                <small
                  v-if="e.position"
                >{{ e.position }}</small>
                <small
                  v-if="e.stats"
                >{{ e.stats }}</small>
                <small
                  v-if="e.reason !== 'Complete'"
                >{{ e.info }}</small>
                <small
                  v-if="e.milestone"
                  class="milestone"
                >{{ e.milestone }}</small>
                <small
                  v-if="isMiner(e.id)"
                  class="milestone"
                >{{ yieldHint(e.id, Math.max(1, e.level), !!g.survival) }}</small>
                <small
                  v-if="e.reason"
                  class="reason"
                >{{ e.reason }}</small>
              </span>
              <span
                class="price"
              >
                <b
                  v-if="e.reason !== 'Complete'"
                >{{
                  stored(e.id) ? 'Refit' : '⬡ ' + amountText(e.cost)
                }}</b>
                <small
                  v-if="e.level || panel === 'Upgrade'"
                >{{ e.level !== g.level[e.id] ? g.level[e.id] + ' → ' : '' }}{{ e.level }} /
                  {{ e.limit === Infinity ? '∞' : e.limit }}</small>
                <svg
                  v-if="e.limit !== Infinity && (e.level || panel === 'Upgrade')"
                  class="tiers"
                  viewBox="0 0 100 6"
                  aria-hidden="true"
                >
                  <rect
                    class="queued"
                    height="6"
                    :width="(100 * e.level) / e.limit"
                  />
                  <rect
                    class="lit"
                    height="6"
                    :width="(100 * g.level[e.id]) / e.limit"
                  />
                </svg>
              </span>
            </button>
            <template
              v-if="panel === 'Upgrade' && isMiner(e.id)"
            >
              <button
                v-for="i in g.mounts.flatMap((tool, index) => (tool === e.id ? [index] : []))"
                :key="i"
                class="store"
                :disabled="g.order?.id === e.id || g.queue.some((job) => job.id === e.id)"
                @click="stow(g, i)"
              >
                Store {{ g.survival ? 'tower' : e.name }} ·
                {{ g.survival ? towerLocation(i) : points[i]?.name }}
              </button>
            </template>
          </template>
          <template
            v-if="g.survival && category === 'Mining' && panel === 'Upgrade'"
          >
            <div
              v-for="slot in [-1, ...g.mounts.flatMap((id, i) => (id === starter ? [i] : []))]"
              :key="slot"
              class="line"
            >
              <span>{{ towerLocation(slot)
              }}<small>{{ botStats(g.survival.drillers.includes(slot), g.level) }}</small></span>
              <div
                class="switch bot-mode"
              >
                <button
                  :class="{ active: !g.survival.drillers.includes(slot) }"
                  @click="
                    setDrill(g, slot, false);
                    save();
                  "
                >
                  Mining bot
                </button>
                <button
                  :class="{ active: g.survival.drillers.includes(slot) }"
                  @click="
                    setDrill(g, slot, true);
                    save();
                  "
                >
                  Drill bot
                </button>
              </div>
            </div>
          </template>
        </template>
      </template>
      <template
        v-else-if="panel === 'Radar'"
      >
        <div
          class="switch"
        >
          <button
            :class="{ active: radarTab === 'map' }"
            @click="radarTab = 'map'"
          >
            Sector map
          </button>
          <button
            :class="{ active: radarTab === 'survey' }"
            @click="radarTab = 'survey'"
          >
            Minerals
          </button>
          <button
            :class="{ active: radarTab === 'filter' }"
            @click="openFilter"
          >
            Ore filter
          </button>
        </div>
        <OreFilter
          v-if="radarTab === 'filter'"
          :game="g"
          @change="changeFilter"
        />
        <MineralPanel
          v-else-if="radarTab === 'survey'"
          :g="g"
          :here="here"
          @track="track"
        />
        <template
          v-else
        >
          <div
            class="map"
          >
            <button
              v-for="m in map"
              :key="m.x + ',' + m.y"
              :class="{
                current: m.current,
                seen: m.visited,
                marked: mark?.x === m.x && mark?.y === m.y,
              }"
              :title="m.title + ' · ' + m.x + ', ' + m.y"
              @click="mark = m"
            >
              {{ m.label }}
            </button>
          </div>
          <div
            class="pan"
          >
            <button
              @click="mapOffset.x -= 4"
            >
              ←
            </button><button
              @click="mapOffset.y -= 4"
            >
              ↑
            </button><button
              @click="mapOffset.x = mapOffset.y = 0"
            >
              Center
            </button><button
              @click="mapOffset.y += 4"
            >
              ↓
            </button><button
              @click="mapOffset.x += 4"
            >
              →
            </button>
          </div>
          <button
            v-if="mark"
            class="line"
            @click="mark = null"
          >
            <b>◇ {{ course }}</b> Clear
          </button>
          <p
            v-else
          >
            Pick a sector to set a waypoint.
          </p>
          <p>◆ Your sector · • Visited<br>{{ biome.description }}</p>
          <button
            v-if="!g.survival"
            class="line"
            :disabled="!!probe || !remaining(g, fieldSite(g)) || !probeOres(g).length"
            @click="interact(fieldSite(g))"
          >
            <span>Sector probe<small>Once per sector ·
              {{
                probeOres(g)
                  .map(
                    (id) =>
                      (6 + 2 * g.level.hangar * copies(g.slots, 'hangar')) *
                      (id === 'copper' ? 2 : 1) +
                      ' ' +
                      mineralById[id].symbol,
                  )
                  .join(' + ') || 'No eligible Cu or Ti samples'
              }}</small></span><b>{{
              probe
                ? Math.ceil(probe.left) + 's'
                : remaining(g, fieldSite(g))
                  ? 'Send probe'
                  : 'Surveyed'
            }}</b>
          </button>
          <h3>Nearby · {{ missionRange(g) / 10 }} m launch range</h3>
          <button
            v-for="b in contacts"
            :key="b.id"
            class="line"
            @click="interact(b)"
          >
            <span><b
              v-if="b.gold"
              class="vein"
            >⬡ Au · +{{ goldCredits }} credits per unit on bot return</b>{{ b.name
            }}<small
              v-if="isOre(b.kind)"
            >⬡ {{ unit(g, b.kind) }} · {{ mineralById[b.kind].effort - (g.work[b.id] ?? 0) }} HP
              to next unit</small><small
              v-if="isOre(b.kind) && oreStatus(b.kind)"
            >{{ oreStatus(b.kind) }}</small><small>{{ Math.round(distance(g.position, b) / 10) }} m ·
              {{
                Math.round(
                  ((Math.atan2(b.y - g.position.y, b.x - g.position.x) * 180) / Math.PI + 450) %
                    360,
                )
              }}°</small></span><b>{{ surveyStatus(g, b) || action(b) }}</b>
          </button>
          <p
            v-if="!contacts.length"
          >
            No contacts. Fly into a neighbouring sector.
          </p>
        </template>
      </template>
      <template
        v-else
      >
        <CrewPortrait
          :key="String(pixel)"
          :pixel="pixel"
        />
        <details
          v-if="g.log.length"
        >
          <summary>Recent rewards</summary>
          <button
            v-for="(r, i) in g.log"
            :key="i"
            class="line"
            @click="replay(r)"
          >
            <span>{{ r.title }}<small>{{ r.detail }}</small></span><b>View</b>
          </button>
        </details>
        <div
          v-for="who in ['Callum', 'Ellie']"
          :key="who"
          class="line"
        >
          <span>{{ who }}<small>{{ watch(g, who === 'Ellie').activity }}</small></span>
          <b>{{ watch(g, who === 'Ellie').act === 'walk' ? 'Walking' : '●' }}</b>
        </div>
        <details>
          <summary>Family memories · {{ g.moments.length }} / 3</summary>
          <p
            v-if="!g.moments.length"
          >
            Shared moments are saved as Callum and Ellie spend time together.
          </p>
          <div
            v-for="m in g.moments"
            :key="m.id"
            class="line"
          >
            <span>{{ m.title }}<small>Day {{ m.day }} · {{ m.clock }}</small></span><b>♥</b>
          </div>
        </details>
        <details>
          <summary>Coming up</summary>
          <template
            v-for="who in ['Callum', 'Ellie']"
            :key="who"
          >
            <h3>{{ who }}</h3>
            <div
              v-for="item in agenda(g.time, who === 'Ellie').slice(1)"
              :key="item.clock + item.label"
              class="row"
            >
              <small>{{ item.label }}</small><b>{{ item.clock }}</b>
            </div>
          </template>
        </details>
        <div
          class="row"
        >
          <strong>Day {{ onboard.day }}</strong><b>{{ shipClock(onboard.t) }} · Ship time</b>
        </div>
        <div
          class="line"
        >
          <span>{{ g.bots.length }} service bot{{ g.bots.length === 1 ? '' : 's'
          }}<small>{{ g.bots.filter(Boolean).length }} on task ·
            {{ g.bots.filter((b) => !b).length }} patrolling</small></span>
        </div>
        <details>
          <summary>Bot roster · {{ g.firstTrips.length }} first deliveries</summary>
          <div
            v-for="(job, i) in g.bots"
            :key="i"
            class="line"
          >
            <span>{{ botAt(i).name }} · {{ specialties[botAt(i).role][0]
            }}<small>{{ specialties[botAt(i).role][1] }}</small><small>{{ botFrame(i) }}</small><small
              v-if="g.firstTrips.includes(i)"
              class="earned"
            >★ First delivery · {{ botAt(i).serial }}</small></span>
            <b>{{ job ? (job.to === 'garden' ? g.garden.phase : '→ ' + job.to) : 'Patrol' }}</b>
          </div>
        </details>
        <div
          v-if="g.level.garden"
          class="line"
        >
          <span>Garden · {{ g.garden.meals }} /
            {{ gardenCapacity(g.level.garden) * copies(g.slots, 'garden') }} meals<small>{{ g.garden.phase }} {{ g.garden.left > 0 ? Math.ceil(g.garden.left) + 's' : '' }} ·
              Served at breakfast, lunch and supper</small>
            <small
              v-if="g.garden.buff > 0"
            >Fed · +25% XP · +15% production · {{ Math.ceil(g.garden.buff) }}s</small></span>
        </div>
        <div
          class="metrics"
        >
          <span>Ore mined<b>{{ g.mined }}</b></span><span>Processed<b>{{ g.processed }}</b></span><span>Pod sales<b>{{ g.sales }}</b></span>
        </div>
        <button
          class="line"
          @click="toggle('Research')"
        >
          Level {{ level.level }} · Skills and research <b>→</b>
        </button>
        <h3>Field log</h3>
        <p
          v-for="m in g.missions"
          :key="m.target.id"
        >
          {{ m.target.name }} · {{ Math.ceil(m.left) }}s until return
        </p>
        <p
          v-for="entry in g.archive"
          :key="entry"
        >
          {{ entry }}
        </p>
        <p
          v-if="!g.archive.length"
        >
          Click a signal to send a survey bot. Probes and bots return wherever you fly.
        </p>
        <details
          v-if="!g.survival"
        >
          <summary>Reset flight</summary>
          <p>
            Permanently erase Friendly progress on this device, including prestige, and start from
            day one. Sound and graphics settings stay the same.
          </p>
          <button
            class="line"
            @click="eraseProgress"
          >
            Erase Friendly progress
          </button>
        </details>
      </template>
    </aside>
    <button
      v-if="g.survival && !panel && !paused && !blocked(g.survival)"
      class="workforce"
      @click="toggle('Inventory')"
    >
      <span>WORKFORCE</span>
      <span>Mining <b>{{ workforce.active }}/{{ workforce.miners }}</b></span>
      <span>Cargo <b>{{ workforce.hauling }}/{{ g.bots.length }}</b></span>
      <span>60s · Mined <b>{{ workforce.mined }}</b> Sold <b>{{ workforce.sold }}</b></span>
      <b
        :class="{ growing: workforce.net > 0 }"
      >{{ workforce.net > 0 ? '+' : '' }}{{ workforce.net }}</b>
    </button>
    <footer>
      <div
        class="speed"
      >
        <small>VELOCITY</small>{{ speed.toFixed(1) }} <span>m/s</span><small>{{ Math.round(((((g.angle * 180) / Math.PI) % 360) + 450) % 360) }}°</small>
      </div>
      <nav>
        <button
          v-for="tab in tabs"
          :key="tab"
          :class="{ active: panel === tab }"
          @click="toggle(tab)"
        >
          <svg
            viewBox="0 0 24 24"
          ><path
            :d="paths[tab]"
          /></svg><span>{{ tab }}<small
            v-if="tab === 'Sales pod'"
          >{{ status }}</small><small
            v-else-if="tab === 'Inventory'"
          >{{ workforce.stock }} stored</small><small
            v-else-if="tab === 'Items' && g.survival"
          >{{ g.survival.fittings.length }} mounted</small><small
            v-else-if="!g.survival && tab === 'Research' && (stars.pending || stars.available)"
          >✦ Prestige</small></span>
        </button>
      </nav>
      <button
        class="brake"
        @pointerdown="keys.add('Space')"
        @pointerup="keys.delete('Space')"
        @pointerleave="keys.delete('Space')"
        @pointercancel="keys.delete('Space')"
      >
        Brake
      </button>
    </footer>
    <div
      class="hint"
    >
      W / S &nbsp; Thrust &nbsp; · &nbsp; A / D &nbsp; Turn &nbsp; · &nbsp; Space &nbsp; Brake
      &nbsp; · &nbsp; Right drag &nbsp; Turn map &nbsp; · &nbsp; R &nbsp; Reset view &nbsp; · &nbsp;
      V &nbsp; Interior &nbsp; · &nbsp; G &nbsp; Graphics &nbsp; · &nbsp; M &nbsp; Sound
    </div>
  </main>
</template>

<style scoped>
.build-pins {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}
.build-pins .anchor {
  position: absolute;
  left: 0;
  top: 0;
  visibility: hidden;
}
.anchor.selected {
  z-index: 2;
}
.pin-detail {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  top: 38px;
  pointer-events: auto;
  width: max-content;
  padding: 9px;
  background: #0b161ef5;
  border: 1px solid #7098a5;
  text-align: center;
  box-shadow: 0 5px 20px #000a;
}
.compare {
  display: grid;
  grid-template-columns: 1fr auto auto;
  gap: 5px 13px;
  text-align: right;
  font: 12px system-ui;
  font-variant-numeric: tabular-nums;
  min-width: 196px;
  color: #b8c9d6;
  margin: 8px 0;
}
.compare > :nth-child(3n + 1) {
  text-align: left;
}
.line .vein {
  display: block;
  color: #ffd16a;
  font-size: 12px;
}
.starter-bonus {
  display: block;
  margin-top: 6px;
  color: #ffca84;
}
.compare small {
  font-size: 10px;
  color: #c7d5df;
  text-transform: uppercase;
}
.compare .changed {
  color: #8ff0d1;
}
.pin-detail button {
  width: 100%;
  margin-top: 4px;
}
.pin-detail strong {
  display: block;
  font-size: 12px;
  margin-bottom: 6px;
}
.pin-detail button {
  color: var(--gold);
  padding: 7px;
  font-size: 13px;
  background: #3e3326;
}
.upgrading .anchor > button {
  border-radius: 4px;
  width: 26px;
  height: 26px;
  box-shadow: 0 1px 6px #000;
  border-color: #8ba4aa;
  background: #081117db;
  color: #d5edf1;
}
.upgrading .anchor > button.match,
.upgrading .selected > button {
  color: #ffd697;
  border-color: #ffbc67;
  background: #362611;
}
.build-pins .anchor > button {
  display: block;
  pointer-events: auto;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #07151dea;
  color: #abf4ff;
  border: 1px solid #8adef7;
  box-shadow:
    0 0 0 4px #14282d85,
    0 0 15px #51b9cf60;
  text-align: center;
  font: bold 17px system-ui;
}
.build-pins button:hover:not(:disabled) {
  background: #abe9f4;
  color: #10222d;
}
button.open-list {
  position: absolute;
  right: 4%;
  top: 22%;
  background: #12222e;
  padding: 10px 14px;
  color: var(--blue);
  border: var(--edge);
}
.switch {
  flex-wrap: wrap;
}
.switch button {
  min-width: 55px;
}

.fresh {
  position: absolute;
  inset: 0;
  z-index: 30;
  display: grid;
  place-items: center;
  background: #020509b8;
}
.fresh section {
  max-height: 80dvh;
  overflow: auto;
  width: min(370px, 80vw);
  background: #101921;
  border: 1px solid #5d707d;
  padding: 24px;
  box-shadow: 0 10px 60px #000;
}
.fresh small {
  color: #8ee2e8;
  letter-spacing: 2px;
}
.fresh p {
  line-height: 1.55;
  color: #bfced5;
}
.fresh button.line {
  justify-content: center;
}
button.launch {
  position: absolute;
  z-index: 3;
  left: 50%;
  bottom: 24%;
  transform: translateX(-50%);
  padding: 12px 20px;
  white-space: nowrap;
  border: 1px solid #ceac72;
  border-radius: 4px;
  color: #ffdb9d;
  background: #151616ed;
}
.reward {
  box-sizing: border-box;
  --hue: #f7c479;
  position: absolute;
  z-index: 12;
  top: clamp(76px, 12vh, 130px);
  left: 50%;
  width: min(425px, 93vw);
  display: grid;
  grid-template-columns: 78px 1fr 26px;
  align-items: center;
  gap: 14px;
  padding: 14px 12px;
  transform: translateX(-50%);
  border: 1px solid #50606b;
  border-left: 3px solid var(--hue);
  background:
    radial-gradient(ellipse at 6% 115%, #34485888, transparent 70%),
    linear-gradient(108deg, #172330fa, #080e16fa);
  box-shadow: 0 12px 45px #000b;
  pointer-events: none;
  animation: reveal 0.38s ease-out;
}
.line .earned {
  color: #e9bd80;
}
.reward.milestone {
  width: min(490px, 95vw);
  overflow: hidden;
  border: 1px solid var(--hue);
  padding: 20px 14px;
  background:
    radial-gradient(ellipse at 0 70%, #273d47, transparent 64%),
    linear-gradient(118deg, #121c2a, #060b14);
}
.reward.milestone::after {
  pointer-events: none;
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(113deg, transparent 35%, #e2faff20 50%, transparent 65%);
  transform: translateX(105%);
  animation: sweep 1.25s ease-out;
}
.milestone strong {
  font-size: clamp(19px, 3vw, 27px);
}
.milestone em {
  display: block;
  color: #ccdedc;
  margin-top: 9px;
  font:
    italic 13px/1.4 Georgia,
    serif;
}
.milestone .serial {
  margin-top: 78px;
  font: 700 11px monospace;
  letter-spacing: 1px;
}
.milestone .medal svg {
  stroke-width: 2.2;
}
.rays {
  position: absolute;
  left: -42px;
  top: 50%;
  width: 190px;
  height: 190px;
  transform: translateY(-50%);
  background: repeating-conic-gradient(#fbbf5338 0deg 1deg, transparent 1deg 12deg);
  mask-image: radial-gradient(transparent 31%, black 32%, transparent 65%);
  animation: spin-medal 8s linear infinite;
}
@keyframes spin-medal {
  to {
    transform: translateY(-50%) rotate(90deg);
  }
}
@keyframes sweep {
  from {
    transform: translateX(-105%);
  }
}
.reward.mint {
  --hue: #75eac9;
}
.reward.ice {
  --hue: #91ccff;
}
.reward small {
  font: 700 10px monospace;
  text-transform: uppercase;
  letter-spacing: 2px;
  color: var(--hue);
}
.reward strong {
  display: block;
  font-size: 21px;
  margin: 4px 0;
  color: #f4f6fb;
  line-height: 1.12;
}
.reward span {
  display: block;
  font-size: 12px;
  color: #b4c5d5;
  line-height: 1.4;
}
.reward button {
  pointer-events: auto;
  align-self: start;
  padding: 0;
  background: none;
  border: none;
  font-size: 21px;
  min-width: 24px;
  color: #abbcd0;
}
.medal {
  display: grid;
  place-items: center;
  color: var(--hue);
  filter: drop-shadow(0 0 10px color-mix(in srgb, var(--hue) 30%, transparent));
}
.medal svg,
.medal b {
  grid-area: 1/1;
}
.medal svg {
  width: 78px;
  height: 78px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  animation: seal 0.65s ease-out;
}
.medal svg path:first-child {
  fill: currentColor;
  fill-opacity: 0.17;
}
.medal b {
  font: 700 25px monospace;
}
.medal .serial {
  font-size: 14px;
}
@keyframes reveal {
  from {
    opacity: 0;
    transform: translate(-50%, -12px) scale(0.93);
  }
}
@keyframes seal {
  from {
    transform: rotate(-60deg) scale(0.63);
    opacity: 0.21;
  }
}
@media (prefers-reduced-motion: reduce) {
  .reward,
  .reward.milestone::after,
  .rays,
  .medal svg {
    animation: none;
  }
}
:global(body) {
  margin: 0;
  background: #080911;
  color: #faf7f2;
  font-family: 'Segoe UI', sans-serif;
}
main {
  position: fixed;
  inset: 0;
  user-select: none;
  touch-action: none;
  overflow: hidden;
  --blue: #a6bdc9;
  --gold: #d6a86f;
  --edge: 1px solid #b5d7ec30;
  --glass: linear-gradient(120deg, #10171bf2, #090c0ff5);
}
canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  touch-action: none;
  cursor: crosshair;
}
.overlay {
  pointer-events: none;
}
button {
  color: inherit;
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
  text-align: left;
  font: inherit;
  touch-action: manipulation;
}
button:hover:not(:disabled),
button.active {
  color: var(--blue);
  background-color: #9fdfff14;
}
button:disabled {
  cursor: default;
  color: #a7b0be;
}
button:disabled b {
  color: #c1ab8e;
}
button:focus-visible {
  outline: 2px solid var(--blue);
}
header,
footer {
  position: absolute;
  display: flex;
  align-items: center;
  justify-content: space-between;
  left: 3%;
  right: 3%;
  pointer-events: none;
}
header {
  top: 26px;
}
header > *,
footer > * {
  pointer-events: auto;
}
.place,
.wallet,
nav,
nav button,
.row,
.line {
  display: flex;
  align-items: center;
  gap: 14px;
}
.place,
.wallet {
  padding: 5px 9px;
  background: #090c1444;
  border-radius: 1px;
}
.place,
.wallet,
.speed,
.brake {
  font-size: 17px;
  font-weight: 600;
  text-shadow: 0 2px 6px #000;
}
svg {
  width: 23px;
  height: 23px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.65;
  stroke-linecap: round;
  stroke-linejoin: round;
  color: var(--blue);
  flex-shrink: 0;
}
.place svg {
  width: 42px;
  height: 42px;
  stroke-width: 1.4;
}
strong {
  font-weight: 600;
  font-size: 21px;
}
small,
.labels,
.hint {
  display: block;
  font-size: 11px;
  color: #adbccd;
  font-weight: 500;
  line-height: 1.6;
}
header small,
.speed small,
.labels {
  letter-spacing: 1.6px;
  font-size: 10px;
}
.wallet {
  gap: 25px;
  text-align: right;
}
b {
  color: var(--gold);
  font-weight: 600;
  white-space: nowrap;
}
footer {
  bottom: 36px;
}
nav,
aside,
.brake,
.zoom,
.message {
  background: var(--glass);
  border: var(--edge);
  box-shadow: 0 7px 28px #0005;
  border-radius: 2px;
}
nav {
  gap: 3px;
  padding: 5px;
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  height: 56px;
}
nav button {
  font-size: 14px;
  font-weight: 600;
  border-radius: 1px;
  white-space: nowrap;
  gap: 9px;
  height: 100%;
  padding: 0 17px;
}
nav button:nth-child(2) {
  min-width: 142px;
}
nav button:nth-child(2) svg {
  color: var(--gold);
}
.speed span {
  font-size: 13px;
  color: #acabbe;
}
.brake {
  padding: 12px 20px;
  text-align: center;
  font-size: 14px;
  touch-action: none;
}
.hint,
.message {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  white-space: nowrap;
  pointer-events: none;
}
.hint {
  bottom: 9px;
}
.message {
  top: 28px;
  font-size: 14px;
  padding: 10px 19px;
  color: var(--gold);
}
canvas.pixel {
  image-rendering: pixelated;
}
.graphics {
  position: absolute;
  top: calc(40% - 44px);
  left: 3%;
  display: flex;
  padding: 3px;
  border: var(--edge);
  background: var(--glass);
  color: var(--blue);
  font: bold 11px/28px monospace;
  letter-spacing: 0.6px;
}
.graphics span {
  padding: 0 8px;
}
.graphics .chosen {
  background: #235463;
  color: #c2f4fe;
}
.graphics[aria-pressed='true'] .chosen {
  background: #694425;
  color: #ffe1a8;
}
.zoom {
  position: absolute;
  left: 3%;
  top: 40%;
  border-radius: 1px;
}
.zoom button.active {
  background: #257787;
  border-radius: 1px;
}
.zoom button svg {
  width: 18px;
  vertical-align: middle;
}
.zoom button,
.title button {
  display: block;
  width: 36px;
  height: 36px;
  font-size: 22px;
  text-align: center;
}
aside {
  position: absolute;
  right: 3%;
  top: 94px;
  width: min(378px, calc(94% - 85px));
  padding: 0 20px 20px;
  max-height: calc(100dvh - 236px);
  overflow: auto;
  touch-action: pan-y;
  scrollbar-width: thin;
  font-size: 14px;
  overscroll-behavior: contain;
}
.title {
  position: sticky;
  top: 0;
  background: #10171b;
  z-index: 1;
  margin: 0 -20px 12px;
  padding: 0 16px 0 20px;
}
h2 {
  font-size: 19px;
  font-weight: 600;
}
h3 {
  font-weight: 600;
  font-size: 15px;
  color: var(--blue);
}
p {
  font-size: 13px;
  color: #bbc8d8;
  line-height: 1.5;
}
.row,
.line {
  justify-content: space-between;
}
.line,
.cargo {
  border-bottom: var(--edge);
  padding: 12px 0;
  width: 100%;
}
.line small {
  font-size: 12px;
  margin-top: 3px;
}
.cargo {
  display: grid;
  grid-template-columns: 42px 1fr 44px 40px 42px;
  align-items: center;
  text-align: right;
  cursor: pointer;
}
.search-cargo {
  width: 100%;
  box-sizing: border-box;
  font: inherit;
  background: #0a1118;
  color: #e6eef5;
  border: 1px solid #344957;
  padding: 9px;
}
.cargo span:nth-child(2) {
  overflow-wrap: anywhere;
}
.cargo span:first-child {
  text-align: left;
}
.cargo span:nth-child(2) {
  text-align: left;
}
.cargo input {
  width: 17px;
  height: 17px;
  accent-color: var(--blue);
}
.primary {
  display: block;
  margin-top: 18px;
  width: 100%;
  text-align: center;
  padding: 12px;
  border-radius: 1px;
  background: #274652;
  color: var(--blue);
  font-weight: 600;
}
.map {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 2px;
}
.map button {
  font-size: 11px;
  text-align: center;
  background: #0d111d;
  color: #8690a8;
  padding: 7px 0;
}
.map .seen {
  color: var(--blue);
}
.map .current {
  background: #235363;
}
.hull {
  display: flex;
  justify-content: space-between;
  align-items: center;
  text-align: center;
  font-size: 18px;
  background: #86999410;
  border-block: var(--edge);
  padding: 8px;
}
.hull button {
  font-size: 30px;
  text-align: center;
  width: 44px;
  height: 44px;
}
summary {
  cursor: pointer;
  color: var(--gold);
  font-size: 13px;
  margin-bottom: 12px;
}
.schematic {
  position: relative;
  aspect-ratio: 360/190;
  margin: 15px 0;
  background: #060b10;
}
.schematic svg {
  width: 100%;
  height: 100%;
  stroke: #758287;
  fill: #36455044;
}
.schematic button {
  position: absolute;
  transform: translate(-50%, -50%);
  width: 30px;
  height: 30px;
  text-align: center;
  background: #193443;
  border: 1px solid #93c1da;
}
.point-0 {
  left: 66%;
  top: 83%;
}
.point-1 {
  left: 48%;
  top: 14%;
}
.point-2 {
  left: 48%;
  top: 86%;
}
.point-3 {
  left: 28%;
  top: 14%;
}
.point-4 {
  left: 28%;
  top: 86%;
}
.point-5 {
  left: 9%;
  top: 20%;
}
.point-6 {
  left: 9%;
  top: 80%;
}
.point-7 {
  left: 79%;
  top: 24%;
}
.point-8 {
  left: 79%;
  top: 76%;
}
.point-9 {
  left: 14%;
  top: 50%;
}
.schematic button:disabled {
  background: #15191b;
  border-color: #495054;
}
@media (max-width: 850px), (max-height: 550px) {
  header {
    top: 12px;
  }
  .place svg {
    width: 29px;
  }
  .place,
  .wallet {
    gap: 8px;
    font-size: 13px;
  }
  strong {
    font-size: 15px;
  }
  .wallet small,
  header small,
  .speed small {
    font-size: 9px;
    letter-spacing: 0.6px;
  }
  footer {
    bottom: 15px;
  }
  .hint {
    display: none;
  }
  nav {
    height: 51px;
    padding: 3px;
    border-radius: 1px;
  }
  nav button {
    flex-direction: column;
    gap: 3px;
    padding: 5px 5px;
    font-size: 11px;
    justify-content: center;
  }
  nav button:nth-child(2) {
    min-width: 64px;
  }
  nav button small {
    font-size: 9px;
    line-height: 1.1;
  }
  nav svg {
    width: 17px;
    height: 17px;
  }
  .message {
    top: 60px;
    padding: 6px 12px;
    font-size: 12px;
    max-width: 88%;
    white-space: normal;
    width: max-content;
  }
  .brake {
    padding: 12px;
  }
  .speed {
    font-size: 13px;
  }
  .speed span {
    font-size: 11px;
  }
  aside {
    top: 63px;
    max-height: calc(100dvh - 170px);
  }
}
@media (max-width: 555px) {
  footer {
    bottom: 105px;
  }
  nav {
    top: 60px;
  }
  .speed {
    align-self: center;
  }
  .graphics {
    top: calc(25% - 44px);
  }
  .zoom {
    top: 25%;
  }
  .brake {
    padding: 17px 24px;
  }
  aside {
    max-height: calc(100dvh - 250px);
  }
  .message {
    top: 69px;
    z-index: 2;
  }
  aside {
    max-height: calc(52dvh - 80px);
  }
}
@media (max-width: 420px) {
  nav {
    gap: 0;
    width: 96vw;
    justify-content: space-around;
  }
  nav button {
    padding-inline: 2px;
    font-size: 10px;
  }
  nav button small {
    font-size: 8px;
  }
}

.xp,
.course {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  text-align: center;
  font-size: 12px;
  text-shadow: 0 2px 5px black;
  color: #d5e6ec;
  white-space: nowrap;
}
.xp {
  width: 204px;
  padding: 4px 10px;
  background: linear-gradient(90deg, transparent, #050c12cb, transparent);
}
.course {
  top: 88px;
  color: #f0c384;
  background: #090f15cc;
  padding: 6px 15px;
}
.rail {
  display: block;
  background: #344048;
  margin: 6px 0;
  height: 3px;
}
.rail svg {
  width: 100%;
  stroke: none;
  display: block;
  fill: #95d6df;
  height: 100%;
}
nav button.active,
.switch button.active {
  color: #dbfcff;
  background: #78d4ea12;
  box-shadow: inset 0 -2px #8ecad6;
}
nav button {
  padding-inline: 13px;
}
aside {
  background: linear-gradient(145deg, #121c23fa, #080d12fa 70%);
  scrollbar-color: #425660 #0c1117;
}
.title {
  background: #172229;
  border-bottom: var(--edge);
}
h2 {
  display: flex;
  gap: 12px;
  align-items: center;
}
.metrics,
.pan,
.switch {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.metrics {
  padding: 6px 0 14px;
}
.metrics span {
  flex: 1;
  text-align: center;
  font-size: 11px;
  color: #abc0cc;
  text-transform: uppercase;
  letter-spacing: 1px;
}
.metrics span + span {
  border-left: var(--edge);
}
.metrics b {
  display: block;
  font-size: 17px;
  letter-spacing: 0;
  color: #e9f1f7;
  margin-top: 2px;
  text-transform: none;
}
.install {
  padding: 10px 12px;
  background: #b7894410;
  font-size: 13px;
}
.install .rail svg {
  fill: var(--gold);
}
details {
  margin: 6px 0 12px;
}
.switch {
  border-bottom: var(--edge);
  margin: 0 0 10px;
}
.switch button,
.pan button {
  flex: 1;
  text-align: center;
  font-size: 13px;
  padding: 11px 0;
  color: #b5c8d2;
}
.combat .switch.bot-mode {
  display: flex;
  flex-shrink: 0;
  margin: 0;
}
.combat .switch.bot-mode button {
  padding: 9px 5px;
  font-size: 12px;
}
.gear-source {
  position: absolute;
  width: 0;
  height: 0;
}
.armament .gear-icon {
  width: clamp(44px, 6vw, 62px);
}
.armament .detail {
  flex: 1;
}
.armament.owned {
  background: #1c322f61;
}
.armament.owned .spec {
  color: #8ed8c7;
}
button.line.armament:disabled {
  opacity: 0.83;
}
.armament:disabled .price {
  color: #ab9485;
}
.armament:not(:disabled) .price {
  color: #ffbf76;
}
.shop {
  padding: 12px 7px;
}
.price {
  text-align: right;
  flex-shrink: 0;
  min-width: 55px;
}
.shop small.milestone {
  color: var(--blue);
}
.tiers {
  display: block;
  height: 4px;
  stroke: none;
  background: #35424b;
  width: 64px;
  margin: 5px 0 0 auto;
}
.tiers .queued {
  fill: var(--gold);
}
.tiers .lit {
  fill: #84c6ce;
}
.name {
  font-size: 15px;
  font-weight: 600;
  color: #e6eef1;
}
.name .swatch {
  stroke: none;
  display: inline-block;
  width: 6px;
  height: 10px;
  margin-right: 9px;
}
.detail .reason {
  color: #cba983;
  font-size: 11px;
}
.store {
  padding: 7px 9px;
  font-size: 12px;
  border: var(--edge);
  margin: 6px 0;
  color: #b9d7e0;
}
.map button.marked {
  box-shadow: inset 0 0 0 1px #d6a86f;
}
@media (max-width: 1020px) {
  nav button {
    padding-inline: 7px;
    gap: 5px;
  }
  nav button:nth-child(2) {
    min-width: 108px;
  }
}
@media (max-width: 850px), (max-height: 550px) {
  nav button:nth-child(2) {
    min-width: 60px;
  }
  nav button {
    padding-inline: 5px;
  }
  .course {
    top: 66px;
  }
}
@media (max-width: 650px) {
  .xp {
    display: none;
  }
  .cargo {
    grid-template-columns: 32px 1fr 33px 31px 36px;
    font-size: 12px;
  }
  aside {
    padding-inline: 13px;
    width: calc(94% - 75px);
  }
  .title {
    margin-inline: -13px;
  }
  .price {
    min-width: 48px;
  }
  .shop {
    padding-inline: 1px;
  }
}
@media (max-width: 430px) {
  nav button {
    padding-inline: 1px;
  }
}
@media (max-width: 850px), (max-height: 550px) {
  .message.open {
    top: auto;
    bottom: 86px;
    z-index: 2;
  }
}
@media (max-width: 555px) {
  .message.open {
    bottom: 165px;
  }
}
.decks {
  position: absolute;
  display: flex;
  align-items: center;
  padding: 4px;
  left: 3%;
  top: calc(40% - 52px);
  transform: translateY(-100%);
  background: var(--glass);
  border: var(--edge);
  text-align: center;
}
.decks small {
  font-size: 9px;
  padding: 4px 0;
}
.decks button {
  display: block;
  text-align: center;
  width: 36px;
  height: 30px;
}
.decks button.active {
  background: #24616d;
  color: white;
}
.blueprint {
  display: block;
  position: sticky;
  top: 0;
  z-index: 1;
  width: 100%;
  height: 143px;
  background: #0b131bf5;
  border: 1px solid #273946;
  padding: 8px;
  fill: #243a49;
  stroke: #7296a9;
  stroke-width: 2;
}
.blueprint .axis {
  stroke: #93d5dc;
  stroke-dasharray: 10 5;
  stroke-width: 5;
}
.blueprint .target {
  fill: #efb757;
  stroke: #ffe9c2;
  stroke-width: 4;
}
.blueprint .ghost {
  fill-opacity: 0.22;
  stroke-dasharray: 6 4;
}
.switch {
  flex-wrap: wrap;
}
.cross {
  width: 70px;
  height: 50px;
  stroke-width: 1;
  fill: #395265;
  stroke: #80a1b3;
}
.cross .target {
  fill: #ddac61;
  stroke: #ffe2a2;
}
.position {
  flex: 1;
}
@media (max-height: 550px), (max-width: 555px) {
  .decks {
    top: calc(25% + 188px);
    transform: none;
  }
}

.sound {
  position: absolute;
  left: 3%;
  top: calc(40% + 189px);
  display: flex;
  background: var(--glass);
  border: var(--edge);
  z-index: 3;
}
.sound button {
  width: 36px;
  height: 36px;
  text-align: center;
}
.sound svg {
  width: 19px;
  vertical-align: middle;
}
.sound button[aria-pressed='true'] svg {
  color: #9ee3e4;
}
.mixer {
  position: absolute;
  left: 100%;
  bottom: -1px;
  display: none;
  padding: 7px 13px;
  background: linear-gradient(130deg, #142027fa, #080e13fa);
  border: var(--edge);
  box-shadow: 0 12px 40px #0008;
}
.sound:hover .mixer,
.sound:focus-within .mixer {
  display: grid;
}
.mixer label {
  display: grid;
  grid-template-columns: 58px clamp(75px, 28vw, 115px) 34px;
  align-items: center;
  gap: 10px;
  min-height: 30px;
  touch-action: none;
  color: #bbcad4;
}
.mixer label:first-child {
  padding-bottom: 4px;
  margin-bottom: 4px;
  border-bottom: var(--edge);
  color: #f2c58d;
}
.mixer small {
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.mixer small:last-child {
  text-align: right;
}
.mixer input {
  width: 100%;
  min-width: 0;
  accent-color: #94ccd5;
  margin: 0;
  cursor: pointer;
}
.mixer label:first-child input {
  accent-color: #e3b471;
}
@media (max-height: 550px) {
  .mixer {
    bottom: auto;
    top: -1px;
  }
  .sound:hover,
  .sound:focus-within {
    z-index: 6;
  }
}
@media (max-width: 555px) {
  .sound {
    top: calc(25% + 189px);
  }
  .decks {
    left: calc(3% + 46px);
    top: calc(25% + 98px);
  }
}
@media (max-height: 550px) {
  .graphics {
    top: 110px;
    left: calc(3% + 44px);
  }
  .zoom {
    top: 110px;
  }
  .sound {
    top: 68px;
  }
  .decks {
    top: 68px;
    left: calc(3% + 42px);
    display: flex;
    align-items: center;
  }
  .decks small {
    display: none;
  }
}

.modes {
  position: absolute;
  top: 88px;
  left: 3%;
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 8px 10px;
  color: #9ed3cf;
  letter-spacing: 0.65px;
  text-transform: uppercase;
  font: bold 11px monospace;
  border: var(--edge);
  background: var(--glass);
}
.modes b {
  color: #ffac7a;
  border-left: var(--edge);
  padding-left: 10px;
}
.modes:hover {
  border-color: #ffac7a;
}
.balance {
  color: #ffbe75;
  font: 700 14px monospace;
  margin-left: auto;
  margin-right: 10px;
}
.combat .switch {
  flex-wrap: wrap;
}
.combat .message {
  top: 120px;
  pointer-events: none;
}
@media (max-width: 850px), (max-height: 550px) {
  .modes {
    top: 58px;
    left: 50%;
    transform: translateX(-50%);
    font-size: 10px;
  }
  .combat header {
    display: none;
  }
  .combat aside {
    max-height: calc(100dvh - 178px);
  }
  .combat .switch button {
    font-size: 12px;
  }
  .combat .message {
    top: 90px;
    font-size: 11px;
  }
}
@media (max-width: 555px) {
  .modes {
    top: 68px;
  }
  .combat aside {
    max-height: calc(100dvh - 265px);
  }
  .message:not(.open) {
    top: 108px;
  }
}
@media (max-height: 550px) {
  .modes {
    top: 56px;
    left: auto;
    right: 3%;
    transform: none;
  }
  .combat .message {
    top: 82px;
    max-width: 48%;
  }
}
.workforce {
  position: absolute;
  bottom: 105px;
  left: 50%;
  transform: translateX(-50%);
  padding: 9px 14px;
  display: flex;
  white-space: nowrap;
  align-items: center;
  gap: 16px;
  background: #090f16df;
  border: var(--edge);
  color: #adbec9;
  font: 12px system-ui;
  font-variant-numeric: tabular-nums;
}
.workforce span:first-child,
.headings {
  font: 600 10px monospace;
  letter-spacing: 1px;
}
.workforce b {
  color: #aceaf3;
  margin-left: 3px;
}
.workforce .growing,
.metrics .growing {
  color: var(--gold);
}
.inventory {
  display: grid;
  grid-template-columns: 1fr 40px 35px 60px;
  align-items: center;
  gap: 4px;
  padding: 9px 0;
  text-align: right;
  border-bottom: var(--edge);
  font-variant-numeric: tabular-nums;
}
.inventory span:first-child {
  text-align: left;
}
.find[aria-pressed='true'] {
  background: #9fe7fc13;
  box-shadow: inset 2px 0 #9fe7fc;
  padding-inline: 10px;
}
.find .gear-icon {
  width: clamp(42px, 6vw, 58px);
}
.find.Uncommon strong {
  color: #8ee2ad;
}
.find.Rare strong {
  color: #ffbf80;
}
.find strong {
  font-size: 14px;
}
.find .detail {
  flex: 1;
}
@media (max-width: 1050px) {
  .combat nav button {
    font-size: 12px;
    padding-inline: 6px;
    gap: 4px;
  }
}
@media (max-width: 850px), (max-height: 550px) {
  .workforce {
    bottom: 72px;
    padding: 6px 8px;
    font-size: 11px;
    gap: 8px;
  }
  .combat nav button {
    font-size: 11px;
  }
  .combat nav button small {
    display: none;
  }
}
@media (max-width: 759px) {
  .combat aside.inspecting {
    top: 42%;
    left: 4%;
    width: 92%;
    max-height: calc(58dvh - 76px);
    bottom: auto;
  }
  .combat nav {
    gap: 0;
    max-width: 99%;
    justify-content: space-around;
  }
  .combat nav button {
    padding-inline: 3px;
    font-size: 10px;
  }
  .combat .speed,
  .combat .brake {
    display: none;
  }
}
@media (max-width: 480px) {
  .workforce span:first-child {
    display: none;
  }
  .combat nav button {
    padding-inline: 2px;
  }
  .combat nav {
    width: 99%;
  }
}
</style>
