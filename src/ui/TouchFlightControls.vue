<script setup lang="ts">
import {
  onMounted,
  onUnmounted,
} from 'vue';

const emit = defineEmits<{
  flightKey: [code: string, down: boolean];
  turn: [direction: -1 | 1];
}>();
const props = defineProps<{ shipRelative?: boolean }>();
const pointers = new Map<number, string>();
const thrust = [
  {
    code: 'KeyW',
    label: 'Thrust up',
    relativeLabel: 'Thrust forward',
    symbol: '↑',
    position: 'forward',
  },
  {
    code: 'KeyA',
    label: 'Thrust left',
    relativeLabel: 'Steer left',
    symbol: '←',
    position: 'left',
  },
  {
    code: 'KeyS',
    label: 'Thrust down',
    relativeLabel: 'Reverse thrust',
    symbol: '↓',
    position: 'backward',
  },
  {
    code: 'KeyD',
    label: 'Thrust right',
    relativeLabel: 'Steer right',
    symbol: '→',
    position: 'right',
  },
];
function releaseAll(): void {
  for (const code of new Set(pointers.values())) emit('flightKey', code, false);
  pointers.clear();
}
function press(event: globalThis.PointerEvent, code: string): void {
  if (event.button !== 0 || !(event.currentTarget instanceof window.HTMLElement)) return;
  event.preventDefault();
  event.currentTarget.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, code);
  emit('flightKey', code, true);
}
function release(event: globalThis.PointerEvent): void {
  const code = pointers.get(event.pointerId);
  pointers.delete(event.pointerId);
  if (code && ![...pointers.values()].includes(code)) emit('flightKey', code, false);
}
function turnClick(event: globalThis.MouseEvent, direction: -1 | 1): void {
  if (event.detail === 0) emit('turn', direction);
}
function brake(): void {
  releaseAll();
  emit('flightKey', 'Space', true);
  emit('flightKey', 'Space', false);
}
function visibility(): void {
  if (window.document.hidden) releaseAll();
}
onMounted(() => {
  window.addEventListener('blur', releaseAll);
  window.document.addEventListener('visibilitychange', visibility);
});
onUnmounted(() => {
  releaseAll();
  window.removeEventListener('blur', releaseAll);
  window.document.removeEventListener('visibilitychange', visibility);
});
</script>
<template>
  <section
    class="touch-flight"
    aria-label="Touch flight controls"
    @contextmenu.prevent
  >
    <div
      class="turns"
    >
      <button
        type="button"
        aria-label="Turn ship left"
        @pointerdown="press($event, 'KeyQ')"
        @pointerup="release"
        @pointercancel="release"
        @lostpointercapture="release"
        @click="turnClick($event, -1)"
      >
        ↶
      </button>
      <button
        type="button"
        aria-label="Turn ship right"
        @pointerdown="press($event, 'KeyE')"
        @pointerup="release"
        @pointercancel="release"
        @lostpointercapture="release"
        @click="turnClick($event, 1)"
      >
        ↷
      </button>
    </div>
    <div
      class="thrust-pad"
    >
      <button
        v-for="direction in thrust"
        :key="direction.code"
        type="button"
        :class="direction.position"
        :aria-label="props.shipRelative ? direction.relativeLabel : direction.label"
        @pointerdown="press($event, direction.code)"
        @pointerup="release"
        @pointercancel="release"
        @lostpointercapture="release"
      >
        {{ direction.symbol }}
      </button>
      <button
        class="brake"
        type="button"
        aria-label="Brake ship"
        @pointerdown.prevent="brake"
        @click="brake"
      >
        Brake
      </button>
    </div>
  </section>
</template>
<style scoped>
.touch-flight {
  display: none;
  position: absolute;
  left: max(10px, env(safe-area-inset-left));
  bottom: calc(132px + env(safe-area-inset-bottom));
  z-index: 30;
  width: 132px;
  grid-template-columns: repeat(3, 44px);
  grid-template-rows: repeat(3, 44px);
  color: #e1eeedb8;
  pointer-events: none;
  user-select: none;
}
button {
  width: 44px;
  height: 44px;
  appearance: none;
  padding: 0;
  border: 0;
  border-radius: 50%;
  box-shadow: none;
  background: #14232c24;
  color: inherit;
  font-size: 22px;
  text-shadow: 0 1px 3px #000b;
  pointer-events: auto;
  touch-action: none;
}
button:active {
  background: #7eabb44d;
  color: #f0fffc;
}
button:focus-visible {
  outline: 2px solid #e6cf8f;
  outline-offset: -3px;
}
.turns,
.thrust-pad {
  display: contents;
}
.turns button:first-child {
  grid-area: 1 / 1;
}
.turns button:last-child {
  grid-area: 1 / 3;
}
.forward {
  grid-area: 1 / 2;
}
.left {
  grid-area: 2 / 1;
}
.right {
  grid-area: 2 / 3;
}
.backward {
  grid-area: 3 / 2;
}
.brake {
  grid-area: 2 / 2;
  font-size: 10px;
}
@media (any-pointer: coarse), (max-width: 900px) {
  .touch-flight {
    display: grid;
  }
}
@media (max-height: 430px) {
  .touch-flight {
    left: auto;
    right: max(10px, env(safe-area-inset-right));
    bottom: calc(120px + env(safe-area-inset-bottom));
  }
}
</style>
