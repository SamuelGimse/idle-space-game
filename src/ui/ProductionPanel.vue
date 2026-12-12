<script setup lang="ts">
import type {
  SmeltingRecipeId,
} from '../content/recipes.ts';
import type {
  AdvancedMetalId,
  ComponentId,
  StockView,
} from '../sim/inventory.ts';
import {
  machinePriorities,
  type MachinePriority,
} from '../sim/production.ts';
import type {
  CrewSession,
  ProductionRow,
  UpgradeKind,
} from '../sim/session.ts';
import {
  isTransportMode,
  type TransportMode,
  transportModeLabels,
  transportModes,
} from '../sim/transportPolicy.ts';
import {
  capabilityReason,
} from '../sim/workCapabilities.ts';
import {
  default as EquipmentProgress,
} from './EquipmentProgress.vue';
import {
  default as InventoryGrid,
} from './InventoryGrid.vue';
import {
  default as OrderPriorityControls,
} from './OrderPriorityControls.vue';
import {
  default as ReadoutGauge,
} from './ReadoutGauge.vue';

const props = defineProps<{
  docked?: boolean;
  mode: 'production' | 'inventory' | 'computer' | 'robot';
  ore: StockView;
  bars: StockView;
  scrap?: StockView | undefined;
  frozenSeeds?: StockView | undefined;
  components?: Partial<Record<ComponentId, StockView>> | undefined;
  metals?: Partial<Record<AdvancedMetalId, StockView>> | undefined;
  equipment?: CrewSession['equipmentOptions'][number] | undefined;
  cargoRestored?: boolean;
  rows: readonly ProductionRow[];
  summary: string;
  canOrder: boolean;
  furnace: CrewSession['furnaceReadout'];
  machinePriority: MachinePriority;
  storageReady: boolean;
  temporaryStorage?: boolean;
}>();

const emit = defineEmits<{
  order: [id: SmeltingRecipeId];
  upgrade: [id: UpgradeKind];
  priority: [priority: MachinePriority];
  cancel: [id: string];
  pause: [id: string, paused: boolean];
  orderPriority: [id: string];
  moveOrder: [id: string, displacement: number];
  inspect: [];
  work: [];
  useScrap: [];
  assign: [id: string, mode: TransportMode | 'default'];
}>();

function changePriority(event: Event): void {
  if (!(event.target instanceof HTMLSelectElement)) return;
  const value = event.target.value;
  const priority = machinePriorities.find((entry) => entry === value);
  if (priority) emit('priority', priority);
}

function assign(id: string, event: Event): void {
  if (!(event.target instanceof HTMLSelectElement)) return;
  const mode = event.target.value;
  if (mode === 'default' || isTransportMode(mode)) emit('assign', id, mode);
}
</script>

<template>
  <section
    class="production-panel"
    aria-label="Materials and production"
  >
    <template
      v-if="mode === 'inventory'"
    >
      <InventoryGrid
        v-if="storageReady || cargoRestored"
        :ore="ore"
        :bars="bars"
        :scrap="scrap"
        :frozen-seeds="frozenSeeds"
        :components="components"
        :metals="metals"
        :temporary="temporaryStorage ?? !storageReady"
        :docked="docked"
      />
      <small
        v-else
      >Storage not recovered. Navigate to Svale wreck.</small>
      <button
        v-if="docked && scrap?.available"
        type="button"
        @click="emit('useScrap')"
      >
        {{
          furnace.condition === 'Unrestored'
            ? 'Use scrap to restore Smelter'
            : 'Reclaim scrap at Smelter'
        }}
      </button>
    </template>
    <template
      v-else-if="docked && mode === 'production'"
    >
      <div
        class="smelter-tools"
      >
        <button
          type="button"
          @click="emit('inspect')"
        >
          Send Callum to Smelter
        </button>
        <button
          type="button"
          @click="emit('work')"
        >
          Open Work PC
        </button>
        <small>{{ furnace.state }} · {{ Math.floor(furnace.progress * 100) }}%</small>
        <label>
          Auto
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
      </div>
      <div
        v-for="recipe in furnace.recipes"
        :key="recipe.id"
        class="smelter-tools"
      >
        <button
          type="button"
          :disabled="!recipe.canOrder"
          @click="emit('order', recipe.id)"
        >
          {{ recipe.label }}
        </button>
        <small
          v-if="recipe.required > 1 && !recipe.canOrder"
        >Lv {{ recipe.required }}</small>
        <small
          v-else
        >{{ recipe.inputQuantity }} {{ recipe.input }} → {{ recipe.batch }} {{ recipe.output }} ·
          {{ recipe.available }} available</small>
      </div>
      <small
        v-if="furnace.orderRequirement"
      >{{ furnace.orderRequirement }}</small>
      <EquipmentProgress
        v-if="equipment"
        :option="equipment"
        @upgrade="emit('upgrade', $event)"
      />
    </template>
    <template
      v-else
    >
      <div
        v-if="mode === 'production'"
        class="recipe"
      >
        <small>{{ furnace.condition }} · {{ furnace.state }}</small>
        <EquipmentProgress
          v-if="equipment"
          :option="equipment"
          @upgrade="emit('upgrade', $event)"
        />
        <div
          class="gauges"
        >
          <ReadoutGauge
            label="Process"
            :value="furnace.progress"
            :maximum="1"
            :description="`${Math.floor(furnace.progress * 100)}%`"
          />
          <ReadoutGauge
            label="Power"
            :value="furnace.supplied"
            :maximum="60"
            :description="`${furnace.supplied}/${furnace.demand} W`"
          />
          <ReadoutGauge
            label="Input"
            :value="furnace.ore"
            :maximum="furnace.batch"
            :description="`${furnace.ore}/${furnace.batch} ore`"
          />
          <ReadoutGauge
            label="Output"
            :value="furnace.bars"
            :maximum="furnace.batch"
            :description="`${furnace.bars}/${furnace.batch} bar`"
          />
          <ReadoutGauge
            v-if="furnace.condition === 'Damaged'"
            label="Repair"
            :value="furnace.repair"
            :maximum="1"
            :description="`${Math.floor(furnace.repair * 100)}%`"
          />
        </div>
        <div
          v-for="recipe in furnace.recipes"
          :key="recipe.id"
          class="row-controls"
        >
          <small>{{ recipe.batch }} × {{ recipe.input }} → {{ recipe.batch }} × {{ recipe.output }} ·
            {{ recipe.seconds }} s · {{ recipe.available }} ore available</small>
          <button
            type="button"
            :disabled="!recipe.canOrder"
            @click="emit('order', recipe.id)"
          >
            {{ recipe.label }}
          </button>
          <small
            v-if="recipe.required > 1 && !recipe.canOrder"
          >Requires smelter level {{ recipe.required }}</small>
        </div>
        <div
          class="row-controls"
        >
          <button
            type="button"
            :disabled="!canOrder"
            @click="emit('inspect')"
          >
            Inspect furnace
          </button>
        </div>
        <label>
          Automatic priority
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
        <small>Automatic orders reserve available ore without using manual queue slots.</small>
        <small
          v-if="furnace.orderRequirement"
        >{{ furnace.orderRequirement }}</small>
      </div>
      <strong>Production queue · {{ rows.length }}</strong>
      <small>Priority first · arrows reorder waiting orders within the same priority.</small>
      <div
        class="queue-list"
      >
        <small
          v-if="rows.length === 0"
        >No production orders</small>
        <div
          v-for="order in rows"
          :key="order.id"
          class="order"
        >
          <span>{{ order.label
          }}<small>{{ order.status }} · {{ order.worker }} · {{ order.id }}</small></span>
          <div
            class="row-controls"
          >
            <OrderPriorityControls
              :order-id="order.id"
              :priority="order.priority"
              :capabilities="order.capabilities"
              @cycle="emit('orderPriority', $event)"
              @move="(id, displacement) => emit('moveOrder', id, displacement)"
            />
            <select
              :value="order.assignment"
              :aria-label="`Assign ${order.id}`"
              :disabled="!order.capabilities.assignments.default.allowed"
              :title="capabilityReason(order.capabilities.assignments.default)"
              @change="assign(order.id, $event)"
            >
              <option
                value="default"
              >
                Default
              </option>
              <option
                v-for="worker in transportModes"
                :key="worker"
                :value="worker"
                :disabled="!order.capabilities.assignments[worker].allowed"
                :title="capabilityReason(order.capabilities.assignments[worker])"
              >
                {{ transportModeLabels[worker] }}
              </option>
            </select>
            <button
              v-if="order.capabilities.actions.resume.allowed"
              type="button"
              :aria-label="`Resume ${order.id}`"
              @click="emit('pause', order.id, false)"
            >
              Resume
            </button>
            <button
              v-else
              type="button"
              :aria-label="`Pause ${order.id}`"
              :disabled="!order.capabilities.actions.pause.allowed"
              :title="capabilityReason(order.capabilities.actions.pause)"
              @click="emit('pause', order.id, true)"
            >
              Pause
            </button>
            <button
              type="button"
              :aria-label="`Cancel ${order.id}`"
              :disabled="!order.capabilities.actions.cancel.allowed"
              :title="capabilityReason(order.capabilities.actions.cancel)"
              @click="emit('cancel', order.id)"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
      <small
        v-if="props.mode === 'production'"
      >{{ summary }}</small>
    </template>
  </section>
</template>

<style scoped>
.smelter-tools {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
  break-inside: avoid;
  margin-bottom: 3px;
}
.production-panel,
.recipe {
  display: grid;
  gap: 8px;
  min-width: 0;
}
.production-panel {
  padding: 6px 3px;
}
.gauges {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.queue-list {
  display: grid;
  gap: 4px;
  max-height: 220px;
  overflow-y: auto;
  scrollbar-gutter: stable;
}
.row-controls,
label {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}
.order {
  display: grid;
  gap: 6px;
  padding: 7px;
  border: 1px solid #3b3438;
  background: #24212a;
}
small {
  display: block;
  color: #b2a18a;
}
button,
select {
  background: #20191d;
  color: #ffe2b4;
  border: 1px solid #876040;
  padding: 6px 9px;
}
button:disabled,
select:disabled {
  opacity: 0.4;
  cursor: default;
}
</style>
