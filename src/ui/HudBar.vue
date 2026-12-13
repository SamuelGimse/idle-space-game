<script setup lang="ts">
defineProps<{ docked: boolean }>();
</script>

<template>
  <div
    v-if="docked"
    class="bar-content"
  >
    <slot />
  </div>
  <slot
    v-else
  />
</template>

<style scoped>
.bar-content {
  min-width: 0;
  max-height: var(--hud-content-limit);
  overflow: auto;
  overscroll-behavior: contain;
  touch-action: pan-y;
}
</style>
