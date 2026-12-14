<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  ref,
  watch,
} from 'vue';

import type {
  FeedbackEvent,
} from '../sim/gameFeedback.ts';
import {
  default as MaterialIcon,
} from './MaterialIcon.vue';
const props = defineProps<{ event: FeedbackEvent; reduced: boolean }>();
const total = computed(() => props.event.lines[0]?.quantity ?? 0);
const materials = computed(() => props.event.lines.slice(1, 5));
const shown = ref(0);
let frame = 0;
watch(
  () => [props.event.id, props.reduced],
  () => {
    window.cancelAnimationFrame(frame);
    if (props.reduced) {
      shown.value = total.value;
      return;
    }
    const start = window.performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 550);
      shown.value = Math.round(total.value * (1 - (1 - progress) ** 3));
      if (progress < 1) frame = window.requestAnimationFrame(tick);
    };
    shown.value = 0;
    frame = window.requestAnimationFrame(tick);
  },
  { immediate: true },
);
onBeforeUnmount(() => window.cancelAnimationFrame(frame));
</script>
<template>
  <aside
    class="haul-receipt"
    role="status"
    aria-label="Haul secured"
  >
    <strong
      aria-hidden="true"
    >{{ shown }} fragments collected</strong>
    <span
      class="sr-only"
    >{{ total }} fragments collected</span>
    <div
      v-for="line in materials"
      :key="line.material ?? line.label"
      class="haul-line"
    >
      <MaterialIcon
        v-if="line.material"
        :material="line.material"
      /><span>{{ line.label }}</span><b>{{ line.value }}</b>
    </div>
    <small
      v-if="event.lines.length > 5"
    >+{{ event.lines.length - 5 }} more material types</small>
    <small>Collector intake · storage after unloading</small>
  </aside>
</template>
<style scoped>
.haul-receipt {
  position: absolute;
  z-index: 35;
  top: 74px;
  left: 50%;
  transform: translateX(-50%);
  width: min(260px, calc(100vw - 28px));
  padding: 10px 12px;
  border-radius: 6px;
  background: #0c1b20dc;
  color: #bfe4cb;
  pointer-events: none;
  font-size: 11px;
  box-shadow: 0 5px 20px #0005;
}
strong {
  display: block;
  color: #ead5a4;
  font-size: 13px;
  margin-bottom: 5px;
}
.haul-line {
  display: flex;
  align-items: center;
  gap: 6px;
}
.haul-line :deep(svg) {
  width: 18px;
  height: 18px;
}
.haul-line b {
  margin-left: auto;
}
small {
  display: block;
  margin-top: 5px;
  color: #91ada4;
  font-size: 9px;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>
