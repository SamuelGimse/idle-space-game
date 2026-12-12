<script setup lang="ts">
import {
  type QueueRow,
} from '../sim/session.ts';
import {
  capabilityReason,
  type WorkCapabilities,
} from '../sim/workCapabilities.ts';

const props = defineProps<{
  rows: readonly QueueRow[];
  summary: string;
  activeId: number | null;
  activeProgress: number;
  activeCapability: WorkCapabilities | null;
}>();

const emit = defineEmits<{
  reorder: [id: number, displacement: number];
  remove: [id: number];
  priority: [id: number];
  pause: [id: number, paused: boolean];
}>();

function cancelActive(): void {
  if (props.activeId !== null && props.activeCapability?.actions.cancel.allowed)
    emit('remove', props.activeId);
}

function pauseActive(): void {
  if (props.activeId !== null && props.activeCapability?.actions.pause.allowed)
    emit('pause', props.activeId, true);
}
</script>

<template>
  <div
    class="work-queue"
  >
    <span
      class="overview"
    >{{ summary }}</span>
    <div
      v-if="activeId !== null && activeCapability"
      class="active-order"
    >
      <progress
        :value="activeProgress"
        max="1"
        aria-label="Active work progress"
      />
      <button
        type="button"
        :disabled="!activeCapability.actions.cancel.allowed"
        :title="capabilityReason(activeCapability.actions.cancel)"
        @click="cancelActive"
      >
        Cancel active order
      </button>
      <button
        type="button"
        :disabled="!activeCapability.actions.pause.allowed"
        :title="capabilityReason(activeCapability.actions.pause)"
        @click="pauseActive"
      >
        Pause active order
      </button>
    </div>
    <div
      class="queue-list"
    >
      <small
        v-if="rows.length === 0"
      >No waiting work orders</small>
      <div
        v-for="(order, index) in rows"
        :key="order.id"
        class="order"
      >
        <div
          class="order-label"
        >
          {{ index + 1 }}. {{ order.label
          }}<small>{{ order.status }} · Callum · {{ order.progress }}%</small>
          <progress
            :value="order.progress"
            max="100"
            aria-label="Work order progress"
          />
        </div>
        <button
          type="button"
          aria-label="Move order up"
          :disabled="!order.capabilities.actions.moveUp.allowed"
          :title="capabilityReason(order.capabilities.actions.moveUp)"
          @click="emit('reorder', order.id, -1)"
        >
          ↑
        </button>
        <button
          type="button"
          aria-label="Move order down"
          :disabled="!order.capabilities.actions.moveDown.allowed"
          :title="capabilityReason(order.capabilities.actions.moveDown)"
          @click="emit('reorder', order.id, 1)"
        >
          ↓
        </button>
        <button
          type="button"
          :disabled="!order.capabilities.actions.priority.allowed"
          :title="capabilityReason(order.capabilities.actions.priority)"
          @click="emit('priority', order.id)"
        >
          {{ order.priority }}
        </button>
        <button
          v-if="order.capabilities.actions.resume.allowed"
          type="button"
          @click="emit('pause', order.id, false)"
        >
          Resume
        </button>
        <button
          v-else
          type="button"
          :disabled="!order.capabilities.actions.pause.allowed"
          :title="capabilityReason(order.capabilities.actions.pause)"
          @click="emit('pause', order.id, true)"
        >
          Pause
        </button>
        <button
          type="button"
          :disabled="!order.capabilities.actions.cancel.allowed"
          :title="capabilityReason(order.capabilities.actions.cancel)"
          @click="emit('remove', order.id)"
        >
          Remove
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.work-queue {
  display: grid;
  gap: 8px;
  width: 100%;
}
.order {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  align-items: center;
  border-bottom: 1px solid #5a4136;
  padding-bottom: 5px;
}
.order-label {
  flex: 1 1 160px;
}
small {
  display: block;
  color: #b2a18a;
}
button {
  background: #20191d;
  border: 1px solid #876040;
  padding: 6px 9px;
}
button:disabled {
  opacity: 0.4;
  cursor: default;
}
.queue-list {
  display: grid;
  gap: 4px;
  max-height: 220px;
  overflow-y: auto;
  scrollbar-gutter: stable;
}
.active-order {
  display: grid;
  gap: 6px;
}
progress {
  width: 100%;
  height: 8px;
  accent-color: #c49b67;
}
</style>
