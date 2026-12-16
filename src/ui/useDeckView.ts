import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  reactive,
  ref,
  shallowReactive,
  shallowRef,
  useTemplateRef,
} from 'vue';

import {
  feedbackExamples,
} from '../content/feedbackShowcase.ts';
import {
  createSelectedHome,
  createStarterHome,
  roomNameFor,
  type Station,
  stationFor as findStation,
  stationsFor,
} from '../content/home.ts';
import {
  type AutomaticSmeltingMaterial,
  type CraftRecipeId,
  equipmentRecipes,
  type FurnaceRecipeId,
  installationRecipes,
} from '../content/recipes.ts';
import {
  starterEquipmentRestoration,
} from '../content/restorationCatalog.ts';
import type {
  SvaleLogEntry,
} from '../content/svaleLog.ts';
import {
  loadAdvancedLighting,
  loadShipRoof,
  loadWorkQueueHud,
  saveAdvancedLighting,
  saveShipRoof,
  saveWorkQueueHud,
} from '../platform/displayPreferences.ts';
import type {
  ShipCamera,
} from '../render/camera.ts';
import {
  type SpriteSet,
} from '../render/crew.ts';
import {
  readDeckSignals,
} from '../render/deckSignals.ts';
import {
  type Circuit,
  type Hotspot,
  lightControls,
  type Power,
} from '../render/fixtures.ts';
import {
  type SceneOptions,
  startScene,
} from '../render/scene.ts';
import {
  BlueprintEditor,
} from '../sim/blueprintEditor.ts';
import type {
  BuildKind,
} from '../sim/buildQueue.ts';
import {
  type SpaceTargetId,
} from '../sim/exploration.ts';
import type {
  CruiseCourse,
} from '../sim/flight.ts';
import type {
  FeedbackEvent,
} from '../sim/gameFeedback.ts';
import {
  Journey,
} from '../sim/journey.ts';
import {
  cometSearchLabels,
  furnitureName,
  type Panel,
  type SettingsTab,
  type WorkTab,
} from '../sim/panels.ts';
import type {
  MachinePriority,
} from '../sim/production.ts';
import {
  readRadarMap,
} from '../sim/radarMap.ts';
import {
  rewardPayoffs,
} from '../sim/rewardPayoffs.ts';
import {
  downloadCheckpoint,
  importCheckpoint,
  SessionPersistence,
} from '../sim/saveSlot.ts';
import {
  CrewSession,
  doorNames,
  stationPanelFor,
  type UpgradeKind,
} from '../sim/session.ts';
import {
  contains,
  type Door,
  tileKey,
} from '../sim/ship.ts';
import type {
  BowCannonId,
} from '../sim/shipGeometry.ts';
import type {
  TransportMode,
} from '../sim/transportPolicy.ts';
import type {
  SpaceKind,
} from '../sim/universe.ts';
import type {
  WorkAction,
} from '../sim/workCapabilities.ts';
import {
  bundleRewards,
  enqueueRewards,
  type RewardBundle,
} from './feedbackQueue.ts';
import type {
  BeltRow,
} from './workBelt.ts';

export type DeckPanel =
  Panel | 'skills' | 'upgrades' | 'research' | 'alienLab' | 'industryMachine' | 'humanoid';

export function useDeckView(sprites: SpriteSet, viewAnomaly: (id: string) => void) {
  const editions = new URLSearchParams(window.location.search);
  const feedbackPlaytest =
    document.documentElement.dataset.feedbackBuild === '1' ||
    document.documentElement.dataset.feedbackBuild === 'live' ||
    editions.get('feedbackPreview') === '1';
  const humanoidPreview = editions.get('humanoidPreview') === '1';
  const home = humanoidPreview ? createStarterHome(false) : createSelectedHome();
  const world = {
    ...home,
    astronaut: shallowReactive(home.astronaut),
    doors: home.doors.map((entry) => shallowReactive(entry)),
  };
  const travel = shallowReactive(new Journey(world));
  const stations = stationsFor(world);
  const stationFor = (id: Station['id']) => findStation(id, world);
  const mealsEnabled = world.starterDeck === true || editions.get('meals') === '1';
  const miningEnabled = world.starterDeck === true || editions.get('mining') === '1';
  const evaEnabled = world.starterDeck === true || editions.get('eva') === '1';
  const session = new CrewSession(world, travel, 20, mealsEnabled, miningEnabled, evaEnabled);
  if (humanoidPreview) {
    const saved = session.snapshot();
    if (saved.restoration && saved.humanoid)
      session.restore({
        ...saved,
        restoration: { ...saved.restoration, humanoidCommissioned: true },
        humanoid: { ...saved.humanoid, idleSeconds: 8 },
      });
  }
  session.setTransportPolicy('auto');
  const persistence = new SessionPersistence(session, !humanoidPreview);
  const editor = new BlueprintEditor(session);
  const flightPosition = shallowRef(session.systems.position);
  const { director, ellie } = session;
  const ellieFeet = shallowRef(ellie.feet);
  const botFeet = shallowRef(session.bot.travel.feet);
  const minute = ref(director.minute);
  const queueRevision = ref(0);
  const canvas = useTemplateRef<HTMLCanvasElement>('canvas');
  const zoomLabel = ref('Fit');
  const zoomInEnabled = ref(true);
  const zoomOutEnabled = ref(true);
  const exteriorView = ref(false);
  const roofEnabled = ref(loadShipRoof());
  const roofStatus = computed(() =>
    !roofEnabled.value ? 'Off' : exteriorView.value ? 'On' : 'Auto');
  const actionButton = useTemplateRef<HTMLButtonElement>('actionButton');
  const controls = ref(true);
  const grid = ref(false);
  const routeMode = ref(false);
  const ambient = ref(world.starterDeck ? 55 : 44);
  const reducedEffects = ref(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const advancedLighting = ref(loadAdvancedLighting());
  const workQueueHud = ref(loadWorkQueueHud());
  const soundEnabled = ref(false);
  const rewardQueue = shallowRef<RewardBundle[]>([]);
  const rewardOpened = ref(false);
  const reward = computed(() => (rewardOpened.value ? (rewardQueue.value[0] ?? null) : null));
  const pendingRewards = computed(() => rewardQueue.value.length);
  const feedbackToast = shallowRef<FeedbackEvent | null>(null);
  const haulReceipt = shallowRef<FeedbackEvent | null>(null);
  const payoffReadout = shallowRef(rewardPayoffs(session, world));
  let nextPayoffRead = 0;
  let haulTimer: number | undefined;
  let feedbackCursor = session.feedback.latestId;
  let feedbackGeneration = session.feedback.generation;
  let feedbackTimer: number | undefined;
  const power = reactive<Power>({
    ceiling: true,
    torch: true,
    bed: true,
    terminal: true,
    bridge: true,
    furnace: true,
    coffin: true,
    reactor: true,
  });
  const panel = ref<DeckPanel>('');
  const selectedBow = ref<BowCannonId | null>(null);
  const workTab = ref<WorkTab>('work');
  const settingsTab = ref<SettingsTab>('game');
  const selection = shallowRef<Station>();
  const hovered = shallowRef<Hotspot>();
  const note = ref('');
  const active = computed(() => stations.find((station) => station.id === travel.active?.id));
  const phase = computed(() => travel.state);
  const selectedItem = computed(() => world.fixtures.find((obj) => obj.id === selection.value?.id));
  const destination = computed(() => selection.value ?? active.value ?? stationFor('bed'));
  const route = computed(() => {
    const goal = destination.value;
    if (!goal) return null;
    if (!selection.value && travel.active) return travel.route;
    return travel.findRoute(new Set(goal.tiles.map(tileKey)));
  });
  const switches = computed(() => {
    void queueRevision.value;
    return world.doors
      .filter((door) => !door.passage)
      .map((door, index) => ({
        name:
          world.layoutId === 'home-v4'
            ? door.roomIds
              .filter((id) => id !== 'main-corridor')
              .map((id) => roomNameFor(world, id))
              .join(' / ')
            : (doorNames[index] ?? door.roomIds.join(' / ')),
        door,
        open: door.open,
        state: door.open ? 'Open' : 'Shut',
      }));
  });
  const wildlifeReaction = computed(() => {
    void queueRevision.value;
    return ellie.wildlifeReaction;
  });
  const ellieStatus = computed(() => {
    void minute.value;
    void queueRevision.value;
    return session.childStatus;
  });
  const timeText = computed(() => {
    void minute.value;
    return director.clock;
  });
  const taskQueue = computed(() => {
    void queueRevision.value;
    return session.queueRows;
  });
  const activeWorkCapability = computed(() => {
    void queueRevision.value;
    return session.activeWorkCapability;
  });
  const productionRows = computed(() => {
    void queueRevision.value;
    return session.productionRows;
  });
  const productionSummary = computed(() => {
    void queueRevision.value;
    return session.productionSummary;
  });
  const ironOre = computed(() => {
    void queueRevision.value;
    return session.ironOre;
  });
  const ironBars = computed(() => {
    void queueRevision.value;
    return session.ironBars;
  });
  const components = computed(() => {
    void queueRevision.value;
    return session.components;
  });
  const metals = computed(() => {
    void queueRevision.value;
    return session.metals;
  });
  const smelterUpgrade = computed(() => {
    void queueRevision.value;
    return session.equipmentAt('furnace');
  });
  const localStations = computed(() => {
    void queueRevision.value;
    if (panel.value === 'room') return session.roomUpgradeStations(selectedRoomId.value);
    if ((panel.value === 'station' || panel.value === 'robot') && selection.value)
      return [selection.value.id];
    return [];
  });
  const selectedEquipment = computed(() => {
    void queueRevision.value;
    return localStations.value.map((id) => session.equipmentAt(id)).find((option) => option);
  });
  const localInstallations = computed(() => {
    void queueRevision.value;
    return localStations.value.flatMap((id) => session.installationsAt(id));
  });
  const workPcUpgrade = computed(() => {
    void queueRevision.value;
    return session.installationsAt('desk')[0];
  });
  const radarUpgrade = computed(() => {
    void queueRevision.value;
    return session.installationsAt('pilotSeat')[0];
  });
  const collectorUpgrade = computed(() => {
    void queueRevision.value;
    return session.installationsAt('collectorIntake')[0];
  });
  function upgradeStation(id: UpgradeKind): Station['id'] | undefined {
    if (id === 'smelter' || id === 'greenhouse' || id === 'workshop' || id === 'probe')
      return equipmentRecipes[id].stationId;
    return id === 'cannon' ? undefined : installationRecipes[id].stationId;
  }
  const equipmentOverview = computed(() => {
    void queueRevision.value;
    return session.upgradeOptions.flatMap(({ id, ...option }) => {
      if (id === 'basicFuel') return [];
      const station = upgradeStation(id);
      return [
        {
          ...option,
          id,
          canOpen:
            id === 'radar' || id === 'cannon' || (station !== undefined && !!stationFor(station)),
        },
      ];
    });
  });
  const roomExpansion = computed(() => {
    void queueRevision.value;
    return session.roomExpansion;
  });
  const buildCosts = computed(() => {
    void queueRevision.value;
    return session.buildCosts;
  });
  const selectedBuiltSection = computed(() => {
    void queueRevision.value;
    const roomId = selectedRoomId.value;
    return session.builtSections.find(({ id }) => 'module-' + id === roomId);
  });
  const builderAssignment = computed(() => {
    void queueRevision.value;
    return session.builderAssignment;
  });
  const legacyLayout = session.layoutId !== 'home-v4';
  const craftPowerSummary = computed(() => {
    void queueRevision.value;
    return session.craftPowerSummary;
  });
  const craftingRecipes = computed(() => {
    void queueRevision.value;
    return session.craftingRecipes;
  });
  const roomRecipes = computed(() => {
    void queueRevision.value;
    const id = selectedRoomId.value;
    const room = world.rooms.find((entry) => entry.id === id)?.moduleKind ?? id;
    return craftingRecipes.value.filter((recipe) => {
      if (room === 'sheetPress') return recipe.id === 'pressSheet';
      if (room === 'rodMachine') return recipe.id === 'formRod';
      if (room === 'advancedWorkshop') return recipe.stationId === 'advancedWorkbench';
      return (
        room === 'makerLab' &&
        ['craftPlate', 'craftPart', 'salvagePlate', 'salvagePart'].includes(recipe.id)
      );
    });
  });
  const canOrder = computed(() => {
    void queueRevision.value;
    return session.canOrder;
  });
  const pcLevel = computed(() => {
    void queueRevision.value;
    return director.level;
  });
  const canUpgrade = computed(() => {
    void queueRevision.value;
    return session.canUpgrade;
  });
  const upgradeLabel = computed(() => {
    void queueRevision.value;
    return session.upgradeLabel;
  });
  const queueSummary = computed(() => {
    void queueRevision.value;
    return session.queueSummary;
  });
  const activeOrderId = computed(() => {
    void queueRevision.value;
    return director.activeOrderId;
  });
  const usedCapacity = computed(() => {
    void queueRevision.value;
    return session.usedCapacity;
  });
  const selectedRoom = computed(() => {
    const obj = selectedItem.value;
    const room = world.rooms.find((entry) => obj && contains(entry, obj));
    return room ? roomNameFor(world, room.id) : '';
  });
  const status = computed(() => {
    void queueRevision.value;
    void minute.value;
    void ellieFeet.value;
    return session.status;
  });
  const destinationStatus = computed(() => {
    if (!route.value) return 'Path blocked';
    if (route.value.length === 1) return 'Here';
    return steps(route.value.length - 1);
  });
  const isBed = computed(() => selection.value?.id === 'bed');
  const isGarden = computed(() => selection.value?.id === 'garden');
  const queueActionText = computed(() => `Queue ${selection.value?.action ?? 'task'}`);
  const autoHarvestEnabled = computed(() => {
    void queueRevision.value;
    return director.harvestAutomatically;
  });
  const autoHarvestText = computed(() =>
    autoHarvestEnabled.value ? 'Auto Harvest ON' : 'Auto Harvest OFF');
  const gardenStatus = computed(() => {
    void minute.value;
    void queueRevision.value;
    if (!director.plantsReady) return 'Growing';
    if (!session.food.canHarvest) return 'Waiting for refrigerator space or delivery';
    return 'Ready to harvest';
  });
  const stationPanel = computed(() => panel.value === 'station' && !!selection.value);
  const hoverItem = computed(() =>
    hovered.value?.action === 'select' ? hovered.value.fixture : undefined);
  const marked = computed(() => hoverItem.value ?? selectedItem.value);
  const roomTip = computed(() => {
    const target = hovered.value;
    if (!controls.value || !target) return '';
    if (target.action === 'solar') return 'Solar array';
    if (target.action === 'cannon') return 'Mining Cannon';
    if (target.action === 'collector') return 'Magnetic Collector';
    if (target.action === 'room') return roomNameFor(world, target.roomId);
    if (target.action === 'expansion') return 'Sealed expansion hatch';
    if (target.action === 'hatch') return doorText(target.door);
    if (target.action === 'select')
      return stationFor(target.fixture.id)?.name ?? furnitureName(target.fixture.id);
    if (target.action === 'space-target')
      return session.systems.target(target.targetId)?.name ?? '';
    if (target.action === 'actor')
      return target.actorId === 'ellie' ? 'Ellie' : target.actorId === 'pip' ? 'Pip' : 'Callum';
    return lightControls.find((item) => item.id === target.action)?.label ?? '';
  });
  const showRoute = computed(() => routeMode.value || stationPanel.value);
  const activeRoute = computed(
    () => showRoute.value && (phase.value !== 'arrived' || stationPanel.value),
  );
  const showHelp = computed(
    () => !panel.value && !active.value && !hovered.value && !grid.value && !routeMode.value,
  );
  const hint = computed(() => {
    if (note.value) return note.value;
    if (phase.value === 'blocked') {
      const closed = switches.value.filter((entry) => !entry.open);
      if (closed.length === 1) return 'Open the ' + closed[0]?.name?.toLowerCase() + ' door';
      return 'Check the closed doors';
    }
    if (roomTip.value) return roomTip.value;
    if (grid.value) return 'Mint · floor     Gold · use point     Red · closed door';
    if (routeMode.value && !stationPanel.value && !active.value)
      return 'Bed · ' + destinationStatus.value;
    if (showHelp.value) return 'Click equipment to manage it. Callum works automatically.';
    return '';
  });
  const hasHint = computed(() => !!hint.value && panel.value === '');
  const blocked = computed(() => phase.value === 'blocked');
  const actions = computed(() =>
    stations.map((station) => ({ station, active: station.id === active.value?.id })));
  const placementActive = computed(() => {
    void queueRevision.value;
    return editor.active;
  });
  const placementCorridor = computed(() => {
    void queueRevision.value;
    return editor.corridor;
  });
  const placementDescription = computed(() => {
    void queueRevision.value;
    return editor.description;
  });
  const placementValid = computed(() => {
    void queueRevision.value;
    return editor.preview?.valid ?? false;
  });
  const solarEnabled = computed(() => {
    void queueRevision.value;
    return session.systems.solarEnabled;
  });
  const powerSummary = computed(() => {
    void queueRevision.value;
    return session.powerSummary;
  });
  const manualFlight = computed(() => {
    void queueRevision.value;
    return session.systems.manualRequested;
  });
  const flight = computed(() => {
    void flightPosition.value;
    void queueRevision.value;
    return session.flightReadout;
  });
  const furnace = computed(() => {
    void queueRevision.value;
    return session.furnaceReadout;
  });
  const solar = computed(() => {
    void queueRevision.value;
    return session.solarReadout;
  });
  const machinePriority = computed(() => {
    void queueRevision.value;
    return session.machinePriority;
  });
  const storageReady = computed(() => {
    void queueRevision.value;
    return session.storageReady;
  });
  const coffinFound = computed(() => {
    void queueRevision.value;
    return session.exploration.coffinFound;
  });
  const workPcAvailable = computed(() => {
    void queueRevision.value;
    return session.workPcAvailable;
  });
  const evaReadout = computed(() => {
    void queueRevision.value;
    return session.evaReadout;
  });
  const droneReadout = computed(() => {
    void queueRevision.value;
    return session.droneReadout;
  });
  const probeReadout = computed(() => {
    void queueRevision.value;
    return session.probeReadout;
  });
  const miningReadout = computed(() => {
    void queueRevision.value;
    return session.miningReadout;
  });
  const constructionAvailable = computed(() => {
    void queueRevision.value;
    return session.constructionAvailable;
  });
  const botAvailable = computed(() => {
    void queueRevision.value;
    return session.botAvailable;
  });
  const cargoRestored = computed(() => {
    void queueRevision.value;
    return session.cargoRestored;
  });
  const scrap = computed(() => {
    void queueRevision.value;
    return session.scrap;
  });
  const frozenSeeds = computed(() => {
    void queueRevision.value;
    return session.frozenSeeds;
  });
  const food = computed(() => {
    void queueRevision.value;
    return session.foodReadout;
  });
  const pipRestoration = computed(() => {
    void queueRevision.value;
    return session.roomReadout('pip');
  });
  const restorationRows = computed(() => {
    void queueRevision.value;
    return session.restorationRows;
  });
  const selectedRoomId = ref('');
  const selectedPort = ref('');
  const restoreRoom = computed(() => {
    void queueRevision.value;
    return session.roomReadout(selectedRoomId.value);
  });
  const selectedSpaceTarget = ref<SpaceTargetId | null>(null);
  const radarSelection = ref<SpaceTargetId | null>(null);
  const planetSurvey = computed(() => {
    void queueRevision.value;
    const id = selectedSpaceTarget.value;
    if (!id || !session.deepSpace) return undefined;
    const planet = session.deepSpace.planet(id);
    return planet
      ? {
        ...planet,
        probeRequirement:
          planet.scanned && !planet.sampled ? session.surveyProbeRequirement(id) : null,
      }
      : undefined;
  });
  function scanPlanet(id: SpaceTargetId): void {
    if (!session.deepSpace?.recordPlanet(id, 'scan')) inform('Move within survey range to scan.');
    queueRevision.value++;
  }
  function launchPlanetSurvey(id: SpaceTargetId): void {
    if (!session.launchSurveyProbe(id))
      inform('Check orbit, the probe cradle and crew availability.');
    queueRevision.value++;
  }
  const selectedFurniture = ref('');
  const targetView = computed(() => {
    void queueRevision.value;
    return selectedSpaceTarget.value ? session.targetReadout(selectedSpaceTarget.value) : undefined;
  });
  const radarMap = computed(() => {
    void queueRevision.value;
    return readRadarMap(session.systems, radarSelection.value);
  });
  const radarTargets = computed(() =>
    radarMap.value.targets.flatMap((target) => {
      const readout = session.targetReadout(target.id);
      return readout ? [readout] : [];
    }));
  function selectRadarTarget(id: SpaceTargetId): void {
    if (session.targetReadout(id)) radarSelection.value = id;
  }

  function inspectRadarTarget(id: SpaceTargetId): void {
    if (!session.targetReadout(id)) return;
    radarSelection.value = id;
    openTarget(id);
  }
  function setRadarCourse(id: SpaceTargetId): void {
    const target = session.targetReadout(id);
    if (target?.canSetCourse) setCourse(id);
  }
  const radar = computed(() => {
    void queueRevision.value;
    const universe = session.systems.universe;
    const svaleLog = session.svaleLog;
    return {
      level: universe.radarLevel,
      range: universe.radarRange,
      discoveries: universe.knownIds.length,
      svaleLog,
      svaleNotice: svaleLog?.find((entry) => entry.available && !entry.read)?.title,
    };
  });
  const collectorLevel = computed(() => {
    void queueRevision.value;
    return session.systems.universe.collectorLevel;
  });
  const collectorAvailable = computed(() => {
    void queueRevision.value;
    return session.collectorAvailable;
  });
  const alienLab = computed(() => {
    void queueRevision.value;
    return session.alienReadout;
  });
  const crewProgress = computed(() => {
    void queueRevision.value;
    return session.crewProgress;
  });
  const panelTitle = computed(() => {
    if (panel.value === 'target') return targetView.value?.name ?? 'Target';
    const titles: Record<DeckPanel, string> = {
      '': '',
      skills: 'Crew skills',
      upgrades: 'Upgrades',
      research: 'Research',
      alienLab: 'Alien Research Lab',
      industryMachine: selection.value?.name ?? 'Machine',
      furniture: selectedFurniture.value,
      station: selection.value?.name ?? 'Equipment',
      computer: 'Work PC',
      construction: 'Construction PC',
      production: 'Smelter',
      inventory: 'Black Hole Storage Coffin',
      robot: 'Pip · Cargo Bot',
      humanoid: 'Humanoid bot',
      cockpit: 'Cockpit',
      radar: 'Radar',
      target: 'Target',
      cannon: 'Mining Cannon',
      collector: 'Magnetic Collector',
      solar: selection.value?.id === 'batteryBank' ? 'Battery bank' : 'Solar array',
      settings: 'Settings',
      tasks: 'Equipment directory',
      doors: 'Doors',
      lights: 'Lighting',
      room: selectedRoomId.value ? restoreRoom.value.name : 'Room',
      expansion: 'Expansion hatch',
    };
    return titles[panel.value];
  });
  const activeProgress = computed(() => {
    void queueRevision.value;
    return director.progress;
  });
  const options = computed<SceneOptions>(() => {
    void queueRevision.value;
    void minute.value;
    const { buildingProgress, restorationWeld, damagedPip } = session;
    const { accessRoom } = session.restoration;
    const probe = session.probeReadout;
    const probePosition = session.probePosition;
    const dronePosition = session.droneReadout?.position;
    return {
      power,
      battery: session.systems.batteryGauges,
      ambient: ambient.value / 100,
      reducedEffects: reducedEffects.value,
      feedback: session.feedback,
      rewardPayoffs: payoffReadout.value,
      manualFlight: session.systems.manualRequested,
      advancedLighting: advancedLighting.value,
      roofEnabled: roofEnabled.value,
      route: route.value,
      showRoute: controls.value && activeRoute.value,
      grid:
        controls.value &&
        (grid.value || (world.starterDeck === true && panel.value === 'construction')),
      highlight: controls.value ? marked.value : undefined,
      selected: stationPanel.value,
      ellieFeet: ellieFeet.value,
      ellieSleeping: director.childSleeping,
      ellieDirection: ellie.travel.direction,
      get elliePlay() {
        return ellie.play;
      },
      pcLevel: pcLevel.value,
      plantsReady: director.plantsReady,
      greenhouseLevel: session.foodReadout.level,
      ...(panel.value === 'cannon' || panel.value === 'collector'
        ? { miningRange: panel.value }
        : {}),
      selectedBow: panel.value === 'cannon' ? selectedBow.value : null,
      carriedMaterial: session.callumCargo,
      ...(session.food.active ? { carriedFood: session.food.carryingHarvest } : {}),
      ...(session.botAvailable
        ? { botFeet: botFeet.value, botCharging: session.bot.charging }
        : damagedPip
          ? { botFeet: damagedPip.position, botDamaged: true, botCarried: damagedPip.carried }
          : {}),
      robots: session.industryRobots.readout,
      drones: session.industryDrones.readout,
      botDirection: session.bot.travel.direction,
      botCargo: session.botCargo,
      botActivity: session.bot.pose,
      ...(session.humanoid
        ? {
          humanoid: session.humanoid,
          humanoidDamaged: !session.restoration.humanoidInstalled,
          humanoidActive: session.humanoidReadout.active,
        }
        : {}),
      furnaceWorking: session.furnaceWorking,
      workingFurnaces: session.workingFurnaces,
      deckSignals:
        controls.value && !editor.active
          ? readDeckSignals(world, (id) => session.roomReadout(id), session.outputReadyOrders)
          : [],
      televisionActive: session.televisionActive,
      ...(buildingProgress !== null ? { buildingProgress } : {}),
      ...(restorationWeld ? { restorationWeld } : {}),
      ...(accessRoom ? { restorationAccess: accessRoom } : {}),
      blueprints: [
        ...session.blueprints.filter((entry) => entry.room.id !== 'module-' + editor.id),
        ...(editor.preview ? [editor.preview] : []),
      ],
      solarEnabled: solarEnabled.value,
      flightPosition: flightPosition.value,
      flightRoute: session.systems.waypoints,
      shipHeading: session.systems.heading,
      flightOrbit: session.systems.orbitPath,
      flightThrust: session.systems.thrust,
      universe: session.systems.universe,
      ...(session.deepSpace ? { deepSpace: session.deepSpace } : {}),
      ...(session.miningVisuals
        ? { mining: session.miningVisuals, collectorBlocked: session.collectorBlocked }
        : {}),
      evaMode: session.evaEnabled,
      evaSolarDamaged: session.evaReadout?.solarDamaged ?? false,
      ...(session.evaVisuals ? { eva: session.evaVisuals } : {}),
      ...(probe?.bayId ? { probeCradle: probe.bayId, probeFloorOpen: probe.floorOpen } : {}),
      ...(probePosition ? { probePosition } : {}),
      ...(dronePosition ? { dronePosition } : {}),
      pilotSeated: session.pilotSeated,
      coffinFound: session.exploration.coffinFound,
      get coffinItems() {
        return session.storedMaterialUnits;
      },
      asteroidOre: session.exploration.asteroidOre,
      wreckSalvaged: session.exploration.wreckSalvaged,
      salvageReady: session.canSalvageWreck,
    };
  });
  let scene: ReturnType<typeof startScene> | undefined;
  let messageTimer: number | undefined;

  function steps(count: number) {
    return count + (count === 1 ? ' step' : ' steps');
  }
  function inform(text: string) {
    note.value = text;
    window.clearTimeout(messageTimer);
    messageTimer = window.setTimeout(() => {
      note.value = '';
    }, 2100);
  }
  function doorText(door: Door) {
    const name = doorNames[world.doors.indexOf(door)] ?? '';
    return (door.open ? 'Close ' : 'Open ') + name.toLowerCase() + ' door';
  }
  let lastQueue = '';
  let stopSimulation: (() => void) | undefined;
  function update() {
    const now = window.performance.now();
    if (now >= nextPayoffRead) {
      payoffReadout.value = rewardPayoffs(session, world);
      nextPayoffRead = now + 200;
    }
    if (
      feedbackGeneration !== session.feedback.generation ||
      document.hidden ||
      !session.feedback.presenting
    ) {
      feedbackGeneration = session.feedback.generation;
      feedbackCursor = session.feedback.latestId;
      if (!document.hidden && session.feedback.presenting) {
        rewardQueue.value = [];
        rewardOpened.value = false;
      }
      feedbackToast.value = null;
      haulReceipt.value = null;
      nextPayoffRead = 0;
    } else {
      const events = session.feedback.since(feedbackCursor);
      feedbackCursor = session.feedback.latestId;
      const haul = events.findLast((event) => event.source.startsWith('haul:'));
      if (haul) {
        haulReceipt.value = haul;
        window.clearTimeout(haulTimer);
        haulTimer = window.setTimeout(() => {
          haulReceipt.value = null;
        }, 6000);
      }
      const bundle = bundleRewards(events);
      if (bundle) {
        const deferred = !rewardOpened.value && rewardQueue.value.length;
        const combined = deferred
          ? bundleRewards([...rewardQueue.value.flatMap((item) => item.events), ...bundle.events])
          : null;
        rewardQueue.value = combined ? [combined] : enqueueRewards(rewardQueue.value, bundle);
      }
      if (
        rewardQueue.value.length &&
        !session.systems.manualRequested &&
        !session.evaReadout?.active
      )
        rewardOpened.value = true;
      const toast = events.findLast(
        (event) =>
          !event.major &&
          !event.source.startsWith('haul:') &&
          event.source !== 'salvage-reveal' &&
          !['hit', 'shatter', 'capture'].includes(event.kind),
      );
      if (toast) {
        feedbackToast.value = toast;
        window.clearTimeout(feedbackTimer);
        feedbackTimer = window.setTimeout(() => {
          feedbackToast.value = null;
        }, 2800);
      }
    }
    const key = session.queueRevision;
    if (lastQueue !== key) {
      lastQueue = key;
      queueRevision.value++;
    }
    if (minute.value !== director.minute) minute.value = director.minute;
    const feet = ellie.feet;
    if (feet.x !== ellieFeet.value.x || feet.y !== ellieFeet.value.y) ellieFeet.value = feet;
    const position = session.systems.position;
    if (position.x !== flightPosition.value.x || position.y !== flightPosition.value.y)
      flightPosition.value = position;
    const robot = session.bot.travel.feet;
    if (robot.x !== botFeet.value.x || robot.y !== botFeet.value.y) botFeet.value = robot;
  }
  function close() {
    editor.cancel();
    queueRevision.value++;
    panel.value = '';
    selectedBow.value = null;
    session.setComputerOpen(false);
    selection.value = undefined;
    selectedSpaceTarget.value = null;
    hovered.value = undefined;
  }
  function show(view: DeckPanel) {
    const visible = panel.value === view;
    close();
    controls.value = true;
    if (!visible) panel.value = view;
  }
  function openRoom(id: string): void {
    close();
    controls.value = true;
    selectedRoomId.value = id;
    panel.value =
      world.rooms.find((room) => room.id === id)?.moduleKind === 'alienResearchLab'
        ? 'alienLab'
        : 'room';
    queueRevision.value++;
  }
  function select(station: Station | undefined) {
    if (!station) return;
    if (station.id === 'humanoidDock') {
      show('humanoid');
      return;
    }
    if (
      (!world.starterDeck ||
        (station.id === 'advancedWorkbench' && !session.industry.machine(station.id))) &&
      (station.id === 'makerBench' ||
        station.id === 'craftBench' ||
        station.id === 'advancedWorkbench')
    ) {
      const room = world.rooms.find((entry) =>
        station.tiles.some((point) => contains(entry, point)));
      openRoom(room?.id ?? 'makerLab');
      return;
    }
    const room = world.rooms.find(
      (entry) =>
        world.lockedRooms?.has(entry.id) && station.tiles.some((point) => contains(entry, point)),
    );
    if (room) {
      openRoom(room.id);
      return;
    }
    if (world.starterDeck) {
      const equipment = starterEquipmentRestoration(station.id);
      if (
        equipment &&
        !(
          ['craftBench', 'makerBench', 'labBench'].includes(station.id) &&
          session.industry.machine(station.id)?.installed
        )
      ) {
        openRoom(equipment);
        return;
      }
    }
    if (
      station.id === 'coffin' &&
      world.layoutId === 'home-v4' &&
      !session.exploration.coffinFound
    ) {
      openRoom('storage');
      return;
    }
    editor.cancel();
    queueRevision.value++;
    controls.value = true;
    selection.value = station;
    selectedSpaceTarget.value = null;
    hovered.value = undefined;
    panel.value =
      session.industry.machine(station.id) &&
      (station.id.startsWith('machine:') ||
        station.id.startsWith('module-machine:') ||
        (world.starterDeck &&
          ['craftBench', 'makerBench', 'labBench', 'advancedWorkbench'].includes(station.id)))
        ? 'industryMachine'
        : station.id === 'alienResearchBench'
          ? 'alienLab'
          : stationPanelFor(station.id);
    if (panel.value === 'computer') workTab.value = 'work';
    session.setComputerOpen(station.id === 'desk');
    void nextTick(() => actionButton.value?.focus({ preventScroll: true }));
  }
  function openEquipment(id: UpgradeKind): void {
    if (world.starterDeck && id === 'workshop') {
      openRoom('makerLab');
      return;
    }
    if (id === 'radar' || id === 'cannon') {
      show(id);
      return;
    }
    const station = upgradeStation(id);
    if (station) select(stationFor(station));
  }
  function openTarget(id: SpaceTargetId): void {
    close();
    controls.value = true;
    session.systems.universe.observe(id);
    selectedSpaceTarget.value = id;
    panel.value = 'target';
    queueRevision.value++;
  }
  function cancel() {
    director.skipCurrent();
    routeMode.value = false;
    close();
  }
  function run(station: Station | undefined) {
    if (!station) return;
    if (director.enqueue(station.id)) {
      inform(
        session.starterDeck && session.systems.manualRequested
          ? 'Queued for after manual flight'
          : 'Added to the work queue',
      );
      queueRevision.value++;
    } else {
      inform('Computer queue full. Upgrade the PC for more slots.');
    }
    close();
  }
  const buildRows = computed(() => {
    void queueRevision.value;
    return session.buildRows;
  });
  const botStatus = computed(() => {
    void queueRevision.value;
    return session.botAvailable ? session.bot.status : 'Not installed';
  });
  const robotCapacity = computed(() => {
    void queueRevision.value;
    return session.robotCapacity;
  });
  const transportPolicy = computed(() => {
    void queueRevision.value;
    return session.transportPolicy;
  });
  const transportSummary = computed(() => {
    void queueRevision.value;
    return session.transportSummary;
  });
  function setTransportPolicy(mode: TransportMode): void {
    session.setTransportPolicy(mode);
    queueRevision.value++;
  }
  function assignTransport(id: string, mode: TransportMode | 'default'): void {
    if (!session.assignTransport(id, mode)) {
      inform(
        mode === 'pip' && session.builderAssignment?.assigned
          ? 'Pip is assigned to construction'
          : 'Current cargo must be delivered first',
      );
    }
    queueRevision.value++;
  }
  function addBuild(kind: BuildKind): void {
    if (session.requestBuild(kind)) inform('Blueprint queued');
    else inform('Storage unavailable or computer queue full.');
    queueRevision.value++;
  }
  function moveBuild(id: string, index: number): void {
    session.moveBuild(id, index);
    queueRevision.value++;
  }
  function pauseBuild(id: string, paused: boolean): void {
    if (session.setBuildPaused(id, paused)) queueRevision.value++;
  }
  function cycleRestorationPriority(id: string): void {
    if (session.cycleRestorationPriority(id)) queueRevision.value++;
  }
  function moveRestoration(id: string, displacement: number): void {
    if (session.moveRestoration(id, displacement)) queueRevision.value++;
  }
  function pauseRestoration(id: string, paused: boolean): void {
    if (session.setRestorationPaused(id, paused)) queueRevision.value++;
  }
  function cancelBuild(id: string): void {
    if (session.cancelBuild(id) && editor.id === id) editor.cancel();
    queueRevision.value++;
  }
  function beginBlueprint(id: string): void {
    if (!editor.begin(id)) inform('No valid blueprint placement');
    queueRevision.value++;
  }
  function toggleBuilderAssignment(): void {
    const assignment = session.builderAssignment;
    if (assignment && session.setBuilderAssignment(!assignment.assigned)) update();
  }
  function nudgeBlueprint(dx: number, dy: number): void {
    editor.nudge(dx, dy);
    queueRevision.value++;
  }
  function rotateBlueprint(): void {
    editor.rotate();
    queueRevision.value++;
  }
  function mirrorBlueprint(): void {
    editor.mirror();
    queueRevision.value++;
  }
  function swapBlueprintLane(): void {
    editor.swapLane();
    queueRevision.value++;
  }
  function cancelBlueprint(): void {
    editor.cancel();
    queueRevision.value++;
  }
  function confirmBlueprint(): void {
    const relocating = panel.value === 'room';
    if (editor.confirm()) inform(relocating ? 'Section relocated' : 'Construction site placed');
    else inform(relocating ? 'Invalid section position' : 'Invalid construction site');
    queueRevision.value++;
  }
  function toggleSolar(): void {
    session.systems.solarEnabled = !session.systems.solarEnabled;
    queueRevision.value++;
  }
  function togglePowerPriority(): void {
    if (session.togglePowerPriority()) update();
  }
  function toggleDrivePipe(): void {
    if (session.toggleDrivePipe()) update();
  }
  function toggleDriveBoost(): void {
    if (session.toggleDriveBoost()) update();
  }
  function toggleManualFlight(): void {
    session.toggleManualFlight();
    queueRevision.value++;
  }
  function exitManualFlight(): void {
    if (session.systems.manualRequested) toggleManualFlight();
  }
  function setMachinePriority(priority: MachinePriority): void {
    session.setMachinePriority(priority);
    update();
  }
  function setAutomaticSmeltingMaterial(material: AutomaticSmeltingMaterial): void {
    session.setAutomaticSmeltingMaterial(material);
    update();
  }
  function setCourse(target: SpaceTargetId | null): void {
    if (!session.setCourse(target))
      inform(
        session.exclusiveExteriorWork
          ? 'Finish the exterior mission before setting a course.'
          : 'No clear course to that target.',
      );
    update();
  }
  function brakeFlight(): void {
    session.brakeFlight();
    update();
  }
  function enterOrbit(id: SpaceTargetId): void {
    session.enterOrbit(id);
    update();
  }
  function toggleTargetOrbit(id: SpaceTargetId): void {
    if (session.systems.orbitTarget === id) brakeFlight();
    else enterOrbit(id);
  }
  function readSvaleLog(entry: SvaleLogEntry): void {
    if (session.readSvaleLog(entry)) update();
  }
  function upgradeRadar(): void {
    session.upgradeRadar();
    update();
  }
  function toggleCannon(): void {
    const mining = session.mining;
    if (mining) mining.cannon.setAutomatic(!mining.cannon.automaticEnabled);
    update();
  }
  function toggleMagnet(): void {
    const mining = session.mining;
    if (mining) mining.collectorEnabled = !mining.collectorEnabled;
    update();
  }
  function transferCollector(): void {
    if (session.requestCollectorTransfer()) inform('Transfer to storage requested');
    update();
  }
  const canTransferCollector = computed(() => {
    void queueRevision.value;
    return session.canTransferCollector;
  });
  function moveCannon(id: BowCannonId): void {
    if (!session.moveCannon(id)) inform('Stop the ship before moving a cannon');
    queueRevision.value++;
  }

  function upgradeCannon(): void {
    if (!session.requestCannonUpgrade()) inform('Upgrade unavailable or insufficient iron bars');
    update();
  }
  function cancelMiningUpgrade(kind: 'cannon' | 'collector'): void {
    if (kind === 'cannon') session.mining?.cannon.cancelUpgrade();
    else session.mining?.cancelCollector();
    update();
  }
  function upgradeCollector(): void {
    session.upgradeCollector();
    update();
  }
  function collectTarget(id: SpaceTargetId, kind: SpaceKind): void {
    if (kind === 'comet') {
      const result = session.searchComet(id);
      if (result)
        inform(
          session.targetReadout(id)?.cometSearch?.released
            ? 'Frozen seed released. Collect it with the magnet.'
            : cometSearchLabels[result],
        );
    } else if (kind === 'wreck' && session.evaEnabled) {
      if (!session.requestEvaSalvage(id))
        inform('EVA unavailable: check route, Airlock and Callum');
      else inform('EVA ordered');
    } else if (kind === 'wreck') {
      const result = session.salvageTarget(id);
      if (result) inform(result === 'coffin' ? 'Storage Coffin recovered' : 'Recovered 1 iron ore');
    } else if (session.mineTarget(id)) {
      if (kind === 'planet') inform(session.probe ? 'Probe launch ordered' : 'Probe launched');
    } else if (kind === 'planet' && session.probe) {
      inform('Probe unavailable: check the launch path and the chamber door');
    }
    update();
  }
  function recallEva(): void {
    session.recallEva();
    update();
  }
  function launchMiningDrone(id: SpaceTargetId): void {
    if (!session.requestMiningDrone(id)) inform('No clear route from the Drone Dock');
    update();
  }
  function recallMiningDrone(): void {
    if (session.recallMiningDrone()) update();
  }
  function recallProbe(): void {
    session.probe?.recall();
    update();
  }
  function requestEvaRepair(): void {
    if (!session.requestEvaRepair()) inform('EVA repair unavailable');
    update();
  }
  function requestEvaCannonRepair(id: BowCannonId): void {
    if (session.requestEvaCannonRepair(id)) inform('Callum is heading to the Airlock for repairs.');
    else
      inform(session.cannonRepairRequirement ?? 'No clear EVA route. Check access to the Airlock.');
    update();
  }
  function testEvaSolarFault(): void {
    if (!session.testEvaSolarFault()) inform('Test fault unavailable');
    update();
  }
  function beginExpedition(): void {
    if (session.exclusiveExteriorWork) {
      inform('Finish the probe or EVA mission first');
      return;
    }
    if (!window.confirm('Start a new expedition? This resets the current unsaved session.')) return;
    session.beginExpedition();
    scene?.resetAudio();
    scene?.resetCamera();
    stopSimulation?.();
    stopSimulation = session.start(update);
    close();
    update();
  }
  function turnFlight(direction: -1 | 1): void {
    if (!session.turnShip(direction))
      inform(
        session.manualFlightReady
          ? 'Move clear of nearby objects to turn.'
          : 'Callum is heading to the pilot seat.',
      );
    update();
  }
  function touchFlightKey(code: string, down: boolean): void {
    session.setFlightKey(code, down);
  }
  function releaseFlightKey(event: KeyboardEvent): void {
    session.setFlightKey(event.code, false);
  }
  function releaseFlightKeys(): void {
    session.systems.releaseKeys();
  }

  const saving = ref(false);
  const loadFile = useTemplateRef<HTMLInputElement>('loadFile');
  function exportSave(): void {
    downloadCheckpoint(session);
  }
  function selectSaveFile(): void {
    loadFile.value?.click();
  }
  async function importSave(event: Event): Promise<void> {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    const file = target.files?.[0];
    target.value = '';
    if (!file || saving.value) return;
    saving.value = true;
    try {
      await importCheckpoint(session, file);
      scene?.resetAudio();
      stopSimulation?.();
      stopSimulation = session.start(update);
      close();
      update();
      inform('Save file loaded');
    } catch (error: unknown) {
      inform('Invalid save file: ' + String(error));
    } finally {
      saving.value = false;
    }
  }
  async function storeCheckpoint(): Promise<void> {
    if (saving.value) return;
    saving.value = true;
    try {
      await persistence.save();
      inform('Game saved locally');
    } catch (error: unknown) {
      inform('Local save locked or unavailable. Use Save file in Settings.');
      console.warn(error);
    } finally {
      saving.value = false;
    }
  }
  async function loadCheckpoint(): Promise<void> {
    if (saving.value) return;
    saving.value = true;
    try {
      if (!(await persistence.load())) {
        inform('No valid saved game');
        return;
      }
      scene?.resetAudio();
      stopSimulation?.();
      stopSimulation = session.start(update);
      close();
      update();
      inform('Saved game loaded');
    } catch (error: unknown) {
      inform('Local load unavailable. Use Load file in Settings.');
      console.warn(error);
    } finally {
      saving.value = false;
    }
  }
  function orderSmelt(id: FurnaceRecipeId) {
    if (session.requestSmelting(id)) {
      queueRevision.value++;
      inform('Production order added');
    } else if (session.smeltIronRequirement) inform(session.smeltIronRequirement);
  }
  function sendCallumToFurnace(): void {
    const result = session.requestFurnaceInspection();
    const messages = {
      ready: 'Callum assigned to the smelter',
      cargo: 'Smelter next, after this delivery',
      restore: 'Restore the Smelter first',
      blocked: 'Route to the smelter is blocked. Check the hatches.',
      busy: 'Finish manual flight or exterior work first',
      full: 'Work queue full. Clear a slot first.',
    };
    queueRevision.value++;
    inform(messages[result]);
  }

  function cancelProduction(id: string) {
    if (session.cancelProduction(id)) {
      queueRevision.value++;
      inform('Production order cancelled');
    }
  }
  function upgradePc() {
    if (!session.canUpgrade) return;
    session.requestUpgrade('computer');
    queueRevision.value++;
    inform('Prototype PC upgrade applied');
  }
  function pauseWork(id: number, paused: boolean): void {
    if (director.setPaused(id, paused)) queueRevision.value++;
  }
  function cycleProductionPriority(id: string): void {
    if (session.cycleProductionPriority(id)) queueRevision.value++;
  }
  function moveProduction(id: string, displacement: number): void {
    if (session.moveProduction(id, displacement)) queueRevision.value++;
  }
  function pauseProduction(id: string, paused: boolean): void {
    if (session.setProductionPaused(id, paused)) queueRevision.value++;
  }
  function removeOrder(id: number) {
    director.cancel(id);
    queueRevision.value++;
  }
  function cyclePriority(id: number) {
    session.cyclePriority(id);
    queueRevision.value++;
  }
  function reorder(id: number, displacement: number) {
    director.moveOrder(id, displacement);
    queueRevision.value++;
  }
  function toggleAutoHarvest() {
    director.toggleAutoHarvest();
    queueRevision.value++;
  }
  const beltRows = computed<readonly BeltRow[]>(() => {
    const active = director.activeOrder;
    const activeCapability = activeWorkCapability.value;
    return [
      ...(active && activeCapability
        ? [
          {
            kind: 'manual' as const,
            id: active.id,
            label: stationFor(active.stationId)?.action ?? active.stationId,
            text: status.value,
            worker: 'Callum',
            progress: activeProgress.value,
            priority: active.priority,
            capabilities: activeCapability,
          },
        ]
        : []),
      ...taskQueue.value.map((row) => ({
        kind: 'manual' as const,
        id: row.id,
        label: row.label,
        text: row.status,
        worker: 'Callum',
        progress: row.progress / 100,
        priority: row.priority,
        capabilities: row.capabilities,
      })),
      ...restorationRows.value.map((row) => ({
        kind: 'restoration' as const,
        id: row.id,
        label: row.label,
        text: row.status,
        worker: 'Callum',
        progress: row.progress,
        priority: row.priority,
        capabilities: row.capabilities,
      })),
      ...productionRows.value.map((row) => ({
        kind: 'production' as const,
        id: row.id,
        label: row.label,
        text: row.status,
        worker: row.worker,
        progress: row.progress,
        priority: row.priority,
        capabilities: row.capabilities,
      })),
      ...buildRows.value.map((row) => ({
        kind: 'construction' as const,
        id: row.id,
        label: row.label,
        text: row.status,
        worker: row.worker,
        progress: row.progress,
        capabilities: row.capabilities,
      })),
    ];
  });

  function applyBeltAction(row: BeltRow, action: WorkAction): void {
    if (!row.capabilities.actions[action].allowed) return;
    const displacement = action === 'moveUp' ? -1 : action === 'moveDown' ? 1 : 0;
    const paused = action === 'pause';
    switch (row.kind) {
      case 'manual':
        if (action === 'cancel') removeOrder(row.id);
        else if (action === 'priority') cyclePriority(row.id);
        else if (displacement) reorder(row.id, displacement);
        else pauseWork(row.id, paused);
        break;
      case 'restoration':
        if (action === 'cancel') session.cancelRestoration(row.id);
        else if (action === 'priority') cycleRestorationPriority(row.id);
        else if (displacement) moveRestoration(row.id, displacement);
        else pauseRestoration(row.id, paused);
        break;
      case 'production':
        if (action === 'cancel') cancelProduction(row.id);
        else if (action === 'priority') cycleProductionPriority(row.id);
        else if (displacement) moveProduction(row.id, displacement);
        else pauseProduction(row.id, paused);
        break;
      case 'construction':
        if (action === 'cancel') cancelBuild(row.id);
        else if (displacement)
          moveBuild(
            row.id,
            buildRows.value.findIndex((entry) => entry.id === row.id) + displacement,
          );
        else pauseBuild(row.id, paused);
        break;
    }
    queueRevision.value++;
  }

  function demoClock(targetMinute: number) {
    director.setClock(targetMinute);
    minute.value = director.minute;
    queueRevision.value++;
  }

  function perform() {
    run(selection.value);
  }
  function toggleDoor(door: Door | undefined) {
    if (!door) return;
    if (!session.toggleDoor(door)) {
      inform('An actor is in or approaching the doorway');
      return;
    }
  }
  function toggleLight(id: Circuit) {
    power[id] = !power[id];
  }
  function toggleRoute() {
    routeMode.value = !routeMode.value;
    controls.value = true;
  }
  function toggleGrid() {
    grid.value = !grid.value;
    controls.value = true;
  }
  function toggleControls() {
    controls.value = !controls.value;
    hovered.value = undefined;
  }
  function toggleSound(): void {
    soundEnabled.value = scene?.toggleSound() ?? false;
  }

  function syncCamera(camera: ShipCamera): void {
    zoomLabel.value = camera.zoomLabel;
    zoomInEnabled.value = camera.canZoomIn;
    zoomOutEnabled.value = camera.canZoomOut;
    exteriorView.value = camera.exteriorView;
    hovered.value = undefined;
  }
  function zoomCamera(direction: number): void {
    scene?.zoom(direction);
  }
  function resetCamera(): void {
    scene?.resetCamera();
  }
  function point(event: MouseEvent) {
    hovered.value = controls.value ? scene?.hit(event) : undefined;
  }
  function interact(event: MouseEvent) {
    if (!controls.value) {
      toggleControls();
      return;
    }
    if (editor.active && scene) {
      editor.point(scene.tileAt(event));
      queueRevision.value++;
      return;
    }
    const hit = scene?.hit(event);
    if (!hit) {
      close();
      return;
    }
    if (hit.action === 'cannon') {
      if (panel.value !== 'cannon') show('cannon');
      selectedBow.value = hit.cannonId ?? null;
      return;
    }
    if (hit.action === 'solar' || hit.action === 'collector') {
      show(hit.action);
      return;
    }
    if (hit.action === 'room') {
      openRoom(hit.roomId);
      return;
    }
    if (hit.action === 'expansion') {
      selectedPort.value = hit.portId;
      show('expansion');
      return;
    }
    if (hit.action === 'hatch') {
      toggleDoor(hit.door);
      return;
    }
    if (hit.action === 'select') {
      const station = stationFor(hit.fixture.id);
      if (station) select(station);
      else {
        close();
        selectedFurniture.value = furnitureName(hit.fixture.id);
        panel.value = 'furniture';
      }
      return;
    }
    if (hit.action === 'space-target') {
      openTarget(hit.targetId);
      return;
    }
    if (hit.action === 'anomaly') {
      viewAnomaly(hit.contactId);
      return;
    }
    if (hit.action === 'actor') {
      if (hit.actorId === 'ellie') select(stationFor('ellie'));
      else if (hit.actorId === 'pip') show('robot');
      else if (hit.actorId === 'humanoid') show('humanoid');
      else if (world.starterDeck) show('skills');
      else select(stationFor('desk'));
      return;
    }
    toggleLight(hit.action);
  }
  function keyboard(event: KeyboardEvent) {
    if (reward.value || event.defaultPrevented) return;
    const target = event.target;
    const editing =
      target instanceof window.HTMLElement &&
      (target.isContentEditable || target.matches('input, textarea, select'));
    const nativeControl =
      target instanceof window.Element &&
      target.closest('button, a[href], summary, audio[controls], video[controls]');
    const widget =
      target instanceof window.Element &&
      target.closest(
        '[role="button"], [role="link"], [role="textbox"], [role="combobox"], ' +
          '[role="listbox"], [role="option"], [role="menuitem"], [role="menuitemcheckbox"], ' +
          '[role="menuitemradio"], [role="checkbox"], [role="radio"], [role="switch"], ' +
          '[role="slider"], [role="spinbutton"]',
      );
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      editing ||
      (nativeControl && (event.code === 'Space' || event.code === 'Enter')) ||
      (widget && event.code !== 'Escape')
    )
      return;
    if (
      session.starterDeck &&
      session.systems.manualRequested &&
      (event.code === 'KeyQ' || event.code === 'KeyE')
    ) {
      event.preventDefault();
      if (!event.repeat) turnFlight(event.code === 'KeyQ' ? -1 : 1);
      return;
    }
    if (session.setFlightKey(event.code, true)) {
      event.preventDefault();
      return;
    }
    if (event.code === 'Escape' && session.systems.manualRequested) {
      toggleManualFlight();
      return;
    }
    if (event.repeat) return;
    const light = lightControls.find((item) => 'Key' + item.key === event.code);
    if (light) {
      toggleLight(light.id);
      return;
    }
    switch (event.code) {
      case 'Equal':
      case 'NumpadAdd':
        zoomCamera(1);
        break;
      case 'Minus':
      case 'NumpadSubtract':
        zoomCamera(-1);
        break;
      case 'Digit0':
      case 'Numpad0':
        resetCamera();
        break;
      case 'KeyS':
        select(stationFor('bed'));
        break;
      case 'KeyJ':
        select(stationFor('ellie'));
        break;
      case 'KeyD':
        toggleDoor(world.doors.find((d) => d.roomIds.includes('cabin')));
        break;
      case 'KeyE':
        toggleDoor(world.doors.find((d) => d.roomIds.includes('cockpit')));
        break;
      case 'KeyR':
        toggleRoute();
        break;
      case 'KeyG':
        toggleGrid();
        break;
      case 'KeyH':
        toggleControls();
        break;
      case 'KeyL':
        show('lights');
        break;
      case 'KeyA':
        select(stationFor('desk'));
        break;
      case 'KeyO':
        show('doors');
        break;
      case 'Escape':
        if (!controls.value) {
          controls.value = true;
        } else close();
        break;
    }
  }
  onMounted(async () => {
    const resumed = await persistence.open();
    if (feedbackPlaytest) session.enableFeedback();
    if (resumed) update();
    if (canvas.value)
      scene = startScene(canvas.value, world, sprites, travel, () => options.value, syncCamera);
    if (humanoidPreview) scene?.focusRoom('engine');
    stopSimulation = session.start(update);
    window.addEventListener('keydown', keyboard);
    window.addEventListener('keyup', releaseFlightKey);
    window.addEventListener('blur', releaseFlightKeys);
    if (humanoidPreview) inform('Humanoid walking test · autosave off');
    else if (resumed) inform('Saved game resumed');
    else if (!persistence.writable)
      inform('Local saves unavailable or another tab owns this slot.');
  });
  onUnmounted(() => {
    scene?.stop();
    stopSimulation?.();
    persistence.dispose();
    window.clearTimeout(messageTimer);
    window.clearTimeout(feedbackTimer);
    window.clearTimeout(haulTimer);
    window.removeEventListener('keydown', keyboard);
    window.removeEventListener('keyup', releaseFlightKey);
    window.removeEventListener('blur', releaseFlightKeys);
    releaseFlightKeys();
  });

  return {
    feedbackPlaytest,
    previewFeedback: (id: string) => {
      const example = feedbackExamples.find((entry) => entry.id === id);
      if (!example || !feedbackPlaytest) return;
      session.feedback.emit({ ...example.event, preview: true, position: session.travel.feet });
      update();
    },
    reward,
    pendingRewards,
    feedbackToast,
    haulReceipt,
    payoffReadout,
    watchFirstDelivery: (id: string) => {
      if (session.systems.manualRequested || session.evaReadout?.active) {
        inform('Finish manual flight or EVA first');
        return;
      }
      const robot = rewardPayoffs(session, world).robots.find(
        (entry) => entry.id === id && entry.firstTrip,
      );
      if (!robot) {
        inform('This robot has no first delivery underway');
        return;
      }
      scene?.watchFirstDelivery(id);
      inform('Following ' + robot.name + ' · drag or zoom to stop');
    },
    revealFind: () =>
      session.feedback.emit({
        kind: 'discovery',
        title: 'Find revealed',
        source: 'salvage-reveal',
        major: false,
        position: session.travel.feet,
        lines: [],
      }),
    openReward: () => {
      releaseFlightKeys();
      rewardOpened.value = true;
    },
    dismissReward: () => {
      rewardQueue.value = rewardQueue.value.slice(1);
      rewardOpened.value = !session.systems.manualRequested && !session.evaReadout?.active;
    },
    canvas,
    stationFor,
    workPcAvailable,
    constructionAvailable,
    botAvailable,
    cargoRestored,
    scrap,
    frozenSeeds,
    components,
    metals,
    smelterUpgrade,
    selectedEquipment,
    localInstallations,
    workPcUpgrade,
    radarUpgrade,
    collectorUpgrade,
    equipmentOverview,
    openEquipment,
    roomExpansion,
    buildCosts,
    selectedBuiltSection,
    builderAssignment,
    craftingRecipes,
    roomRecipes,
    starterDeck: session.starterDeck,
    surveySession: session,
    surveyRevision: queueRevision,
    planetSurvey,
    scanPlanet,
    launchPlanetSurvey,
    legacyLayout,
    craftPowerSummary,
    requestUpgrade: (id: UpgradeKind) => {
      if (!session.requestUpgrade(id)) inform('Upgrade unavailable or insufficient materials');
      queueRevision.value++;
    },
    setCruise: (course: CruiseCourse) => {
      if (!session.setCruise(course)) inform('Cruise unavailable');
      queueRevision.value++;
    },
    requestCraft: (id: CraftRecipeId) => {
      if (!session.requestCraft(id)) inform('Missing materials, prerequisites or queue full');
      queueRevision.value++;
    },
    restorationRows,
    food,
    pipRestoration,
    toggleCultivator: () => {
      session.food.toggle();
      queueRevision.value++;
    },
    commissionPip: () => {
      if (!session.requestRestoration('pip'))
        inform('Missing materials, prerequisites or queue full');
      queueRevision.value++;
    },
    restoreRoom,
    selectedPort,
    orderRestoration: () => {
      if (!session.requestRestoration(selectedRoomId.value))
        inform('Missing materials or queue full');
      queueRevision.value++;
    },
    pauseRestoration,
    cycleRestorationPriority,
    moveRestoration,
    cancelRestoration: (id: string) => {
      if (!session.cancelRestoration(id)) inform('Restoration has started');
      queueRevision.value++;
    },
    recoverScrap: () => {
      session.recoverRoomScrap();
      queueRevision.value++;
    },
    soundEnabled,
    toggleSound,
    reducedEffects,
    advancedLighting,
    roofEnabled,
    roofStatus,
    toggleRoof: () => {
      roofEnabled.value = !roofEnabled.value;
      saveShipRoof(roofEnabled.value);
    },
    workQueueHud,
    toggleWorkQueueHud: () => {
      workQueueHud.value = !workQueueHud.value;
      saveWorkQueueHud(workQueueHud.value);
    },
    toggleAdvancedLighting: () => {
      advancedLighting.value = !advancedLighting.value;
      saveAdvancedLighting(advancedLighting.value);
    },
    toggleEffects: () => {
      reducedEffects.value = !reducedEffects.value;
    },
    buildRows,
    placementActive,
    placementCorridor,
    placementDescription,
    placementValid,
    beginBlueprint,
    toggleBuilderAssignment,
    nudgeBlueprint,
    rotateBlueprint,
    mirrorBlueprint,
    swapBlueprintLane,
    cancelBlueprint,
    confirmBlueprint,
    solarEnabled,
    powerSummary,
    toggleSolar,
    togglePowerPriority,
    toggleDrivePipe,
    toggleDriveBoost,
    manualFlight,
    touchFlightKey,
    turnFlight,
    exitManualFlight,
    machinePriority,
    setMachinePriority,
    setAutomaticSmeltingMaterial,
    storageReady,
    coffinFound,
    miningReadout,
    evaReadout,
    recallEva,
    probeReadout,
    recallProbe,
    droneReadout,
    launchMiningDrone,
    recallMiningDrone,
    requestEvaRepair,
    requestEvaCannonRepair,
    testEvaSolarFault,
    previewHumanoid: () => window.location.assign('?starter=1&humanoidPreview=1'),
    toggleCannon,
    toggleMagnet,
    transferCollector,
    canTransferCollector,
    upgradeCannon,
    moveCannon,
    cancelMiningUpgrade,
    flight,
    furnace,
    solar,
    radar,
    radarMap,
    radarTargets,
    selectRadarTarget,
    inspectRadarTarget,
    setRadarCourse,
    collectorLevel,
    collectorAvailable,
    openRoom,
    targetView,
    openTarget,
    workTab,
    settingsTab,
    panelTitle,
    crewProgress,
    alienLab,
    humanoid: computed(() => {
      void queueRevision.value;
      void minute.value;
      return session.humanoidReadout;
    }),
    repairHumanoid: () => {
      session.requestRestoration('humanoid');
      update();
    },
    analyzeAlienSample: (id: string) => {
      if (!session.researchAlienSample(id)) inform('Lab unavailable or research queue full');
      update();
    },
    activateAlienSample: (id: string) => {
      session.toggleAlienSample(id);
      update();
    },
    chooseSkillBranch: (
      skill: Parameters<CrewSession['chooseSkillBranch']>[0],
      branch: 'a' | 'b' | null,
    ) => {
      if (session.chooseSkillBranch(skill, branch)) update();
    },
    chooseEngineeringBranch: (branch: CrewSession['crewProgress']['engineering']['branch']) => {
      if (session.chooseEngineeringBranch(branch)) update();
    },
    activeProgress,
    brakeFlight,
    toggleTargetOrbit,
    readSvaleLog,
    upgradeRadar,
    upgradeCollector,
    collectTarget,
    setCourse,
    beginExpedition,
    toggleManualFlight,
    addBuild,
    moveBuild,
    cancelBuild,
    pauseBuild,
    botStatus,
    robotCapacity,
    transportPolicy,
    transportSummary,
    setTransportPolicy,
    assignTransport,
    saving,
    storeCheckpoint,
    loadCheckpoint,
    loadFile,
    exportSave,
    selectSaveFile,
    importSave,
    hovered,
    point,
    interact,
    controls,
    zoomOutEnabled,
    zoomCamera,
    resetCamera,
    zoomLabel,
    zoomInEnabled,
    show,
    status,
    blocked,
    timeText,
    minute,
    selectedBow,
    select,
    ellieStatus,
    wildlifeReaction,
    active,
    cancel,
    hasHint,
    hint,
    stationPanel,
    isBed,
    selectedRoom,
    selection,
    route,
    destinationStatus,
    isGarden,
    gardenStatus,
    director,
    actionButton,
    perform,
    queueActionText,
    autoHarvestEnabled,
    toggleAutoHarvest,
    autoHarvestText,
    power,
    toggleLight,
    close,
    panel,
    pcLevel,
    usedCapacity,
    ambient,
    taskQueue,
    beltRows,
    applyBeltAction,
    activeWorkCapability,
    pauseWork,
    pauseProduction,
    cycleProductionPriority,
    moveProduction,
    productionRows,
    productionSummary,
    ironOre,
    ironBars,
    canOrder,
    orderSmelt,
    sendCallumToFurnace,
    cancelProduction,
    queueSummary,
    activeOrderId,
    canUpgrade,
    upgradeLabel,
    reorder,
    removeOrder,
    cyclePriority,
    upgradePc,
    demoClock,
    actions,
    switches,
    toggleDoor,
    note,
    routeMode,
    toggleRoute,
    grid,
    toggleGrid,
    toggleControls,
  };
}
