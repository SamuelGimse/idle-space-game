<script setup lang="ts">
import {
  computed,
  ref,
  watchEffect,
} from 'vue';

import {
  chartCells,
  type ChartMarkers,
  chartPoint,
  chartScales,
  containingSector,
  sectorCentre,
} from '../sim/galacticMap.ts';
import type {
  FloorTile,
} from '../sim/ship.ts';
import {
  biomeAt,
  regionAddress,
} from '../sim/spaceBiomes.ts';

const props = defineProps<{
  markers: ChartMarkers;
  hasSurveyed: (x: number, y: number, span: number) => boolean;
  revision: number;
  courseAllowed: boolean;
}>();
const emit = defineEmits<{ course: [sector: FloorTile]; contact: [id: string] }>();
const origin = computed(() => containingSector(props.markers.ship));
const center = ref(origin.value);
const selection = ref(origin.value);
const scale = ref(0);
const canvas = ref<HTMLCanvasElement | null>(null);
const span = computed(() => chartScales[scale.value]?.span ?? 1);
const cells = computed(() => {
  void props.revision;
  return chartCells(center.value, span.value, props.hasSurveyed);
});
const area = computed(() => biomeAt(sectorCentre(selection.value)).primary);
const address = computed(() => regionAddress(sectorCentre(selection.value)));
const visited = computed(() => {
  void props.revision;
  return props.hasSurveyed(selection.value.x, selection.value.y, 1);
});

function select(sector: FloorTile): void {
  selection.value = { ...sector };
}

const selectedAnomalies = computed(() =>
  props.markers.signals.flatMap((signal) => {
    if (!signal.anomaly) return [];
    const at = chartPoint(signal.position, selection.value, span.value);
    return at.x >= 5 && at.x < 6 && at.y >= 3 && at.y < 4 ? [signal.anomaly] : [];
  }));

function chooseCell(sector: FloorTile, event: MouseEvent): void {
  select(sector);
  if (!event.detail || !canvas.value) return;
  const bounds = canvas.value.getBoundingClientRect();
  let contact: string | undefined;
  let closest = 14;
  for (const signal of props.markers.signals) {
    if (!signal.anomaly) continue;
    const at = chartPoint(signal.position, center.value, span.value);
    const distance = Math.hypot(
      bounds.left + (at.x * bounds.width) / 11 - event.clientX,
      bounds.top + (at.y * bounds.height) / 7 - event.clientY,
    );
    if (distance < closest) {
      closest = distance;
      contact = signal.anomaly.id;
    }
  }
  if (contact) emit('contact', contact);
}

function pan(x: number, y: number): void {
  center.value = { x: center.value.x + x * span.value * 5, y: center.value.y + y * span.value * 3 };
}

function centerOnShip(): void {
  center.value = origin.value;
  select(origin.value);
}

function setCourse(): void {
  if (
    !props.courseAllowed ||
    !Number.isSafeInteger(selection.value.x) ||
    !Number.isSafeInteger(selection.value.y)
  )
    return;
  center.value = { ...selection.value };
  emit('course', selection.value);
}

watchEffect(() => {
  const surface = canvas.value;
  const pen = surface?.getContext('2d');
  if (!surface || !pen) return;
  const width = surface.width / 11;
  const height = surface.height / 7;
  pen.fillStyle = '#070c15';
  pen.fillRect(0, 0, surface.width, surface.height);
  for (const cell of cells.value) {
    pen.fillStyle = cell.color;
    pen.globalAlpha = cell.visited ? 0.46 : 0.22;
    pen.fillRect(cell.column * width + 1, cell.row * height + 1, width - 2, height - 2);
  }
  pen.globalAlpha = 1;
  const map = (point: FloorTile) => {
    const projected = chartPoint(point, center.value, span.value);
    return { x: projected.x * width, y: projected.y * height };
  };
  const ship = map(props.markers.ship);
  if (props.markers.waypoint) {
    const course = map(props.markers.waypoint);
    pen.strokeStyle = '#b7e8df';
    pen.setLineDash([5, 4]);
    pen.beginPath();
    pen.moveTo(ship.x, ship.y);
    pen.lineTo(course.x, course.y);
    pen.stroke();
    pen.setLineDash([]);
  }
  for (const signal of props.markers.signals) {
    const point = map(signal.position);
    pen.fillStyle = signal.color;
    pen.fillRect(point.x - 2, point.y - 2, 4, 4);
    if (signal.anomaly) {
      pen.strokeStyle = signal.color;
      pen.strokeRect(point.x - 4, point.y - 4, 8, 8);
    }
  }
  pen.fillStyle = '#e5fffb';
  pen.beginPath();
  pen.moveTo(ship.x, ship.y - 6);
  pen.lineTo(ship.x + 5, ship.y + 4);
  pen.lineTo(ship.x - 5, ship.y + 4);
  pen.closePath();
  pen.fill();
});
</script>

<template>
  <div
    class="chart"
  >
    <div
      class="map-tools"
    >
      <label>
        <span>Map scale</span>
        <select
          v-model.number="scale"
        >
          <option
            v-for="(choice, index) in chartScales"
            :key="choice.span"
            :value="index"
          >
            {{ choice.label }}
          </option>
        </select>
      </label>
      <div
        class="map-pan"
      >
        <button
          type="button"
          aria-label="Pan west"
          @click="pan(-1, 0)"
        >
          ←
        </button>
        <button
          type="button"
          aria-label="Pan north"
          @click="pan(0, -1)"
        >
          ↑
        </button>
        <button
          type="button"
          aria-label="Pan south"
          @click="pan(0, 1)"
        >
          ↓
        </button>
        <button
          type="button"
          aria-label="Pan east"
          @click="pan(1, 0)"
        >
          →
        </button>
      </div>
      <button
        type="button"
        @click="centerOnShip"
      >
        Center on ship
      </button>
    </div>
    <div
      class="map-display"
    >
      <canvas
        ref="canvas"
        width="550"
        height="280"
        aria-hidden="true"
      />
      <div
        class="map-grid"
        aria-label="Galactic sector grid"
      >
        <button
          v-for="cell in cells"
          :key="cell.sector.x + ':' + cell.sector.y"
          type="button"
          :title="`Sector ${cell.sector.x}, ${cell.sector.y} · ${cell.biome}${cell.visited ? ' · surveyed' : ''}`"
          :aria-pressed="selection.x === cell.sector.x && selection.y === cell.sector.y"
          @click="chooseCell(cell.sector, $event)"
        />
      </div>
    </div>
    <div
      class="legend"
    >
      <span><b>▲</b> Ship</span>
      <span><b
        class="signal"
      >■</b> Contact</span>
      <span><b
        class="landmark"
      >■</b> Landmark</span>
      <span><b
        class="survey"
      >■</b> Surveyed sector</span>
    </div>
    <section
      class="selection"
    >
      <div>
        <strong>{{ area.name }}</strong>
        <small>Sector {{ address.sector.x }}, {{ address.sector.y }} ·
          {{ visited ? 'Surveyed' : 'Unsurveyed' }}</small>
        <small>Region {{ address.region.x }}, {{ address.region.y }} · Stellar {{ address.stellar.x }},
          {{ address.stellar.y }} · Galactic {{ address.galactic.x }}, {{ address.galactic.y }} ·
          Deep {{ address.deep.x }}, {{ address.deep.y }}</small>
        <p>{{ area.description }}</p>
        <div
          v-if="selectedAnomalies.length"
          class="chart-anomalies"
        >
          <button
            v-for="contact in selectedAnomalies"
            :key="contact.id"
            type="button"
            @click="emit('contact', contact.id)"
          >
            {{ contact.name }}
          </button>
        </div>
      </div>
      <form
        @submit.prevent="setCourse"
      >
        <label>
          <span>Sector X</span>
          <input
            v-model.number="selection.x"
            type="number"
            step="1"
            min="-976560"
            max="976560"
            required
          >
        </label>
        <label>
          <span>Sector Y</span>
          <input
            v-model.number="selection.y"
            type="number"
            step="1"
            min="-976560"
            max="976560"
            required
          >
        </label>
        <button
          type="submit"
          :disabled="!courseAllowed"
        >
          Plot sector course
        </button>
      </form>
    </section>
  </div>
</template>

<style scoped>
.chart {
  display: grid;
  gap: 0.65rem;
}
.map-tools,
.map-pan,
.selection form,
.legend {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.map-tools label,
.selection label {
  display: grid;
  gap: 0.22rem;
  font-size: 0.8rem;
}
.chart-anomalies {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.map-display {
  position: relative;
  min-height: 176px;
  min-width: 0;
  aspect-ratio: 55 / 28;
  border: 1px solid #38505b;
}
.map-display canvas,
.map-grid {
  position: absolute;
  inline-size: 100%;
  block-size: 100%;
  inset: 0;
}
.map-grid {
  display: grid;
  grid-template: repeat(7, 1fr) / repeat(11, 1fr);
}
.map-grid button {
  min-width: 0;
  min-height: 0;
  padding: 0;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 0;
}
.map-grid button[aria-pressed='true'],
.map-grid button:focus-visible,
.map-grid button:hover {
  border-color: #d3f4ee;
  background: #c5fff025;
  outline: none;
}
.legend {
  gap: 0.85rem;
  color: #bcced3;
  font-size: 0.78rem;
}
.legend b {
  color: #e5fffb;
}
.legend .signal {
  color: #9bddce;
}
.legend .landmark {
  color: #e5ba7a;
}
.legend .survey {
  color: #6c9eac;
}
.selection {
  display: grid;
  gap: 0.6rem;
  align-items: end;
}
.selection small {
  display: block;
  margin-top: 0.18rem;
}
.selection p {
  font-size: 0.88rem;
  margin: 0.35rem 0 0;
}
.selection input {
  inline-size: 6.4rem;
}
</style>
