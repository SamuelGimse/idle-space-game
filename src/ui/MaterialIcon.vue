<script setup lang="ts">
import {
  computed,
} from 'vue';

import {
  default as atlas,
} from '../assets/industry/items-robots-v1.png?inline';
import {
  default as controlCore,
} from '../assets/items/stockControlCore.svg';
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
import {
  default as servoMotor,
} from '../assets/items/stockServoMotor.svg';
import {
  itemAtlasColumns,
  itemAtlasSize,
  materialArtNames,
} from '../content/industryArt.ts';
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
  servoMotor,
  controlCore,
};

const props = defineProps<{ material: MaterialId }>();
const index = computed(() => (materialArtNames as readonly string[]).indexOf(props.material));
const viewBox = computed(() => {
  const size = itemAtlasSize / itemAtlasColumns;
  return `${(index.value % itemAtlasColumns) * size + 2} ${Math.floor(index.value / itemAtlasColumns) * size + 2} ${size - 4} ${size - 4}`;
});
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
    :viewBox="viewBox"
    aria-hidden="true"
    shape-rendering="crispEdges"
  >
    <image
      :href="atlas"
      :width="itemAtlasSize"
      :height="itemAtlasSize"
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
