<script setup lang="ts">
import {
  computed,
} from 'vue';

import type {
  SpriteSet,
} from '../render/crew.ts';
import {
  lightControls,
} from '../render/fixtures.ts';
import {
  materialNames,
} from '../sim/inventoryGrid.ts';
import {
  cometSearchLabels,
  settingsTabs,
  targetAction,
  workTabs,
} from '../sim/panels.ts';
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
  default as BuildQueuePanel,
} from './BuildQueuePanel.vue';
import {
  default as CruiseControl,
} from './CruiseControl.vue';
import {
  default as EquipmentProgress,
} from './EquipmentProgress.vue';
import {
  default as HudPages,
} from './HudPages.vue';
import {
  default as InventoryGrid,
} from './InventoryGrid.vue';
import {
  default as OrderPriorityControls,
} from './OrderPriorityControls.vue';
import {
  default as PixelIcon,
} from './PixelIcon.vue';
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
  useDeckView,
} from './useDeckView.ts';
import {
  default as WorkBelt,
} from './WorkBelt.vue';
import {
  default as WorkQueuePanel,
} from './WorkQueuePanel.vue';

const props = defineProps<{ sprites: SpriteSet }>();
const {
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
  roomExpansion,
  builtSections,
  builderAssignment,
  roomRecipes,
  starterDeck,
  legacyLayout,
  upgradeOptions,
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
  machinePriority,
  setMachinePriority,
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
  toggleCannon,
  toggleMagnet,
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
  enterOrbit,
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
  select,
  ellieStatus,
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
} = useDeckView(props.sprites);

function useScrap(): void {
  if (furnace.value.condition === 'Unrestored') openRoom('smelter');
  else select(stationFor('furnace'));
}

const docked = computed(() => starterDeck && controls.value);
const hudPageKey = computed(() =>
  [
    panel.value,
    settingsTab.value,
    placementActive.value,
    selection.value?.id,
    restoreRoom.value.roomId,
  ].join(':'));

function changeTransportPolicy(event: Event): void {
  if (!(event.target instanceof HTMLSelectElement)) return;
  const mode = event.target.value;
  if (isTransportMode(mode)) setTransportPolicy(mode);
}
</script>

<template>
  <section
    class="view"
    :class="{ 'edge-hud': docked, 'radar-open': docked && panel === 'radar' }"
    aria-label="Ship interior"
  >
    <canvas
      ref="canvas"
      class="deck"
      :class="{ active: hovered }"
      aria-label="Ship. Click equipment to manage it. Scroll to zoom. Right-drag to pan."
      @mousemove="point"
      @mouseleave="hovered = undefined"
      @click="interact"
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
        </nav>
        <header
          class="crew panel"
        >
          <button
            class="person callum"
            type="button"
            title="Callum · Automatic work schedule"
            @click="select(stationFor('desk'))"
          >
            <img
              :src="sprites.callum"
              alt=""
            >
            <span><strong>Callum</strong><small
              class="activity-status"
              :class="{ blocked }"
            >{{ status }} · {{ timeText }}</small></span>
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
            <span><strong>Ellie</strong><small>{{ ellieStatus }}</small></span>
          </button>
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
            evaReadout?.active ? 'EVA · ' + evaReadout.phase : active?.name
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
            (!docked || panel !== 'radar') &&
              (flight.mode !== 'Idle' ||
                panel === 'cockpit' ||
                droneReadout?.active ||
                droneReadout?.queued)
          "
          class="panel flight-hud"
          aria-label="Flight telemetry"
        >
          <div
            class="line"
          >
            <strong>{{ flight.mode }}</strong><small>{{
              flight.enginesOn ? 'Thrust on' : 'Engines off'
            }}</small>
          </div>
          <ReadoutGauge
            label="Speed"
            :value="flight.speed"
            :maximum="flight.maxSpeed"
            :description="`${flight.speed.toFixed(1)} px/s`"
          />
          <div
            class="line"
          >
            <small>Heading</small><strong>{{ flight.direction }}</strong>
          </div>
          <div
            class="line"
          >
            <small>Acceleration</small><strong>{{ flight.thrust.toFixed(1) }} px/s²</strong>
          </div>
          <small>{{ flight.target }}</small>
          <template
            v-if="droneReadout?.active || droneReadout?.queued"
          >
            <small>{{
              droneReadout.queued
                ? 'Mining drone waiting for a processor slot'
                : 'Mining drone · ' + droneReadout.phase
            }}</small>
            <button
              v-if="
                droneReadout.queued ||
                  droneReadout.phase === 'outbound' ||
                  droneReadout.phase === 'mining'
              "
              type="button"
              @click="recallMiningDrone"
            >
              {{ droneReadout.queued ? 'Cancel drone launch' : 'Recall mining drone' }}
            </button>
          </template>
          <ReadoutGauge
            v-if="flight.probe"
            label="Probe return"
            :value="flight.probe.elapsed"
            :maximum="flight.probe.duration"
            :description="`${flight.probe.remaining} s remaining`"
          />
        </aside>
      </div>
      <RadarHud
        v-if="docked && panel === 'radar'"
        :map="radarMap"
        :flight="flight"
        :level="radar.level"
        :discoveries="radar.discoveries"
        :targets="radarTargets"
        :svale-notice="radar.svaleNotice"
        :svale-log-available="!!radar.svaleLog"
        @close="close"
        @select="selectRadarTarget"
        @cannon="show('cannon')"
        @collector="show('collector')"
        @inspect="inspectRadarTarget"
        @course="setRadarCourse"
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
          <HudPages
            :docked="docked"
            :layout-key="hudPageKey"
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
          </HudPages>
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
          :capacity="`${usedCapacity}/${director.capacity}`"
          @close="close"
          @cargo="openRoom('storage')"
          @construction="select(stationFor('constructionPc'))"
          @action="applyBeltAction"
          @assign="assignTransport"
        />
        <div
          v-else-if="panel && (!docked || panel !== 'radar')"
          class="panel popover"
          :class="{ 'edge-panel': docked }"
        >
          <div
            class="heading"
          >
            <strong>{{ panelTitle }}</strong>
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
          <HudPages
            :docked="docked"
            :layout-key="hudPageKey"
          >
            <section
              v-if="evaReadout?.active && !docked"
              class="eva-status"
              aria-label="EVA mission"
            >
              <strong>EVA · {{ evaReadout.phase }}</strong>
              <small>{{ evaReadout.targetId }} · Drive locked ·
                {{ Math.round(evaReadout.cableLength) }} px tether</small>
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
                  evaReadout.holdingCargo
                    ? 'Cargo secured · deliver to storage'
                    : 'No recovered cargo'
                "
              />
            </section>
            <small
              v-if="panel === 'computer' && !workPcAvailable"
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
                  v-for="tab in workTabs"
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
              <ProductionPanel
                v-else-if="workTab === 'production'"
                mode="computer"
                :ore="ironOre"
                :bars="ironBars"
                :rows="productionRows"
                :summary="productionSummary"
                :furnace="furnace"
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
                  :can-order="canOrder && storageReady"
                  :placement-active="false"
                  placement-description=""
                  :placement-valid="false"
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
                <button
                  v-else
                  type="button"
                  @click="select(stationFor('constructionPc'))"
                >
                  Open Construction PC
                </button>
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
                :rows="buildRows"
                :can-order="canOrder && storageReady"
                :placement-active="placementActive"
                :placement-corridor="placementCorridor"
                :corridors-available="!legacyLayout"
                :advanced-modules-available="starterDeck"
                :room-expansion="roomExpansion"
                :built-sections="builtSections"
                :placement-description="placementDescription"
                :placement-valid="placementValid"
                @add="addBuild"
                @move="moveBuild"
                @cancel="cancelBuild"
                @pause="pauseBuild"
                @place="beginBlueprint"
                @nudge="nudgeBlueprint"
                @rotate="rotateBlueprint"
                @mirror="mirrorBlueprint"
                @lane="swapBlueprintLane"
                @confirm="confirmBlueprint"
                @dismiss="cancelBlueprint"
              />
              <template
                v-if="!legacyLayout"
              >
                <strong>Equipment upgrades</strong>
                <small>Components are reserved, delivered and installed at the equipment. Manage orders
                  at the Work PC.</small>
                <div
                  v-for="option in upgradeOptions"
                  :key="option.id"
                >
                  <small>{{ option.detail }}</small>
                  <button
                    type="button"
                    :disabled="!option.canOrder"
                    @click="requestUpgrade(option.id)"
                  >
                    {{ option.label }}
                  </button>
                </div>
                <small>Metal plates: {{ components.metalPlate.available }} · Mechanical parts:
                  {{ components.mechanicalPart.available }}</small>
              </template>
            </template>
            <ProductionPanel
              v-else-if="panel === 'production' || panel === 'inventory'"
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
              :machine-priority="machinePriority"
              :storage-ready="storageReady"
              :temporary-storage="!coffinFound"
              :can-order="canOrder"
              @priority="setMachinePriority"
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
            <template
              v-else-if="panel === 'robot' && !botAvailable"
            >
              <small>{{ pipRestoration.requirements }} · {{ pipRestoration.seconds }} s active
                work</small>
              <small
                v-if="pipRestoration.prerequisites.length"
              >Restore first: {{ pipRestoration.prerequisites.join(', ') }}</small>
              <ReadoutGauge
                label="Pip commissioning"
                :value="pipRestoration.progress"
                :maximum="1"
                :description="`${Math.floor(pipRestoration.progress * 100)}%`"
              />
              <button
                type="button"
                :disabled="!pipRestoration.canOrder || !canOrder"
                @click="commissionPip"
              >
                {{ pipRestoration.queued ? 'Commissioning queued' : 'Commission Pip' }}
              </button>
            </template>
            <template
              v-else-if="panel === 'robot'"
            >
              <strong>{{ botStatus }}</strong>
              <small
                v-if="robotCapacity"
              >Processor slots {{ robotCapacity.active }}/{{ robotCapacity.maximum }}</small>
              <small>{{ transportSummary }}</small>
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
              <small
                v-if="flight.propulsion"
              >{{ flight.propulsion.electricDrives }} electric drive(s) · Mass
                {{ flight.propulsion.mass }}</small>
              <small>{{ flight.mode }} · {{ flight.enginesOn ? 'Thrust active' : 'Engines off' }}</small>
              <div
                class="choices"
              >
                <button
                  type="button"
                  @click="toggleManualFlight"
                >
                  {{ manualFlight ? 'Stop manual flight' : 'Start manual flight' }}
                </button>
                <button
                  type="button"
                  @click="brakeFlight"
                >
                  {{ flight.mode === 'Orbit mode' ? 'Exit orbit' : 'Brake / stop (Space)' }}
                </button>
                <button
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
                :disabled="manualFlight || !!evaReadout?.active || !!probeReadout?.active"
                @engage="setCruise"
              />
              <div
                class="gauges"
              >
                <ReadoutGauge
                  label="Speed"
                  :value="flight.speed"
                  :maximum="flight.maxSpeed"
                  :description="`${flight.speed.toFixed(1)} px/s`"
                />
                <ReadoutGauge
                  label="Acceleration"
                  :value="flight.thrust"
                  :maximum="flight.maxThrust"
                  :description="`${flight.thrust.toFixed(1)} px/s²`"
                />
              </div>
              <div
                class="readout"
              >
                <small>Heading</small><strong>{{ flight.direction }}</strong>
                <small
                  v-if="starterDeck"
                >Bow</small><strong
                  v-if="starterDeck"
                >{{ flight.heading }}°</strong>
                <small>Velocity X/Y</small><strong>{{ flight.velocity.x.toFixed(1) }} / {{ flight.velocity.y.toFixed(1) }}</strong>
                <small>Destination</small><strong>{{ flight.target }}</strong>
                <small>Hull distance</small><strong>{{
                  flight.distance === null ? '—' : `${Math.round(flight.distance)} px`
                }}</strong>
                <small>Position</small><strong>{{ Math.round(flight.position.x) }}, {{ Math.round(flight.position.y) }}</strong>
              </div>
              <small>{{
                starterDeck
                  ? 'WASD thrust · Q/E turn · Space brakes · Escape releases control.'
                  : 'WASD thrust · Release to coast · Space brakes · Escape releases control.'
              }}</small>
            </template>
            <template
              v-else-if="panel === 'radar'"
            >
              <small>Radar L{{ radar.level }} · {{ radar.range }} px ·
                {{ radar.discoveries }} discoveries</small>
              <button
                v-if="legacyLayout"
                type="button"
                :disabled="radar.level >= 3"
                @click="upgradeRadar"
              >
                Upgrade radar
              </button>
              <button
                v-else
                type="button"
                @click="select(stationFor('constructionPc'))"
              >
                Open Construction PC
              </button>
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
            <template
              v-else-if="panel === 'target' && targetView"
            >
              <small>{{ targetView.kind }} ·
                {{
                  targetView.orbit?.active
                    ? 'Orbit mode'
                    : targetView.remaining === 0
                      ? targetView.cometSearch
                        ? 'Searched'
                        : 'Exhausted'
                      : !targetView.inRange
                        ? 'Approach target'
                        : !targetView.stopped
                          ? 'Brake before operation'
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
                  @click="targetView.orbit.active ? brakeFlight() : enterOrbit(targetView.id)"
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
                  ? 'Physical EVA · stop in range, finish carried work and order salvage.'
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
              v-else-if="panel === 'room'"
            >
              <small>{{
                restoreRoom.locked ? 'Offline · restoration required' : 'Operational'
              }}</small>
              <EquipmentProgress
                v-if="selectedEquipment && !restoreRoom.locked"
                :option="selectedEquipment"
                @upgrade="requestUpgrade"
              />
              <template
                v-if="restoreRoom.locked && restoreRoom.supported"
              >
                <ReadoutGauge
                  label="Restoration"
                  :value="restoreRoom.progress"
                  :maximum="1"
                  :description="`${Math.floor(restoreRoom.progress * 100)}%`"
                />
                <small>{{ restoreRoom.requirements }} · {{ restoreRoom.seconds }} s active work</small>
                <small
                  v-if="restoreRoom.prerequisites.length"
                >Restore first: {{ restoreRoom.prerequisites.join(', ') }}</small>
                <small>{{ restoreRoom.service }}</small>
                <small
                  v-if="restoreRoom.queueRequirement"
                >{{
                  restoreRoom.queueRequirement
                }}</small>
                <button
                  type="button"
                  :disabled="!restoreRoom.canOrder || !canOrder"
                  @click="orderRestoration"
                >
                  {{ restoreRoom.queued ? 'Restoration queued' : 'Restore Room' }}
                </button>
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
                <small>Iron bars available: {{ ironBars.available }}</small>
                <small>{{ craftPowerSummary }}</small>
                <div
                  v-for="recipe in roomRecipes"
                  :key="recipe.id"
                >
                  <small>{{ recipe.detail }}</small>
                  <button
                    type="button"
                    :disabled="!recipe.canOrder"
                    @click="requestCraft(recipe.id)"
                  >
                    {{ recipe.label }}
                  </button>
                </div>
                <small>Metal plates: {{ components.metalPlate.total }} · Mechanical parts:
                  {{ components.mechanicalPart.total }}</small>
                <small>Components are delivered to storage. Manage orders at the Work PC.</small>
              </template>
              <template
                v-else-if="restoreRoom.roomId === 'storage'"
              >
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
                      ? 'Use scrap to restore Smelter'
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
              <ReadoutGauge
                v-if="solar.battery"
                label="Battery charge"
                :value="solar.battery.percent"
                :maximum="100"
                :description="solar.battery.status"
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
                  :disabled="!evaReadout.canStart"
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
              <small>Level {{ miningReadout.cannon.level }} / {{ miningReadout.cannonMaxLevel }} ·
                {{ miningReadout.cannonOperational ? 'Operational' : 'Offline' }}</small>
              <small
                v-if="
                  miningReadout.repairRequirement &&
                    miningReadout.bowCannons.some((mount) => mount.damaged)
                "
              >
                {{ miningReadout.repairRequirement }}
              </small>
              <button
                v-if="
                  miningReadout.repairNeedsPark &&
                    miningReadout.bowCannons.some((mount) => mount.damaged)
                "
                type="button"
                @click="manualFlight ? toggleManualFlight() : brakeFlight()"
              >
                {{ manualFlight ? 'Stop manual flight' : 'Brake / stop' }}
              </button>
              <div
                v-for="mount in miningReadout.bowCannons"
                :key="mount.id"
              >
                <small>{{ mount.id === 'cannon-port' ? 'Port' : 'Starboard' }} cannon ·
                  {{ mount.damaged ? 'Damaged' : 'Ready' }}</small>
                <button
                  v-if="mount.damaged"
                  type="button"
                  :disabled="!!miningReadout.repairRequirement"
                  @click="requestEvaCannonRepair(mount.id)"
                >
                  {{
                    mount.id === 'cannon-port'
                      ? 'Repair port cannon by EVA'
                      : 'Repair starboard cannon by EVA'
                  }}
                </button>
              </div>
              <div
                class="readout"
              >
                <small>Interval</small><strong>{{ miningReadout.cannon.cooldownSeconds.toFixed(1) }} s</strong>
                <small>Range</small><strong>{{ miningReadout.cannon.range }} px</strong>
                <small>Spread</small><strong>±{{ miningReadout.cannon.spreadDegrees.toFixed(1) }}°</strong>
                <small>Salvo</small><strong>{{ miningReadout.cannon.salvo }}</strong>
                <small>Power</small><strong>{{ miningReadout.power.cannon }} / {{ miningReadout.cannon.watts }} W</strong>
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
                :aria-pressed="miningReadout.automatic"
                @click="toggleCannon"
              >
                {{ miningReadout.automatic ? 'Automatic: On' : 'Automatic: Off' }}
              </button>
              <template
                v-if="miningReadout.next"
              >
                <small>Next level: {{ miningReadout.next.upgradeBars }} ×
                  {{ materialNames[miningReadout.next.upgradeMaterial] }} ·
                  {{ miningReadout.next.upgradeSeconds }} s active work</small>
                <button
                  type="button"
                  @click="select(stationFor('constructionPc'))"
                >
                  Open Construction PC
                </button>
              </template>
              <template
                v-if="miningReadout.upgrade"
              >
                <small>Upgrade: {{ miningReadout.upgrade.stage }} ·
                  {{ Math.floor(miningReadout.upgrade.progressSeconds) }} s worked</small>
                <button
                  type="button"
                  :disabled="miningReadout.upgrade.stage !== 'reserved'"
                  @click="cancelMiningUpgrade('cannon')"
                >
                  Cancel upgrade
                </button>
              </template>
              <small
                v-if="starterDeck"
              >Armed cannons track asteroids and ice comets. The magnet can catch frozen seeds
                released when a comet cracks.</small>
              <small
                v-else
              >Set course to an asteroid. The cannon fires automatically when stopped, in range
                and powered.</small>
            </template>
            <template
              v-else-if="panel === 'collector' && miningReadout"
            >
              <small>Level {{ miningReadout.collector.level }} / {{ miningReadout.collectorMaxLevel }} ·
                {{ miningReadout.ready ? 'Operational' : 'Offline' }}</small>
              <div
                class="readout"
              >
                <small>Range</small><strong>{{ miningReadout.collector.range }} px</strong>
                <small>Field</small><strong>{{ miningReadout.collectorActive ? 'Active' : 'Inactive' }}</strong>
                <small>Caught total</small><strong>{{ miningReadout.captured }} items</strong>
                <small>Buffer</small><strong>{{ miningReadout.buffered }} / {{ miningReadout.collector.capacity }}</strong>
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
                v-if="miningReadout.collectorNext"
              >
                <small>Next level: {{ miningReadout.collectorNext.bars }} ×
                  {{ materialNames[miningReadout.collectorNext.material] }} ·
                  {{ miningReadout.collectorNext.seconds }} s active work</small>
                <button
                  type="button"
                  @click="select(stationFor('constructionPc'))"
                >
                  Open Construction PC
                </button>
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
              <button
                v-else
                type="button"
                @click="select(stationFor('constructionPc'))"
              >
                Open Construction PC
              </button>
              <small>Prototype upgrade. Physical collector and magnet are planned.</small>
            </template>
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
                class="choices"
              >
                <button
                  type="button"
                  @click="toggleSound"
                >
                  {{ soundEnabled ? 'Sound: On' : 'Sound: Off' }}
                </button>
                <button
                  type="button"
                  @click="toggleEffects"
                >
                  {{ reducedEffects ? 'Light effects: Off' : 'Light effects: On' }}
                </button>
                <button
                  type="button"
                  :aria-pressed="routeMode"
                  @click="toggleRoute"
                >
                  Route
                </button>
                <button
                  type="button"
                  :aria-pressed="grid"
                  @click="toggleGrid"
                >
                  Grid / hitbox
                </button>
                <button
                  type="button"
                  @click="show('doors')"
                >
                  Doors
                </button>
                <button
                  type="button"
                  @click="show('lights')"
                >
                  Lighting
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
                <i />{{ entry.name }}<small>{{ entry.state }}</small>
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
                  <i />{{ item.label }}<kbd>{{ item.key }}</kbd>
                </button>
              </div>
            </template>
          </HudPages>
          <span
            v-if="note && !docked"
            class="notification"
          >{{ note }}</span>
        </div>
        <nav
          v-if="docked || (!panel && !stationPanel)"
          class="panel ship-toolbar"
          aria-label="Ship controls"
        >
          <button
            type="button"
            @click="select(stationFor('desk'))"
          >
            Work PC
          </button>
          <button
            type="button"
            @click="select(stationFor('constructionPc'))"
          >
            Construction PC
          </button>
          <button
            type="button"
            @click="show('robot')"
          >
            Pip
          </button>
          <button
            type="button"
            @click="select(stationFor('coffin'))"
          >
            Inventory
          </button>
          <button
            type="button"
            @click="select(stationFor('pilotSeat'))"
          >
            Navigation
          </button>
          <button
            type="button"
            @click="show('radar')"
          >
            Radar
          </button>
          <button
            type="button"
            @click="show('settings')"
          >
            Settings
          </button>
          <button
            type="button"
            class="hide"
            aria-label="Hide controls"
            @click="toggleControls"
          >
            <PixelIcon
              name="eye"
            /><kbd>H</kbd>
          </button>
        </nav>
      </div>
    </template>
  </section>
</template>
<style scoped src="./deckView.css"></style>
