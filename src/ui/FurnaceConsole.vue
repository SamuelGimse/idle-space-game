<script setup lang="ts">
import {
  computed,
} from 'vue';

import {
  default as ingotIcon,
} from '../assets/items/stockIronIngot.png';
import {
  default as oreIcon,
} from '../assets/items/stockIronOre.png';
import {
  default as furnaceSprite,
} from '../assets/v2/furnaceL1.png';
import {
  default as furnaceEmission,
} from '../assets/v2/furnaceL1Emit.png';
import {
  default as starterFurnaceSprite,
} from '../assets/v2/starterFurnace.png';
import {
  default as starterFurnaceEmission,
} from '../assets/v2/starterFurnaceEmit.png';
import type {
  CrewSession,
} from '../sim/session.ts';

const props = defineProps<{
  furnace: CrewSession['furnaceReadout'];
  compact?: boolean;
  reducedEffects?: boolean;
}>();
const hot = computed(() => props.furnace.state === 'Smelting' && props.furnace.supplied > 0);
const damaged = computed(() => props.furnace.condition === 'Damaged');
const offline = computed(() => props.furnace.condition === 'Unrestored');
const phase = computed(() => (offline.value ? 'Offline' : props.furnace.state));
const progress = computed(() => (damaged.value ? props.furnace.repair : props.furnace.progress));
const chargeName = computed(() => props.furnace.charge?.input ?? 'ironOre');
const outputName = computed(() => props.furnace.charge?.output ?? 'ironBar');
const cells = 12;
</script>

<template>
  <section
    class="furnace-console"
    :class="{ compact, hot, damaged, offline }"
    aria-label="Furnace chamber"
  >
    <header>
      <i
        aria-hidden="true"
      />
      <strong>{{ phase }}</strong>
      <small
        v-if="furnace.demand"
      >{{ furnace.supplied }}/{{ furnace.demand }} W</small>
    </header>
    <div
      class="furnace-bay"
    >
      <div
        class="feed"
        :class="[chargeName, { loaded: furnace.ore > 0 }]"
        :aria-label="`Furnace input ${furnace.ore} ore`"
        role="img"
      >
        <img
          :src="oreIcon"
          alt=""
        >
        <strong>{{ furnace.ore }}</strong>
      </div>
      <div
        class="machine"
      >
        <img
          :src="compact ? starterFurnaceSprite : furnaceSprite"
          alt=""
        >
        <img
          v-if="hot"
          class="emission"
          :class="{ animated: !reducedEffects }"
          :src="compact ? starterFurnaceEmission : furnaceEmission"
          alt=""
        >
      </div>
      <div
        class="feed"
        :class="[outputName, { loaded: furnace.bars > 0 }]"
        :aria-label="`Furnace output ${furnace.bars} bars`"
        role="img"
      >
        <img
          :src="ingotIcon"
          alt=""
        >
        <strong>{{ furnace.bars }}</strong>
      </div>
    </div>
    <div
      class="chamber-meter"
    >
      <progress
        :value="progress"
        :max="1"
        :aria-label="damaged ? 'Repair' : 'Process'"
      />
      <i
        v-for="cell in cells"
        :key="cell"
        :class="{ lit: cell <= Math.ceil(progress * cells) }"
        aria-hidden="true"
      />
    </div>
  </section>
</template>

<style scoped>
.furnace-console {
  display: grid;
  gap: 4px;
  min-width: 0;
  padding: 5px;
  border: 1px solid #775843;
  background: #211d20;
  box-shadow: inset 0 0 0 2px #110e14;
  break-inside: avoid;
}
header {
  display: flex;
  align-items: center;
  gap: 5px;
  color: #ffcd98;
  font-size: 12px;
  line-height: 1;
}
header i {
  width: 6px;
  height: 6px;
  background: #775e4c;
  box-shadow: inset 0 1px #d0a883;
}
.hot header i {
  background: #ffab66;
  box-shadow: 0 0 8px #e8754788;
}
.damaged header i {
  background: #ed7d66;
}
header small {
  margin-inline-start: auto;
  color: #c5a88c;
  white-space: nowrap;
}
.furnace-bay {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(47px, 1.65fr) minmax(0, 1fr);
  gap: 5px;
  padding: 3px 5px;
  align-items: center;
  background:
    linear-gradient(0deg, #332522 2px, transparent 2px 100%),
    repeating-linear-gradient(90deg, #151916 0 2px, #1d1d1b 2px 14px);
  border: 1px solid #433f39;
}
.feed {
  display: flex;
  place-content: center;
  align-items: center;
  gap: 3px;
  padding: 2px;
  color: #b5c8bc;
  border: 1px solid #41443c;
  background: #101317;
  box-shadow: inset 0 2px #080a0d;
}
.feed img {
  inline-size: clamp(14px, 2.7vw, 27px);
  max-inline-size: 58%;
  image-rendering: pixelated;
  opacity: 0.32;
}
.feed.loaded {
  border-color: #768069;
  color: #def6ca;
}
.feed.loaded img {
  opacity: 1;
}
.feed:is(.copperOre, .copperBar) img {
  filter: sepia(1) saturate(1.65);
}
.feed:is(.titaniumOre, .titaniumBar) img {
  filter: sepia(1) hue-rotate(153deg) saturate(1.4);
}
.machine {
  display: grid;
  position: relative;
  justify-content: center;
  background: radial-gradient(ellipse at center, #51443899, transparent 70%);
}
.machine img {
  grid-area: 1 / 1;
  image-rendering: pixelated;
  height: 72px;
  width: auto;
}
.compact .machine img {
  height: 59px;
}
.offline .machine {
  filter: grayscale(0.75) brightness(0.58);
}
.hot .machine {
  background: radial-gradient(ellipse at center, #9c522b99, transparent 72%);
}
.machine .emission {
  filter: drop-shadow(0 0 3px #ff7838);
}
.emission.animated {
  animation: chamber 650ms steps(3, end) alternate infinite;
}
@keyframes chamber {
  from {
    opacity: 0.66;
  }
  to {
    opacity: 1;
  }
}
.chamber-meter {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 2px;
  padding: 2px;
  background: #0f1016;
}
progress {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.chamber-meter i {
  height: 4px;
  background: #45342f;
}
.chamber-meter i.lit {
  background: #e79a63;
}
.damaged .chamber-meter i.lit {
  background: #d6be71;
}
@media (max-height: 500px) {
  .compact .machine img {
    height: 35px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .emission.animated {
    animation: none;
  }
}
</style>
