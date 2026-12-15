<script setup lang="ts">
import type {
  AutomaticSmeltingMaterial,
  FurnaceRecipeId,
} from '../content/recipes.ts';
import type {
  MachineAutomaticRecipe,
} from '../sim/industry.ts';
import type {
  AdvancedMetalId,
  ComponentId,
  StockView,
} from '../sim/inventory.ts';
import type {
  MachinePriority,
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
  default as FurnaceConsole,
} from './FurnaceConsole.vue';
import {
  default as InventoryGrid,
} from './InventoryGrid.vue';
import {
  default as OrderPriorityControls,
} from './OrderPriorityControls.vue';

defineProps<{
  docked?: boolean;
  reducedEffects?: boolean;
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

const feed = defineModel<FurnaceRecipeId>('feed', { default: 'smeltIron' });

const emit = defineEmits<{
  order: [id: FurnaceRecipeId];
  upgrade: [id: UpgradeKind];
  priority: [priority: MachinePriority];
  automaticMaterial: [material: AutomaticSmeltingMaterial];
  machineAuto: [recipe: MachineAutomaticRecipe | null];
  stockTarget: [target: number | null];
  cancel: [id: string];
  pause: [id: string, paused: boolean];
  orderPriority: [id: string];
  moveOrder: [id: string, displacement: number];
  inspect: [];
  work: [];
  useScrap: [];
  assign: [id: string, mode: TransportMode | 'default'];
}>();

function assign(id: string, event: Event): void {
  if (!(event.target instanceof HTMLSelectElement)) return;
  const mode = event.target.value;
  if (mode === 'default' || isTransportMode(mode)) emit('assign', id, mode);
}
</script>

<template>
  <section
    class="production-panel"
    :class="{ 'machine-panel': docked && mode === 'production' }"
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
        {{ furnace.condition === 'Unrestored' ? 'Restore Smelter' : 'Reclaim scrap at Smelter' }}
      </button>
    </template>
    <FurnaceConsole
      v-if="mode === 'production'"
      v-model:feed="feed"
      :furnace="furnace"
      :compact="docked"
      :reduced-effects="reducedEffects"
      :machine-priority="machinePriority"
      :can-inspect="docked || canOrder"
      :equipment="equipment"
      @order="emit('order', $event)"
      @priority="emit('priority', $event)"
      @automatic-material="emit('automaticMaterial', $event)"
      @machine-auto="emit('machineAuto', $event)"
      @stock-target="emit('stockTarget', $event)"
      @inspect="emit('inspect')"
      @work="emit('work')"
      @upgrade="emit('upgrade', $event)"
    />
    <template
      v-if="mode !== 'inventory' && (mode !== 'production' || !docked)"
    >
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
        v-if="mode === 'production'"
      >{{ summary }}</small>
    </template>
  </section>
</template>

<style scoped>
.production-panel {
  display: grid;
  gap: 8px;
  min-width: 0;
}
.production-panel {
  padding: 6px 3px;
}
.machine-panel {
  padding: 0;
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
