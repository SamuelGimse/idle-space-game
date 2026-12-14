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
  default as FlightInstrument,
} from './FlightInstrument.vue';
import {
  default as RadarMap,
} from './RadarMap.vue';
import {
  default as ReadoutGauge,
} from './ReadoutGauge.vue';

const props = defineProps<{
  map: RadarProjection;
  closable: boolean;
  flight: CrewSession['flightReadout'];
  manualFlight: boolean;
  level: number;
  discoveries: number;
  targets: readonly NonNullable<ReturnType<CrewSession['targetReadout']>>[];
  svaleNotice: string | undefined;
  svaleLogAvailable: boolean;
  compact?: boolean;
  flightOnly?: boolean;
}>();
const emit = defineEmits<{
  close: [];
  cannon: [];
  collector: [];
  select: [id: SpaceTargetId];
  inspect: [id: SpaceTargetId];
  course: [id: SpaceTargetId];
  orbit: [id: SpaceTargetId];
  exitManual: [];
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
    :class="{ compact }"
  >
    <section
      class="radar-instrument map-corner"
      aria-label="Radar display"
    >
      <header>
        <strong>Radar</strong><small
          v-if="!compact"
        >{{ rangeLabel }}</small>
        <button
          v-if="compact && closable"
          type="button"
          aria-label="Close panel"
          @click="emit('close')"
        >
          ×
        </button>
      </header>
      <RadarMap
        map-only
        :map="map"
        @inspect="select"
      />
      <div
        v-if="!compact"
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
      <slot
        v-if="!flightOnly"
        name="survey"
      />
      <small
        v-if="!compact && svaleNotice"
      >{{ svaleNotice }} · Svale</small>
      <button
        v-if="!compact && svaleLogAvailable"
        type="button"
        @click="emit('inspect', 'wreck')"
      >
        Open Svale log
      </button>
    </section>
    <aside
      v-if="!flightOnly"
      class="radar-instrument telemetry-corner"
      :class="{ 'flight-hud': !compact }"
      aria-label="Radar telemetry"
    >
      <header
        v-if="!compact"
      >
        <strong>{{ telemetryLabel }}</strong>
        <button
          v-if="closable"
          type="button"
          aria-label="Close panel"
          @click="emit('close')"
        >
          ×
        </button>
      </header>
      <FlightInstrument
        v-if="!compact"
        :flight="flight"
        :manual-flight="manualFlight"
        show-bow
        @exit-manual="emit('exitManual')"
      />
      <ReadoutGauge
        v-if="!compact && flight.probe"
        label="Probe return"
        :value="flight.probe.elapsed"
        :maximum="flight.probe.duration"
        :description="`${flight.probe.remaining} s`"
      />
      <slot
        v-if="!compact"
      />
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
        <small
          v-if="!compact"
        >{{ target.distance }} px · {{ displayIndex }}</small>
        <button
          type="button"
          :aria-label="'Inspect ' + target.name"
          @click="emit('inspect', target.id)"
        >
          Inspect
        </button>
        <button
          v-if="!compact"
          type="button"
          :disabled="!target.canSetCourse"
          :aria-label="'Course to ' + target.name"
          @click="emit('course', target.id)"
        >
          Course
        </button>
      </div>
      <button
        v-if="!compact && target?.orbit"
        type="button"
        class="orbit-control"
        :disabled="!!target.orbit.requirement"
        :title="target.orbit.requirement ?? undefined"
        @click="emit('orbit', target.id)"
      >
        {{ target.orbit.active ? 'Exit orbit' : 'Enter orbit' }}
      </button>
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
  grid-template-columns: minmax(0, 1fr);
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
button {
  background: #242a2d;
  border: 1px solid #696052;
  color: #ffe0ab;
  font: inherit;
  min-width: 23px;
  height: 24px;
  padding: 1px 4px;
}
.orbit-control {
  width: 100%;
  margin-top: 4px;
}
button:hover {
  background: #4b4337;
}
:slotted(button) {
  width: 100%;
  min-height: 29px;
  margin-block: 4px;
  padding: 3px 5px;
  border: 1px solid #789287;
  color: #e3efce;
  background: #253638;
  font: inherit;
  cursor: pointer;
}
:slotted(button:hover),
:slotted(button:focus-visible) {
  background: #364c4a;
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
}
.target-actions {
  flex-wrap: wrap;
}
.compact button {
  min-width: 44px;
  min-height: 44px;
  height: auto;
}
.compact .target-actions button {
  width: 100%;
}
@media (max-height: 500px) {
  .radar-instrument {
    max-height: max(
      80px,
      calc(100dvh - var(--radar-top) - var(--flight-controls-height, var(--toolbar-overlay-height)))
    );
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .map-corner :deep(.map) {
    width: min(100%, clamp(64px, 24dvh, 112px));
  }
}
</style>
