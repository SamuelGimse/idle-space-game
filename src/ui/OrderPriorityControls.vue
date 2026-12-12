<script setup lang="ts">
import type {
  OrderPriority,
} from '../sim/crewDirector.ts';
import {
  capabilityReason,
  type WorkCapabilities,
} from '../sim/workCapabilities.ts';

defineProps<{
  orderId: string;
  priority: OrderPriority;
  capabilities: WorkCapabilities;
}>();

const emit = defineEmits<{
  cycle: [id: string];
  move: [id: string, displacement: number];
}>();
</script>

<template>
  <div
    class="order-priority-controls"
  >
    <button
      type="button"
      :aria-label="'Priority of ' + orderId"
      :disabled="!capabilities.actions.priority.allowed"
      :title="capabilityReason(capabilities.actions.priority) || 'Change priority'"
      @click="emit('cycle', orderId)"
    >
      {{ priority }}
    </button>
    <button
      type="button"
      :aria-label="'Move ' + orderId + ' up within priority'"
      :disabled="!capabilities.actions.moveUp.allowed"
      :title="capabilityReason(capabilities.actions.moveUp)"
      @click="emit('move', orderId, -1)"
    >
      ↑
    </button>
    <button
      type="button"
      :aria-label="'Move ' + orderId + ' down within priority'"
      :disabled="!capabilities.actions.moveDown.allowed"
      :title="capabilityReason(capabilities.actions.moveDown)"
      @click="emit('move', orderId, 1)"
    >
      ↓
    </button>
  </div>
</template>

<style scoped>
.order-priority-controls {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
}
button {
  background: #20191d;
  color: #ffe2b4;
  border: 1px solid #876040;
  padding: 6px 9px;
}
button:disabled {
  opacity: 0.4;
  cursor: default;
}
</style>
