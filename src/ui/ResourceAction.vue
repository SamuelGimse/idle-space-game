<script setup lang="ts">
import {
  type MaterialCost,
  materialCostDescription,
} from '../sim/materialCost.ts';
import {
  default as ResourceCost,
} from './ResourceCost.vue';

withDefaults(
  defineProps<{
    label: string;
    cost: MaterialCost | null;
    accessibleLabel?: string;
    disabled?: boolean;
    type?: 'button' | 'submit';
  }>(),
  { type: 'button', accessibleLabel: '' },
);
const emit = defineEmits<{ click: [event: MouseEvent] }>();
</script>

<template>
  <button
    :type="type"
    class="resource-action"
    :aria-label="accessibleLabel || label"
    :disabled="disabled"
    :title="cost ? materialCostDescription(cost) : undefined"
    @click="emit('click', $event)"
  >
    <span
      class="resource-action-label"
    ><slot />{{ label }}</span>
    <ResourceCost
      v-if="cost"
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
.resource-action:disabled {
  opacity: 1;
  color: #aaa19a;
  border-color: #594c45;
  background: #1d191d;
  cursor: default;
}
</style>
