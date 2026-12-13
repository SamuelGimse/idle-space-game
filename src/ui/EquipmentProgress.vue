<script setup lang="ts">
import type {
  CrewSession,
  UpgradeKind,
} from '../sim/session.ts';
import {
  default as EquipmentLevel,
} from './EquipmentLevel.vue';
import {
  default as PixelIcon,
} from './PixelIcon.vue';
import {
  default as ResourceAction,
} from './ResourceAction.vue';

defineProps<{
  option: CrewSession['equipmentOptions'][number];
  compact?: boolean;
  icon?: InstanceType<typeof PixelIcon>['$props']['name'];
}>();
const emit = defineEmits<{ upgrade: [id: UpgradeKind] }>();
</script>

<template>
  <div
    class="equipment-progress"
    :class="{ compact }"
    :title="compact ? option.detail : undefined"
  >
    <header>
      <EquipmentLevel
        :level="option.level"
        :maximum="option.maximum"
      />
      <small
        v-if="!compact && option.level < option.maximum"
      >Next evolution L{{ option.nextEvolution }}</small>
    </header>
    <small
      v-if="!compact"
    >{{ option.benefit }}</small>
    <small
      v-if="!compact || !option.cost || option.cost.committed"
    >{{ option.requirement }}</small>
    <ResourceAction
      :label="option.label"
      :cost="option.cost"
      :disabled="!option.canOrder"
      @click="emit('upgrade', option.id)"
    >
      <PixelIcon
        v-if="icon"
        :name="icon"
      />
    </ResourceAction>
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
.equipment-progress.compact {
  align-content: start;
  justify-items: start;
  flex: 0 1 168px;
  min-width: 0;
}
.equipment-progress.compact button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
</style>
