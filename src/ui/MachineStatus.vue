<script setup lang="ts">
import {
  computed,
} from 'vue';

import {
  default as cannon,
} from '../assets/mining/cannonConsole.png';
import {
  default as collector,
} from '../assets/mining/magnetFloor.png';
import {
  default as charger,
} from '../assets/restoration/robotChargerL1.png';
import {
  default as suit,
} from '../assets/restoration/suitL1.png';
import {
  default as reactor,
} from '../assets/v21/shipComputerL1.png';

const images = { cannon, collector, suit, charger, reactor };
const props = defineProps<{
  machine: keyof typeof images;
  state: string;
  powered?: boolean;
  value?: number;
  maximum?: number | undefined;
  meter?: string;
}>();
const lit = computed(() => Math.ceil(10 * Math.min(1, (props.value ?? 0) / (props.maximum || 1))));
</script>

<template>
  <div
    class="machine-status"
    :class="{ powered }"
  >
    <div
      class="machine-picture"
    >
      <img
        :src="images[machine]"
        alt=""
      >
    </div>
    <div
      class="status-main"
    >
      <strong><i
        aria-hidden="true"
      />{{ state }}</strong>
      <div
        v-if="value !== undefined && maximum && meter"
        class="machine-bank"
        role="img"
        :aria-label="`${meter} ${value} of ${maximum}`"
      >
        <i
          v-for="segment in 10"
          :key="segment"
          :class="{ lit: segment <= lit }"
          aria-hidden="true"
        />
      </div>
      <slot />
    </div>
  </div>
</template>

<style scoped>
.machine-status {
  display: flex;
  align-items: center;
  gap: 7px;
  width: max-content;
  max-width: 100%;
  min-height: 39px;
  padding: 3px 6px 3px 3px;
  border: 1px solid #5f5045;
  background: #201c20;
  break-inside: avoid;
}
.machine-picture {
  display: grid;
  place-items: center;
  flex: 0 0 33px;
  height: 33px;
  border: 1px solid #4a4f49;
  background: repeating-linear-gradient(0deg, #161e20 0 5px, #1c2726 5px 6px);
}
.machine-picture img {
  object-fit: contain;
  width: 29px;
  height: 29px;
  image-rendering: pixelated;
}
.status-main {
  display: grid;
  gap: 3px;
  min-width: 0;
}
strong {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: #efcfad;
}
strong i {
  width: 6px;
  height: 6px;
  background: #85614b;
}
.powered strong i {
  background: #8cdfaf;
  box-shadow: 0 0 6px #7addac8c;
}
.machine-bank {
  display: flex;
  gap: 2px;
}
.machine-bank i {
  width: 5px;
  height: 5px;
  background: #3b4545;
}
.machine-bank i.lit {
  background: #91ccb5;
}
</style>
