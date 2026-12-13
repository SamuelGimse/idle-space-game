<script setup lang="ts">
import type {
  CrewSession,
  UpgradeKind,
} from '../sim/session.ts';
import {
  default as ResourceAction,
} from './ResourceAction.vue';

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
    <ResourceAction
      v-for="option in options"
      :key="option.id"
      :cost="option.cost"
      :disabled="!option.canOrder"
      :label="option.label"
      @click="emit('upgrade', option.id)"
    />
  </div>
</template>
