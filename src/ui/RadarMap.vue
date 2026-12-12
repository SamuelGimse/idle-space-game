<script setup lang="ts">
import {
  computed,
} from 'vue';

import {
  type RadarMap,
  radarMapCenter,
  radarMapRadius,
} from '../sim/radarMap.ts';
import type {
  SpaceTargetId,
} from '../sim/universe.ts';

const props = defineProps<{
  map: RadarMap;
  mapOnly?: boolean;
  details?: readonly { id: SpaceTargetId; distance: number; remaining: number }[];
}>();
const emit = defineEmits<{
  inspect: [id: SpaceTargetId];
  course: [id: SpaceTargetId];
}>();
const sector = computed(() => {
  const point = props.map.sector;
  return point ? point.x + ':' + point.y : 'Unknown';
});
const heading = computed(() =>
  props.map.heading === null ? 'Stationary' : (Math.round(props.map.heading) % 360) + '°');
const range = computed(() => (props.map.range === null ? 'Unavailable' : props.map.range + ' px'));
const rows = computed(() =>
  props.map.targets.map((target, index) => ({
    ...target,
    number: index + 1,
    label: target.name + ' · ' + Math.round(target.distance) + ' px from center',
    state: target.outsideRange ? 'Outside radar range' : 'Within radar range',
    detail: props.details?.find((detail) => detail.id === target.id),
  })));
</script>

<template>
  <section
    class="radar-map"
    aria-label="Navigation map"
  >
    <div
      v-if="!mapOnly"
      class="summary"
    >
      <span>Sector {{ sector }}</span>
      <span>Range {{ range }}</span>
      <span>Movement {{ heading }}</span>
    </div>
    <svg
      viewBox="0 0 240 240"
      class="map"
      aria-hidden="true"
    >
      <circle
        :cx="radarMapCenter"
        :cy="radarMapCenter"
        :r="radarMapRadius"
        class="ring"
      />
      <circle
        :cx="radarMapCenter"
        :cy="radarMapCenter"
        :r="radarMapRadius / 2"
        class="ring secondary"
      />
      <path
        d="M120 20V220M20 120H220"
        class="crosshair"
      />
      <text
        x="120"
        y="14"
      >
        N
      </text>
      <line
        v-if="map.velocityTip"
        :x1="radarMapCenter"
        :y1="radarMapCenter"
        :x2="map.velocityTip.x"
        :y2="map.velocityTip.y"
        class="velocity"
      />
      <circle
        v-if="map.position"
        :cx="radarMapCenter"
        :cy="radarMapCenter"
        r="4"
        class="ship"
      />
      <g
        v-for="target in rows"
        :key="target.id"
        class="marker"
        :class="{ outside: target.outsideRange, course: target.course, selected: target.selected }"
        @click="emit('inspect', target.id)"
      >
        <title>{{ target.name }}</title>
        <circle
          :cx="target.point.x"
          :cy="target.point.y"
          r="8"
        />
        <text
          :x="target.point.x"
          :y="target.point.y"
          dy=".35em"
        >
          {{ target.number }}
        </text>
      </g>
    </svg>
    <small
      v-if="!mapOnly"
    >North up · range ring uses world pixels · distant targets stay on the rim. Green line:
      movement, not bow heading.</small>
    <p
      v-if="!mapOnly && rows.length === 0"
    >
      No known targets to display.
    </p>
    <div
      v-else-if="!mapOnly"
      class="targets"
    >
      <div
        v-for="target in rows"
        :key="target.id"
        class="target-row"
      >
        <button
          type="button"
          :aria-label="'Inspect ' + target.name"
          :aria-pressed="target.selected"
          @click="emit('inspect', target.id)"
        >
          <strong>{{ target.number }}. {{ target.label }}</strong>
          <small>{{ target.state }}<template
            v-if="target.course"
          > · Current course</template></small>
          <small
            v-if="target.detail"
          >{{ target.detail.distance }} px from hull ·
            {{
              target.kind === 'comet'
                ? target.detail.remaining > 0
                  ? 'Unsearched'
                  : 'Searched'
                : target.detail.remaining + ' resources'
            }}</small>
        </button>
        <button
          v-if="target.detail"
          type="button"
          :aria-label="'Course to ' + target.name"
          :disabled="
            target.kind !== 'comet' && target.kind !== 'planet' && target.detail.remaining === 0
          "
          @click="emit('course', target.id)"
        >
          Course
        </button>
      </div>
    </div>
    <small
      v-if="!mapOnly && map.omittedCount"
    >{{ map.omittedCount }} additional known targets not shown.</small>
  </section>
</template>

<style scoped>
.radar-map {
  display: grid;
  gap: 6px;
  min-width: 0;
  color: #ead5b7;
}
.summary {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
  font-size: 13px;
}
.map {
  width: 100%;
  max-width: 280px;
  justify-self: center;
  background: #0e191a;
  border: 1px solid #455e59;
}
.ring,
.crosshair {
  fill: none;
  stroke: #54716a;
  stroke-width: 1;
}
.secondary,
.crosshair {
  opacity: 0.45;
}
.ship {
  fill: #ffe2ac;
}
.velocity {
  stroke: #8dd6a2;
  stroke-width: 2;
}
.marker {
  cursor: pointer;
}
.marker text {
  pointer-events: none;
}
.marker circle {
  fill: #305b54;
  stroke: #8dd6a2;
}
.marker.outside circle {
  fill: #433327;
  stroke: #d7aa72;
  stroke-dasharray: 2 2;
}
.marker.course circle,
.marker.selected circle {
  stroke: #ffe2ac;
  stroke-width: 2;
}
text {
  fill: #ffe2ac;
  text-anchor: middle;
  font-size: 9px;
}
.targets {
  display: grid;
  gap: 4px;
  max-height: 170px;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.target-row {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.target-row button:first-child {
  flex: 1 1 160px;
}
button {
  display: grid;
  gap: 3px;
  min-width: 0;
  min-height: 44px;
  text-align: left;
  white-space: normal;
  overflow-wrap: anywhere;
  border: 1px solid #625245;
  background: #211e25;
  color: inherit;
  padding: 6px;
}
button:disabled {
  opacity: 0.4;
  cursor: default;
}
button:focus-visible,
button[aria-pressed='true'] {
  outline: 2px solid #ffdf9b;
  outline-offset: -2px;
}
small {
  color: #bbaa94;
}
</style>
