<script setup lang="ts">
import {
  ref,
} from 'vue';

import type {
  FeedbackLine,
} from '../sim/gameFeedback.ts';
import {
  default as FeedbackIcon,
} from './FeedbackIcon.vue';
defineProps<{ line: FeedbackLine; reduced: boolean }>();
const emit = defineEmits<{ reveal: [] }>();
const revealed = ref(false);
function reveal(): void {
  revealed.value = true;
  emit('reveal');
}
</script>
<template>
  <div
    class="salvage-find"
    :class="{ revealed, reduced }"
  >
    <button
      v-if="!revealed"
      class="sealed-find"
      type="button"
      aria-label="Reveal recovered find"
      @click="reveal"
    >
      <FeedbackIcon
        kind="salvage"
      /><span><strong>Unidentified recovered find</strong><small>Secured aboard · reveal what you found →</small></span>
    </button>
    <div
      v-else
      class="find-details"
    >
      <FeedbackIcon
        kind="discovery"
      /><span><strong>{{ line.label }}</strong><b>{{ line.rarity ?? line.value }}</b><small>{{ line.detail }}</small></span>
    </div>
  </div>
</template>
<style scoped>
.salvage-find {
  border: 1px solid #8d78915c;
  border-radius: 5px;
  background: #b8965c08;
  margin: 6px 0;
  overflow: hidden;
}
.sealed-find,
.find-details {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 12px;
  color: #d2ddd8;
  text-align: left;
}
.sealed-find {
  background: transparent;
  border: 0;
  cursor: pointer;
  min-height: 76px;
}
.sealed-find :deep(svg) {
  filter: brightness(0.35) saturate(0.1);
}
.salvage-find :deep(svg) {
  width: 46px;
  height: 46px;
  flex: 0 0 46px;
}
span {
  min-width: 0;
  overflow-wrap: anywhere;
}
strong,
b,
small {
  display: block;
}
strong {
  color: #f2d3a1;
  font-size: 13px;
}
b {
  color: #c9b0e1;
  margin: 3px 0;
  font-size: 11px;
}
small {
  color: #a3b7aa;
  font-size: 10px;
}
.revealed:not(.reduced) .find-details {
  animation: find-reveal 0.4s ease-out;
}
@keyframes find-reveal {
  from {
    opacity: 0;
    transform: translateY(5px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
</style>
