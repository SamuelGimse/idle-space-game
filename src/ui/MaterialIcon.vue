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
const outline = computed(() =>
  ['glass', 'prismGlass', 'solarCell', 'circuit', 'brokenBoard'].includes(props.material)
    ? 'M2 2H13V13H2Z'
    : ['frame', 'heatSink', 'driveUnit', 'phaseLens', 'fluxCoil'].includes(props.material)
      ? 'M2 3H13V12H2ZM5 5V10H10V5Z'
      : 'M4 1H11V3H13V13H2V3H4Z');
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
