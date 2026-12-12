<script setup lang="ts">
import {
  computed,
} from 'vue';

import type {
  CrewSession,
} from '../sim/session.ts';
import {
  default as PixelIcon,
} from './PixelIcon.vue';
import {
  default as ReadoutGauge,
} from './ReadoutGauge.vue';

type Readout = CrewSession['solarReadout'];
const props = defineProps<{
  power: Readout;
  solarEnabled: boolean;
  eva: CrewSession['evaReadout'];
}>();
const emit = defineEmits<{
  close: [];
  toggleSolar: [];
  togglePriority: [];
  repair: [];
  testFault: [];
}>();

const names = {
  smelter: 'Smelter',
  workshop: 'Workshop',
  cultivator: 'Cultivator',
  cannons: 'Cannons',
  collector: 'Collector',
  pipCharger: 'Pip charger',
  extraction: 'Extraction',
} as const satisfies Record<keyof Readout['draw'], string>;

const consumers = computed(() =>
  (Object.keys(names) as (keyof typeof names)[])
    .filter((id) => id !== 'extraction' || props.power.draw[id] > 0)
    .map((id) => ({ id, label: names[id], watts: props.power.draw[id] })));
function watts(value: number): string {
  return Math.round(value * 10) / 10 + ' W';
}
</script>

<template>
  <div
    class="power-overlay"
  >
    <section
      class="power-side sources"
      aria-label="Power sources"
    >
      <header>
        <PixelIcon
          name="power"
        />
        <strong>Power</strong>
      </header>
      <ReadoutGauge
        label="Solar generation"
        :value="power.generation"
        :maximum="power.capacity"
        :description="watts(power.generation)"
      />
      <template
        v-if="power.battery"
      >
        <ReadoutGauge
          label="Battery charge"
          :value="power.battery.percent"
          :maximum="100"
          :description="power.battery.percent + '%'"
        />
        <small>{{ power.battery.status }}</small>
      </template>
      <button
        type="button"
        :aria-pressed="solarEnabled"
        aria-label="Solar array"
        @click="emit('toggleSolar')"
      >
        {{ solarEnabled ? 'Solar on' : 'Solar off' }}
      </button>
      <button
        v-if="power.powerPriority"
        type="button"
        :aria-label="'Power priority · ' + power.powerPriority"
        @click="emit('togglePriority')"
      >
        {{ power.powerPriority }}
      </button>
      <button
        v-if="eva?.solarDamaged"
        type="button"
        aria-label="Order exterior repair"
        :disabled="!eva.canStart"
        @click="emit('repair')"
      >
        Repair solar array
      </button>
      <details
        v-else-if="eva"
      >
        <summary>Solar service</summary>
        <button
          type="button"
          :disabled="!eva.canStart"
          @click="emit('testFault')"
        >
          Test solar fault (EVA)
        </button>
      </details>
    </section>

    <section
      class="power-side loads"
      aria-label="Power usage"
    >
      <header>
        <strong>Usage</strong>
        <button
          type="button"
          aria-label="Close panel"
          @click="emit('close')"
        >
          <PixelIcon
            name="close"
          />
        </button>
      </header>
      <ReadoutGauge
        class="total"
        label="Total draw"
        :value="power.totalDraw"
        :maximum="power.electricalCapacity"
        :description="watts(power.totalDraw)"
      />
      <ReadoutGauge
        v-for="consumer in consumers"
        :key="consumer.id"
        :class="{ idle: consumer.watts === 0 }"
        :label="consumer.label"
        :value="consumer.watts"
        :maximum="power.electricalCapacity"
        :description="watts(consumer.watts)"
      />
    </section>
  </div>
</template>

<style scoped>
.power-overlay {
  pointer-events: none;
}
.power-side {
  position: absolute;
  top: var(--radar-top);
  z-index: 2;
  display: grid;
  align-content: start;
  gap: 5px;
  width: min(200px, 44vw);
  max-height: calc(100dvh - var(--radar-top) - var(--toolbar-overlay-height) - 4px);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 5px;
  color: #cde6d9;
  background: #151d20f4;
  border: 1px solid #4d716b;
  box-shadow: 0 3px #090d10;
  font-size: 12px;
  pointer-events: auto;
}
.sources {
  left: var(--edge-left);
}
.loads {
  right: var(--edge-right);
}
header {
  display: flex;
  align-items: center;
  gap: 5px;
  min-height: 23px;
}
header strong {
  flex: 1;
}
header svg {
  width: 13px;
  height: 13px;
  fill: #9bdbc2;
  vertical-align: middle;
}
button {
  min-height: 24px;
  color: #d9eadb;
  background: #202c2c;
  border: 1px solid #557672;
  font: inherit;
  padding: 2px 4px;
}
button:hover {
  border-color: #a6d4bc;
}
button:disabled,
.idle {
  opacity: 0.55;
}
.total {
  padding-bottom: 4px;
  border-bottom: 1px solid #476963;
}
summary {
  cursor: pointer;
  font-size: 11px;
}
</style>
