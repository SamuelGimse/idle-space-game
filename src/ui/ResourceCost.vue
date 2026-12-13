<script setup lang="ts">
import {
  computed,
} from 'vue';

import {
  type MaterialCost,
  materialCostDescription,
  materialShortage,
} from '../sim/materialCost.ts';
import {
  default as MaterialIcon,
} from './MaterialIcon.vue';

const props = defineProps<{ cost: MaterialCost }>();
const parts = computed(() => [props.cost, ...(props.cost.others ?? [])]);
const dataAttributes = computed(() => ({
  'data-material': props.cost.material,
  'data-quantity': props.cost.quantity,
}));
</script>

<template>
  <span
    class="resource-cost"
    :class="{ missing: materialShortage(cost), secured: cost.committed }"
    role="img"
    v-bind="dataAttributes"
    :aria-label="materialCostDescription(cost)"
    :title="materialCostDescription(cost)"
  >
    <template
      v-if="cost.quantity"
    >
      <span
        v-for="part in parts"
        :key="part.material"
        class="cost-part"
        v-bind="{ 'data-cost-material': part.material, 'data-cost-quantity': part.quantity }"
      >
        <MaterialIcon
          :material="part.material"
        /><b>{{ part.quantity }}</b>
        <small
          v-if="!part.committed && part.available < part.quantity"
          class="shortage"
        >{{ part.available }}/{{ part.quantity }}</small>
      </span>
    </template>
    <small
      v-else
    >Free</small>
    <span
      v-if="cost.quantity && cost.committed"
      aria-hidden="true"
    >✓</span>
  </span>
</template>

<style scoped>
.resource-cost {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  gap: 3px;
  min-height: 22px;
  border: 1px solid #66867c;
  padding: 1px 4px;
  border-radius: 2px;
  background: #142421;
  color: #d6f2ce;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  white-space: nowrap;
}
.resource-cost.missing {
  border-color: #d87968;
  color: #ffd3b9;
  background: #49282b;
}
.cost-part {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.resource-cost.secured {
  border-color: #8dc9a8;
  color: #b2e8c1;
}
.resource-cost b {
  font-size: 15px;
}
.resource-cost small {
  font-size: 10px;
  color: inherit;
}
.shortage {
  border-left: 1px solid #b86f60;
  padding-left: 3px;
}
</style>
