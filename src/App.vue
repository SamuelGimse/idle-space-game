<script setup lang="ts">
import {
  onMounted,
  onUnmounted,
  ref,
  shallowRef,
} from 'vue';

import {
  loadSprites,
  type SpriteSet,
} from './render/crew.ts';
import {
  paintSpace,
} from './render/space.ts';
import {
  default as DeckView,
} from './ui/DeckView.vue';

const backdrop = ref<HTMLCanvasElement>();
const sprites = shallowRef<SpriteSet>();
const failed = ref(false);
function resize() {
  if (backdrop.value) paintSpace(backdrop.value);
}
onMounted(async () => {
  resize();
  window.addEventListener('resize', resize);
  try {
    sprites.value = await loadSprites();
  } catch (error) {
    window.console.error('Could not load game sprites.', error);
    failed.value = true;
  }
});
onUnmounted(() => window.removeEventListener('resize', resize));
</script>

<template>
  <main>
    <canvas
      ref="backdrop"
      class="space"
      aria-hidden="true"
    />
    <p
      v-if="failed"
    >
      Could not load the sprites. Reload the game to try again.
    </p>
    <DeckView
      v-else-if="sprites"
      :sprites="sprites"
    />
  </main>
</template>

<style scoped>
@font-face {
  font-family: 'Fira Code';
  font-weight: 300 700;
  font-display: swap;
  src: url('@fontsource-variable/fira-code/files/fira-code-latin-wght-normal.woff2') format('woff2');
}

:global(body) {
  margin: 0;
  background: #020307;
}

:global(*) {
  box-sizing: border-box;
}

main {
  min-height: 100dvh;
  grid-template-columns: minmax(0, 1fr);
  color: #ffe5bd;
  font:
    600 16px/1.25 'Fira Code',
    monospace;
  font-variant-ligatures: none;
  display: grid;
  place-items: center;
  isolation: isolate;
}

.space {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
  pointer-events: none;
}

main :deep(canvas),
main :deep(img) {
  image-rendering: pixelated;
  user-select: none;
}

:global(:where(main button)) {
  font: inherit;
  color: inherit;
  cursor: pointer;
  touch-action: manipulation;
}

:global(:where(main input, main select, main textarea)) {
  font-family: inherit;
}

main :deep(button:focus-visible) {
  outline: 2px solid #ffefb5;
  outline-offset: 3px;
}
</style>
