<script setup lang="ts">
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
import type {
  MaterialId,
} from '../sim/inventory.ts';

const icons: Record<MaterialId, string> = {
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

defineProps<{ material: MaterialId }>();
</script>

<template>
  <img
    class="material-icon"
    :class="material"
    :src="icons[material]"
    alt=""
    aria-hidden="true"
  >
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
