<script setup lang="ts">
import {
  onMounted,
  onUnmounted,
} from 'vue';

const emit = defineEmits<{
  flightKey: [code: string, down: boolean];
  turn: [direction: -1 | 1];
}>();
const pointers = new Map<number, string>();
const thrust = [
  { code: 'KeyW', label: 'Thrust up', symbol: '↑', position: 'forward' },
  { code: 'KeyA', label: 'Thrust left', symbol: '←', position: 'left' },
  { code: 'KeyS', label: 'Thrust down', symbol: '↓', position: 'backward' },
  { code: 'KeyD', label: 'Thrust right', symbol: '→', position: 'right' },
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
        @pointerdown.left.prevent="emit('turn', -1)"
        @click="turnClick($event, -1)"
      >
        ↶
      </button>
      <span>Steer</span>
      <button
        type="button"
        aria-label="Turn ship right"
        @pointerdown.left.prevent="emit('turn', 1)"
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
        :aria-label="direction.label"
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
  width: 154px;
  padding: 5px;
  border: 1px solid #637d84;
  border-radius: 8px;
  background: #101d29ed;
  color: #e1eeed;
  user-select: none;
  touch-action: none;
}
button {
  min-width: 44px;
  min-height: 44px;
  padding: 0;
  border: 1px solid #617e8a;
  border-radius: 5px;
  background: #223943;
  color: inherit;
  font-size: 23px;
  touch-action: none;
}
button:active {
  background: #476471;
}
button:focus-visible {
  outline: 2px solid #e6cf8f;
}
.turns {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}
.turns span {
  font-size: 11px;
}
.thrust-pad {
  display: grid;
  grid-template-columns: repeat(3, 48px);
  grid-template-rows: repeat(3, 44px);
  gap: 2px;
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
  font-size: 11px;
}
@media (any-pointer: coarse), (max-width: 900px) {
  .touch-flight {
    display: block;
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
