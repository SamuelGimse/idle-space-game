<script setup lang="ts">
import type {
  CrewSession,
} from '../sim/session.ts';
import type {
  SpaceTargetId,
} from '../sim/universe.ts';

defineProps<{
  target: NonNullable<ReturnType<CrewSession['targetReadout']>>;
}>();
const emit = defineEmits<{
  course: [id: SpaceTargetId];
  salvage: [id: SpaceTargetId];
}>();
</script>

<template>
  <div
    class="target-actions"
  >
    <p
      v-if="target.kind === 'comet'"
    >
      {{
        target.health === 0
          ? 'Ice depleted'
          : 'Water ice · Mine with cannons and collect with the magnet.'
      }}
    </p>
    <button
      type="button"
      :disabled="!target.canSetCourse"
      @click="emit('course', target.id)"
    >
      Set course
    </button>
    <button
      v-if="target.kind === 'wreck'"
      type="button"
      :disabled="!target.canSalvage"
      @click="emit('salvage', target.id)"
    >
      Salvage
    </button>
  </div>
</template>

<style scoped>
.target-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
p {
  flex-basis: 100%;
  margin: 0;
  color: #c7dce5;
}
button {
  flex: 1;
  min-height: 44px;
  padding: 8px 12px;
  color: #ffe3ba;
  background: #242129;
  border: 1px solid #62544b;
  font: inherit;
  cursor: pointer;
}
button:hover,
button:focus-visible {
  background: #243b39;
  border-color: #81bca7;
}
button:disabled {
  opacity: 0.45;
  cursor: default;
}
</style>
