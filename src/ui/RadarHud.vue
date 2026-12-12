<script setup lang="ts">
import {
  computed,
  ref,
} from 'vue';

import type {
  RadarMap as RadarProjection,
} from '../sim/radarMap.ts';
import type {
  CrewSession,
} from '../sim/session.ts';
import type {
  SpaceTargetId,
} from '../sim/universe.ts';
import {
  default as RadarMap,
} from './RadarMap.vue';
import {
  default as ReadoutGauge,
} from './ReadoutGauge.vue';

const props = defineProps<{
  map: RadarProjection;
  flight: CrewSession['flightReadout'];
  level: number;
  discoveries: number;
  targets: readonly NonNullable<ReturnType<CrewSession['targetReadout']>>[];
  svaleNotice: string | undefined;
  svaleLogAvailable: boolean;
}>();
const emit = defineEmits<{
  close: [];
  cannon: [];
  collector: [];
  select: [id: SpaceTargetId];
  inspect: [id: SpaceTargetId];
  course: [id: SpaceTargetId];
}>();

const selected = ref<SpaceTargetId | null>(null);
const targets = computed(() =>
  [...props.targets].sort(
    (first, second) => first.distance - second.distance || first.id.localeCompare(second.id),
  ));
const offset = computed(() =>
  Math.max(
    0,
    targets.value.findIndex((entry) => entry.id === selected.value),
  ));
const target = computed(() => targets.value[offset.value]);
const displayIndex = computed(() =>
  targets.value.length ? `${offset.value + 1}/${targets.value.length}` : '0');
const telemetryLabel = computed(() => `Radar L${props.level} · ${props.discoveries} known`);
const rangeLabel = computed(() => (props.map.range === null ? '—' : `${props.map.range} px`));

function select(id: SpaceTargetId): void {
  if (!targets.value.some((entry) => entry.id === id)) return;
  selected.value = id;
  emit('select', id);
}

function step(direction: number): void {
  const count = targets.value.length;
  if (!count) return;
  const entry = targets.value[(offset.value + direction + count) % count];
  if (entry) select(entry.id);
}
</script>

<template>
  <div
    class="radar-overlay"
  >
    <section
      class="radar-instrument map-corner"
      aria-label="Radar display"
    >
      <header>
        <strong>Radar</strong><small>{{ rangeLabel }}</small>
      </header>
      <RadarMap
        map-only
        :map="map"
        @inspect="select"
      />
      <div
        class="radar-tools"
      >
        <button
          type="button"
          @click="emit('cannon')"
        >
          Cannons
        </button>
        <button
          type="button"
          @click="emit('collector')"
        >
          Collector
        </button>
      </div>
      <small
        v-if="svaleNotice"
      >{{ svaleNotice }} · Svale</small>
      <button
        v-if="svaleLogAvailable"
        type="button"
        @click="emit('inspect', 'wreck')"
      >
        Open Svale log
      </button>
    </section>
    <aside
      class="radar-instrument telemetry-corner"
      aria-label="Radar telemetry"
    >
      <header>
        <strong>{{ telemetryLabel }}</strong>
        <button
          type="button"
          aria-label="Close panel"
          @click="emit('close')"
        >
          ×
        </button>
      </header>
      <ReadoutGauge
        label="Speed"
        :value="flight.speed"
        :maximum="flight.maxSpeed"
        :description="`${flight.speed.toFixed(1)} px/s`"
      />
      <div
        class="heading-readout"
      >
        <small>Heading</small><strong>{{ flight.direction }}</strong>
      </div>
      <div
        class="target-controls"
      >
        <button
          type="button"
          :disabled="targets.length < 2"
          aria-label="Previous radar target"
          @click="step(-1)"
        >
          ‹
        </button>
        <strong
          :title="target?.name"
        >{{ target?.name ?? 'No targets' }}</strong>
        <button
          type="button"
          :disabled="targets.length < 2"
          aria-label="Next radar target"
          @click="step(1)"
        >
          ›
        </button>
      </div>
      <div
        v-if="target"
        class="target-actions"
      >
        <small>{{ target.distance }} px · {{ displayIndex }}</small>
        <button
          type="button"
          :aria-label="'Inspect ' + target.name"
          @click="emit('inspect', target.id)"
        >
          Inspect
        </button>
        <button
          type="button"
          :disabled="!target.canSetCourse"
          :aria-label="'Course to ' + target.name"
          @click="emit('course', target.id)"
        >
          Course
        </button>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.radar-overlay {
  pointer-events: none;
}
.radar-instrument {
  width: var(--radar-size);
  box-sizing: border-box;
  position: absolute;
  top: var(--radar-top);
  z-index: 2;
  display: grid;
  align-content: start;
  gap: 4px;
  padding: 5px;
  pointer-events: auto;
  color: #ead0a8;
  background: #11161bf3;
  border: 1px solid #645e50;
  box-shadow: 0 3px #0a0c11;
  font-size: 12px;
}
.map-corner {
  left: var(--edge-left);
}
.telemetry-corner {
  right: var(--edge-right);
}
header,
.radar-tools,
.heading-readout,
.target-actions,
.target-controls {
  display: flex;
  align-items: center;
  gap: 4px;
}
header > strong,
.target-controls strong,
.target-actions small {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.heading-readout {
  justify-content: space-between;
}
button {
  background: #242a2d;
  border: 1px solid #696052;
  color: #ffe0ab;
  font: inherit;
  min-width: 23px;
  height: 24px;
  padding: 1px 4px;
}
button:hover {
  background: #4b4337;
}
button:disabled {
  opacity: 0.4;
}
small {
  color: #c3af94;
}
@media (max-width: 720px) {
  .radar-instrument {
    font-size: 11px;
  }
  button {
    min-height: 27px;
  }
  .target-actions {
    flex-wrap: wrap;
  }
}
</style>
