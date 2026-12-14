<script setup lang="ts">
import {
  useTemplateRef,
} from 'vue';

import {
  feedbackExamples,
} from '../content/feedbackShowcase.ts';
import {
  default as FeedbackIcon,
} from './FeedbackIcon.vue';

defineProps<{ embedded?: boolean }>();
const emit = defineEmits<{ preview: [id: string] }>();
const tray = useTemplateRef<InstanceType<typeof window.HTMLDetailsElement>>('tray');
function preview(id: string): void {
  if (tray.value) tray.value.open = false;
  emit('preview', id);
}
</script>
<template>
  <details
    ref="tray"
    class="feedback-showcase"
    :class="{ embedded }"
  >
    <summary>Effects preview <span>TEST BUILD</span></summary>
    <div
      class="preview-list"
    >
      <p>
        Try all 30 feedback moments. Examples change no cargo, XP or upgrades. Enable Sound to hear
        cues.
      </p>
      <button
        v-for="example in feedbackExamples"
        :key="example.id"
        :aria-label="`${example.id} ${example.label}`"
        type="button"
        @click="preview(example.id)"
      >
        <FeedbackIcon
          :kind="example.event.kind"
          :evolved="example.event.celebration === 'large'"
        />
        <small>{{ example.id }}</small> {{ example.label }}
      </button>
    </div>
  </details>
</template>
<style scoped>
.feedback-showcase {
  position: absolute;
  bottom: calc(140px + env(safe-area-inset-bottom));
  right: 12px;
  z-index: 36;
  width: min(340px, calc(100vw - 24px));
  color: #d4e0d8;
  background: #122127f5;
  border: 1px solid #87998a;
  border-radius: 4px;
  font-size: 11px;
  box-shadow: 0 8px 30px #0008;
}
.feedback-showcase.embedded {
  position: static;
  z-index: auto;
  width: 100%;
  box-shadow: none;
}
summary {
  min-height: 44px;
  align-content: center;
  padding: 11px 13px;
  cursor: pointer;
}
summary span {
  float: right;
  margin-left: 10px;
  font-size: 9px;
  color: #c5a875;
}
.preview-list {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5px;
  padding: 10px;
  max-height: min(65dvh, 500px);
  overflow: auto;
}
p {
  grid-column: 1 / -1;
  margin: 0 0 8px;
  color: #aec0b6;
  font-size: 10px;
  line-height: 1.6;
}
button {
  display: flex;
  align-items: center;
  gap: 7px;
  text-align: left;
  font: inherit;
  min-height: 44px;
  color: #e2dec9;
  background: #223438;
  border: 1px solid #485c5b;
  cursor: pointer;
  padding: 7px;
}
button small {
  color: #8dba9f;
  font-size: 9px;
}
button:hover {
  background: #324b4c;
}
button:focus-visible,
summary:focus-visible {
  outline: 2px solid #e4c58d;
  outline-offset: 2px;
}
</style>
