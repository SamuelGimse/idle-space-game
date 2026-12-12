<script setup lang="ts">
import {
  computed,
} from 'vue';

import {
  evolutionInterval,
} from '../content/equipmentProgression.ts';

const props = defineProps<{ level: number; maximum: number }>();
const size = computed(() => Math.min(props.maximum, evolutionInterval));
const lit = computed(() => ((props.level - 1) % size.value) + 1);
</script>

<template>
  <div
    class="equipment-level"
  >
    <strong>L{{ level }}</strong>
    <span
      class="rail"
      role="img"
      :aria-label="`Equipment level ${level} of ${maximum}`"
    >
      <i
        v-for="segment in size"
        :key="segment"
        :class="{ lit: segment <= lit }"
        aria-hidden="true"
      />
    </span>
  </div>
</template>

<style scoped>
.equipment-level {
  display: flex;
  align-items: center;
  min-inline-size: 0;
  gap: 6px;
  color: #ffcf93;
}
strong {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.rail {
  display: flex;
  gap: 2px;
  padding: 3px;
  border: 1px solid #584b46;
  background: #111419;
}
.rail i {
  width: clamp(4px, 1.4vw, 9px);
  height: 7px;
  background: #344249;
  border-block-start: 1px solid #506369;
}
.rail i.lit {
  background: #77aa9b;
  border-block-start-color: #b7e7cd;
}
</style>
