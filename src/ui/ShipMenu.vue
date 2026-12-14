<script setup lang="ts">
import {
  nextTick,
  ref,
  watch,
} from 'vue';

import {
  default as PixelIcon,
} from './PixelIcon.vue';

defineProps<{
  compact: boolean;
  radarOpen: boolean;
  attention: boolean;
  flightActive?: boolean;
}>();
const emit = defineEmits<{ prepare: []; radar: [] }>();
const open = defineModel<boolean>({ default: false });
const trigger = ref<HTMLButtonElement>();
const menu = ref<HTMLDivElement>();

async function toggle(): Promise<void> {
  if (open.value) {
    open.value = false;
    return;
  }
  emit('prepare');
  open.value = true;
  await nextTick();
  menu.value?.querySelector<HTMLButtonElement>('button')?.focus();
}

watch(open, async (visible) => {
  if (visible) return;
  const restoreFocus = menu.value?.contains(window.document.activeElement);
  await nextTick();
  if (restoreFocus) trigger.value?.focus();
});
</script>

<template>
  <template
    v-if="compact"
  >
    <button
      v-if="open"
      class="menu-backdrop"
      type="button"
      aria-label="Dismiss ship menu"
      tabindex="-1"
      @click="open = false"
    />
    <div
      v-show="open"
      id="ship-menu"
      ref="menu"
      class="ship-menu"
      role="region"
      aria-label="Ship menu"
      @keydown.esc.prevent.stop="open = false"
      @keydown.stop
    >
      <header>
        <strong>Ship</strong>
        <button
          type="button"
          aria-label="Close menu"
          @click="open = false"
        >
          <PixelIcon
            name="close"
          />
        </button>
      </header>
      <slot />
      <slot
        name="shortcuts"
      />
    </div>
    <nav
      class="quick-controls"
      :class="{ 'flight-active': flightActive }"
      aria-label="Quick controls"
    >
      <slot
        name="instrument"
      />
      <button
        type="button"
        :aria-pressed="radarOpen"
        @click="emit('radar')"
      >
        <PixelIcon
          name="radar"
        />Radar
      </button>
      <slot
        name="flight"
      />
      <button
        ref="trigger"
        type="button"
        :class="{ attention }"
        :aria-expanded="open"
        aria-label="Menu"
        aria-controls="ship-menu"
        @click="toggle"
        @keydown.esc.prevent.stop="open = false"
      >
        <span
          aria-hidden="true"
        >☰</span><span
          class="menu-label"
        >Menu</span>
        <span
          v-if="attention"
          class="sr-only"
        >
          · Crew needs attention</span>
      </button>
    </nav>
  </template>
  <slot
    v-else
  />
</template>

<style scoped>
.quick-controls {
  position: absolute;
  inset: auto auto max(12px, env(safe-area-inset-bottom)) 50%;
  transform: translateX(-50%);
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 8px;
}
.quick-controls.flight-active {
  display: grid;
  grid-template-columns: minmax(72px, 1fr) 154px 44px;
  width: min(390px, calc(100% - var(--edge-left) - var(--edge-right)));
}
.flight-active :slotted(.flight-instrument) {
  grid-column: 1 / -1;
}
.flight-active .menu-label {
  display: none;
}
button,
:slotted(.manual-toggle) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 44px;
  min-height: 44px;
  padding: 6px 12px;
  color: #e4d4bc;
  background: #131c23f5;
  border: 1px solid #68736b;
  border-radius: 5px;
  font-size: 13px;
}
.flight-active > button:last-child {
  padding-inline: 0;
}
:slotted(.manual-toggle) {
  width: 154px;
  font-size: 12px;
}
button:hover,
button[aria-expanded='true'],
button[aria-pressed='true'],
:slotted(.manual-toggle:hover),
:slotted(.manual-toggle[aria-pressed='true']) {
  color: #dcffe9;
  border-color: #81bca7;
}
.attention {
  border-color: #ff9670;
}
.menu-backdrop {
  position: absolute;
  inset: 0;
  z-index: 3;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: #02070b44;
  touch-action: none;
}
.ship-menu {
  position: absolute;
  inset: auto var(--edge-right) calc(60px + env(safe-area-inset-bottom)) auto;
  z-index: 4;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
  width: min(360px, calc(100% - var(--edge-left) - var(--edge-right)));
  max-height: calc(100dvh - var(--edge-top) - 72px - env(safe-area-inset-bottom));
  overflow-y: auto;
  overscroll-behavior: contain;
  touch-action: pan-y;
  padding: 8px;
  color: #e4d4bc;
  background: #111a21fa;
  border: 1px solid #68736b;
  border-radius: 7px;
  box-shadow: 0 4px 20px #0008;
}
.ship-menu > * {
  min-width: 0;
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>
