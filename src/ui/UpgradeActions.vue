<script setup lang="ts">
import type {
  CrewSession,
  UpgradeKind,
} from '../sim/session.ts';
import {
  default as ResourceAction,
} from './ResourceAction.vue';
import {
  default as UpgradePreview,
} from './UpgradePreview.vue';

defineProps<{ options: ReturnType<CrewSession['installationsAt']> }>();
const emit = defineEmits<{ upgrade: [id: UpgradeKind] }>();
</script>

<template>
  <div
    v-if="options.length"
    class="choices"
    aria-label="Local upgrades"
    role="group"
  >
    <div
      v-for="option in options"
      :key="option.id"
      class="local-upgrade"
    >
      <UpgradePreview
        :effects="option.effects"
      />
      <ResourceAction
        :cost="option.cost"
        :disabled="!option.canOrder"
        :label="option.label"
        @click="emit('upgrade', option.id)"
      />
      <small>{{ option.detail }}</small>
    </div>
  </div>
</template>

<style scoped>
.local-upgrade {
  display: grid;
  gap: 4px;
  padding: 6px;
  border: 1px solid #426e76;
}
</style>
