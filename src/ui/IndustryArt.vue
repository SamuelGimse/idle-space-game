<script setup lang="ts">
import {
  computed,
} from 'vue';

import {
  default as chair,
} from '../assets/domestic/homeChair.png';
import {
  default as shelf,
} from '../assets/domestic/homeShelf.png';
import {
  default as stereo,
} from '../assets/domestic/stereoL1.png';
import {
  default as screen,
} from '../assets/domestic/televisionL1.png';
import {
  default as specialAtlas,
} from '../assets/industry/computers-relics-v2.png?inline';
import {
  default as machinesAtlas,
} from '../assets/industry/machines-v2.png?inline';
import {
  default as originalsAtlas,
} from '../assets/industry/original-robots-v1.png?inline';
import {
  default as robotsAtlas,
} from '../assets/industry/robots-v2.png?inline';
import {
  default as roomsAtlas,
} from '../assets/industry/rooms-home-v2.png?inline';
import {
  default as cannon,
} from '../assets/mining/cannonBase.png';
import {
  default as magnet,
} from '../assets/mining/magnetPort.png';
import {
  default as fabricator,
} from '../assets/restoration/fabricatorL1.png';
import {
  default as garden,
} from '../assets/restoration/gardenL1.png';
import {
  default as collector,
} from '../assets/restoration/gasCollectorL1.png';
import {
  default as lab,
} from '../assets/restoration/researchLabL1.png';
import {
  default as charger,
} from '../assets/restoration/robotChargerL1.png';
import {
  default as suit,
} from '../assets/restoration/suitL1.png';
import {
  default as robot,
} from '../assets/robots/pip-v2.png';
import {
  default as bed,
} from '../assets/v1/bed.png';
import {
  default as coffin,
} from '../assets/v1/blackHoleStorageCoffin.png';
import {
  default as coffee,
} from '../assets/v1/coffeeMachine.png';
import {
  default as reactor,
} from '../assets/v1/driveReactor.png';
import {
  default as furnace,
} from '../assets/v2/starterFurnace.png';
import {
  default as computer,
} from '../assets/v21/shipComputerL1.png';
import {
  industrySprite,
} from '../content/industryArt.ts';
import type {
  MaterialId,
} from '../content/materials.ts';
import {
  default as MaterialIcon,
} from './MaterialIcon.vue';

const props = defineProps<{
  kind: string;
  identity?: string | undefined;
  material?: MaterialId | undefined;
  level?: number;
}>();
const sprite = computed(() => industrySprite(props.kind, props.level, props.identity));
const slot = computed(() => sprite.value?.index ?? null);
const atlases = {
  industryOriginalRobots: originalsAtlas,
  industrySpecial: specialAtlas,
  industryRobots: robotsAtlas,
  industryRooms: roomsAtlas,
  industryMachines: machinesAtlas,
};
const atlasSource = computed(() => atlases[sprite.value?.atlas ?? 'industryMachines']);
const atlasWidth = computed(() => sprite.value?.width ?? 1254);
const atlasHeight = computed(() => sprite.value?.height ?? 1254);
const atlasViewBox = computed(() => {
  const columns = sprite.value?.columns ?? 8;
  const rows = sprite.value?.rows ?? 8;
  const size = atlasWidth.value / columns;
  const height = atlasHeight.value / rows;
  const index = slot.value ?? 0;
  const inset = sprite.value?.atlas === 'industryOriginalRobots' ? 0 : 2;
  return `${(index % columns) * size + inset} ${Math.floor(index / columns) * height + inset} ${size - inset * 2} ${height - inset * 2}`;
});
const family = computed(() => {
  const name = props.kind.toLowerCase();
  if (/solar|prism array/.test(name)) return 'solar';
  if (/battery/.test(name)) return 'battery';
  return 'sprite';
});
const source = computed(() => {
  const name = props.kind.toLowerCase();
  if (/furnace|smelt/.test(name)) return furnace;
  if (/cannon|turret|laser|cutter/.test(name)) return cannon;
  if (/magnetic|precision collector/.test(name)) return magnet;
  if (/scoop|tank|refinery|pipe|star collector/.test(name)) return collector;
  if (/bot|robot|drone/.test(name)) return robot;
  if (/charger/.test(name)) return charger;
  if (/research|echo|relic|lens|lab|radar|scanner/.test(name)) return lab;
  if (/engine|reactor|fission|fusion|warp|rig/.test(name)) return reactor;
  if (/suit|tool/.test(name)) return suit;
  if (/computer|processor|screen/.test(name)) return computer;
  if (/museum|photo|archive/.test(name)) return shelf;
  if (/bunk|cabin/.test(name)) return bed;
  if (/coffee/.test(name)) return coffee;
  if (/speaker/.test(name)) return stereo;
  if (/wall screen/.test(name)) return screen;
  if (/home|lounge/.test(name)) return chair;
  if (/garden|greenhouse/.test(name)) return garden;
  if (/hull|room|bay|cargo|storage/.test(name)) return coffin;
  return fabricator;
});
</script>

<template>
  <span
    class="industry-art"
    role="img"
    :aria-label="material ? undefined : kind"
  >
    <MaterialIcon
      v-if="material"
      :material="material"
    />
    <svg
      v-else-if="slot !== null"
      :viewBox="atlasViewBox"
      aria-hidden="true"
    >
      <image
        :href="atlasSource"
        :width="atlasWidth"
        :height="atlasHeight"
      />
    </svg>
    <svg
      v-else-if="family === 'solar'"
      viewBox="0 0 64 48"
      aria-hidden="true"
      shape-rendering="crispEdges"
    >
      <path
        d="M29 8h6v32h-6zM8 19h48v7H8z"
        fill="#786347"
      />
      <path
        d="M1 7h24v30H1zM39 7h24v30H39z"
        fill="#9d9b83"
      />
      <path
        d="M3 9h20v26H3zM41 9h20v26H41z"
        fill="#25414b"
      />
      <path
        d="M5 11h6v6H5zM14 11h7v6h-7zM5 20h6v5H5zM14 20h7v5h-7zM5 28h6v5H5zM14 28h7v5h-7zM43 11h6v6h-6zM52 11h7v6h-7zM43 20h6v5h-6zM52 20h7v5h-7zM43 28h6v5h-6zM52 28h7v5h-7z"
        fill="#4c7c89"
      />
      <path
        d="M30 4h4v5h-4zM27 40h10v4H27z"
        fill="#bf9870"
      />
    </svg>
    <svg
      v-else-if="family === 'battery'"
      viewBox="0 0 48 48"
      aria-hidden="true"
      shape-rendering="crispEdges"
    >
      <path
        d="M8 8h32v34H8z"
        fill="#73644f"
      />
      <path
        d="M10 10h28v28H10z"
        fill="#292b32"
      />
      <path
        d="M12 4h6v5h-6zM30 4h6v5h-6zM6 40h36v4H6z"
        fill="#b4a58c"
      />
      <path
        d="M13 13h8v21h-8zM26 13h8v21h-8z"
        fill="#5a8078"
      />
      <path
        d="M15 16h4v4h-4zM15 23h4v4h-4zM28 16h4v4h-4zM28 23h4v4h-4z"
        fill="#b0d4a4"
      />
      <path
        d="M13 36h4v2h-4zM31 36h3v2h-3z"
        fill="#d6a16c"
      />
    </svg>
    <svg
      v-else-if="source === robot"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <image
        :href="robot"
        width="96"
        height="864"
      />
    </svg>
    <img
      v-else
      :src="source"
      alt=""
      draggable="false"
    >
  </span>
</template>

<style scoped>
.industry-art {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  flex-shrink: 0;
}
.industry-art img,
.industry-art svg {
  max-width: 100%;
  max-height: 100%;
  width: 100%;
  height: 100%;
  object-fit: contain;
  image-rendering: pixelated;
  filter: drop-shadow(0 3px 0 #0008);
}
.industry-art :deep(.material-icon) {
  width: 40px;
  height: 40px;
  image-rendering: pixelated;
}
</style>
