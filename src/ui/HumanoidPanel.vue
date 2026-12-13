<script setup lang="ts">
import {
  computed,
} from 'vue';

import type {
  CrewSession,
} from '../sim/session.ts';
import {
  default as ReadoutGauge,
} from './ReadoutGauge.vue';
import {
  default as ResourceAction,
} from './ResourceAction.vue';

const props = defineProps<{
  robot: CrewSession['humanoidReadout'];
  portrait: string;
  canOrder: boolean;
}>();
const emit = defineEmits<{ repair: [] }>();
const status = computed(() => {
  const robot = props.robot;
  if (!robot.queued) return robot.status;
  if (robot.paused) return 'Paused';
  return robot.progress > 0 ? 'Welding' : 'Delivering parts';
});
const progressText = computed(() =>
  props.robot.progress > 0
    ? `${Math.floor(props.robot.progress * 100)}%`
    : `${props.robot.deliveredParts}/${props.robot.partCount} parts`);
</script>

<template>
  <section
    class="humanoid-panel"
    aria-label="Humanoid service robot"
  >
    <div
      class="robot-chamber"
      :class="{
        offline: !robot.installed,
        welding: robot.queued && robot.progress > 0 && !robot.paused,
      }"
    >
      <img
        :src="portrait"
        alt="Ivory humanoid robot with a black visor"
        width="96"
        height="108"
      >
      <i
        class="status-light"
        :class="{ online: robot.installed }"
      />
    </div>
    <strong>{{ status }}</strong>
    <small
      v-if="!robot.installed && !robot.queued"
    >Engine Bay · {{ robot.seconds }} s welding</small>
    <ReadoutGauge
      v-if="robot.queued"
      label="Robot repair"
      :value="robot.progress"
      :maximum="1"
      :description="progressText"
    />
    <ResourceAction
      v-else-if="!robot.installed"
      label="Repair humanoid bot"
      :cost="null"
      :costs="robot.costs"
      :disabled="!robot.canOrder || !canOrder"
      @click="emit('repair')"
    />
    <small
      v-if="!robot.installed && robot.prerequisites.length"
    >{{
      robot.prerequisites.join(' · ')
    }}</small>
    <small
      v-else-if="robot.installed"
    >Automatic smelter maintenance</small>
  </section>
</template>

<style scoped>
.humanoid-panel {
  display: grid;
  grid-template-columns: 112px minmax(0, 1fr);
  gap: 8px 12px;
  min-width: 205px;
  align-items: start;
}
.humanoid-panel > :not(.robot-chamber) {
  grid-column: 2;
}
.robot-chamber {
  display: grid;
  grid-column: 1;
  grid-row: 1 / span 5;
  place-items: center;
  min-height: 112px;
  position: relative;
  border: 2px solid #65716d;
  background: repeating-linear-gradient(0deg, #12242d 0 18px, #294047 19px 20px);
  box-shadow: inset 0 0 28px #050d15;
}
.robot-chamber img {
  image-rendering: pixelated;
}
.robot-chamber.offline img {
  filter: saturate(0.35) brightness(0.7);
}
.robot-chamber.welding {
  border-color: #c39762;
}
.status-light {
  width: 6px;
  height: 6px;
  position: absolute;
  bottom: 9px;
  right: 10px;
  background: #955b43;
}
.status-light.online {
  background: #8bc9c8;
  box-shadow: 0 0 7px #71d1df;
}
</style>
