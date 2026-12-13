<script setup lang="ts">
import type {
  MaterialId,
} from '../sim/inventory.ts';

defineProps<{ material: MaterialId }>();
</script>

<template>
  <span
    class="material-icon"
    :class="material"
    aria-hidden="true"
  />
</template>

<style scoped>
.material-icon {
  display: inline-block;
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  background-position: center;
  background-repeat: no-repeat;
  background-size: contain;
  image-rendering: pixelated;
}
.scrap,
.ironOre,
.copperOre,
.titaniumOre {
  background-image: url('../assets/items/stockIronOre.png');
}
.ironBar,
.copperBar,
.titaniumBar {
  background-image: url('../assets/items/stockIronIngot.png');
}
.copperOre,
.copperBar {
  filter: sepia(0.85) saturate(1.8) hue-rotate(342deg);
}
.titaniumOre,
.titaniumBar {
  filter: sepia(0.6) saturate(1.8) hue-rotate(162deg);
}
.metalPlate {
  background-image: url('../assets/items/stockMetalPlate.png');
}
.mechanicalPart {
  background-image: url('../assets/items/stockMechanicalPart.png');
}
.metalRod {
  background-image: url('../assets/items/stockMetalRod.png');
}
.frozenSeeds {
  background-image: url('../assets/items/stockFrozenSeeds.png');
}
</style>
