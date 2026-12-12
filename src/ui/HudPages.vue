<script setup lang="ts">
import {
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  useTemplateRef,
  watch,
} from 'vue';

const props = defineProps<{ docked: boolean; layoutKey: string }>();
const viewport = useTemplateRef<HTMLDivElement>('viewport');
const flow = useTemplateRef<HTMLDivElement>('flow');
const page = ref(0);
const pageCount = ref(1);
let resize: InstanceType<typeof window.ResizeObserver> | undefined;
let content: InstanceType<typeof window.MutationObserver> | undefined;
let frame = 0;

function sync(): void {
  const clip = viewport.value;
  const columns = flow.value;
  if (!props.docked || !clip || !columns || !clip.clientWidth) return;
  const width = clip.clientWidth;
  pageCount.value = Math.max(1, Math.ceil((columns.scrollWidth - 1) / width));
  page.value = Math.min(page.value, pageCount.value - 1);
  clip.scrollLeft = page.value * width;
  const bounds = clip.getBoundingClientRect();
  for (const control of columns.querySelectorAll<InstanceType<typeof window.HTMLElement>>(
    'button, input, select, textarea, a[href], [tabindex]',
  )) {
    const rect = control.getBoundingClientRect();
    if (!rect.width || !rect.height) continue;
    const x = (rect.left + rect.right) / 2;
    control.inert = x < bounds.left || x > bounds.right;
  }
}

function measure(): void {
  window.cancelAnimationFrame(frame);
  frame = window.requestAnimationFrame(sync);
}

function turn(direction: number): void {
  page.value = Math.max(0, Math.min(pageCount.value - 1, page.value + direction));
  sync();
}

watch(
  () => props.layoutKey,
  () => {
    page.value = 0;
    void nextTick(measure);
  },
);

onMounted(() => {
  const clip = viewport.value;
  const columns = flow.value;
  if (!props.docked || !clip || !columns) return;
  resize = new window.ResizeObserver(measure);
  resize.observe(clip);
  content = new window.MutationObserver(measure);
  content.observe(columns, { childList: true, characterData: true, subtree: true });
  measure();
});

onUnmounted(() => {
  window.cancelAnimationFrame(frame);
  resize?.disconnect();
  content?.disconnect();
});
</script>

<template>
  <div
    v-if="docked"
    class="hud-pages"
  >
    <div
      ref="viewport"
      class="hud-viewport"
    >
      <div
        ref="flow"
        class="hud-flow"
      >
        <slot />
      </div>
    </div>
    <div
      v-if="pageCount > 1"
      class="hud-page-controls"
    >
      <button
        type="button"
        aria-label="Previous controls page"
        :disabled="page === 0"
        @click="turn(-1)"
      >
        ‹
      </button>
      <small
        aria-live="polite"
      >{{ page + 1 }}/{{ pageCount }}</small>
      <button
        type="button"
        aria-label="Next controls page"
        :disabled="page + 1 === pageCount"
        @click="turn(1)"
      >
        ›
      </button>
    </div>
  </div>
  <slot
    v-else
  />
</template>

<style scoped>
.hud-pages {
  min-width: 0;
}
.hud-viewport {
  block-size: var(--hud-page, 108px);
  min-inline-size: 0;
  overflow: hidden;
}
.hud-flow {
  block-size: 100%;
  column-count: 1;
  column-fill: auto;
  column-gap: 0;
}
.hud-page-controls {
  position: absolute;
  inset-block-start: 4px;
  inset-inline-end: 40px;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 3px;
}
.hud-page-controls button {
  color: #f4d6a8;
  min-width: 29px;
  height: 25px;
  border: 1px solid #6b5541;
  background: #261f25;
  padding-inline: 5px;
}
</style>
