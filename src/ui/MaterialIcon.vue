<script setup lang="ts">
import {
  computed,
} from 'vue';

import {
  default as frozenSeeds,
} from '../assets/items/stockFrozenSeeds.png';
import {
  default as ironBar,
} from '../assets/items/stockIronIngot.png';
import {
  default as ironOre,
} from '../assets/items/stockIronOre.png';
import {
  default as mechanicalPart,
} from '../assets/items/stockMechanicalPart.png';
import {
  default as metalPlate,
} from '../assets/items/stockMetalPlate.png';
import {
  default as metalRod,
} from '../assets/items/stockMetalRod.png';
import type {
  MaterialId,
} from '../sim/inventory.ts';

const icons: Partial<Record<MaterialId, string>> = {
  ironOre,
  ironBar,
  scrap: ironOre,
  copperOre: ironOre,
  copperBar: ironBar,
  titaniumOre: ironOre,
  titaniumBar: ironBar,
  metalPlate,
  mechanicalPart,
  metalRod,
  frozenSeeds,
};

const props = defineProps<{ material: MaterialId }>();
const colors: Partial<Record<MaterialId, string>> = {
  silicates: '#c8bca8',
  glass: '#99d6cb',
  brokenBoard: '#678c65',
  waterIce: '#bad9f0',
  robotParts: '#ba9470',
  cloudGas: '#b89ab8',
  coreMineral: '#abd38a',
  stellarPlasma: '#efbd83',
  prismDust: '#c79bdf',
  frame: '#a48d7b',
  circuit: '#71ab8f',
  serviceKit: '#e2c38a',
  driveUnit: '#96a6b1',
  solarCell: '#799ac5',
  titaniumAlloy: '#b4b9d6',
  heatCeramic: '#c8977b',
  coolant: '#6dbdc7',
  driveFuel: '#caa65e',
  heatSink: '#ae8770',
  reactorCell: '#93c58d',
  fusionFuel: '#bc8ecf',
  fluxCoil: '#dc9d73',
  prismGlass: '#b8addf',
  phaseLens: '#cbbce8',
};
const silhouettes: Partial<Record<MaterialId, string>> = {
  frame: 'M1 2H5V4H11V2H15V14H11V12H5V14H1ZM5 6V10H11V6Z',
  glass: 'M5 1H12V3H14V10H12V13H4V11H2V5H4V3H5Z',
  circuit:
    'M4 2H6V0H7V2H9V0H10V2H12V4H14V5H12V8H14V9H12V12H10V14H9V12H7V14H6V12H4V9H2V8H4V5H2V4H4Z',
  brokenBoard: 'M3 2H12V5H10V7H13V12H5V10H2V5H4Z',
  driveUnit: 'M6 1H10V3H12V5H14V9H12V11H10V13H6V11H4V9H2V5H4V3H6ZM6 5V9H10V5Z',
  serviceKit: 'M5 1H11V4H14V13H2V4H5ZM7 3V4H9V3Z',
  solarCell: 'M3 1H13V13H3ZM5 3V5H7V3ZM9 3V5H11V3ZM5 7V9H7V7ZM9 7V9H11V7ZM5 11V12H11V11Z',
  silicates: 'M2 9L5 3H10L14 8L12 13H5Z',
  waterIce: 'M2 5L8 1L14 5L12 13H4ZM6 5V7H10V5Z',
  robotParts: 'M3 2H7V5H11V2H14V7H12V10H9V14H5V10H2V7H3Z',
  coreMineral: 'M6 1H10V4H13V9H10V14H6V11H3V6H6Z',
  prismDust: 'M7 1H9V5H13V7H15V9H11V13H7V15H5V11H1V7H5V3H7Z',
  heatCeramic: 'M1 4L5 1H12L15 5L12 12H4L1 9ZM5 4V6H11V4Z',
  titaniumAlloy: 'M1 9L4 4H12L15 8L12 13H4Z',
  heatSink: 'M2 2H4V11H5V2H7V11H8V2H10V11H11V2H13V14H2Z',
  reactorCell: 'M5 1H11V3H13V12H11V14H5V12H3V3H5ZM6 5V10H10V5Z',
  fluxCoil: 'M4 1H12V3H14V11H12V13H4V11H2V3H4ZM6 4V10H10V4Z',
  prismGlass: 'M8 1L14 6L11 13H5L2 6ZM6 5V9H10V5Z',
  phaseLens: 'M5 1H11V3H13V5H15V10H13V12H11V14H5V12H3V10H1V5H3V3H5ZM6 5V10H10V5Z',
};
const outline = computed(() => silhouettes[props.material] ?? 'M5 1H11V4H13V13H3V4H5Z');
const marks = computed(
  () => [...props.material].reduce((sum, character) => sum + character.charCodeAt(0), 0) % 7,
);
</script>

<template>
  <img
    v-if="icons[material]"
    class="material-icon"
    :class="material"
    :src="icons[material]"
    alt=""
    aria-hidden="true"
  >
  <svg
    v-else
    class="material-icon"
    viewBox="0 0 16 16"
    aria-hidden="true"
    shape-rendering="crispEdges"
  >
    <path
      :d="outline"
      fill="#221c29"
      stroke="#4a454b"
      fill-rule="evenodd"
    />
    <path
      :d="outline"
      :fill="colors[material] ?? '#bda082'"
      fill-rule="evenodd"
      transform="translate(0 -1)"
    />
    <rect
      x="4"
      y="4"
      width="7"
      height="1"
      fill="#eee1b8"
    />
    <rect
      :x="3 + marks"
      y="8"
      width="2"
      height="3"
      fill="#37323b"
    />
  </svg>
</template>

<style scoped>
.material-icon {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  object-fit: contain;
  image-rendering: pixelated;
}
.scrap {
  filter: grayscale(0.8) sepia(0.65) contrast(1.15);
}
.copperOre,
.copperBar {
  filter: sepia(0.85) saturate(1.8) hue-rotate(342deg);
}
.titaniumOre,
.titaniumBar {
  filter: sepia(0.6) saturate(1.8) hue-rotate(162deg);
}
</style>
