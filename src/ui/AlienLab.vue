<script setup lang="ts">
import type {
  CrewSession,
} from '../sim/session.ts';
import {
  default as PixelIcon,
} from './PixelIcon.vue';
import {
  default as ReadoutGauge,
} from './ReadoutGauge.vue';

defineProps<{ lab: CrewSession['alienReadout'] }>();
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
    </header>
    <small
      v-if="!lab.labBuilt"
    >Build Alien Research Lab from Construction PC → Modules.</small>
    <ReadoutGauge
      v-if="lab.current"
      label="Sample analysis"
      :value="lab.current.progress"
      :maximum="60"
      :description="`${Math.floor((lab.current.progress / 60) * 100)}%`"
    />
    <small
      v-if="lab.samples.length === 0"
    >Collect biological samples by EVA from Radar → Deep Space.</small>
    <ul>
      <li
        v-for="sample in lab.samples"
        :key="sample.id"
        :class="{ active: sample.active }"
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
  gap: 8px;
  padding: 5px;
}
header {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  color: #abc9c4;
}
header small {
  margin-left: auto;
  color: #bdac92;
}
ul {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 160px), 1fr));
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}
li {
  display: grid;
  grid-template-columns: 25px 1fr;
  gap: 5px;
  padding: 8px;
  border: 1px solid #4c5256;
  background: #19252b;
}
li.active {
  border-color: #97d4bd;
  background: #253c35;
}
li strong,
li small {
  grid-column: 2;
  font-size: 12px;
}
li small {
  color: #b7ccbe;
}
button {
  grid-column: 1 / -1;
  padding: 4px 8px;
  border: 1px solid #876744;
  background: #302b28;
  color: #efd8b9;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
button:disabled {
  opacity: 0.45;
  cursor: default;
}
button[aria-pressed='true'] {
  background: #3c5a49;
  border-color: #97d4bd;
}
.specimen {
  grid-row: 1 / 3;
  position: relative;
  height: 30px;
  border: 2px solid #78a3aa;
  border-top: 4px solid #bd9c67;
  background: #243941;
}
.specimen i {
  position: absolute;
  inset: 7px 4px 4px;
  background: #92c488;
  box-shadow: 0 0 6px #82c28d70;
}
</style>
