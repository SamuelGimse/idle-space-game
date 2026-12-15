<script setup lang="ts">
import {
  computed,
} from 'vue';

import {
  default as ingotIcon,
} from '../assets/items/stockIronIngot.png';
import {
  default as oreIcon,
} from '../assets/items/stockIronOre.png';
import {
  default as furnaceSprite,
} from '../assets/v2/furnaceL1.png';
import {
  default as furnaceEmission,
} from '../assets/v2/furnaceL1Emit.png';
import {
  default as starterFurnaceSprite,
} from '../assets/v2/starterFurnace.png';
import {
  default as starterFurnaceEmission,
} from '../assets/v2/starterFurnaceEmit.png';
import {
  type AutomaticSmeltingMaterial,
  type FurnaceRecipeId,
  isAutomaticSmeltingRecipe,
  isRecipeId,
} from '../content/recipes.ts';
import type {
  MachineAutomaticRecipe,
} from '../sim/industry.ts';
import {
  machinePriorities,
  type MachinePriority,
} from '../sim/production.ts';
import type {
  CrewSession,
  UpgradeKind,
} from '../sim/session.ts';
import {
  default as EquipmentProgress,
} from './EquipmentProgress.vue';
import {
  default as MaterialIcon,
} from './MaterialIcon.vue';
import {
  default as PixelIcon,
} from './PixelIcon.vue';
import {
  default as ResourceAction,
} from './ResourceAction.vue';
import {
  default as StockTarget,
} from './StockTarget.vue';

const props = defineProps<{
  furnace: CrewSession['furnaceReadout'];
  compact?: boolean;
  reducedEffects?: boolean;
  machinePriority: MachinePriority;
  canInspect: boolean;
  equipment?: CrewSession['equipmentOptions'][number] | undefined;
}>();
const feed = defineModel<FurnaceRecipeId>('feed', { required: true });
const emit = defineEmits<{
  order: [id: FurnaceRecipeId];
  priority: [value: MachinePriority];
  automaticMaterial: [value: AutomaticSmeltingMaterial];
  machineAuto: [value: MachineAutomaticRecipe | null];
  stockTarget: [value: number | null];
  inspect: [];
  work: [];
  upgrade: [id: UpgradeKind];
}>();
const recipe = computed(
  () => props.furnace.recipes.find((entry) => entry.id === feed.value) ?? props.furnace.recipes[0],
);
const automatic = computed(
  () => !!props.furnace.idleAutomatic?.recipeId || props.machinePriority !== 'off',
);
const autoProduct = computed(() =>
  props.furnace.idleAutomatic?.choices.find(
    (entry) => entry.id === props.furnace.idleAutomatic?.recipeId,
  ));
const automaticChoices = computed(() =>
  props.furnace.recipes.filter((entry) => isAutomaticSmeltingRecipe(entry.id)));
const hot = computed(() => props.furnace.state === 'Smelting' && props.furnace.supplied > 0);
const damaged = computed(() => props.furnace.condition === 'Damaged');
const offline = computed(() => props.furnace.condition === 'Unrestored');
const phase = computed(() => (offline.value ? 'Offline' : props.furnace.state));
const progress = computed(() => (damaged.value ? props.furnace.repair : props.furnace.progress));
const trayRecipe = computed(() =>
  automatic.value
    ? automaticChoices.value.find((entry) => entry.id === props.furnace.automaticMaterial)
    : recipe.value);
const chargeName = computed(
  () =>
    props.furnace.charge?.input ??
    autoProduct.value?.input.material ??
    trayRecipe.value?.inputMaterial ??
    'ironOre',
);
const outputName = computed(
  () =>
    props.furnace.charge?.output ??
    autoProduct.value?.output?.material ??
    trayRecipe.value?.outputMaterial ??
    'ironBar',
);
const cells = 12;

function selectMaterial(event: Event): void {
  if (!(event.target instanceof HTMLSelectElement)) return;
  const value = event.target.value;
  const selected = props.furnace.recipes.find((entry) => entry.id === value);
  if (selected && selected.required <= props.furnace.level) feed.value = selected.id;
}

function chooseAutomaticMaterial(event: Event): void {
  if (!(event.target instanceof HTMLSelectElement)) return;
  const value = event.target.value;
  if (value === 'auto' || isAutomaticSmeltingRecipe(value)) emit('automaticMaterial', value);
}

function changePriority(event: Event): void {
  if (!(event.target instanceof HTMLSelectElement)) return;
  const value = event.target.value;
  const priority = machinePriorities.find((entry) => entry === value);
  if (priority) emit('priority', priority);
}

function startBatch(): void {
  if (recipe.value?.canOrder) emit('order', recipe.value.id);
}
function toggleAutomatic(): void {
  if (props.furnace.idleAutomatic) {
    if (automatic.value) emit('machineAuto', null);
    else emit('machineAuto', 'available');
  } else emit('priority', automatic.value ? 'off' : 'normal');
}
function chooseMachineAuto(event: Event): void {
  if (
    event.target instanceof HTMLSelectElement &&
    (event.target.value === 'available' || isRecipeId(event.target.value))
  )
    emit('machineAuto', event.target.value);
}
</script>

<template>
  <section
    class="furnace-console"
    :class="{ compact, hot, damaged, offline }"
    aria-label="Furnace chamber"
  >
    <header>
      <i
        aria-hidden="true"
      />
      <strong>{{ phase }}</strong>
      <span
        class="machine-reading"
      >
        <small
          v-if="furnace.demand"
        >{{ furnace.supplied }}/{{ furnace.demand }} W</small>
        <small
          :aria-label="'Smelter level ' + furnace.level"
        >L{{ furnace.level }}</small>
      </span>
      <div
        class="automatic-feed"
      >
        <button
          type="button"
          aria-label="Automatic smelting"
          :aria-pressed="automatic"
          :disabled="offline"
          @click="toggleAutomatic"
        >
          Auto
        </button>
        <select
          v-if="automatic && furnace.idleAutomatic"
          :value="furnace.idleAutomatic.recipeId ?? furnace.idleAutomatic.choices[0]?.id"
          aria-label="Automatic furnace product"
          title="Serviced when the Work queue is empty"
          @change="chooseMachineAuto"
        >
          <option
            value="available"
          >
            Available
          </option>
          <option
            v-for="entry in furnace.idleAutomatic.choices"
            :key="entry.id"
            :value="entry.id"
          >
            {{ entry.label }}
          </option>
        </select>
        <select
          v-else-if="automatic"
          :value="furnace.automaticMaterial"
          aria-label="Automatic smelting material"
          @change="chooseAutomaticMaterial"
        >
          <option
            value="auto"
          >
            Auto material
          </option>
          <option
            v-for="entry in automaticChoices"
            :key="entry.id"
            :value="entry.id"
            :disabled="entry.required > furnace.level"
          >
            {{ entry.input }}{{ entry.required > furnace.level ? ' · L' + entry.required : '' }}
          </option>
        </select>
      </div>
    </header>
    <div
      class="furnace-bay"
    >
      <div
        class="feed"
        :class="[chargeName, { loaded: furnace.ore > 0 }]"
        :aria-label="`Furnace input ${furnace.ore} ${chargeName === 'scrap' ? 'scrap' : 'ore'}`"
        role="img"
      >
        <MaterialIcon
          :material="chargeName"
        />
        <strong>{{ furnace.ore }}</strong>
      </div>
      <span
        class="flow-arrow"
        aria-hidden="true"
      >›</span>
      <div
        class="machine"
      >
        <img
          :src="compact ? starterFurnaceSprite : furnaceSprite"
          alt=""
        >
        <img
          v-if="hot"
          class="emission"
          :class="{ animated: !reducedEffects }"
          :src="compact ? starterFurnaceEmission : furnaceEmission"
          alt=""
        >
      </div>
      <span
        class="flow-arrow"
        aria-hidden="true"
      >›</span>
      <div
        class="feed"
        :class="[outputName, { loaded: furnace.bars > 0 }]"
        :aria-label="`Furnace output ${furnace.bars} bars`"
        role="img"
      >
        <MaterialIcon
          :material="outputName"
        />
        <strong>{{ furnace.bars }}</strong>
      </div>
    </div>
    <div
      class="chamber-meter"
    >
      <progress
        :value="progress"
        :max="1"
        :aria-label="damaged ? 'Repair' : 'Process'"
      />
      <i
        v-for="cell in cells"
        :key="cell"
        :class="{ lit: cell <= Math.ceil(progress * cells) }"
        aria-hidden="true"
      />
    </div>
    <form
      v-if="recipe"
      class="furnace-load"
      aria-label="Load furnace"
      @submit.prevent="startBatch"
    >
      <div
        class="material-control"
      >
        <select
          :value="recipe.id"
          aria-label="Furnace material"
          @change="selectMaterial"
        >
          <option
            v-for="entry in furnace.recipes"
            :key="entry.id"
            :value="entry.id"
            :disabled="entry.required > furnace.level"
          >
            {{ entry.input }}{{ entry.required > furnace.level ? ' · L' + entry.required : '' }}
          </option>
        </select>
        <small>{{ automatic ? 'Manual batch · ' : furnace.charge ? 'Next batch · ' : ''
        }}{{ recipe.available }} available</small>
      </div>
      <div
        class="batch-flow"
        role="img"
        :aria-label="
          recipe.inputQuantity + ' ' + recipe.input + ' to ' + recipe.batch + ' ' + recipe.output
        "
      >
        <span
          aria-hidden="true"
        >{{ recipe.inputQuantity
        }}<img
          :src="oreIcon"
          :class="recipe.inputMaterial"
          alt=""
        ></span>
        <b
          aria-hidden="true"
        >›</b>
        <span
          aria-hidden="true"
        ><img
          :src="ingotIcon"
          :class="recipe.outputMaterial"
          alt=""
        >{{ recipe.batch }}</span>
      </div>
      <ResourceAction
        type="submit"
        class="smelt-action"
        :label="recipe.label"
        :cost="recipe.cost"
        :disabled="!recipe.canOrder"
      />
    </form>
    <small
      v-if="furnace.orderRequirement"
      class="charge-requirement"
    >{{ furnace.orderRequirement }}</small>
    <StockTarget
      v-if="automatic && furnace.idleAutomatic"
      :target="furnace.idleAutomatic.target"
      @change="emit('stockTarget', $event)"
    />
    <small
      v-if="automatic && furnace.idleAutomatic"
    >{{ furnace.idleAutomatic.status }}</small>
    <EquipmentProgress
      v-if="equipment"
      :option="equipment"
      @upgrade="emit('upgrade', $event)"
    />
    <details
      class="furnace-options"
    >
      <summary
        aria-label="Furnace controls"
      >
        <PixelIcon
          name="settings"
        />
        Controls
      </summary>
      <div
        class="option-tools"
      >
        <label
          v-if="!furnace.idleAutomatic"
        >
          Auto priority
          <select
            :value="machinePriority"
            aria-label="Automatic machine priority"
            @change="changePriority"
          >
            <option
              v-for="priority in machinePriorities"
              :key="priority"
              :value="priority"
            >
              {{ priority }}
            </option>
          </select>
        </label>
        <small
          v-else
        >Auto is serviced when Work is empty.</small>
        <button
          type="button"
          :disabled="!canInspect"
          :aria-label="compact ? 'Send Callum to Smelter' : 'Inspect furnace'"
          @click="emit('inspect')"
        >
          {{ compact ? 'Send Callum' : 'Inspect' }}
        </button>
        <button
          v-if="compact"
          type="button"
          aria-label="Open Work PC"
          @click="emit('work')"
        >
          Work PC
        </button>
      </div>
    </details>
  </section>
</template>

<style scoped>
.furnace-console {
  display: grid;
  gap: 4px;
  min-width: 0;
  padding: 5px;
  border: 1px solid #775843;
  background: #211d20;
  box-shadow: inset 0 0 0 2px #110e14;
  break-inside: avoid;
}
header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  color: #ffcd98;
  font-size: 12px;
  line-height: 1;
}
header i {
  width: 6px;
  height: 6px;
  background: #775e4c;
  box-shadow: inset 0 1px #d0a883;
}
.hot header i {
  background: #ffab66;
  box-shadow: 0 0 8px #e8754788;
}
.damaged header i {
  background: #ed7d66;
}
.machine-reading {
  display: flex;
  gap: 7px;
  margin-inline-start: auto;
  color: #c5a88c;
  white-space: nowrap;
}
.furnace-bay {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(47px, 1.65fr) auto minmax(0, 1fr);
  gap: 5px;
  padding: 3px 5px;
  align-items: center;
  background:
    linear-gradient(0deg, #332522 2px, transparent 2px 100%),
    repeating-linear-gradient(90deg, #151916 0 2px, #1d1d1b 2px 14px);
  border: 1px solid #433f39;
}
.flow-arrow {
  color: #a88562;
  font-size: 17px;
}
.hot .flow-arrow {
  color: #ebac77;
}
.feed {
  display: flex;
  place-content: center;
  align-items: center;
  gap: 3px;
  padding: 2px;
  color: #b5c8bc;
  border: 1px solid #41443c;
  background: #101317;
  box-shadow: inset 0 2px #080a0d;
}
.feed img {
  inline-size: clamp(14px, 2.7vw, 27px);
  max-inline-size: 58%;
  image-rendering: pixelated;
  opacity: 0.32;
}
.feed.loaded {
  border-color: #768069;
  color: #def6ca;
}
.feed.loaded img {
  opacity: 1;
}
.feed:is(.copperOre, .copperBar) img,
.batch-flow :is(.copperOre, .copperBar) {
  filter: sepia(1) saturate(1.65);
}
.feed:is(.titaniumOre, .titaniumBar) img,
.batch-flow :is(.titaniumOre, .titaniumBar) {
  filter: sepia(1) hue-rotate(153deg) saturate(1.4);
}
.feed.scrap img,
.batch-flow .scrap {
  filter: grayscale(0.8) brightness(1.2);
}
.machine {
  display: grid;
  position: relative;
  justify-content: center;
  background: radial-gradient(ellipse at center, #51443899, transparent 70%);
}
.machine img {
  grid-area: 1 / 1;
  image-rendering: pixelated;
  height: 72px;
  width: auto;
}
.compact .machine img {
  height: 59px;
}
.offline .machine {
  filter: grayscale(0.75) brightness(0.58);
}
.hot .machine {
  background: radial-gradient(ellipse at center, #9c522b99, transparent 72%);
}
.machine .emission {
  filter: drop-shadow(0 0 3px #ff7838);
}
.emission.animated {
  animation: chamber 650ms steps(3, end) alternate infinite;
}
@keyframes chamber {
  from {
    opacity: 0.66;
  }
  to {
    opacity: 1;
  }
}
.chamber-meter {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 2px;
  padding: 2px;
  background: #0f1016;
}
progress {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.chamber-meter i {
  height: 4px;
  background: #45342f;
}
.chamber-meter i.lit {
  background: #e79a63;
}
.damaged .chamber-meter i.lit {
  background: #d6be71;
}
.furnace-load {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: start;
  gap: 5px;
  padding: 4px;
  border: 1px solid #644e3f;
  background: #1c1a1b;
  font-size: 12px;
}
.material-control {
  display: grid;
  gap: 2px;
}
.material-control small,
.charge-requirement {
  color: #cfba9f;
}
.batch-flow,
.batch-flow span {
  display: flex;
  align-items: center;
  gap: 2px;
  white-space: nowrap;
}
.batch-flow {
  justify-content: center;
  gap: 3px;
  min-height: 26px;
  color: #f1d4a9;
}
.batch-flow b {
  color: #d39b72;
}
.batch-flow img {
  width: clamp(13px, 3.2vw, 19px);
  height: 18px;
  object-fit: contain;
  image-rendering: pixelated;
}
.furnace-load select,
.automatic-feed :is(select, button),
.option-tools :is(select, button),
.furnace-load .smelt-action {
  max-width: 100%;
  min-height: 26px;
  background: #1a1f21;
  color: #f4e3ca;
  border: 1px solid #6b5947;
  font: inherit;
  padding: 2px 4px;
}
.automatic-feed {
  display: flex;
  align-items: center;
  gap: 3px;
}
.automatic-feed button[aria-pressed='true'] {
  color: #c1ead1;
  background: #203833;
  border-color: #618475;
}
.automatic-feed select {
  max-width: 124px;
}
.furnace-load .smelt-action {
  background: #533020;
  color: #ffe2b7;
  border-color: #bd865a;
  text-wrap: balance;
}
.furnace-load .smelt-action:enabled:hover {
  border-color: #fad197;
  background: #6b3924;
}
.option-tools button:disabled {
  opacity: 0.5;
}
.furnace-options {
  padding: 2px 1px 0;
  border-top: 1px solid #634939;
  font-size: 12px;
}
.furnace-options summary {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 23px;
  padding: 0 5px;
  cursor: pointer;
  color: #e5c5a0;
}
.furnace-options summary::-webkit-details-marker {
  display: none;
}
.furnace-options summary svg {
  width: 12px;
  height: 12px;
}
.furnace-options[open] summary {
  color: #ffdfa7;
}
.option-tools,
.option-tools label {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}
.option-tools {
  margin: 3px 0;
}
@media (max-width: 330px) {
  .furnace-load {
    grid-template-columns: minmax(0, 1fr) auto;
  }
  .smelt-action {
    grid-column: 1 / -1;
  }
}
@media (max-height: 500px) {
  .compact .machine img {
    height: 35px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .emission.animated {
    animation: none;
  }
}
</style>
