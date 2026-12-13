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

defineProps<{ progress: CrewSession['crewProgress'] }>();

const skills = {
  piloting: { name: 'Piloting', icon: 'route', source: 'Visit new sectors' },
  mining: { name: 'Mining', icon: 'furnace', source: 'Extract and deliver raw materials' },
  exploration: { name: 'Exploration', icon: 'radar', source: 'Record new discoveries' },
  logistics: {
    name: 'Logistics',
    icon: 'cargo',
    source: 'Deliver materials and finished components',
  },
  research: { name: 'Research', icon: 'settings', source: 'Complete laboratory experiments' },
  mechanics: { name: 'Mechanics', icon: 'settings', source: 'Restore rooms and equipment' },
  engineering: { name: 'Engineering', icon: 'build', source: 'Build rooms and install upgrades' },
  crafting: { name: 'Crafting', icon: 'furnace', source: 'Craft parts and smelt materials' },
  robotics: { name: 'Robotics', icon: 'robot', source: 'Repair Pip and install robot hardware' },
} as const;

function experienceText(earned: number, required: number): string {
  return `${Math.floor(earned + 1e-8)} / ${required} XP`;
}
</script>

<template>
  <section
    class="skills"
    aria-label="Callum skills"
  >
    <ReadoutGauge
      class="overall"
      :label="`Callum · L${progress.overall.level}`"
      :value="progress.overall.earned"
      :maximum="progress.overall.required"
      :description="experienceText(progress.overall.earned, progress.overall.required)"
    />
    <ul>
      <li
        v-for="entry in progress.skills"
        :key="entry.skill"
        class="skill"
        :class="entry.skill"
        :title="skills[entry.skill].source"
      >
        <header>
          <PixelIcon
            :name="skills[entry.skill].icon"
          />
          <strong>{{ skills[entry.skill].name }}</strong>
          <b>L{{ entry.level }}</b>
        </header>
        <progress
          :value="entry.earned"
          :max="entry.required"
          :aria-label="`${skills[entry.skill].name} XP`"
        />
        <div
          class="skill-readout"
        >
          <small>{{ experienceText(entry.earned, entry.required) }}</small>
          <small
            v-if="entry.speed > 1"
            class="bonus"
          >+{{ ((entry.speed - 1) * 100).toFixed(1) }}% speed</small>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.skills {
  display: grid;
  gap: 7px;
  padding: 4px;
}
.overall {
  padding: 6px 8px;
  border: 1px solid #876744;
  background: linear-gradient(110deg, #33291e, #1e2023);
}
ul {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 125px), 1fr));
  gap: 6px;
  padding: 0;
  margin: 0;
  list-style: none;
}
.skill {
  --accent: #e4b374;
  display: grid;
  gap: 5px;
  padding: 6px;
  border: 1px solid #3c454d;
  border-top: 2px solid var(--accent);
  background: #191e24;
}
.skill.mechanics {
  --accent: #83c8b6;
}
.skill.crafting {
  --accent: #ed9569;
}
.skill.robotics {
  --accent: #8fbde6;
}
header,
.skill-readout {
  display: flex;
  align-items: center;
  gap: 5px;
}
header strong {
  color: #efd8b9;
  font-size: 13px;
  margin-right: auto;
}
header b {
  color: var(--accent);
  font-size: 12px;
}
.skill-readout {
  color: #bcb3ae;
  font-size: 12px;
  flex-wrap: wrap;
  justify-content: space-between;
}
.bonus {
  color: var(--accent);
}
progress {
  width: 100%;
  height: 6px;
  border: 0;
  background: #343941;
  appearance: none;
  accent-color: var(--accent);
}
progress::-webkit-progress-bar {
  background: #343941;
}
progress::-webkit-progress-value {
  background: var(--accent);
}
progress::-moz-progress-bar {
  background: var(--accent);
}
</style>
