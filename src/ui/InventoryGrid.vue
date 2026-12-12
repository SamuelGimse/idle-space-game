<script setup lang="ts">
import {
  computed,
  ref,
} from 'vue';

import type {
  AdvancedMetalId,
  ComponentId,
  StockView,
} from '../sim/inventory.ts';
import {
  inventoryPage,
  slotDescription,
  slotsPerPage,
} from '../sim/inventoryGrid.ts';

const props = defineProps<{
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
const pageSize = computed(() => (props.docked ? 8 : slotsPerPage));
const grid = computed(() =>
  inventoryPage(
    {
      ironOre: props.ore,
      ironBar: props.bars,
      ...(props.scrap ? { scrap: props.scrap } : {}),
      ...(props.frozenSeeds ? { frozenSeeds: props.frozenSeeds } : {}),
      ...props.components,
      ...props.metals,
    },
    page.value,
    pageSize.value,
  ));
const description = computed(() => {
  const slot = grid.value.slots.find((entry) => entry.index === selected.value);
  return slot ? slotDescription(slot) : 'Select an inventory slot';
});
function changePage(displacement: number): void {
  page.value = grid.value.page + displacement;
  selected.value = page.value * pageSize.value;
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
        v-for="slot in grid.slots"
        :key="slot.index"
        type="button"
        class="inventory-slot"
        :class="{ reserved: slot.reserved > 0, empty: !slot.material }"
        :title="slotDescription(slot)"
        :aria-label="slotDescription(slot)"
        :aria-pressed="selected === slot.index"
        @click="selected = slot.index"
      >
        <span
          v-if="slot.material"
          class="material-icon"
          :class="slot.material"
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
  grid-template-columns: repeat(8, minmax(0, 1fr));
  max-width: 282px;
}
.docked .inventory-slot {
  max-height: 30px;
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
.material-icon {
  position: absolute;
  inset: 12%;
  background-position: center;
  background-repeat: no-repeat;
  background-size: contain;
  image-rendering: pixelated;
}
.scrap,
.ironOre,
.copperOre,
.titaniumOre {
  background-image: url('../assets/items/stockIronOre.png');
}
.ironBar,
.copperBar,
.titaniumBar {
  background-image: url('../assets/items/stockIronIngot.png');
}
.copperOre,
.copperBar {
  filter: sepia(0.85) saturate(1.8) hue-rotate(342deg);
}
.titaniumOre,
.titaniumBar {
  filter: sepia(0.6) saturate(1.8) hue-rotate(162deg);
}
.metalPlate {
  background-image: url('../assets/items/stockMetalPlate.png');
}
.mechanicalPart {
  background-image: url('../assets/items/stockMechanicalPart.png');
}
.metalRod {
  background-image: url('../assets/items/stockMetalRod.png');
}
.frozenSeeds {
  background-image: url('../assets/items/stockFrozenSeeds.png');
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
