<script setup lang="ts">
import type {
  CrewSession,
  UpgradeKind,
} from '../sim/session.ts';

defineProps<{ option: CrewSession['equipmentOptions'][number] }>();
const emit = defineEmits<{ upgrade: [id: UpgradeKind] }>();
</script>

<template>
  <div
    class="equipment-progress"
  >
    <small>{{ option.detail }}</small>
    <button
      type="button"
      :disabled="!option.canOrder"
      @click="emit('upgrade', option.id)"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<style scoped>
.equipment-progress {
  display: grid;
  gap: 4px;
}
.equipment-progress button {
  justify-self: start;
}
</style>
