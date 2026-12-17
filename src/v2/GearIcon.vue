<script setup lang="ts">
import {
  gearViewBox,
} from './gearArt.ts';
import type {
  LevelChoice,
} from './survival.ts';
defineProps<{ gear: LevelChoice }>();
</script>
<template>
  <svg
    aria-hidden="true"
    class="gear-icon"
    :viewBox="gearViewBox(gear)"
  >
    <use
      href="#survival-gear"
    />
  </svg>
</template>
<style scoped>
.gear-icon {
  display: inline-block;
  flex: none;
  width: 48px;
  aspect-ratio: 1;
  overflow: hidden;
  height: auto;
}
</style>
