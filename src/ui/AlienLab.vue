<script setup lang="ts">
import {
  computed,
  useTemplateRef,
  watchEffect,
} from 'vue';

import {
  paintAlienConsole,
} from '../render/alienLabArt.ts';
import type {
  CrewSession,
} from '../sim/session.ts';
import {
  default as PixelIcon,
} from './PixelIcon.vue';
import {
  default as ReadoutGauge,
} from './ReadoutGauge.vue';

const props = defineProps<{ lab: CrewSession['alienReadout'] }>();
const consoleCanvas = useTemplateRef<HTMLCanvasElement>('consoleCanvas');
const slots = computed(() => {
  const equipped = props.lab.samples.filter((sample) => sample.active);
  return Array.from({ length: props.lab.slots }, (_, index) => ({
    index,
    sample: equipped[index],
  }));
});
watchEffect(() => {
  const c = consoleCanvas.value?.getContext('2d');
  if (!c) return;
  c.imageSmoothingEnabled = false;
  paintAlienConsole(c, (props.lab.current?.progress ?? 0) / 60, props.lab.used);
});
const emit = defineEmits<{ analyze: [id: string]; activate: [id: string] }>();
const stats = { engineering: 'Build speed', mechanics: 'Repair speed', farming: 'Crop growth' };
</script>

<template>
  <section
    class="alien-lab"
    aria-label="Alien Research Lab"
  >
    <header>
      <PixelIcon
        name="radar"
      />
      <strong>{{ lab.used }} / {{ lab.slots }} active samples</strong>
      <small>Next slot L{{ lab.nextSlotLevel }}</small>
      <ol
        class="sample-slots"
        aria-label="Active specimen slots"
      >
        <li
          v-for="slot in slots"
          :key="slot.index"
          :class="{ filled: !!slot.sample }"
          :title="slot.sample?.name ?? 'Empty active slot'"
        >
          <PixelIcon
            :name="slot.sample ? 'plant' : 'grid'"
          />
        </li>
      </ol>
    </header>
    <div
      class="lab-console"
      :class="{ researching: !!lab.current }"
    >
      <canvas
        ref="consoleCanvas"
        width="256"
        height="112"
        role="img"
        aria-label="Alien laboratory specimen chamber, microscope and sealed sample storage"
      />
      <i
        v-if="lab.current"
        class="scan-line"
        aria-hidden="true"
      />
      <span
        class="console-status"
      >{{
        !lab.labBuilt ? 'Lab offline' : lab.current ? 'Sample analysis' : 'Ready'
      }}</span>
    </div>
    <small
      v-if="!lab.labBuilt"
      class="lab-notice"
    >Build Alien Research Lab from Construction PC → Modules.</small>
    <ReadoutGauge
      v-if="lab.current"
      class="analysis-meter"
      label="Sample analysis"
      :value="lab.current.progress"
      :maximum="60"
      :description="`${Math.floor((lab.current.progress / 60) * 100)}%`"
    />
    <small
      v-if="lab.samples.length === 0"
      class="empty-samples"
    >Collect biological samples by EVA from Radar → Deep Space.</small>
    <ul
      class="sample-library"
    >
      <li
        v-for="sample in lab.samples"
        :key="sample.id"
        :class="[sample.stat, { active: sample.active }]"
      >
        <div
          class="specimen"
          aria-hidden="true"
        >
          <i />
        </div>
        <strong>{{ sample.name }}</strong>
        <small>+{{ sample.bonus }}% {{ stats[sample.stat] }}</small>
        <button
          v-if="sample.analyzed"
          type="button"
          :aria-pressed="sample.active"
          :disabled="!sample.active && lab.used >= lab.slots"
          @click="emit('activate', sample.id)"
        >
          {{ sample.active ? 'Deactivate' : 'Activate' }}
        </button>
        <button
          v-else
          type="button"
          :disabled="!lab.labBuilt || !!lab.current"
          @click="emit('analyze', sample.id)"
        >
          {{ lab.current?.id === sample.id ? 'Analyzing' : 'Analyze · 60 s' }}
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.alien-lab {
  display: grid;
  grid-template-columns: minmax(200px, 280px) minmax(0, 1fr);
  gap: 8px;
  padding: 6px;
  background: #101920;
}
header {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  color: #b8dbce;
}
header strong {
  font-size: 12px;
}
header small {
  margin-left: auto;
  color: #c2aa87;
  font-size: 11px;
}
.sample-slots {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.sample-slots li {
  display: grid;
  place-items: center;
  width: 22px;
  height: 24px;
  border: 1px solid #43535b;
  background: #17242c;
  opacity: 0.55;
}
.sample-slots li.filled {
  border-color: #8ebfa7;
  background: #2c4c43;
  opacity: 1;
}
.sample-slots svg {
  width: 13px;
  height: 13px;
}
.lab-console {
  position: relative;
  grid-column: 1;
  grid-row: 2;
  align-self: start;
  overflow: hidden;
  border: 1px solid #787268;
  border-top: 3px solid #b08c65;
  background: #14232d;
  box-shadow: inset 0 0 20px #0006;
}
canvas {
  display: block;
  width: 100%;
  aspect-ratio: 256 / 112;
  image-rendering: pixelated;
}
.console-status {
  position: absolute;
  bottom: 5px;
  right: 8px;
  padding: 2px 5px;
  font-size: 10px;
  color: #afd8c8;
  background: #101e26e8;
  border-left: 2px solid #83b79f;
}
.scan-line {
  position: absolute;
  left: 26%;
  top: 28%;
  width: 19%;
  height: 2px;
  background: #c0efd7;
  box-shadow: 0 0 9px #8eebc9;
  animation: scan 2.5s ease-in-out infinite alternate;
}
.analysis-meter {
  grid-column: 1;
  grid-row: 3;
}
.lab-notice {
  grid-column: 1 / -1;
  color: #c1b6a5;
}
.empty-samples {
  color: #aaa99e;
  font-size: 12px;
}
.sample-library {
  grid-column: 2;
  grid-row: 2 / span 3;
  align-content: start;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr));
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.sample-library li {
  --specimen-color: #a6c58e;
  display: grid;
  grid-template-columns: 26px 1fr;
  align-content: start;
  gap: 5px;
  padding: 8px;
  border: 1px solid #465b62;
  border-top: 2px solid #6c8283;
  background: linear-gradient(115deg, #21303a, #19242c);
}
.sample-library li.engineering {
  --specimen-color: #8fbfd5;
}
.sample-library li.mechanics {
  --specimen-color: #d1b08a;
}
.sample-library li.active {
  border-color: #8fbda8;
  background: linear-gradient(115deg, #2a453e, #1e302d);
}
.sample-library li strong,
.sample-library li small {
  grid-column: 2;
  font-size: 11px;
}
.sample-library li small {
  color: var(--specimen-color);
}
button {
  grid-column: 1 / -1;
  min-height: 26px;
  padding: 4px 8px;
  border: 1px solid #876e53;
  background: #302b28;
  color: #efd8b9;
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}
button:hover {
  border-color: #c4a075;
  background: #42382e;
}
button:disabled {
  opacity: 0.45;
  cursor: default;
}
button[aria-pressed='true'] {
  background: #365147;
  border-color: #97d4bd;
}
.specimen {
  grid-row: 1 / 3;
  position: relative;
  height: 33px;
  border: 2px solid #76999e;
  border-top: 4px solid #b69a72;
  border-bottom: 3px solid #7b8b87;
  background: linear-gradient(90deg, #2c474f 12%, #213d45 12% 70%, #375c60 70%);
}
.specimen i {
  position: absolute;
  inset: 7px 4px 5px;
  background: var(--specimen-color);
  box-shadow: 0 0 8px #92c29b50;
  clip-path: polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%);
}
.mechanics .specimen i {
  clip-path: polygon(0 10%, 70% 0, 100% 30%, 75% 60%, 100% 100%, 25% 80%);
}
@keyframes scan {
  to {
    top: 56%;
  }
}
@media (prefers-reduced-motion: reduce) {
  .scan-line {
    animation: none;
  }
}
@media (max-width: 600px) {
  .alien-lab {
    grid-template-columns: 1fr;
  }
  .lab-console {
    grid-row: auto;
  }
  canvas {
    height: 106px;
    object-fit: contain;
  }
  .analysis-meter,
  .sample-library {
    grid-column: 1;
    grid-row: auto;
  }
  header small {
    font-size: 10px;
  }
}
</style>
