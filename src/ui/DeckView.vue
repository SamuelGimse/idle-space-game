<script setup lang="ts">
import type {
  SpriteSet,
} from '../render/crew.ts';
import {
  lightControls,
} from '../render/fixtures.ts';
import {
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
  default as BuildQueuePanel,
} from './BuildQueuePanel.vue';
import {
  default as InventoryGrid,
} from './InventoryGrid.vue';
import {
  default as PixelIcon,
} from './PixelIcon.vue';
import {
  default as ProductionPanel,
} from './ProductionPanel.vue';
import {
  default as ReadoutGauge,
} from './ReadoutGauge.vue';
import {
  useDeckView,
} from './useDeckView.ts';
import {
  default as WorkQueuePanel,
} from './WorkQueuePanel.vue';

const props = defineProps<{ sprites: SpriteSet }>();
const {
  stationFor,
  constructionAvailable,
  botAvailable,
  cargoRestored,
  scrap,
  restorationRows,
  food,
  pipRestoration,
  toggleCultivator,
  commissionPip,
  restoreRoom,
  selectedPort,
  orderRestoration,
  cancelRestoration,
  recoverScrap,
  soundEnabled,
  toggleSound,
  reducedEffects,
  toggleEffects,
  buildRows,
  placementActive,
  placementDescription,
  placementValid,
  beginBlueprint,
  nudgeBlueprint,
  rotateBlueprint,
  mirrorBlueprint,
  cancelBlueprint,
  confirmBlueprint,
  solarEnabled,
  powerSummary,
  toggleSolar,
  manualFlight,
  machinePriority,
  setMachinePriority,
  storageReady,
  flight,
  furnace,
  solar,
  radar,
  radarTargets,
  collectorLevel,
  collectorAvailable,
  openRoom,
  targetView,
  openTarget,
  workTab,
  settingsTab,
  panelTitle,
  activeProgress,
  brakeFlight,
  upgradeRadar,
  upgradeCollector,
  collectTarget,
  setCourse,
  beginExpedition,
  toggleManualFlight,
  addBuild,
  moveBuild,
  cancelBuild,
  botStatus,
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
  productionRows,
  productionSummary,
  ironOre,
  ironBars,
  canOrder,
  orderIron,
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

function changeTransportPolicy(event: Event): void {
  if (!(event.target instanceof HTMLSelectElement)) return;
  const mode = event.target.value;
  if (isTransportMode(mode)) setTransportPolicy(mode);
}
</script>

<template>
  <section
    class="view"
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
          v-if="active"
          class="current panel"
        >
          <span
            class="pulse"
            :class="{ blocked }"
          />
          <output
            aria-live="polite"
          >{{ active.name }}</output>
          <button
            v-if="blocked"
            type="button"
            class="unblock"
            @click="show('doors')"
          >
            Doors
          </button>
          <button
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
          v-if="flight.mode !== 'Idle' || panel === 'cockpit'"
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
        </aside>
      </div>
      <div
        class="dock"
      >
        <div
          v-if="hasHint"
          class="hint"
          :class="{ notice: note }"
        >
          {{ hint }}
        </div>
        <div
          v-if="stationPanel"
          class="panel selection"
          :class="{ 'bed-panel': isBed }"
        >
          <span
            class="detail"
          ><small>{{ selectedRoom }}</small>{{ selection?.name }}</span>
          <span
            class="distance"
            :class="{ blocked: !route }"
          >{{ destinationStatus }}</span>
          <span
            v-if="isGarden"
            class="garden-info"
          >{{ gardenStatus }} ·
            {{
              food.active ? 'Tomatoes delivered: ' + food.tomatoes : 'Herbs: ' + director.herbCount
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
        <div
          v-else-if="panel"
          class="panel popover"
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
          <template
            v-if="panel === 'computer'"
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
                <button
                  type="button"
                  :disabled="!order.canCancel"
                  @click="cancelRestoration(order.id)"
                >
                  Cancel restoration
                </button>
              </div>
              <WorkQueuePanel
                :rows="taskQueue"
                :summary="queueSummary"
                :active-id="activeOrderId"
                :active-progress="activeProgress"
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
              <small>Each upgrade adds two manual queue slots. Prototype upgrade; material costs are not
                implemented yet.</small>
              <button
                type="button"
                :disabled="!canUpgrade"
                @click="upgradePc"
              >
                {{ upgradeLabel }}
              </button>
            </template>
          </template>
          <template
            v-else-if="panel === 'construction' && !constructionAvailable"
          >
            <small>Construction PC is offline. Restore existing rooms from their own menus.</small>
          </template>
          <BuildQueuePanel
            v-else-if="panel === 'construction'"
            :rows="buildRows"
            :can-order="canOrder && storageReady"
            :placement-active="placementActive"
            :placement-description="placementDescription"
            :placement-valid="placementValid"
            @add="addBuild"
            @move="moveBuild"
            @cancel="cancelBuild"
            @place="beginBlueprint"
            @nudge="nudgeBlueprint"
            @rotate="rotateBlueprint"
            @mirror="mirrorBlueprint"
            @confirm="confirmBlueprint"
            @dismiss="cancelBlueprint"
          />
          <ProductionPanel
            v-else-if="panel === 'production' || panel === 'inventory'"
            :mode="panel"
            :ore="ironOre"
            :bars="ironBars"
            :scrap="scrap"
            :cargo-restored="cargoRestored"
            :rows="productionRows"
            :summary="productionSummary"
            :furnace="furnace"
            :machine-priority="machinePriority"
            :storage-ready="storageReady"
            :can-order="canOrder"
            @priority="setMachinePriority"
            @order="orderIron"
            @cancel="cancelProduction"
            @inspect="perform"
            @assign="assignTransport"
          />
          <template
            v-else-if="panel === 'robot' && !botAvailable"
          >
            <small>{{ pipRestoration.requirements }} · {{ pipRestoration.seconds }} s active work</small>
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
                >
                  {{ transportModeLabels[worker] }}
                </option>
              </select>
            </label>
            <small>Auto prefers Pip. Cargo stays with its carrier.</small>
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
              @assign="assignTransport"
            />
          </template>
          <template
            v-else-if="panel === 'cockpit'"
          >
            <small>{{ flight.mode }} · {{ flight.enginesOn ? 'Thrust active' : 'Engines off' }}</small>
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
              <small>Velocity X/Y</small><strong>{{ flight.velocity.x.toFixed(1) }} / {{ flight.velocity.y.toFixed(1) }}</strong>
              <small>Destination</small><strong>{{ flight.target }}</strong>
              <small>Hull distance</small><strong>{{
                flight.distance === null ? '—' : `${Math.round(flight.distance)} px`
              }}</strong>
              <small>Position</small><strong>{{ Math.round(flight.position.x) }}, {{ Math.round(flight.position.y) }}</strong>
            </div>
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
                Brake / stop (Space)
              </button>
              <button
                type="button"
                @click="show('radar')"
              >
                Open radar
              </button>
            </div>
            <small>WASD thrust · Release to coast · Space brakes · Escape releases control.</small>
          </template>
          <template
            v-else-if="panel === 'radar'"
          >
            <small>Radar L{{ radar.level }} · {{ radar.range }} px ·
              {{ radar.discoveries }} discoveries</small>
            <button
              type="button"
              :disabled="radar.level >= 3"
              @click="upgradeRadar"
            >
              Upgrade radar
            </button>
            <small>Prototype upgrade · no material cost yet.</small>
            <div
              class="queue-list"
            >
              <div
                v-for="target in radarTargets"
                :key="target.id"
                class="queue-row"
              >
                <span>{{ target.name
                }}<small>{{ target.kind }} · {{ target.distance }} px from hull ·
                  {{ target.remaining }} resources</small></span>
                <div
                  class="row-controls"
                >
                  <button
                    type="button"
                    :aria-label="`Inspect ${target.name}`"
                    @click="openTarget(target.id)"
                  >
                    Inspect
                  </button>
                  <button
                    type="button"
                    :aria-label="`Course to ${target.name}`"
                    @click="setCourse(target.id)"
                  >
                    Course
                  </button>
                </div>
              </div>
            </div>
            <button
              type="button"
              @click="show('collector')"
            >
              Open collector
            </button>
          </template>
          <template
            v-else-if="panel === 'target' && targetView"
          >
            <small>{{ targetView.kind }} ·
              {{
                targetView.remaining === 0
                  ? 'Exhausted'
                  : !targetView.inRange
                    ? 'Approach target'
                    : !targetView.stopped
                      ? 'Brake before operation'
                      : 'In range'
              }}</small>
            <div
              class="readout"
            >
              <small>Distance from hull</small><strong>{{ targetView.distance }} px</strong>
              <small>Resources remaining</small><strong>{{ targetView.remaining }}</strong>
            </div>
            <div
              class="choices"
            >
              <button
                type="button"
                :disabled="targetView.remaining === 0"
                @click="setCourse(targetView.id)"
              >
                Set course
              </button>
              <button
                type="button"
                :disabled="
                  targetView.kind === 'wreck' ? !targetView.canSalvage : !targetView.canMine
                "
                @click="collectTarget(targetView.id, targetView.kind)"
              >
                {{ targetAction(targetView.kind) }}
              </button>
            </div>
            <small
              v-if="targetView.miningRequirement"
            >{{ targetView.miningRequirement }}</small>
            <small>Prototype resource operation. Physical mining, EVA and probes are planned
              replacements.</small>
          </template>
          <template
            v-else-if="panel === 'room'"
          >
            <small>{{
              restoreRoom.locked ? 'Offline · restoration required' : 'Operational'
            }}</small>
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
              v-else-if="restoreRoom.roomId === 'storage'"
            >
              <button
                v-if="restoreRoom.canRecoverScrap"
                type="button"
                @click="recoverScrap"
              >
                Recover scrap from cargo
              </button>
              <InventoryGrid
                :ore="ironOre"
                :bars="ironBars"
                :scrap="scrap"
                :temporary="!storageReady"
              />
            </template>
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
            <button
              type="button"
              @click="toggleSolar"
            >
              {{ solarEnabled ? 'Solar: On' : 'Solar: Off' }}
            </button>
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
              type="button"
              :disabled="collectorLevel >= 3 || !collectorAvailable"
              @click="upgradeCollector"
            >
              Upgrade collector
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
          <span
            v-if="note"
            class="notification"
          >{{ note }}</span>
        </div>
        <nav
          v-else
          class="panel"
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
