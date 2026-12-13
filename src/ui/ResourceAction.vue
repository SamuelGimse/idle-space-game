<script setup lang="ts">
import {
  computed,
} from 'vue';

import {
  type MaterialCost,
  materialCostDescription,
} from '../sim/materialCost.ts';
import {
  default as ResourceCost,
} from './ResourceCost.vue';

const props = withDefaults(
  defineProps<{
    label: string;
    cost: MaterialCost | null;
    costs?: readonly MaterialCost[];
    accessibleLabel?: string;
    disabled?: boolean;
    type?: 'button' | 'submit';
  }>(),
  { type: 'button', accessibleLabel: '', costs: () => [] },
);
const description = computed(() =>
  props.costs.length
    ? props.costs.map(materialCostDescription).join(' · ')
    : props.cost
      ? materialCostDescription(props.cost)
      : undefined);
const emit = defineEmits<{ click: [event: MouseEvent] }>();
</script>

<template>
  <button
    :type="type"
    class="resource-action"
    :aria-label="accessibleLabel || label"
    :disabled="disabled"
    :title="description"
    @click="emit('click', $event)"
  >
    <span
      class="resource-action-label"
    ><slot />{{ label }}</span>
    <span
      v-if="costs?.length"
      class="resource-bundle"
    >
      <ResourceCost
        v-for="item in costs"
        :key="item.material"
        :cost="item"
      />
    </span>
    <ResourceCost
      v-else-if="cost"
      :cost="cost"
    />
  </button>
</template>

<style scoped>
.resource-action {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  height: auto;
  min-height: 29px;
  padding-block: 2px;
  white-space: normal;
}
.resource-action-label {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.resource-bundle {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.resource-action:disabled {
  opacity: 1;
  color: #aaa19a;
  border-color: #594c45;
  background: #1d191d;
  cursor: default;
}
</style>
