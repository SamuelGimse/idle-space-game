<script setup lang="ts">
import {
  computed,
} from 'vue';

const props = defineProps<{ minute: number; time: string }>();
const marker = computed(() => Math.floor(props.minute / 120));
const daylight = computed(() => props.minute >= 360 && props.minute < 1080);
</script>

<template>
  <div
    class="ship-clock"
    :class="{ daylight }"
    :aria-label="'Ship time ' + time"
  >
    <span
      class="sky"
      aria-hidden="true"
    />
    <time
      :datetime="time"
    >{{ time }}</time>
    <span
      class="day-track"
      aria-hidden="true"
    >
      <i
        v-for="segment in 12"
        :key="segment"
        :class="{ now: segment - 1 === marker }"
      />
    </span>
  </div>
</template>

<style scoped>
.ship-clock {
  display: grid;
  grid-template-columns: 10px auto;
  align-content: center;
  align-items: center;
  gap: 3px 4px;
  min-inline-size: 56px;
  padding-inline: 5px;
  border-inline-start: 1px solid #5d493d;
  color: #b9d1dd;
  line-height: 1;
}
.daylight {
  color: #ffd28d;
}
time {
  font-size: clamp(12px, 2vw, 18px);
  font-variant-numeric: tabular-nums;
}
.sky {
  width: 10px;
  height: 10px;
  background: currentColor;
  clip-path: polygon(
    35% 0,
    50% 0,
    37% 21%,
    37% 60%,
    60% 81%,
    91% 81%,
    69% 100%,
    35% 100%,
    9% 70%,
    9% 29%
  );
}
.daylight .sky {
  clip-path: polygon(
    40% 0,
    60% 0,
    60% 20%,
    80% 20%,
    80% 40%,
    100% 40%,
    100% 60%,
    80% 60%,
    80% 80%,
    60% 80%,
    60% 100%,
    40% 100%,
    40% 80%,
    20% 80%,
    20% 60%,
    0 60%,
    0 40%,
    20% 40%,
    20% 20%,
    40% 20%
  );
}
.day-track {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 1px;
}
.day-track i {
  height: 3px;
  background: #283746;
}
.day-track i:nth-child(n + 4):nth-child(-n + 9) {
  background: #73533b;
}
.day-track i.now {
  background: currentColor;
  box-shadow: 0 0 3px currentColor;
}
</style>
