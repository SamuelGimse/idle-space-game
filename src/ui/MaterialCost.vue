<script setup lang="ts">
import {
  computed,
} from 'vue';

import type {
  MaterialId,
} from '../sim/inventory.ts';
import {
  materialNames,
} from '../sim/inventoryGrid.ts';
import {
  default as MaterialIcon,
} from './MaterialIcon.vue';

const props = defineProps<{ material: MaterialId; quantity: number; available?: number }>();
const short = computed(() => props.available !== undefined && props.available < props.quantity);
const label = computed(
  () =>
    `${props.quantity} × ${materialNames[props.material]}` +
    (props.available === undefined ? '' : ` · ${props.available} available`),
);
</script>

<template>
  <span
    class="material-cost"
    :class="{ short }"
    role="img"
    :aria-label="label"
    :title="label"
  >
    <MaterialIcon
      :material="material"
    />
    <span
      aria-hidden="true"
    >{{ short ? `${available}/${quantity}` : quantity }}</span>
  </span>
</template>

<style scoped>
.material-cost {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 4px;
  border: 1px solid #496d68;
  background: #101d23;
  color: #d7f6e3;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
.material-cost.short {
  border-color: #a96a62;
  color: #ffc1aa;
}
</style>
