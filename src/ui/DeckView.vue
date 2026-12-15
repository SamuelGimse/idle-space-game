<script setup lang="ts">
import {
  computed,
  ref,
  watch,
} from 'vue';

import {
  buildCapabilities,
} from '../content/buildBenefits.ts';
import type {
  FurnaceRecipeId,
} from '../content/recipes.ts';
import {
  cannonBenefits,
  collectorBenefits,
} from '../content/upgradeBenefits.ts';
import type {
  SpriteSet,
} from '../render/crew.ts';
import {
  lightControls,
} from '../render/fixtures.ts';
import {
  cometSearchLabels,
  settingsTabs,
  targetAction,
  workTabs,
} from '../sim/panels.ts';
import type {
  RewardGoal,
} from '../sim/rewardPayoffs.ts';
import {
  demoTimes,
} from '../sim/session.ts';
import {
  isTransportMode,
  transportModeLabels,
  transportModes,
} from '../sim/transportPolicy.ts';
import {
  capabilityReason,
} from '../sim/workCapabilities.ts';
import {
  default as AlienLab,
} from './AlienLab.vue';
import {
  default as BlueprintPlacement,
} from './BlueprintPlacement.vue';
import {
  default as BuildQueuePanel,
} from './BuildQueuePanel.vue';
import {
  default as CapabilityPreview,
} from './CapabilityPreview.vue';
import {
  default as CompactSettings,
} from './CompactSettings.vue';
import {
  default as CompactTarget,
} from './CompactTarget.vue';
import {
  default as CrewSkills,
} from './CrewSkills.vue';
import {
  default as CruiseControl,
} from './CruiseControl.vue';
import {
  default as DeepSpacePanel,
} from './DeepSpacePanel.vue';
import {
  default as DroneControl,
} from './DroneControl.vue';
import {
  default as EquipmentLevel,
} from './EquipmentLevel.vue';
import {
  default as EquipmentOverview,
} from './EquipmentOverview.vue';
import {
  default as EquipmentProgress,
} from './EquipmentProgress.vue';
import {
  default as FeedbackShowcase,
} from './FeedbackShowcase.vue';
import {
  default as FlightInstrument,
} from './FlightInstrument.vue';
import {
  metresPerSecond,
} from './flightUnits.ts';
import {
  default as GunRack,
} from './GunRack.vue';
import {
  default as HaulReceipt,
} from './HaulReceipt.vue';
import {
  default as HudBar,
} from './HudBar.vue';
import {
  default as HumanoidPanel,
} from './HumanoidPanel.vue';
import {
  default as IndustryPanel,
} from './IndustryPanel.vue';
import {
  default as InventoryGrid,
} from './InventoryGrid.vue';
import {
  default as MachineStatus,
} from './MachineStatus.vue';
import {
  default as MagnetConsole,
} from './MagnetConsole.vue';
import {
  default as MaterialIcon,
} from './MaterialIcon.vue';
import {
  default as OrderPriorityControls,
} from './OrderPriorityControls.vue';
import {
  default as PixelIcon,
} from './PixelIcon.vue';
import {
  default as PowerHud,
} from './PowerHud.vue';
import {
  default as ProductionPanel,
} from './ProductionPanel.vue';
import {
  default as RadarHud,
} from './RadarHud.vue';
import {
  default as RadarMap,
} from './RadarMap.vue';
import {
  default as ReadoutGauge,
} from './ReadoutGauge.vue';
import {
  default as ResourceAction,
} from './ResourceAction.vue';
import {
  default as ResourceCost,
} from './ResourceCost.vue';
import {
  default as RewardJourney,
} from './RewardJourney.vue';
import {
  default as RewardModal,
} from './RewardModal.vue';
import {
  default as ShipClock,
} from './ShipClock.vue';
import {
  default as ShipMenu,
} from './ShipMenu.vue';
import {
  default as ShipShortcuts,
} from './ShipShortcuts.vue';
import {
  workConsoleKinds,
} from './stationWork.ts';
import {
  default as StationWork,
} from './StationWork.vue';
import {
  default as TouchFlightControls,
} from './TouchFlightControls.vue';
import {
  default as UpgradeActions,
} from './UpgradeActions.vue';
import {
  default as UpgradePanel,
} from './UpgradePanel.vue';
import {
  default as UpgradePreview,
} from './UpgradePreview.vue';
import {
  type DeckPanel,
  useDeckView,
} from './useDeckView.ts';
import {
  default as WorkBelt,
} from './WorkBelt.vue';
import {
  default as WorkQueuePanel,
} from './WorkQueuePanel.vue';
import {
  default as WorkQueueStrip,
} from './WorkQueueStrip.vue';

const props = defineProps<{ sprites: SpriteSet }>();
const debugControls = new window.URLSearchParams(window.location.search).get('debug') === '1';
const deepSpaceOpen = ref(false);
const shownWorkTabs = computed(() =>
  workTabs.filter((tab) => tab.id !== 'industry' || starterDeck));
const deepSpaceContact = ref<string | null>(null);

function openDeepSpace(contact: string | null = null): void {
  deepSpaceContact.value = contact;
  deepSpaceOpen.value = true;
}
const {
  feedbackPlaytest,
  previewFeedback,
  reward,
  pendingRewards,
  feedbackToast,
  haulReceipt,
  payoffReadout,
  watchFirstDelivery,
  revealFind,
  openReward,
  dismissReward,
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
  roomRecipes,
  starterDeck,
  crewProgress,
  alienLab,
  analyzeAlienSample,
  activateAlienSample,
  chooseEngineeringBranch,
  chooseSkillBranch,
  surveySession,
  surveyRevision,
  planetSurvey,
  scanPlanet,
  launchPlanetSurvey,
  legacyLayout,
  craftPowerSummary,
  requestUpgrade,
  setCruise,
  requestCraft,
  restorationRows,
  food,
  pipRestoration,
  toggleCultivator,
  commissionPip,
  restoreRoom,
  selectedPort,
  orderRestoration,
  cancelRestoration,
  pauseRestoration,
  cycleRestorationPriority,
  moveRestoration,
  recoverScrap,
  soundEnabled,
  toggleSound,
  reducedEffects,
  advancedLighting,
  workQueueHud,
  toggleWorkQueueHud,
  toggleAdvancedLighting,
  toggleEffects,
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
  previewHumanoid,
  toggleCannon,
  upgradeCannon,
  moveCannon,
  toggleMagnet,
  transferCollector,
  canTransferCollector,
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
  workTab,
  settingsTab,
  panelTitle,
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
  humanoid,
  repairHumanoid,
  transportPolicy,
  setTransportPolicy,
  assignTransport,
  saving,
  storeCheckpoint,
  loadCheckpoint,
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
  roofEnabled,
  roofStatus,
  toggleRoof,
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
} = useDeckView(props.sprites, openDeepSpace);
const stationWorkVisible = computed(() => {
  void surveyRevision.value;
  return (
    !!selection.value &&
    workConsoleKinds.includes(surveySession.industry.machine(selection.value.id)?.kind ?? '')
  );
});
function inspectGoal(goal: RewardGoal): void {
  menuOpen.value = false;
  if (goal.target === 'room') openRoom(goal.id);
  else if (goal.target === 'collector') show('collector');
  else show('construction');
}
function watchRobot(id: string): void {
  menuOpen.value = false;
  watchFirstDelivery(id);
}
function showKeepsakesArchive(): void {
  menuOpen.value = false;
  openDeepSpace();
}
function inspectReward(target: 'skills' | 'cargo' | 'discovery' | 'equipment' | 'ship'): void {
  dismissReward();
  if (target === 'skills') show('skills');
  else if (target === 'cargo') select(stationFor('coffin'));
  else if (target === 'equipment') show('construction');
  else if (target === 'discovery') openDeepSpace();
}

const smelterFeed = ref<FurnaceRecipeId>('smeltIron');

function useScrap(): void {
  if (furnace.value.condition === 'Unrestored') openRoom('smelter');
  else {
    smelterFeed.value = 'reclaimScrap';
    select(stationFor('furnace'));
  }
}

const panelIcons = {
  computer: 'tasks',
  construction: 'build',
  production: 'furnace',
  inventory: 'cargo',
  robot: 'robot',
  humanoid: 'robot',
  cockpit: 'helm',
  radar: 'radar',
  target: 'radar',
  room: 'build',
  expansion: 'build',
  solar: 'power',
  cannon: 'cannon',
  collector: 'cargo',
  settings: 'settings',
  doors: 'door',
  lights: 'lamp',
  furniture: 'cargo',
  industryMachine: 'settings',
  tasks: 'tasks',
  station: 'tasks',
  skills: 'tasks',
  upgrades: 'build',
  research: 'radar',
  alienLab: 'radar',
} as const satisfies Record<Exclude<DeckPanel, ''>, string>;
const panelIcon = computed(() => (panel.value ? panelIcons[panel.value] : 'tasks'));
const docked = computed(() => starterDeck && controls.value);
const minimal = computed(() => starterDeck && !debugControls);
const menuOpen = ref(false);
const manualControls = computed(
  () =>
    docked.value &&
    minimal.value &&
    !menuOpen.value &&
    !deepSpaceOpen.value &&
    panel.value !== 'upgrades' &&
    panel.value !== 'skills' &&
    panel.value !== 'research' &&
    (panel.value === 'cockpit' || manualFlight.value),
);
watch(
  [panel, stationPanel, controls, deepSpaceOpen],
  () => {
    menuOpen.value = false;
  },
  { flush: 'sync' },
);

function prepareMenu(): void {
  close();
  deepSpaceOpen.value = false;
}

function closeRadar(): void {
  if (minimal.value && manualFlight.value) show('cockpit');
  else close();
}

function navigate(destination: string): void {
  menuOpen.value = false;
  switch (destination) {
    case 'computer':
      select(stationFor('desk'));
      break;
    case 'build':
      select(stationFor('constructionPc'));
      break;
    case 'robot':
      show('robot');
      break;
    case 'inventory':
      select(stationFor('coffin'));
      break;
    case 'flight':
      select(stationFor('pilotSeat'));
      break;
    case 'radar':
      if (panel.value === 'radar') closeRadar();
      else show('radar');
      break;
    case 'settings':
      show('settings');
      break;
    case 'upgrades':
    case 'research':
    case 'skills':
      if (panel.value === destination) close();
      else show(destination);
      break;
    case 'hide':
      toggleControls();
      break;
  }
}
const workspace = computed(() => {
  if (placementActive.value || panel.value === 'construction') return 'build';
  if (panel.value === 'cannon') return 'guns';
  if (panel.value === 'solar') return 'power';
  if (panel.value === 'radar' || panel.value === 'cockpit' || panel.value === 'target')
    return 'flight';
  if (
    !panel.value &&
    !stationPanel.value &&
    ((flight.value.mode !== 'Idle' && flight.value.mode !== 'EVA lock') ||
      droneReadout.value?.active ||
      droneReadout.value?.queued)
  )
    return 'flight';
  return panel.value || 'ship';
});
const flightRadar = computed(
  () =>
    docked.value &&
    (panel.value === 'radar' ||
      (!minimal.value &&
        (panel.value === 'cockpit' ||
          workspace.value === 'flight' ||
          (!panel.value && !stationPanel.value && manualFlight.value)))),
);
const flightSummary = computed(
  () => docked.value && flight.value.mode !== 'Idle' && flight.value.mode !== 'EVA lock',
);
const powerMode = computed(() => docked.value && workspace.value === 'power');
const gunMode = computed(() => docked.value && workspace.value === 'guns' && !!miningReadout.value);

function changeTransportPolicy(event: Event): void {
  if (!(event.target instanceof HTMLSelectElement)) return;
  const mode = event.target.value;
  if (isTransportMode(mode)) setTransportPolicy(mode);
}
</script>

<template>
  <section
    class="view"
    :class="{
      'edge-hud': docked,
      'work-queue-pinned': docked && workQueueHud,
      'radar-open': flightRadar,
      [`mode-${workspace}`]: true,
    }"
    aria-label="Ship interior"
  >
    <RewardModal
      :reward="reward"
      :reduced="reducedEffects"
      @dismiss="dismissReward"
      @reveal="revealFind"
      @inspect="inspectReward"
    />
    <HaulReceipt
      v-if="haulReceipt && !reward && !menuOpen && !panel && !stationPanel && !deepSpaceOpen"
      :key="haulReceipt.id"
      :event="haulReceipt"
      :reduced="reducedEffects"
    />
    <FeedbackShowcase
      v-if="feedbackPlaytest && controls && !docked"
      @preview="previewFeedback"
    />
    <button
      v-if="pendingRewards && !reward"
      class="reward-pending"
      type="button"
      @click="openReward"
    >
      <PixelIcon
        name="cargo"
      /> Results · {{ pendingRewards }}
    </button>
    <div
      v-if="feedbackToast && !reward"
      :key="feedbackToast.id"
      class="feedback-toast"
      :class="{ reduced: reducedEffects }"
      role="status"
    >
      <MaterialIcon
        v-if="feedbackToast.lines[0]?.material"
        :material="feedbackToast.lines[0].material"
      />
      <PixelIcon
        v-else
        name="tasks"
      />
      <span><strong>{{ feedbackToast.title }}</strong><small
        v-for="(line, index) in feedbackToast.lines"
        :key="index"
      >{{ line.label }} {{ line.value }}</small></span>
    </div>
    <canvas
      ref="canvas"
      class="deck"
      :class="{ active: hovered }"
      :title="hovered?.label"
      aria-label="Ship. Click a wrench to restore a room or a green check for ready output. Click equipment to manage it. Scroll to zoom. Right-drag to pan."
      @mousemove="point"
      @mouseleave="hovered = undefined"
      @click="interact"
    />
    <TouchFlightControls
      v-if="
        manualControls &&
          manualFlight &&
          !reward &&
          (!panel || panel === 'cockpit' || panel === 'radar')
      "
      @flight-key="touchFlightKey"
      @turn="turnFlight"
    />
    <input
      ref="loadFile"
      type="file"
      accept="application/json,.json"
      hidden
      @change="importSave"
    >
    <template
      v-if="controls"
    >
      <WorkQueueStrip
        v-if="docked && workQueueHud"
        :rows="beltRows"
        @open="navigate('computer')"
      />
      <ShipMenu
        v-model="menuOpen"
        :compact="docked"
        :radar-open="panel === 'radar'"
        :upgrades-open="panel === 'upgrades'"
        :skills-open="panel === 'skills'"
        :research-open="panel === 'research'"
        :attention="blocked"
        :flight-active="manualControls"
        @prepare="prepareMenu"
        @radar="navigate('radar')"
        @upgrades="navigate('upgrades')"
        @research="navigate('research')"
        @skills="navigate('skills')"
      >
        <template
          #instrument
        >
          <FlightInstrument
            v-if="manualControls"
            compact
            :flight="flight"
          />
        </template>
        <template
          #flight
        >
          <button
            v-if="manualControls"
            class="manual-toggle"
            type="button"
            :aria-pressed="manualFlight"
            :disabled="flight.driveLocked && !manualFlight"
            @click="toggleManualFlight"
          >
            {{ manualFlight ? 'Exit manual mode' : 'Enter manual mode' }}
          </button>
        </template>
        <RewardJourney
          :readout="payoffReadout"
          @inspect="inspectGoal"
          @watch-robot="watchRobot"
          @archive="showKeepsakesArchive"
        />
        <div
          class="top-hud"
        >
          <nav
            class="camera-controls panel"
            aria-label="Camera controls"
          >
            <button
              type="button"
              aria-label="Zoom out"
              :disabled="!zoomOutEnabled"
              @click="zoomCamera(-1)"
            >
              −
            </button>
            <button
              type="button"
              aria-label="Fit ship"
              title="Fit ship (0)"
              @click="resetCamera"
            >
              {{ zoomLabel }}
            </button>
            <button
              type="button"
              aria-label="Zoom in"
              :disabled="!zoomInEnabled"
              @click="zoomCamera(1)"
            >
              +
            </button>
            <button
              class="roof-toggle"
              type="button"
              aria-label="Ship roof"
              :aria-pressed="roofEnabled"
              title="Show roof when zoomed out. Always hidden at Fit and close zoom."
              @click="toggleRoof"
            >
              Roof · {{ roofStatus }}
            </button>
          </nav>
          <header
            class="crew panel"
          >
            <button
              class="person callum"
              type="button"
              :title="starterDeck ? 'Callum skills' : 'Callum · Automatic work schedule'"
              :aria-label="starterDeck ? 'Callum skills' : undefined"
              :aria-pressed="starterDeck ? panel === 'skills' : undefined"
              @click="starterDeck ? show('skills') : select(stationFor('desk'))"
            >
              <img
                :src="sprites.callum"
                alt=""
              >
              <span>
                <strong>Callum <b
                  v-if="starterDeck"
                >L{{ crewProgress.overall.level }}</b></strong>
                <small
                  class="activity-status"
                  :class="{ blocked }"
                >{{ status }}</small>
              </span>
              <progress
                v-if="starterDeck"
                class="crew-xp"
                aria-hidden="true"
                :value="crewProgress.overall.earned"
                :max="crewProgress.overall.required"
              />
            </button>
            <button
              class="person ellie"
              type="button"
              title="Join Ellie (J)"
              @click="select(stationFor('ellie'))"
            >
              <img
                :src="sprites.ellie"
                alt=""
              >
              <span><strong>Ellie</strong><small
                :title="wildlifeReaction ?? undefined"
              >{{ ellieStatus }}</small></span>
            </button>
            <ShipClock
              :minute="minute"
              :time="timeText"
            />
          </header>
          <div
            v-if="active || evaReadout?.active"
            class="current panel"
          >
            <span
              class="pulse"
              :class="{ blocked }"
            />
            <output
              aria-live="polite"
            >{{
              evaReadout?.active
                ? (evaReadout.kind === 'sample' ? 'Sampling EVA · ' : 'EVA · ') + evaReadout.phase
                : active?.name
            }}</output>
            <button
              v-if="blocked"
              type="button"
              class="unblock"
              @click="show('doors')"
            >
              Doors
            </button>
            <button
              v-if="evaReadout?.active"
              type="button"
              :disabled="evaReadout.recalling"
              @click="recallEva"
            >
              Recall EVA
            </button>
            <button
              v-else
              type="button"
              class="cancel-rest"
              aria-label="Cancel task"
              @click="cancel"
            >
              <PixelIcon
                name="close"
              />
            </button>
          </div>
          <aside
            v-if="
              !docked &&
                (flight.mode !== 'Idle' ||
                  panel === 'cockpit' ||
                  droneReadout?.active ||
                  droneReadout?.queued)
            "
            class="panel flight-hud"
            aria-label="Flight telemetry"
          >
            <FlightInstrument
              :flight="flight"
              :manual-flight="manualFlight"
              @exit-manual="exitManualFlight"
            />
            <DroneControl
              v-if="droneReadout?.active || droneReadout?.queued"
              :drone="droneReadout"
              @recall="recallMiningDrone"
            />
            <ReadoutGauge
              v-if="flight.probe"
              label="Probe return"
              :value="flight.probe.elapsed"
              :maximum="flight.probe.duration"
              :description="`${flight.probe.remaining} s remaining`"
            />
          </aside>
        </div>
        <template
          #shortcuts
        >
          <ShipShortcuts
            :workspace="workspace"
            :panel="panel"
            @navigate="navigate"
          />
          <FeedbackShowcase
            v-if="feedbackPlaytest"
            embedded
            @preview="previewFeedback"
          />
        </template>
      </ShipMenu>
      <aside
        v-if="
          docked &&
            !menuOpen &&
            !deepSpaceOpen &&
            !flightRadar &&
            !powerMode &&
            !gunMode &&
            !manualControls &&
            (flightSummary || evaReadout?.active || blocked)
        "
        class="quick-status"
        aria-label="Active ship status"
      >
        <template
          v-if="evaReadout?.active"
        >
          <small>EVA · {{ evaReadout.phase }}</small>
          <button
            type="button"
            :disabled="evaReadout.recalling"
            @click="recallEva"
          >
            Recall EVA
          </button>
        </template>
        <template
          v-else-if="flightSummary"
        >
          <small>{{ flight.mode }} · {{ metresPerSecond(flight.speed).toFixed(1) }} m/s</small>
          <button
            type="button"
            @click="manualFlight ? exitManualFlight() : brakeFlight()"
          >
            {{
              manualFlight
                ? 'Exit manual mode'
                : flight.mode === 'Orbit mode'
                  ? 'Exit orbit'
                  : 'Stop'
            }}
          </button>
        </template>
        <button
          v-else
          type="button"
          @click="show('doors')"
        >
          Crew blocked · Doors
        </button>
      </aside>
      <RadarHud
        v-if="flightRadar"
        :compact="minimal"
        :flight-only="manualControls"
        :map="radarMap"
        :closable="panel === 'radar'"
        :flight="flight"
        :manual-flight="manualFlight"
        :level="radar.level"
        :discoveries="radar.discoveries"
        :targets="radarTargets"
        :svale-notice="radar.svaleNotice"
        :svale-log-available="!!radar.svaleLog"
        @close="closeRadar"
        @select="selectRadarTarget"
        @cannon="show('cannon')"
        @collector="show('collector')"
        @inspect="inspectRadarTarget"
        @course="setRadarCourse"
        @orbit="toggleTargetOrbit"
        @exit-manual="exitManualFlight"
      >
        <template
          #survey
        >
          <button
            v-if="starterDeck"
            type="button"
            class="survey-trigger"
            @click="openDeepSpace()"
          >
            <PixelIcon
              name="route"
            />
            Deep Space <span
              aria-hidden="true"
            >›</span>
          </button>
        </template>
        <ResourceAction
          v-if="panel === 'radar' && radarUpgrade"
          :label="radarUpgrade.label"
          :cost="radarUpgrade.cost"
          :disabled="!radarUpgrade.canOrder"
          @click="requestUpgrade('radar')"
        />
        <DroneControl
          v-if="droneReadout?.active || droneReadout?.queued"
          :drone="droneReadout"
          @recall="recallMiningDrone"
        />
      </RadarHud>
      <DeepSpacePanel
        v-if="deepSpaceOpen"
        :session="surveySession"
        :revision="surveyRevision"
        :initial-contact="deepSpaceContact"
        @close="deepSpaceOpen = false"
      />
      <PowerHud
        v-if="powerMode"
        :power="solar"
        :solar-enabled="solarEnabled"
        :eva="evaReadout"
        @close="close"
        @toggle-solar="toggleSolar"
        @toggle-priority="togglePowerPriority"
        @repair="requestEvaRepair"
        @test-fault="testEvaSolarFault"
      />
      <GunRack
        v-if="gunMode && miningReadout"
        :mining="miningReadout"
        :selected="selectedBow"
        :manual-flight="manualFlight"
        @select="selectedBow = $event"
        @close="close"
        @repair="requestEvaCannonRepair"
        @upgrade="upgradeCannon"
        @cancel-upgrade="cancelMiningUpgrade('cannon')"
        @move="moveCannon"
        @stop="manualFlight ? toggleManualFlight() : brakeFlight()"
        @toggle-auto="toggleCannon"
      />
      <div
        class="dock"
      >
        <div
          v-if="docked ? !!note : hasHint"
          class="hint"
          :class="{ notice: note }"
        >
          {{ hint }}
        </div>
        <div
          v-if="stationPanel"
          class="panel selection"
          :class="{ 'bed-panel': isBed && !docked, 'edge-station': docked }"
        >
          <span
            class="detail"
          ><small>{{ selectedRoom }}</small>{{ selection?.name }}</span>
          <HudBar
            :key="selection?.id ?? ''"
            :docked="docked"
          >
            <button
              ref="actionButton"
              type="button"
              class="primary"
              :class="{ 'rest-action': isBed }"
              @click="perform"
            >
              {{ queueActionText }}
            </button>
            <button
              v-if="isGarden"
              type="button"
              :aria-pressed="autoHarvestEnabled"
              @click="toggleAutoHarvest"
            >
              {{ autoHarvestText }}
            </button>
            <button
              v-if="isBed"
              type="button"
              aria-label="Reading lamp"
              :aria-pressed="power.bed"
              @click="toggleLight('bed')"
            >
              <PixelIcon
                name="lamp"
              />
            </button>
            <span
              class="distance"
              :class="{ blocked: !route }"
            >{{ destinationStatus }}</span>
            <span
              v-if="isGarden"
              class="garden-info"
            >{{ gardenStatus }} ·
              {{
                food.active
                  ? 'Tomatoes delivered: ' + food.tomatoes
                  : 'Herbs: ' + director.herbCount
              }}</span>
            <template
              v-if="food.active && selection?.id === 'foodFridge'"
            >
              <ReadoutGauge
                label="Refrigerator"
                :value="food.tomatoes"
                :maximum="food.fridgeCapacity"
                :description="`${food.tomatoes}/${food.fridgeCapacity} tomato portions`"
              />
              <div
                class="food-slots"
                aria-label="Refrigerator slots"
              >
                <span
                  v-for="slot in food.slots"
                  :key="slot.index"
                  class="food-slot"
                  :class="{ filled: slot.filled }"
                  :aria-label="slot.filled ? 'Tomato portion' : 'Empty slot'"
                />
              </div>
              <small
                v-if="food.carrying"
              >A harvested tomato is reserved for delivery.</small>
              <template
                v-if="food.meal"
              >
                <small>{{ food.meal.state }}</small>
                <small>Reserved tomatoes: {{ food.meal.heldTomatoes }}</small>
                <small>Meals: Ellie {{ food.meal.consumed.ellie }} · Callum
                  {{ food.meal.consumed.callum }}</small>
                <ReadoutGauge
                  label="Meal progress"
                  :value="food.meal.progress"
                  :maximum="1"
                  :description="food.meal.state"
                />
                <small>Meal bonus: Ellie +{{ food.meal.ellieBonusPercent }}% · Callum +{{
                  food.meal.callumBonusPercent
                }}%</small>
              </template>
            </template>
            <template
              v-else-if="food.active && selection?.id === 'foodCultivator'"
            >
              <ReadoutGauge
                label="Culture tray"
                :value="food.cultured"
                :maximum="food.cultureCapacity"
                :description="`${food.cultured}/${food.cultureCapacity} portions`"
              />
              <ReadoutGauge
                label="Cultivation"
                :value="food.progress"
                :maximum="1"
                :description="food.state"
              />
              <small>{{ food.demand }} W demand</small>
              <template
                v-if="food.meal"
              >
                <small>{{ food.meal.state }}</small>
                <small>Reserved cultured portions: {{ food.meal.heldCultured }}</small>
                <small>Meals: Ellie {{ food.meal.consumed.ellie }} · Callum
                  {{ food.meal.consumed.callum }}</small>
                <ReadoutGauge
                  label="Meal progress"
                  :value="food.meal.progress"
                  :maximum="1"
                  :description="food.meal.state"
                />
                <small>Meal bonus: Ellie +{{ food.meal.ellieBonusPercent }}% · Callum +{{
                  food.meal.callumBonusPercent
                }}%</small>
              </template>
              <button
                type="button"
                :aria-pressed="food.enabled"
                @click="toggleCultivator"
              >
                {{ food.enabled ? 'Turn off' : 'Turn on' }}
              </button>
            </template>
            <small
              v-else-if="selection?.id === 'foodFridge' || selection?.id === 'foodCultivator'"
            >Legacy furniture · food production is not active in this layout.</small>
            <template
              v-if="selection?.id === 'reactor'"
            >
              <small>{{ powerSummary }}</small>
              <button
                type="button"
                @click="show('solar')"
              >
                Open solar array
              </button>
            </template>
            <EquipmentProgress
              v-if="selectedEquipment"
              :option="selectedEquipment"
              @upgrade="requestUpgrade"
            />
            <UpgradeActions
              :options="localInstallations"
              @upgrade="requestUpgrade"
            />
          </HudBar>
          <button
            type="button"
            class="close-bed"
            aria-label="Close selection"
            @click="close"
          >
            <PixelIcon
              name="close"
            />
          </button>
        </div>
        <WorkBelt
          v-else-if="docked && panel === 'computer'"
          :rows="beltRows"
          :available="workPcAvailable"
          :industry-available="starterDeck"
          :capacity="`${usedCapacity}/${director.capacity}`"
          :upgrade="workPcUpgrade"
          @close="close"
          @cargo="openRoom('storage')"
          @construction="select(stationFor('constructionPc'))"
          @upgrade="requestUpgrade('computer')"
          @action="applyBeltAction"
          @assign="assignTransport"
        >
          <IndustryPanel
            v-if="starterDeck"
            :session="surveySession"
            :revision="surveyRevision"
            :rooms="surveySession.shipRooms"
          />
        </WorkBelt>
        <div
          v-else-if="
            panel &&
              !gunMode &&
              !powerMode &&
              (!docked || panel !== 'radar') &&
              !(minimal && panel === 'cockpit')
          "
          class="panel popover"
          :class="{
            'edge-panel': docked,
            'smelter-panel': docked && panel === 'production',
            'service-panel': panel === 'humanoid' || (minimal && panel === 'collector'),
            'skills-panel': panel === 'skills',
            'upgrades-panel': panel === 'upgrades',
            'research-panel': panel === 'research',
            'station-work-panel': panel === 'industryMachine' && stationWorkVisible,
          }"
        >
          <div
            class="heading"
          >
            <PixelIcon
              :name="panelIcon"
            /><strong>{{ panelTitle }}</strong>
            <button
              type="button"
              class="close"
              aria-label="Close panel"
              @click="close"
            >
              <PixelIcon
                name="close"
              />
            </button>
          </div>
          <HudBar
            :key="panel === 'room' ? restoreRoom.roomId : panel"
            :docked="docked && panel !== 'production'"
          >
            <BlueprintPlacement
              v-if="placementActive"
              :placement-corridor="placementCorridor"
              :placement-description="placementDescription"
              :placement-valid="placementValid"
              @nudge="nudgeBlueprint"
              @rotate="rotateBlueprint"
              @mirror="mirrorBlueprint"
              @lane="swapBlueprintLane"
              @confirm="confirmBlueprint"
              @dismiss="cancelBlueprint"
            />
            <small
              v-if="evaReadout?.failure && !docked"
              role="status"
            >{{ evaReadout.failure }}</small>
            <section
              v-if="evaReadout?.active && !docked"
              class="eva-status"
              aria-label="EVA mission"
            >
              <MachineStatus
                machine="suit"
                :state="
                  (evaReadout.kind === 'sample' ? 'Sampling EVA · ' : 'EVA · ') + evaReadout.phase
                "
                powered
              />
              <small>Drive locked · {{ Math.round(evaReadout.cableLength) }} px tether</small>
              <ReadoutGauge
                label="Airlock pressure"
                :value="evaReadout.pressure"
                :maximum="1"
                :description="`${Math.round(evaReadout.pressure * 100)}%`"
              />
              <ReadoutGauge
                label="Exterior work"
                :value="evaReadout.progress"
                :maximum="1"
                :description="`${Math.round(evaReadout.progress * 100)}%`"
              />
              <small
                v-text="
                  evaReadout.kind === 'sample'
                    ? evaReadout.holdingCargo
                      ? 'Sample sealed in suit vial'
                      : 'Syringe ready'
                    : evaReadout.holdingCargo
                      ? 'Cargo secured · deliver to storage'
                      : 'No recovered cargo'
                "
              />
            </section>
            <AlienLab
              v-if="panel === 'alienLab'"
              :lab="alienLab"
              @analyze="analyzeAlienSample"
              @activate="activateAlienSample"
            />
            <StationWork
              v-else-if="
                panel === 'industryMachine' &&
                  selection &&
                  workConsoleKinds.includes(surveySession.industry.machine(selection.id)?.kind ?? '')
              "
              :key="selection.id"
              :session="surveySession"
              :revision="surveyRevision"
              :machine-id="selection.id"
            />
            <IndustryPanel
              v-else-if="panel === 'industryMachine' && selection"
              :key="selection.id"
              :session="surveySession"
              :revision="surveyRevision"
              :rooms="surveySession.shipRooms"
              :machine-id="selection.id"
            />
            <UpgradePanel
              v-else-if="panel === 'upgrades'"
              :session="surveySession"
              :revision="surveyRevision"
            />
            <CrewSkills
              v-else-if="panel === 'skills'"
              :progress="crewProgress"
              @engineering-branch="chooseEngineeringBranch"
              @specialization="chooseSkillBranch"
              @work-focus="surveySession.setCallumWorkFocus($event)"
              @alien-lab="show('alienLab')"
            />
            <IndustryPanel
              v-else-if="panel === 'research'"
              research-only
              :session="surveySession"
              :revision="surveyRevision"
              :rooms="surveySession.shipRooms"
            />
            <small
              v-else-if="panel === 'computer' && !workPcAvailable"
            >Work PC is offline. Restore Cargo hold to bring it online. Room repairs do not
              require a computer.</small>
            <template
              v-else-if="panel === 'computer'"
            >
              <ReadoutGauge
                :label="`Work PC · Level ${pcLevel}`"
                :value="usedCapacity"
                :maximum="director.capacity"
                :description="`${usedCapacity}/${director.capacity} slots`"
              />
              <div
                class="tabs"
              >
                <button
                  v-for="tab in shownWorkTabs"
                  :key="tab.id"
                  type="button"
                  :aria-pressed="workTab === tab.id"
                  @click="workTab = tab.id"
                >
                  {{ tab.label }}
                </button>
              </div>
              <template
                v-if="workTab === 'work'"
              >
                <div
                  v-for="order in restorationRows"
                  :key="order.id"
                  class="queue-row"
                >
                  <ReadoutGauge
                    :label="order.label"
                    :value="order.progress"
                    :maximum="1"
                    :description="`${Math.floor(order.progress * 100)}%`"
                  />
                  <small>{{ order.status }} · Callum</small>
                  <OrderPriorityControls
                    :order-id="order.id"
                    :priority="order.priority"
                    :capabilities="order.capabilities"
                    @cycle="cycleRestorationPriority"
                    @move="moveRestoration"
                  />
                  <button
                    v-if="order.capabilities.actions.resume.allowed"
                    type="button"
                    @click="pauseRestoration(order.id, false)"
                  >
                    Resume
                  </button>
                  <button
                    v-else
                    type="button"
                    :disabled="!order.capabilities.actions.pause.allowed"
                    :title="capabilityReason(order.capabilities.actions.pause)"
                    @click="pauseRestoration(order.id, true)"
                  >
                    Pause
                  </button>
                  <button
                    type="button"
                    :disabled="!order.capabilities.actions.cancel.allowed"
                    :title="capabilityReason(order.capabilities.actions.cancel)"
                    @click="cancelRestoration(order.id)"
                  >
                    Cancel restoration
                  </button>
                </div>
                <template
                  v-if="miningReadout"
                >
                  <small
                    v-if="miningReadout.buffered || miningReadout.carrying"
                  >Mining delivery · {{ miningReadout.buffered }} buffered ·
                    {{ miningReadout.carrying }} carried · {{ miningReadout.carrierLabel }}</small>
                  <small
                    v-if="miningReadout.upgrade"
                  >Cannon upgrade · {{ miningReadout.upgrade.stage }} · Callum</small>
                  <small
                    v-if="miningReadout.collectorUpgrade"
                  >Collector upgrade · {{ miningReadout.collectorUpgrade.stage }} · Callum</small>
                </template>
                <WorkQueuePanel
                  :rows="taskQueue"
                  :summary="queueSummary"
                  :active-id="activeOrderId"
                  :active-progress="activeProgress"
                  :active-capability="activeWorkCapability"
                  @pause="pauseWork"
                  @reorder="reorder"
                  @remove="removeOrder"
                  @priority="cyclePriority"
                />
              </template>
              <IndustryPanel
                v-else-if="workTab === 'industry' && starterDeck"
                :session="surveySession"
                :revision="surveyRevision"
                :rooms="surveySession.shipRooms"
              />
              <ProductionPanel
                v-else-if="workTab === 'production'"
                mode="computer"
                :ore="ironOre"
                :bars="ironBars"
                :rows="productionRows"
                :summary="productionSummary"
                :furnace="furnace"
                :reduced-effects="reducedEffects"
                :machine-priority="machinePriority"
                :storage-ready="storageReady"
                :can-order="canOrder"
                @cancel="cancelProduction"
                @pause="pauseProduction"
                @order-priority="cycleProductionPriority"
                @move-order="moveProduction"
                @assign="assignTransport"
              />
              <template
                v-else-if="workTab === 'construction'"
              >
                <BuildQueuePanel
                  manage-only
                  :rows="buildRows"
                  :costs="buildCosts"
                  :can-order="canOrder && storageReady"
                  :placement-active="false"
                  @move="moveBuild"
                  @cancel="cancelBuild"
                  @pause="pauseBuild"
                />
                <button
                  type="button"
                  @click="select(stationFor('constructionPc'))"
                >
                  Open Construction PC
                </button>
              </template>
              <template
                v-else
              >
                <small>Each upgrade adds two manual queue slots.</small>
                <button
                  v-if="legacyLayout"
                  type="button"
                  :disabled="!canUpgrade"
                  @click="upgradePc"
                >
                  {{ upgradeLabel }}
                </button>
                <ResourceAction
                  v-else-if="workPcUpgrade"
                  :label="workPcUpgrade.label"
                  :cost="workPcUpgrade.cost"
                  :disabled="!workPcUpgrade.canOrder"
                  @click="requestUpgrade('computer')"
                />
              </template>
            </template>
            <template
              v-else-if="panel === 'construction' && !constructionAvailable"
            >
              <small>Construction PC is offline. Restore Workshop to bring it online. Restore existing
                rooms from their own menus.</small>
            </template>
            <template
              v-else-if="panel === 'construction'"
            >
              <button
                v-if="builderAssignment"
                type="button"
                :disabled="!builderAssignment.canChange"
                @click="toggleBuilderAssignment"
              >
                {{
                  builderAssignment.assigned
                    ? 'Return construction to Callum'
                    : 'Assign Pip to construction'
                }}
              </button>
              <BuildQueuePanel
                :docked="docked"
                :equipment-overview="docked"
                :rows="buildRows"
                :costs="buildCosts"
                :can-order="canOrder && storageReady"
                :placement-active="placementActive"
                :corridors-available="!legacyLayout"
                :advanced-modules-available="starterDeck"
                :room-expansion="roomExpansion"
                @add="addBuild"
                @move="moveBuild"
                @cancel="cancelBuild"
                @pause="pauseBuild"
                @place="beginBlueprint"
              >
                <template
                  #equipment
                >
                  <EquipmentOverview
                    :entries="equipmentOverview"
                    @open="openEquipment"
                  />
                </template>
              </BuildQueuePanel>
            </template>
            <ProductionPanel
              v-else-if="panel === 'production' || panel === 'inventory'"
              v-model:feed="smelterFeed"
              :mode="panel"
              :docked="docked"
              :ore="ironOre"
              :bars="ironBars"
              :scrap="scrap"
              :frozen-seeds="frozenSeeds"
              :components="components"
              :metals="metals"
              :equipment="smelterUpgrade"
              :cargo-restored="cargoRestored"
              :rows="productionRows"
              :summary="productionSummary"
              :furnace="furnace"
              :reduced-effects="reducedEffects"
              :machine-priority="machinePriority"
              :storage-ready="storageReady"
              :temporary-storage="!coffinFound"
              :can-order="canOrder"
              @priority="setMachinePriority"
              @automatic-material="setAutomaticSmeltingMaterial"
              @machine-auto="surveySession.setIndustryAutomatic('furnace', $event)"
              @stock-target="surveySession.setIndustryStockTarget('furnace', $event)"
              @order="orderSmelt"
              @upgrade="requestUpgrade"
              @cancel="cancelProduction"
              @pause="pauseProduction"
              @order-priority="cycleProductionPriority"
              @move-order="moveProduction"
              @inspect="docked ? sendCallumToFurnace() : perform()"
              @work="select(stationFor('desk'))"
              @use-scrap="useScrap"
              @assign="assignTransport"
            />
            <HumanoidPanel
              v-else-if="panel === 'humanoid'"
              :robot="humanoid"
              :portrait="humanoid.installed ? sprites.humanoid : sprites.humanoidDamaged"
              :can-order="canOrder"
              @repair="repairHumanoid"
            />
            <template
              v-else-if="panel === 'robot' && !botAvailable"
            >
              <strong
                v-if="pipRestoration.pipRepair"
              >{{
                pipRestoration.pipRepair === 'cargo'
                  ? 'Damaged · Cargo hold'
                  : pipRestoration.pipRepair === 'carried'
                    ? 'Being carried to the Workshop'
                    : 'At the Workshop'
              }}</strong>
              <small
                v-if="starterDeck && !pipRestoration.queued"
              >
                {{ pipRestoration.seconds }} s welding
              </small>
              <small
                v-else-if="!starterDeck"
              >{{ pipRestoration.seconds }} s active work</small>
              <small
                v-if="pipRestoration.prerequisites.length"
              >Restore first: {{ pipRestoration.prerequisites.join(', ') }}</small>
              <ReadoutGauge
                v-if="!starterDeck || pipRestoration.queued"
                :label="starterDeck ? 'Pip repair' : 'Pip commissioning'"
                :value="pipRestoration.progress"
                :maximum="1"
                :description="`${Math.floor(pipRestoration.progress * 100)}%`"
              />
              <ResourceAction
                v-if="!starterDeck || !pipRestoration.queued"
                :label="
                  starterDeck
                    ? 'Repair Pip'
                    : pipRestoration.queued
                      ? 'Commissioning queued'
                      : 'Commission Pip'
                "
                :cost="pipRestoration.cost"
                :disabled="!pipRestoration.canOrder || !canOrder"
                @click="commissionPip"
              />
              <ResourceCost
                v-else
                :cost="pipRestoration.cost"
              />
            </template>
            <template
              v-else-if="panel === 'robot'"
            >
              <UpgradeActions
                :options="localInstallations"
                @upgrade="requestUpgrade"
              />
              <MachineStatus
                machine="charger"
                :state="botStatus"
                powered
                v-bind="
                  robotCapacity
                    ? {
                      value: robotCapacity.active,
                      maximum: robotCapacity.maximum,
                      meter: 'Processor slots',
                    }
                    : {}
                "
              />
              <label>
                Default transport worker
                <select
                  :value="transportPolicy"
                  aria-label="Default transport worker"
                  @change="changeTransportPolicy"
                >
                  <option
                    v-for="worker in transportModes"
                    :key="worker"
                    :value="worker"
                    :disabled="worker === 'pip' && !!builderAssignment?.assigned"
                  >
                    {{ transportModeLabels[worker] }}
                  </option>
                </select>
              </label>
              <small
                v-if="builderAssignment?.assigned"
              >Pip is assigned to construction.</small>
              <small
                v-else
              >Auto prefers Pip. Cargo stays with its carrier.</small>
              <ProductionPanel
                mode="robot"
                :ore="ironOre"
                :bars="ironBars"
                :rows="productionRows"
                :summary="productionSummary"
                :furnace="furnace"
                :reduced-effects="reducedEffects"
                :machine-priority="machinePriority"
                :storage-ready="storageReady"
                :can-order="canOrder"
                @cancel="cancelProduction"
                @pause="pauseProduction"
                @order-priority="cycleProductionPriority"
                @move-order="moveProduction"
                @assign="assignTransport"
              />
            </template>
            <template
              v-else-if="panel === 'cockpit'"
            >
              <div
                class="choices"
              >
                <button
                  v-if="!manualFlight"
                  type="button"
                  :disabled="flight.driveLocked"
                  @click="toggleManualFlight"
                >
                  Start manual flight
                </button>
                <button
                  type="button"
                  :disabled="flight.driveLocked"
                  @click="brakeFlight"
                >
                  {{ flight.mode === 'Orbit mode' ? 'Exit orbit' : 'Brake / stop (Space)' }}
                </button>
                <button
                  v-if="!flightRadar"
                  type="button"
                  @click="show('radar')"
                >
                  Open radar
                </button>
              </div>
              <template
                v-if="flight.driveEquipment?.tankInstalled"
              >
                <small>Drive fuel: {{ flight.driveEquipment.fuel.toFixed(2) }}</small>
                <template
                  v-if="flight.driveEquipment.pipeInstalled"
                >
                  <button
                    type="button"
                    :disabled="!!evaReadout?.active || !!probeReadout?.active"
                    @click="toggleDrivePipe"
                  >
                    {{
                      flight.driveEquipment.pipeConnected
                        ? 'Disconnect fuel pipe'
                        : 'Connect fuel pipe'
                    }}
                  </button>
                  <button
                    type="button"
                    :aria-pressed="flight.driveEquipment.boostRequested"
                    :disabled="
                      !!evaReadout?.active ||
                        !!probeReadout?.active ||
                        (!flight.driveEquipment.boostRequested &&
                          (!flight.driveEquipment.pipeConnected || flight.driveEquipment.fuel <= 0))
                    "
                    @click="toggleDriveBoost"
                  >
                    {{
                      flight.driveEquipment.boostRequested
                        ? 'Disable drive boost'
                        : 'Enable drive boost'
                    }}
                  </button>
                </template>
              </template>
              <CruiseControl
                v-if="starterDeck"
                :course="flight.course"
                :maximum-speed="flight.maxSpeed"
                :disabled="flight.driveLocked || !!probeReadout?.active"
                @engage="setCruise"
              />
              <small
                v-if="manualFlight"
              >{{
                starterDeck ? 'WASD thrust · Q/E turn · Space brakes' : 'WASD thrust · Space brakes'
              }}</small>
              <details
                v-if="!docked"
                class="flight-details"
              >
                <summary>Flight details</summary>
                <small>{{ Math.round(flight.position.x) }}, {{ Math.round(flight.position.y) }} ·
                  {{ metresPerSecond(flight.thrust).toFixed(1) }} m/s²</small>
              </details>
            </template>
            <template
              v-else-if="panel === 'radar'"
            >
              <small>Radar L{{ radar.level }} · {{ radar.range }} px ·
                {{ radar.discoveries }} discoveries</small>
              <button
                v-if="starterDeck"
                type="button"
                @click="openDeepSpace()"
              >
                Deep Space
              </button>
              <button
                v-if="legacyLayout"
                type="button"
                :disabled="radar.level >= 3"
                @click="upgradeRadar"
              >
                Upgrade radar
              </button>
              <ResourceAction
                v-else-if="radarUpgrade"
                :label="radarUpgrade.label"
                :cost="radarUpgrade.cost"
                :disabled="!radarUpgrade.canOrder"
                @click="requestUpgrade('radar')"
              />
              <small
                v-if="radar.svaleNotice"
              >{{ radar.svaleNotice }} · Svale</small>
              <button
                v-if="radar.svaleLog"
                type="button"
                @click="inspectRadarTarget('wreck')"
              >
                Open Svale log
              </button>
              <RadarMap
                :map="radarMap"
                :details="radarTargets"
                @inspect="inspectRadarTarget"
                @course="setRadarCourse"
              />
              <button
                type="button"
                @click="show('collector')"
              >
                Open collector
              </button>
              <button
                v-if="miningReadout"
                type="button"
                @click="show('cannon')"
              >
                Open Mining Cannon
              </button>
            </template>
            <CompactTarget
              v-else-if="
                minimal &&
                  panel === 'target' &&
                  targetView &&
                  (targetView.kind === 'wreck' ||
                    targetView.kind === 'asteroid' ||
                    targetView.kind === 'comet')
              "
              :target="targetView"
              @course="setCourse"
              @salvage="collectTarget($event, 'wreck')"
            />
            <template
              v-else-if="panel === 'target' && targetView"
            >
              <small>{{ targetView.kind }} ·
                {{
                  targetView.orbit?.active
                    ? 'Orbit mode'
                    : targetView.orbit && !targetView.orbit.requirement
                      ? 'Orbit available'
                      : targetView.remaining === 0
                        ? targetView.cometSearch
                          ? 'Searched'
                          : 'Exhausted'
                        : !targetView.inRange
                          ? 'Approach target'
                          : !targetView.stopped
                            ? targetView.kind === 'wreck' && evaReadout
                              ? 'In EVA range · automatic braking'
                              : 'Brake before operation'
                            : 'In range'
                }}</small>
              <div
                class="choices"
              >
                <button
                  type="button"
                  :disabled="!targetView.canSetCourse"
                  @click="setCourse(targetView.id)"
                >
                  Set course
                </button>
                <button
                  v-if="targetView.orbit"
                  type="button"
                  :disabled="!!targetView.orbit.requirement"
                  :title="targetView.orbit.requirement ?? undefined"
                  @click="toggleTargetOrbit(targetView.id)"
                >
                  {{ targetView.orbit.active ? 'Exit orbit' : 'Enter orbit' }}
                </button>
                <button
                  v-if="!miningReadout || targetView.kind !== 'asteroid'"
                  type="button"
                  :disabled="
                    targetView.cometSearch
                      ? !!(targetView.cometSearch.result || targetView.cometSearch.requirement)
                      : targetView.kind === 'wreck'
                        ? !targetView.canSalvage
                        : !targetView.canMine
                  "
                  @click="collectTarget(targetView.id, targetView.kind)"
                >
                  {{
                    evaReadout && targetView.kind === 'wreck'
                      ? 'Order EVA salvage'
                      : targetAction(targetView.kind)
                  }}
                </button>
                <button
                  v-else
                  type="button"
                  @click="show('cannon')"
                >
                  Mining Cannon
                </button>
              </div>
              <div
                class="readout"
              >
                <small>Distance from hull</small><strong>{{ targetView.distance }} px</strong>
                <template
                  v-if="targetView.cometSearch"
                >
                  <small>Search status</small>
                  <strong>{{
                    targetView.cometSearch.result
                      ? targetView.cometSearch.released
                        ? 'Frozen seed released'
                        : cometSearchLabels[targetView.cometSearch.result]
                      : 'Unsearched'
                  }}</strong>
                </template>
                <template
                  v-else
                >
                  <small>Resources remaining</small><strong>{{ targetView.remaining }}</strong>
                </template>
                <template
                  v-if="targetView.health !== null && !targetView.cometSearch?.result"
                >
                  <small>{{ targetView.kind === 'comet' ? 'Ice crust' : 'Asteroid health' }}</small>
                  <strong>{{
                    targetView.kind === 'comet' && targetView.health === 0
                      ? 'Cracked'
                      : targetView.health
                  }}</strong>
                </template>
              </div>
              <section
                v-if="planetSurvey"
                aria-label="Planet survey"
              >
                <button
                  v-if="!planetSurvey.scanned"
                  type="button"
                  :disabled="!planetSurvey.canScan"
                  @click="scanPlanet(targetView.id)"
                >
                  Scan atmosphere
                </button>
                <template
                  v-else
                >
                  <strong>{{ planetSurvey.environment.name }} world</strong>
                  <p>{{ planetSurvey.environment.description }}</p>
                  <template
                    v-if="planetSurvey.sampled"
                  >
                    <p>{{ planetSurvey.environment.ecosystem }}</p>
                    <p>{{ planetSurvey.environment.samples.join(' · ') }}</p>
                  </template>
                  <template
                    v-else
                  >
                    <button
                      type="button"
                      :disabled="!!planetSurvey.probeRequirement"
                      @click="launchPlanetSurvey(targetView.id)"
                    >
                      Launch ecology probe
                    </button>
                    <small
                      v-if="planetSurvey.probeRequirement"
                    >{{
                      planetSurvey.probeRequirement
                    }}</small>
                  </template>
                </template>
              </section>
              <section
                v-if="targetView.svaleLog"
                aria-label="Svale log"
              >
                <div
                  v-for="entry in targetView.svaleLog"
                  :key="entry.id"
                >
                  <template
                    v-if="entry.read"
                  >
                    <strong>{{ entry.title }}</strong>
                    <p>{{ entry.text }}</p>
                  </template>
                  <button
                    v-else-if="entry.available"
                    type="button"
                    @click="readSvaleLog(entry.id)"
                  >
                    {{ entry.title }}
                  </button>
                </div>
              </section>
              <template
                v-if="
                  droneReadout &&
                    targetView.kind === 'asteroid' &&
                    !droneReadout.active &&
                    !droneReadout.queued
                "
              >
                <button
                  type="button"
                  :disabled="!!targetView.droneRequirement"
                  @click="launchMiningDrone(targetView.id)"
                >
                  Launch mining drone
                </button>
                <small
                  v-if="targetView.droneRequirement"
                >{{ targetView.droneRequirement }}</small>
              </template>
              <small
                v-if="targetView.orbit?.requirement"
              >{{ targetView.orbit.requirement }}</small>
              <small
                v-if="targetView.orbit?.probe"
              >Stay in orbit until the probe returns.</small>
              <small
                v-if="targetView.miningRequirement"
              >{{ targetView.miningRequirement }}</small>
              <template
                v-if="probeReadout && targetView.kind === 'planet'"
              >
                <small>{{ probeReadout.status }} · Probe cargo: {{ probeReadout.cargo }} ore</small>
                <ReadoutGauge
                  v-if="probeReadout.active"
                  label="Launch chamber pressure"
                  :value="probeReadout.pressure"
                  :maximum="1"
                  :description="`${Math.round(probeReadout.pressure * 100)}%`"
                />
                <button
                  v-if="probeReadout.active"
                  type="button"
                  @click="recallProbe"
                >
                  Recall mining probe
                </button>
              </template>
              <small
                v-if="targetView.cometSearch && !targetView.cometSearch.result"
              >{{
                targetView.cometSearch.requirement ?? 'Search the ice for a frozen seed sample.'
              }}</small>
              <small
                v-else-if="evaReadout && targetView.kind === 'wreck'"
              >{{
                evaReadout.ready
                  ? 'Physical EVA · approach within 240 px of the wreck. The ship brakes automatically before exit.'
                  : 'Restore Airlock before salvage.'
              }}</small>
              <button
                type="button"
                @click="show('radar')"
              >
                Back to radar
              </button>
            </template>
            <template
              v-else-if="panel === 'room' && !placementActive"
            >
              <CapabilityPreview
                :capability="buildCapabilities(selectedBuiltSection?.kind ?? restoreRoom.roomId)"
                compact
              />
              <section
                v-if="starterDeck && restoreRoom.roomId === 'makerLab' && !restoreRoom.locked"
                class="workshop-stations"
                aria-label="Workshop stations"
              >
                <h3>Crafting &amp; research</h3>
                <button
                  type="button"
                  @click="select(stationFor('craftBench'))"
                >
                  Workbench · Make metal plates
                </button>
                <button
                  type="button"
                  @click="select(stationFor('makerBench'))"
                >
                  Fabricator · Make mechanical parts
                </button>
                <button
                  type="button"
                  @click="select(stationFor('labBench'))"
                >
                  Research Lab · Unlock technologies
                </button>
              </section>
              <details
                v-if="starterDeck && !restoreRoom.locked && constructionAvailable"
              >
                <summary>Advanced machines &amp; installation recipes</summary>
                <IndustryPanel
                  :session="surveySession"
                  :revision="surveyRevision"
                  :rooms="surveySession.shipRooms"
                  :room-id="restoreRoom.roomId"
                />
              </details>
              <button
                v-if="
                  starterDeck &&
                    restoreRoom.roomId === 'makerLab' &&
                    !restoreRoom.locked &&
                    !botAvailable
                "
                type="button"
                @click="show('robot')"
              >
                Pip repair
              </button>
              <div
                class="room-service"
                :class="{ offline: restoreRoom.locked }"
              >
                <PixelIcon
                  :name="restoreRoom.locked ? 'build' : 'power'"
                />
                {{ restoreRoom.locked ? 'Restoration required' : 'Operational' }}
              </div>
              <EquipmentProgress
                v-if="selectedEquipment && !restoreRoom.locked"
                :option="selectedEquipment"
                @upgrade="requestUpgrade"
              />
              <UpgradeActions
                v-if="!restoreRoom.locked"
                :options="localInstallations"
                @upgrade="requestUpgrade"
              />
              <button
                v-if="starterDeck && restoreRoom.roomId === 'engine'"
                type="button"
                @click="show('humanoid')"
              >
                <PixelIcon
                  name="robot"
                />
                Humanoid bot
              </button>
              <button
                v-if="selectedBuiltSection && constructionAvailable"
                type="button"
                @click="beginBlueprint(selectedBuiltSection.id)"
              >
                Relocate section
              </button>
              <template
                v-if="restoreRoom.locked && restoreRoom.supported"
              >
                <ReadoutGauge
                  label="Restoration"
                  :value="restoreRoom.progress"
                  :maximum="1"
                  :description="`${Math.floor(restoreRoom.progress * 100)}%`"
                />
                <small>{{ restoreRoom.seconds }} s active work</small>
                <small
                  v-if="restoreRoom.prerequisites.length"
                >Restore first: {{ restoreRoom.prerequisites.join(', ') }}</small>
                <small>{{ restoreRoom.service }}</small>
                <small
                  v-if="restoreRoom.queueRequirement"
                >{{
                  restoreRoom.queueRequirement
                }}</small>
                <ResourceAction
                  :label="restoreRoom.queued ? 'Restoration queued' : 'Restore Room'"
                  :cost="restoreRoom.cost"
                  :disabled="!restoreRoom.canOrder || !canOrder"
                  @click="orderRestoration"
                />
              </template>
              <small
                v-else-if="restoreRoom.locked"
              >Restoration requirements and equipment are planned for a later system.</small>
              <template
                v-else-if="roomRecipes.length"
              >
                <small
                  v-if="restoreRoom.roomId === 'makerLab'"
                >Crafting workshop · Workbench and Fabricator</small>
                <small
                  v-if="restoreRoom.roomId === 'makerLab'"
                >Scrap available: {{ scrap.available }} · Iron bars available:
                  {{ ironBars.available }}</small>
                <small>{{ craftPowerSummary }}</small>
                <div
                  v-for="recipe in roomRecipes"
                  :key="recipe.id"
                >
                  <small>{{ recipe.detail }}</small>
                  <ResourceAction
                    :label="recipe.label"
                    :cost="recipe.cost"
                    :disabled="!recipe.canOrder"
                    @click="requestCraft(recipe.id)"
                  />
                </div>
                <small
                  v-if="restoreRoom.roomId === 'makerLab'"
                >Metal plates: {{ components.metalPlate.total }} · Mechanical parts:
                  {{ components.mechanicalPart.total }}</small>
                <small>Components are delivered to storage. Manage orders at the Work PC.</small>
              </template>
              <template
                v-else-if="restoreRoom.roomId === 'storage'"
              >
                <button
                  v-if="miningReadout"
                  type="button"
                  @click="show('collector')"
                >
                  Open collector
                </button>
                <button
                  v-if="restoreRoom.canRecoverScrap"
                  type="button"
                  @click="recoverScrap"
                >
                  Recover scrap from cargo
                </button>
                <button
                  v-if="docked && scrap.available"
                  type="button"
                  @click="useScrap"
                >
                  {{
                    furnace.condition === 'Unrestored'
                      ? 'Restore Smelter'
                      : 'Reclaim scrap at Smelter'
                  }}
                </button>
                <InventoryGrid
                  :docked="docked"
                  :ore="ironOre"
                  :bars="ironBars"
                  :scrap="scrap"
                  :frozen-seeds="frozenSeeds"
                  :components="components"
                  :metals="metals"
                  :temporary="!coffinFound"
                />
                <small
                  v-if="miningReadout && miningReadout.storageCapacity !== null"
                >{{ miningReadout.storageUsed }} / {{ miningReadout.storageCapacity }} material
                  units committed</small>
                <template
                  v-if="starterDeck && miningReadout"
                >
                  <button
                    type="button"
                    @click="show('cannon')"
                  >
                    Bow cannons
                  </button>
                  <button
                    type="button"
                    @click="show('collector')"
                  >
                    Magnetic Collector
                  </button>
                </template>
              </template>
              <template
                v-else-if="restoreRoom.roomId === 'collection' && miningReadout"
              >
                <button
                  type="button"
                  @click="show('cannon')"
                >
                  Mining Cannon
                </button>
                <button
                  type="button"
                  @click="show('collector')"
                >
                  Magnetic Collector
                </button>
              </template>
              <small
                v-else-if="starterDeck && restoreRoom.service"
              >{{
                restoreRoom.service
              }}</small>
            </template>
            <template
              v-else-if="panel === 'expansion'"
            >
              <small>{{ selectedPort }} · Sealed hull connection</small>
              <small>Attach future tunnels and modules here. Construction PC is required.</small>
            </template>
            <template
              v-else-if="panel === 'furniture'"
            >
              <small>No storage or equipment installed in this furniture yet.</small>
            </template>
            <template
              v-else-if="panel === 'solar'"
            >
              <ReadoutGauge
                label="Generation"
                :value="solar.generation"
                :maximum="solar.capacity"
                :description="`${solar.generation} W`"
              />
              <ReadoutGauge
                label="Demand"
                :value="solar.demand"
                :maximum="solar.capacity"
                :description="`${solar.demand} W`"
              />
              <MachineStatus
                v-if="solar.battery"
                machine="reactor"
                :state="solar.battery.status"
                :powered="solarEnabled"
                :value="solar.battery.percent"
                :maximum="100"
                meter="Battery charge"
              />
              <button
                type="button"
                @click="toggleSolar"
              >
                {{ solarEnabled ? 'Solar: On' : 'Solar: Off' }}
              </button>
              <button
                v-if="solar.powerPriority"
                type="button"
                @click="togglePowerPriority"
              >
                Power priority · {{ solar.powerPriority }}
              </button>
              <template
                v-if="evaReadout"
              >
                <small>{{
                  evaReadout.solarDamaged ? 'Solar array damaged' : 'Solar array operational'
                }}</small>
                <button
                  v-if="evaReadout.solarDamaged"
                  type="button"
                  :disabled="!evaReadout.canRepair"
                  @click="requestEvaRepair"
                >
                  Order exterior repair
                </button>
                <button
                  v-else
                  type="button"
                  :disabled="!evaReadout.canStart"
                  @click="testEvaSolarFault"
                >
                  Test solar fault (EVA)
                </button>
              </template>
            </template>
            <template
              v-else-if="panel === 'cannon' && miningReadout"
            >
              <MachineStatus
                machine="cannon"
                :state="miningReadout.cannonOperational ? 'Operational' : 'Offline'"
                :powered="miningReadout.cannonOperational"
              >
                <EquipmentLevel
                  :level="miningReadout.cannon.level"
                  :maximum="miningReadout.cannonMaxLevel"
                />
              </MachineStatus>
              <button
                v-if="!miningReadout.ready"
                type="button"
                @click="openRoom(starterDeck ? 'storage' : 'collection')"
              >
                {{ starterDeck ? 'Restore Cargo Hold' : 'Restore Collection Room' }}
              </button>
              <button
                type="button"
                :aria-pressed="miningReadout.automatic"
                @click="toggleCannon"
              >
                {{ miningReadout.automatic ? 'Automatic: On' : 'Automatic: Off' }}
              </button>
              <UpgradePreview
                v-if="miningReadout.next && !miningReadout.upgrade"
                :effects="cannonBenefits(miningReadout.cannon, miningReadout.next)"
              />
              <ResourceAction
                v-if="miningReadout.next && !miningReadout.upgrade"
                label="Upgrade cannon"
                :cost="miningReadout.cannonCost"
                :disabled="!miningReadout.canUpgradeCannon"
                @click="upgradeCannon"
              />
              <template
                v-if="miningReadout.upgrade"
              >
                <ReadoutGauge
                  v-if="miningReadout.next"
                  label="Cannon upgrade"
                  :value="miningReadout.upgrade.progressSeconds"
                  :maximum="miningReadout.next.upgradeSeconds"
                  :description="miningReadout.upgrade.stage"
                />
                <button
                  type="button"
                  :disabled="miningReadout.upgrade.stage !== 'reserved'"
                  @click="cancelMiningUpgrade('cannon')"
                >
                  Cancel upgrade
                </button>
              </template>
            </template>
            <MagnetConsole
              v-else-if="minimal && panel === 'collector' && miningReadout"
              :mining="miningReadout"
              :can-transfer="canTransferCollector"
              @transfer="transferCollector"
              @upgrade="requestUpgrade('collector')"
              @cancel-upgrade="cancelMiningUpgrade('collector')"
            />
            <template
              v-else-if="panel === 'collector' && miningReadout"
            >
              <MachineStatus
                machine="collector"
                :state="
                  !miningReadout.ready
                    ? 'Offline'
                    : miningReadout.collectorBlocked
                      ? starterDeck
                        ? 'Cargo full'
                        : 'Buffer full'
                      : miningReadout.collectorActive
                        ? 'Pulling ore'
                        : 'Standby'
                "
                :powered="miningReadout.collectorActive"
                :value="miningReadout.buffered"
                :maximum="miningReadout.bufferCapacity ?? undefined"
                meter="Buffer"
              >
                <EquipmentLevel
                  :level="miningReadout.collector.level"
                  :maximum="miningReadout.collectorMaxLevel"
                />
              </MachineStatus>
              <div
                class="readout"
              >
                <small>Range</small><strong>{{ miningReadout.collector.range }} px</strong>
                <small>Field</small><strong>{{ miningReadout.collectorActive ? 'Active' : 'Inactive' }}</strong>
                <small>Caught total</small><strong>{{ miningReadout.captured }} items</strong>
                <small>Buffer</small><strong>{{ miningReadout.buffered
                }}<template
                  v-if="miningReadout.bufferCapacity !== null"
                >
                  / {{ miningReadout.bufferCapacity }}</template></strong>
                <small>Incoming</small><strong>{{ miningReadout.incoming }}</strong>
                <small>Delivered</small><strong>{{ miningReadout.delivered }}</strong>
                <small>Carrier</small><strong>{{ miningReadout.carrierLabel }}</strong>
                <template
                  v-if="miningReadout.unloadSecondsRemaining !== null"
                >
                  <small>Next unit</small><strong>{{ miningReadout.unloadSecondsRemaining.toFixed(1) }} s</strong>
                </template>
                <small>Power</small><strong>{{ miningReadout.power.collector }} /
                  {{ miningReadout.collector.watts }} W</strong>
              </div>
              <button
                v-if="!miningReadout.ready"
                type="button"
                @click="openRoom(starterDeck ? 'storage' : 'collection')"
              >
                {{ starterDeck ? 'Restore Cargo Hold' : 'Restore Collection Room' }}
              </button>
              <button
                type="button"
                :aria-pressed="miningReadout.collectorEnabled"
                @click="toggleMagnet"
              >
                {{ miningReadout.collectorEnabled ? 'Magnet: On' : 'Magnet: Off' }}
              </button>
              <template
                v-if="miningReadout.collectorNext && !miningReadout.collectorUpgrade"
              >
                <small>{{
                  starterDeck
                    ? 'Applies instantly'
                    : 'Next level · ' + miningReadout.collectorNext.seconds + ' s active work'
                }}</small>
                <UpgradePreview
                  :effects="collectorBenefits(miningReadout.collector, miningReadout.collectorNext)"
                />
                <ResourceAction
                  label="Upgrade collector"
                  :cost="miningReadout.collectorCost"
                  :disabled="!miningReadout.canUpgradeCollector"
                  @click="requestUpgrade('collector')"
                />
              </template>
              <template
                v-if="miningReadout.collectorUpgrade"
              >
                <small>Upgrade: {{ miningReadout.collectorUpgrade.stage }} ·
                  {{ Math.floor(miningReadout.collectorUpgrade.progressSeconds) }} s worked</small>
                <button
                  type="button"
                  :disabled="miningReadout.collectorUpgrade.stage !== 'reserved'"
                  @click="cancelMiningUpgrade('collector')"
                >
                  Cancel upgrade
                </button>
              </template>
              <small
                v-if="miningReadout.bowCannons.length"
              >An enabled magnet starts pulling fragments as soon as they enter range. Callum or
                Pip unloads up to {{ miningReadout.collector.unloadBatch }} ore every 2
                seconds.</small>
              <small
                v-else
              >Callum or commissioned Pip delivers captured ore. Full buffer or storage stops new
                pickups.</small>
              <template
                v-if="miningReadout.debrisSites.length"
              >
                <strong>Outstanding debris sites</strong>
                <button
                  v-for="site in miningReadout.debrisSites"
                  :key="site.id"
                  type="button"
                  @click="setCourse(site.id)"
                >
                  Return to {{ site.name }} ·
                  {{ site.seed ? 'Frozen seed' : `${site.count} fragments` }}
                </button>
                <small
                  v-if="miningReadout.omittedDebrisSites"
                >{{ miningReadout.omittedDebrisSites }} more sites</small>
              </template>
            </template>
            <template
              v-else-if="panel === 'collector'"
            >
              <small>Collector level {{ collectorLevel }} / 3</small>
              <button
                v-if="!collectorAvailable"
                type="button"
                @click="openRoom('collection')"
              >
                Restore Collection Room
              </button>
              <button
                v-if="legacyLayout"
                type="button"
                :disabled="collectorLevel >= 3 || !collectorAvailable"
                @click="upgradeCollector"
              >
                Upgrade collector
              </button>
              <ResourceAction
                v-else-if="collectorUpgrade"
                :label="collectorUpgrade.label"
                :cost="collectorUpgrade.cost"
                :disabled="!collectorUpgrade.canOrder"
                @click="requestUpgrade('collector')"
              />
              <small>Prototype upgrade. Physical collector and magnet are planned.</small>
            </template>
            <CompactSettings
              v-else-if="minimal && panel === 'settings'"
              :saving="saving"
              :sound-enabled="soundEnabled"
              :reduced-effects="reducedEffects"
              :advanced-lighting="advancedLighting"
              :work-queue-hud="workQueueHud"
              @save="storeCheckpoint"
              @load="loadCheckpoint"
              @export="exportSave"
              @import="selectSaveFile"
              @toggle-sound="toggleSound"
              @toggle-effects="toggleEffects"
              @toggle-advanced-lighting="toggleAdvancedLighting"
              @toggle-work-queue-hud="toggleWorkQueueHud"
            />
            <template
              v-else-if="panel === 'settings'"
            >
              <div
                class="tabs"
              >
                <button
                  v-for="tab in settingsTabs"
                  :key="tab.id"
                  type="button"
                  :aria-pressed="settingsTab === tab.id"
                  @click="settingsTab = tab.id"
                >
                  {{ tab.label }}
                </button>
              </div>
              <div
                v-if="settingsTab === 'game'"
                class="choices"
              >
                <button
                  type="button"
                  :disabled="saving"
                  @click="storeCheckpoint"
                >
                  Save
                </button>
                <button
                  type="button"
                  :disabled="saving"
                  @click="loadCheckpoint"
                >
                  Load
                </button>
                <button
                  type="button"
                  @click="exportSave"
                >
                  Save file
                </button>
                <button
                  type="button"
                  @click="selectSaveFile"
                >
                  Load file
                </button>
              </div>
              <div
                v-else-if="settingsTab === 'display'"
                class="choices console-switches"
              >
                <button
                  type="button"
                  :aria-pressed="soundEnabled"
                  :aria-label="soundEnabled ? 'Sound: On' : 'Sound: Off'"
                  @click="toggleSound"
                >
                  <PixelIcon
                    name="sound"
                  />Sound<span
                    class="toggle"
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  :aria-pressed="!reducedEffects"
                  :aria-label="reducedEffects ? 'Light effects: Off' : 'Light effects: On'"
                  @click="toggleEffects"
                >
                  <PixelIcon
                    name="lamp"
                  />Effects<span
                    class="toggle"
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  :aria-pressed="advancedLighting"
                  :aria-label="
                    advancedLighting ? 'Advanced lighting: On' : 'Advanced lighting: Off'
                  "
                  title="Dynamic lighting and shadows. Off uses simpler graphics."
                  @click="toggleAdvancedLighting"
                >
                  <PixelIcon
                    name="lamp"
                  />Advanced lighting
                  <span>{{ advancedLighting ? 'On' : 'Off' }}</span>
                  <span
                    class="toggle"
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  :aria-pressed="routeMode"
                  @click="toggleRoute"
                >
                  <PixelIcon
                    name="route"
                  />Route<span
                    class="toggle"
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  :aria-pressed="grid"
                  @click="toggleGrid"
                >
                  <PixelIcon
                    name="grid"
                  />Grid / hitbox<span
                    class="toggle"
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  @click="show('doors')"
                >
                  <PixelIcon
                    name="door"
                  />Doors
                </button>
                <button
                  type="button"
                  @click="show('lights')"
                >
                  <PixelIcon
                    name="lamp"
                  />Lighting
                </button>
              </div>
              <div
                v-else
                class="choices"
              >
                <button
                  v-for="time in demoTimes"
                  :key="time.minute"
                  type="button"
                  @click="demoClock(time.minute)"
                >
                  {{ time.label }}
                </button>
                <button
                  type="button"
                  @click="beginExpedition"
                >
                  New expedition (reset)
                </button>
                <button
                  v-if="starterDeck"
                  type="button"
                  @click="previewHumanoid"
                >
                  Humanoid walking test
                </button>
              </div>
            </template>
            <div
              v-else-if="panel === 'tasks'"
              class="choices tasks"
            >
              <button
                v-for="item in actions"
                :key="item.station.id"
                type="button"
                :aria-pressed="item.active"
                @click="select(item.station)"
              >
                {{ item.station.action }}
              </button>
            </div>
            <div
              v-else-if="panel === 'doors'"
              class="choices doors"
            >
              <button
                v-for="entry in switches"
                :key="entry.door.id"
                type="button"
                :aria-pressed="entry.open"
                @click="toggleDoor(entry.door)"
              >
                <PixelIcon
                  name="door"
                /><i />{{ entry.name
                }}<small
                  class="sr-only"
                >{{ entry.state }}</small>
              </button>
            </div>
            <template
              v-else-if="panel === 'lights'"
            >
              <label>Ambient light
                <input
                  v-model.number="ambient"
                  type="range"
                  min="14"
                  max="75"
                  aria-label="Ambient light"
                >
                <output>{{ ambient }}%</output>
              </label>
              <div
                class="choices lighting"
              >
                <button
                  v-for="item in lightControls"
                  :key="item.id"
                  type="button"
                  :aria-pressed="power[item.id]"
                  @click="toggleLight(item.id)"
                >
                  <PixelIcon
                    name="lamp"
                  /><i />{{ item.label }}
                </button>
              </div>
            </template>
          </HudBar>
          <span
            v-if="note && !docked"
            class="notification"
          >{{ note }}</span>
        </div>
        <ShipShortcuts
          v-if="!docked && !panel && !stationPanel"
          :workspace="workspace"
          :panel="panel"
          @navigate="navigate"
        />
      </div>
    </template>
  </section>
</template>
<style scoped src="./deckView.css"></style>
