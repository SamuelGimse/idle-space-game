<script setup lang="ts">
import {
  computed,
} from 'vue';

import type {
  CrewSession,
} from '../sim/session.ts';
import {
  metresPerSecond,
} from './flightUnits.ts';

const props = withDefaults(
  defineProps<{
    flight: CrewSession['flightReadout'];
    showTarget?: boolean;
    showBow?: boolean;
    manualFlight?: boolean;
    compact?: boolean;
  }>(),
  { showTarget: true },
);

const emit = defineEmits<{ exitManual: [] }>();
const displayedSpeed = computed(() => metresPerSecond(props.flight.speed).toFixed(1));
const displayedThrust = computed(() => metresPerSecond(props.flight.thrust).toFixed(1));

const segments = 8;
const speed = computed(() =>
  Math.ceil(segments * Math.min(1, props.flight.speed / props.flight.maxSpeed)));
const thrust = computed(() =>
  Math.ceil(4 * Math.min(1, props.flight.thrust / props.flight.maxThrust)));
const destination = computed(() =>
  props.showTarget &&
  props.flight.target !== 'No destination' &&
  props.flight.target !== 'Heading ' + props.flight.direction
    ? props.flight.target
    : null);
const heading = computed(() =>
  props.flight.speed > 0.001
    ? Math.round(Number.parseFloat(props.flight.direction) / 45) % 8
    : null);
</script>

<template>
  <div
    class="flight-instrument"
    :class="{ compact }"
  >
    <header
      v-if="!compact"
    >
      <span
        class="engine-lamp"
        :class="{ lit: flight.enginesOn }"
        aria-hidden="true"
      />
      <strong>{{ flight.mode }}</strong>
    </header>
    <div
      class="velocity"
      role="img"
      :aria-label="`Speed ${displayedSpeed} metres per second`"
    >
      <span
        class="bank port"
        aria-hidden="true"
      >
        <i
          v-for="segment in segments"
          :key="segment"
          :class="{ lit: segment > segments - speed }"
        />
      </span>
      <span
        class="speed"
        aria-hidden="true"
      >
        <strong>{{ displayedSpeed }}</strong><small>m/s</small>
      </span>
      <span
        class="bank starboard"
        aria-hidden="true"
      >
        <i
          v-for="segment in segments"
          :key="segment"
          :class="{ lit: segment > segments - speed }"
        />
      </span>
    </div>
    <div
      v-if="!compact"
      class="signals"
    >
      <span
        class="bearing"
        role="img"
        :aria-label="'Heading ' + flight.direction"
        :title="'Heading ' + flight.direction"
      >
        <i
          v-if="heading !== null"
          class="pointer"
          :class="'bearing-' + heading"
          aria-hidden="true"
        />
        <span>{{ heading === null ? '—' : flight.direction }}</span>
      </span>
      <span
        v-if="showBow"
        class="bow"
        role="img"
        :aria-label="'Bow ' + Math.round(flight.heading) + '°'"
        :title="'Bow ' + Math.round(flight.heading) + '°'"
      >
        <i
          class="pointer"
          :class="'bearing-' + ((Math.round(flight.heading / 45) + 2) % 8)"
          aria-hidden="true"
        />
      </span>
      <span
        class="thrust"
        role="img"
        :aria-label="`Thrust ${displayedThrust} metres per second squared`"
        :title="'Thrust ' + displayedThrust + ' m/s²'"
      >
        <i
          v-for="segment in 4"
          :key="segment"
          :class="{ lit: segment <= thrust }"
          aria-hidden="true"
        />
      </span>
    </div>
    <small
      v-if="!compact && destination"
      class="target"
      :title="destination"
    >{{ destination }}</small>
    <button
      v-if="!compact && manualFlight"
      class="manual-exit"
      type="button"
      @click="emit('exitManual')"
    >
      Exit manual mode
    </button>
  </div>
</template>

<style scoped>
.flight-instrument {
  display: grid;
  min-inline-size: 0;
  gap: 4px;
  color: #ddf7ed;
}
.compact .velocity {
  display: flex;
  justify-content: center;
  padding: 3px;
  background: none;
  border: 0;
  box-shadow: none;
  clip-path: none;
}
.compact .bank {
  display: none;
}
.compact .speed {
  display: flex;
  align-items: baseline;
  gap: 6px;
}
.compact .speed strong {
  font-size: 27px;
}
header,
.signals {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 0.82em;
}
header strong {
  color: #cdb89e;
  line-height: 1.05;
}
.engine-lamp {
  width: 5px;
  aspect-ratio: 1;
  background: #58433b;
  box-shadow: 0 0 0 1px #9a795755;
}
.engine-lamp.lit {
  background: #ffbd78;
  box-shadow: 0 0 6px #fe9d6388;
}
.velocity {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 4px;
  padding: 5px;
  background: repeating-linear-gradient(0deg, #0a171c, #0a171c 2px, #0e1d22 2px, #0e1d22 3px);
  border: 1px solid #426068;
  border-block-start-color: #68827d;
  box-shadow: inset 0 0 0 2px #0a1015;
  clip-path: polygon(5px 0, 100% 0, 100% calc(100% - 5px), calc(100% - 5px) 100%, 0 100%, 0 5px);
}
.speed {
  display: grid;
  min-width: 2.25em;
  justify-items: center;
  line-height: 0.85;
  color: #d4faec;
  text-shadow: 0 0 9px #54c4a477;
}
.speed strong {
  font-size: clamp(20px, 2vw, 32px);
  font-variant-numeric: tabular-nums;
}
.speed small {
  margin-top: 3px;
  color: #9ab8b7;
  font-size: 10px;
  white-space: nowrap;
}
.bank {
  display: grid;
  gap: 2px;
}
.port {
  transform: scaleX(-1);
}
.bank i {
  inline-size: 94%;
  block-size: 3px;
  background: #234048;
  clip-path: polygon(3px 0, 100% 0, calc(100% - 3px) 100%, 0 100%);
}
.bank i:nth-child(2) {
  inline-size: 87%;
}
.bank i:nth-child(3) {
  inline-size: 80%;
}
.bank i:nth-child(4) {
  inline-size: 73%;
}
.bank i:nth-child(5) {
  inline-size: 66%;
}
.bank i:nth-child(6) {
  inline-size: 59%;
}
.bank i:nth-child(7) {
  inline-size: 52%;
}
.bank i:nth-child(8) {
  inline-size: 45%;
}
.bank i.lit {
  background: #77dcbd;
}
.bank i.lit:nth-child(-n + 2) {
  background: #ffbd78;
}
.signals {
  justify-content: space-between;
  color: #b8cfc8;
}
.bearing,
.thrust {
  display: flex;
  align-items: center;
  gap: 3px;
}
.pointer {
  inline-size: 9px;
  block-size: 9px;
  background: #8dd7c2;
  clip-path: polygon(50% 0, 100% 100%, 50% 72%, 0 100%);
}
.bow .pointer {
  display: block;
  background: #efb681;
}
.pointer.bearing-1 {
  transform: rotate(45deg);
}
.pointer.bearing-2 {
  transform: rotate(90deg);
}
.pointer.bearing-3 {
  transform: rotate(135deg);
}
.pointer.bearing-4 {
  transform: rotate(180deg);
}
.pointer.bearing-5 {
  transform: rotate(225deg);
}
.pointer.bearing-6 {
  transform: rotate(270deg);
}
.pointer.bearing-7 {
  transform: rotate(315deg);
}
.thrust i {
  width: 6px;
  height: 5px;
  transform: skewX(-14deg);
  background: #523d34;
}
.thrust i.lit {
  background: #f4a263;
}
.manual-exit {
  min-height: 26px;
  padding: 2px 4px;
  color: #ffe0ab;
  background: #3d2921;
  border: 1px solid #9b7050;
  font: inherit;
}
.manual-exit:hover {
  background: #53382b;
}
.target {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: #baa992;
}
</style>
