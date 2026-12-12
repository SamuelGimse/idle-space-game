<script setup lang="ts">
import {
  default as cannonImage,
} from '../assets/mining/cannonBase.png';
import type {
  CrewSession,
} from '../sim/session.ts';
import type {
  BowCannonId,
} from '../sim/shipGeometry.ts';
import {
  default as EquipmentLevel,
} from './EquipmentLevel.vue';

defineProps<{
  mining: NonNullable<CrewSession['miningReadout']>;
  selected: BowCannonId | null;
}>();
const emit = defineEmits<{ select: [id: BowCannonId] }>();

function label(id: BowCannonId): string {
  return id === 'cannon-port' ? 'Port cannon' : 'Starboard cannon';
}
</script>

<template>
  <aside
    class="gun-rack"
    aria-label="Bow cannons"
  >
    <button
      v-for="mount in mining.bowCannons"
      :key="mount.id"
      type="button"
      class="gun-card"
      :aria-label="label(mount.id)"
      :aria-pressed="selected === mount.id"
      :class="{ damaged: mount.damaged }"
      @click="emit('select', mount.id)"
    >
      <span
        class="image"
      ><img
        :src="cannonImage"
        alt=""
      ></span>
      <span
        class="gun-info"
      >
        <strong>{{ label(mount.id) }}</strong>
        <EquipmentLevel
          :level="mining.cannon.level"
          :maximum="mining.cannonMaxLevel"
        />
        <small><i
          aria-hidden="true"
        />{{ mount.damaged ? 'Damaged' : 'Ready' }} ·
          {{ mount.forward ? 'Fore' : 'Aft' }}</small>
      </span>
    </button>
  </aside>
</template>

<style scoped>
.gun-rack {
  position: absolute;
  inset: var(--radar-top) var(--edge-right) auto auto;
  width: min(190px, 41vw);
  max-height: 37dvh;
  overflow-y: auto;
  display: grid;
  gap: 5px;
  z-index: 2;
}
.gun-card {
  display: grid;
  grid-template-columns: minmax(22px, 25%) minmax(0, 1fr);
  align-items: center;
  gap: 5px;
  min-height: 46px;
  padding: 4px;
  text-align: left;
  font: inherit;
  color: #f3d4ac;
  background: #171c22;
  border: 1px solid #66594d;
  box-shadow: inset 0 -2px #111318;
}
.gun-card:hover,
.gun-card[aria-pressed='true'] {
  border-color: #b7d9c0;
  background: #233433;
}
.image {
  display: grid;
  place-items: center;
  height: 100%;
  min-height: 30px;
  background: repeating-linear-gradient(0deg, #151b21 0 6px, #253039 6px 7px);
  border: 1px solid #555854;
}
img {
  width: 100%;
  height: 29px;
  object-fit: contain;
  image-rendering: pixelated;
}
.gun-info {
  display: grid;
  min-width: 0;
  gap: 3px;
}
.gun-info strong {
  font-size: 12px;
  line-height: 1;
}
.gun-info small {
  color: #bbc1af;
  font-size: 10px;
  white-space: nowrap;
}
small i {
  display: inline-block;
  width: 5px;
  height: 5px;
  margin-inline-end: 3px;
  background: #8bceab;
}
.damaged small i {
  background: #f3886a;
}
.gun-info :deep(.rail i) {
  width: clamp(3px, 0.6vw, 6px);
}
</style>
