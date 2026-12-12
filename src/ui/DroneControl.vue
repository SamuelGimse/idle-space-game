<script setup lang="ts">
import type {
  CrewSession,
} from '../sim/session.ts';
import {
  default as PixelIcon,
} from './PixelIcon.vue';

defineProps<{ drone: NonNullable<CrewSession['droneReadout']> }>();
const emit = defineEmits<{ recall: [] }>();
</script>

<template>
  <div
    class="drone-control"
  >
    <span>
      <PixelIcon
        name="robot"
      />
      {{ drone.queued ? 'Drone queued' : 'Drone · ' + drone.phase }}
    </span>
    <button
      v-if="drone.queued || drone.phase === 'outbound' || drone.phase === 'mining'"
      type="button"
      :aria-label="drone.queued ? 'Cancel drone launch' : 'Recall mining drone'"
      @click="emit('recall')"
    >
      {{ drone.queued ? 'Cancel' : 'Recall' }}
    </button>
  </div>
</template>

<style scoped>
.drone-control,
span {
  display: flex;
  align-items: center;
  gap: 4px;
}
.drone-control {
  justify-content: space-between;
  font-size: 11px;
}
span {
  text-transform: capitalize;
}
svg {
  width: 13px;
  height: 13px;
}
button {
  padding: 2px 4px;
  color: #ffe0ab;
  font: inherit;
  background: #242a2d;
  border: 1px solid #696052;
}
</style>
