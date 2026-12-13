<script setup lang="ts">
import {
  computed,
  ref,
} from 'vue';

import {
  materialCapabilities,
} from '../content/buildBenefits.ts';
import type {
  AdvancedMetalId,
  ComponentId,
  StockView,
} from '../sim/inventory.ts';
import {
  type GridStock,
  inventoryPage,
  materialIds,
  slotDescription,
  slotsPerPage,
} from '../sim/inventoryGrid.ts';
import {
  default as CapabilityPreview,
} from './CapabilityPreview.vue';
import {
  default as MaterialIcon,
} from './MaterialIcon.vue';

const props = defineProps<{
  stock?: GridStock;
  ore: StockView;
  bars: StockView;
  scrap?: StockView | undefined;
  frozenSeeds?: StockView | undefined;
  components?: Partial<Record<ComponentId, StockView>> | undefined;
  metals?: Partial<Record<AdvancedMetalId, StockView>> | undefined;
  temporary?: boolean;
  docked?: boolean;
}>();
const page = ref(0);
const selected = ref(0);
const stock = computed<GridStock>(() => ({
  ironOre: props.ore,
  ironBar: props.bars,
  ...(props.scrap ? { scrap: props.scrap } : {}),
  ...(props.frozenSeeds ? { frozenSeeds: props.frozenSeeds } : {}),
  ...props.components,
  ...props.metals,
  ...props.stock,
}));
const grid = computed(() => inventoryPage(stock.value, page.value));
const slots = computed(() => {
  if (!props.docked) return grid.value.slots;
  const materials = materialIds.flatMap((material, index) => {
    const entry = stock.value[material];
    return entry?.total
      ? [
        {
          index,
          material,
          quantity: entry.total,
          reserved: entry.reserved,
          available: entry.available,
        },
      ]
      : [];
  });
  return materials.length ? materials : grid.value.slots.slice(0, 1);
});
const selectedSlot = computed(
  () =>
    slots.value.find((entry) => entry.index === selected.value) ??
    (props.docked ? slots.value[0] : undefined),
);
const description = computed(() =>
  selectedSlot.value ? slotDescription(selectedSlot.value) : 'Select an inventory slot');
function changePage(displacement: number): void {
  page.value = grid.value.page + displacement;
  selected.value = page.value * slotsPerPage;
}
</script>

<template>
  <section
    class="inventory"
    :class="{ docked }"
    aria-label="Storage inventory"
  >
    <header
      class="grid-title"
    >
      <strong>{{ temporary ? 'Cargo hold · salvage crates' : 'Black Hole Storage Coffin' }}</strong>
      <small>{{ temporary ? 'Temporary storage' : 'Unlimited' }} · {{ grid.used }} stacks</small>
    </header>
    <div
      class="inventory-grid"
    >
      <button
        v-for="slot in slots"
        :key="slot.index"
        type="button"
        class="inventory-slot"
        :class="{ reserved: slot.reserved > 0, empty: !slot.material }"
        :title="slotDescription(slot)"
        :aria-label="slotDescription(slot)"
        :aria-pressed="selectedSlot?.index === slot.index"
        @click="selected = slot.index"
      >
        <MaterialIcon
          v-if="slot.material"
          :material="slot.material"
        />
        <span
          v-if="slot.material"
          class="quantity"
        >{{ slot.quantity }}</span>
        <span
          v-if="slot.reserved"
          class="reservation"
        >R{{ slot.reserved }}</span>
      </button>
    </div>
    <div
      v-if="!docked"
      class="grid-title"
    >
      <button
        type="button"
        :disabled="grid.page === 0"
        @click="changePage(-1)"
      >
        Previous
      </button>
      <small>Page {{ grid.page + 1 }} / {{ grid.pages }}</small>
      <button
        type="button"
        :disabled="grid.page + 1 >= grid.pages"
        @click="changePage(1)"
      >
        Next
      </button>
    </div>
    <small
      class="slot-info"
    >{{ description }}</small>
    <CapabilityPreview
      v-if="selectedSlot?.material"
      :capability="materialCapabilities(selectedSlot.material)"
      compact
    />
    <small
      v-if="selectedSlot?.material && stock[selectedSlot.material]?.precision"
    >Precision parts: {{ stock[selectedSlot.material]?.precision }} /
      {{ stock[selectedSlot.material]?.total }}</small>
    <small>Iron ore: {{ ore.available }}/{{ ore.total }} free · Iron bar: {{ bars.available }}/{{
      bars.total
    }}
      free</small>
  </section>
</template>

<style scoped>
.inventory {
  display: grid;
  gap: 6px;
}
.docked .inventory-grid {
  display: flex;
  flex-wrap: wrap;
  max-width: none;
}
.docked .inventory-slot {
  min-inline-size: 42px;
  min-block-size: 35px;
  aspect-ratio: auto;
  padding: 3px 4px 1px;
  display: grid;
  justify-items: center;
}
.docked .material-icon,
.docked .quantity {
  position: static;
}
.grid-title {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 4px;
}
.inventory-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  max-width: 360px;
  gap: 4px;
}
.inventory-slot {
  position: relative;
  aspect-ratio: 1;
  min-width: 0;
  min-height: 0;
  padding: 2px;
  background: #201c23;
  border: 1px solid #5b4c43;
  color: #ffe2b4;
  cursor: pointer;
}
.inventory-slot.reserved {
  border-color: #c29359;
}
.inventory-slot.empty {
  background: #100e14;
}
.inventory-slot[aria-pressed='true'] {
  outline: 2px solid #e7ac66;
  outline-offset: -2px;
}
.inventory-slot .material-icon {
  position: absolute;
  inset: 12%;
  width: 76%;
  height: 76%;
}
.docked .inventory-slot .material-icon {
  position: static;
  width: 18px;
  height: 18px;
}
.quantity,
.reservation {
  position: absolute;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  background: #100d12e8;
  padding: 0 2px;
}
.quantity {
  right: 2px;
  bottom: 1px;
}
.reservation {
  left: 2px;
  top: 1px;
  color: #ffc684;
}
.slot-info {
  min-height: 24px;
  color: #ddc6a8;
}
small {
  color: #b2a18a;
}
</style>
