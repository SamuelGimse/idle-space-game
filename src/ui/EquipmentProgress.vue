<script setup lang="ts">
import type {
  CrewSession,
  UpgradeKind,
} from '../sim/session.ts';
import {
  default as EquipmentLevel,
} from './EquipmentLevel.vue';

defineProps<{ option: CrewSession['equipmentOptions'][number] }>();
const emit = defineEmits<{ upgrade: [id: UpgradeKind] }>();
</script>

<template>
  <div
    class="equipment-progress"
  >
    <header>
      <EquipmentLevel
        :level="option.level"
        :maximum="option.maximum"
      />
      <small
        v-if="option.level < option.maximum"
      >Next evolution L{{ option.nextEvolution }}</small>
    </header>
    <small>{{ option.benefit }}</small>
    <small>{{ option.requirement }}</small>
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
  padding: 5px;
  background: #161d20;
  border: 1px solid #5b5148;
}
header {
  display: flex;
  gap: 7px;
  align-items: center;
  flex-wrap: wrap;
}
.equipment-progress button {
  justify-self: start;
}
</style>
