<script setup lang="ts">
import {
  computed,
  ref,
} from 'vue';

import type {
  CruiseCourse,
} from '../sim/flight.ts';
import {
  metresPerSecond,
  worldSpeed,
} from './flightUnits.ts';

const props = defineProps<{
  course: CruiseCourse | null;
  maximumSpeed: number;
  disabled: boolean;
}>();

const emit = defineEmits<{ engage: [course: CruiseCourse] }>();
const heading = ref(props.course?.heading ?? 90);
const speed = ref(metresPerSecond(props.course?.speed ?? props.maximumSpeed / 2));
const maximumSpeed = computed(() => metresPerSecond(props.maximumSpeed));
const obstacles = ref<CruiseCourse['obstacles']>(props.course?.obstacles ?? 'avoid');
const valid = computed(
  () =>
    Number.isFinite(heading.value) &&
    heading.value >= 0 &&
    heading.value < 360 &&
    Number.isFinite(speed.value) &&
    speed.value >= 0.1 &&
    speed.value <= maximumSpeed.value,
);
const buttonLabel = computed(() => (props.course ? 'Update cruise course' : 'Engage cruise'));

function engage(): void {
  if (!valid.value || props.disabled) return;
  emit('engage', {
    heading: heading.value,
    speed: worldSpeed(speed.value),
    obstacles: obstacles.value,
  });
}
</script>

<template>
  <form
    class="cruise"
    aria-label="Cruise control"
    @submit.prevent="engage"
  >
    <strong>Cruise control</strong>
    <label>
      Heading (°)
      <input
        v-model.number="heading"
        type="number"
        min="0"
        max="359"
        step="1"
        required
      >
    </label>
    <label>
      Speed (m/s)
      <input
        v-model.number="speed"
        type="number"
        min="0.1"
        :max="maximumSpeed"
        step="any"
        required
      >
    </label>
    <label>
      Obstacles
      <select
        v-model="obstacles"
        aria-label="Obstacles"
      >
        <option
          value="avoid"
        >Go around</option>
        <option
          value="stop"
        >Stop nearby</option>
      </select>
    </label>
    <button
      type="submit"
      :disabled="disabled || !valid"
    >
      {{ buttonLabel }}
    </button>
  </form>
</template>

<style scoped>
.cruise {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(7rem, 1fr));
  gap: 0.5rem;
}
.cruise strong {
  grid-column: 1 / -1;
}
.cruise label {
  display: grid;
  gap: 0.25rem;
}
.cruise input,
.cruise select {
  min-width: 0;
  max-width: 100%;
  color: #eee4d5;
  background: #24202a;
  border: 1px solid #796256;
  padding: 0.3rem;
}
.cruise button {
  align-self: end;
}
</style>
