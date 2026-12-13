<script setup lang="ts">
import {
  ref,
} from 'vue';

import {
  isSpecializedSkill,
  type SpecializedSkill,
} from '../content/skillTrees.ts';
import {
  type EngineeringBranch,
  engineeringBranches,
} from '../sim/crewProgression.ts';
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
const emit = defineEmits<{
  engineeringBranch: [branch: EngineeringBranch | null];
  alienLab: [];
  specialization: [skill: SpecializedSkill, branch: 'a' | 'b' | null];
}>();
const treeOpen = ref(false);
const branchCards = {
  shipwright: {
    name: 'Shipwright',
    icon: 'route',
    effects: [
      {
        level: 3,
        icon: 'route',
        label: 'Corridors first',
        detail: 'Prioritize reachable corridors',
      },
      {
        level: 8,
        icon: 'build',
        label: 'Batch assembly',
        detail: 'Chain matching hull sections without a separate inspection walk',
      },
      {
        level: 15,
        icon: 'door',
        label: 'On-site sign-off',
        detail:
          'Finish hull and corridor inspections on site and continue directly to the next job',
      },
    ],
  },
  installer: {
    name: 'Installer',
    icon: 'build',
    effects: [
      {
        level: 3,
        icon: 'build',
        label: 'Modules first',
        detail: 'Prioritize reachable equipment modules',
      },
      {
        level: 8,
        icon: 'robot',
        label: 'Chain setup',
        detail: 'Prepare the next ready equipment module without a separate inspection walk',
      },
      {
        level: 15,
        icon: 'power',
        label: 'Direct commissioning',
        detail: 'Finish equipment module checks on site and continue directly to the next job',
      },
    ],
  },
} as const;

const skills = {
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
  farming: {
    name: 'Farming',
    icon: 'plant',
    source: 'Harvest crops and cultivate food · level bonus improves crop growth',
  },
  alienResearch: {
    name: 'Alien Research',
    icon: 'radar',
    source:
      'Analyze biological samples in the Alien Research Lab to unlock active specimen bonuses',
  },
  piloting: {
    name: 'Piloting',
    icon: 'helm',
    source: 'Fly through new navigation cells · manual flying earns full XP, autopilot earns 10%',
  },
} as const;

function chooseSpecialization(skill: string, index: number): void {
  if (isSpecializedSkill(skill)) emit('specialization', skill, index === 0 ? 'a' : 'b');
}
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
          <button
            v-if="entry.skill === 'engineering'"
            class="tree-toggle"
            type="button"
            aria-controls="engineering-branches"
            :aria-expanded="treeOpen"
            @click="treeOpen = !treeOpen"
          >
            Engineering
            <span
              aria-hidden="true"
            >{{ treeOpen ? '▴' : '▾' }}</span>
          </button>
          <button
            v-else-if="entry.skill === 'alienResearch'"
            class="tree-toggle"
            type="button"
            @click="emit('alienLab')"
          >
            Alien Research
          </button>
          <strong
            v-else
          >{{ skills[entry.skill].name }}</strong>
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
            v-if="entry.bonus"
            class="bonus"
          >{{ entry.bonus }}</small>
          <small
            v-if="entry.speed > 1"
            class="bonus"
          >+{{ ((entry.speed - 1) * 100).toFixed(1) }}% speed</small>
        </div>
        <details
          v-if="entry.choices"
          class="specialization"
        >
          <summary>
            {{
              entry.branch
                ? entry.choices[entry.branch === 'a' ? 0 : 1].name
                : 'Specialization · L3'
            }}
          </summary>
          <div
            class="branch-choices"
          >
            <button
              v-for="(choice, index) in entry.choices"
              :key="choice.name"
              class="branch"
              type="button"
              :disabled="entry.level < 3"
              :aria-pressed="entry.branch === (index === 0 ? 'a' : 'b')"
              @click="chooseSpecialization(entry.skill, index)"
            >
              <PixelIcon
                :name="skills[entry.skill].icon"
              /><span><strong>{{ choice.name }}</strong><span
                v-for="(effect, tier) in choice.effects"
                :key="effect"
                class="branch-effect"
                :class="{
                  available: entry.tier > tier,
                  active: entry.tier > tier && entry.branch === (index === 0 ? 'a' : 'b'),
                }"
              ><b>L{{ [3, 8, 15][tier] }}</b><small>{{ effect }}</small></span></span>
            </button>
          </div>
        </details>
      </li>
    </ul>
    <section
      v-if="treeOpen"
      id="engineering-branches"
      class="engineering-tree"
      aria-label="Engineering branches"
    >
      <header>
        <span
          v-if="!progress.engineering.unlocked"
        >Unlock at Engineering L{{ progress.engineering.requiredLevel }} with Build PC
          online</span>
        <button
          v-else
          class="default-branch"
          type="button"
          :aria-pressed="progress.engineering.branch === null"
          @click="emit('engineeringBranch', null)"
        >
          Queue order
        </button>
      </header>
      <div
        class="branch-choices"
      >
        <button
          v-for="branch in engineeringBranches"
          :key="branch"
          class="branch"
          type="button"
          :aria-pressed="progress.engineering.branch === branch"
          :disabled="!progress.engineering.unlocked"
          @click="emit('engineeringBranch', branch)"
        >
          <PixelIcon
            :name="branchCards[branch].icon"
          />
          <span>
            <strong>{{ branchCards[branch].name }}</strong>
            <span
              v-for="effect in branchCards[branch].effects"
              :key="effect.level"
              class="branch-effect"
              :class="{
                available: progress.engineering.level >= effect.level,
                active:
                  progress.engineering.branch === branch &&
                  progress.engineering.level >= effect.level,
              }"
              :title="effect.detail"
            >
              <b>L{{ effect.level }}</b>
              <PixelIcon
                :name="effect.icon"
              />
              <small>{{ effect.label }}</small>
            </span>
          </span>
        </button>
      </div>
    </section>
  </section>
</template>

<style scoped>
.specialization {
  grid-column: 1 / -1;
}
.specialization summary {
  cursor: pointer;
  font-size: 11px;
  color: #a4c3bc;
}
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
.tree-toggle,
.default-branch,
.branch {
  display: inline-flex;
  align-items: center;
  border: 1px solid #5f5145;
  background: #25242a;
  color: #efd8b9;
  font-family: inherit;
  cursor: pointer;
}
.tree-toggle:hover,
.default-branch:hover,
.branch:hover,
.tree-toggle[aria-expanded='true'],
.default-branch[aria-pressed='true'],
.branch[aria-pressed='true'] {
  border-color: #ba864e;
  background: #493222;
  color: #ffe1a6;
}
.branch:disabled {
  opacity: 0.5;
  cursor: default;
}
.tree-toggle {
  height: auto;
  padding: 0 3px;
  margin-right: auto;
  gap: 4px;
  font-size: 13px;
}
.engineering-tree {
  display: grid;
  gap: 10px;
  padding: 6px;
  border: 1px solid #554639;
  background: #15191f;
}
.engineering-tree > header {
  justify-content: center;
  min-height: 24px;
  color: #c5b39c;
  font-size: 12px;
  text-align: center;
}
.default-branch {
  height: 24px;
  padding: 2px 8px;
  font-size: 12px;
}
.branch-choices {
  position: relative;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.branch-choices::before {
  position: absolute;
  inset: -6px 25% auto;
  height: 5px;
  border: solid #876744;
  border-width: 1px 1px 0;
  content: '';
  pointer-events: none;
}
.branch {
  justify-content: flex-start;
  min-height: 44px;
  height: auto;
  gap: 6px;
  padding: 4px 6px;
  text-align: left;
  white-space: normal;
}
.branch > span {
  display: grid;
  gap: 5px;
  width: 100%;
}
.branch-effect {
  display: flex;
  gap: 5px;
  align-items: center;
  opacity: 0.4;
}
.branch-effect.available {
  opacity: 1;
}
.branch-effect.active b {
  color: #97d4bd;
}
.branch-effect b {
  font-size: 10px;
  min-width: 18px;
}
.branch-effect svg {
  width: 12px;
  height: 12px;
}
.branch-effect small {
  font-size: 11px;
}
.branch strong {
  font-size: 13px;
}
.branch small {
  color: #c5b39c;
  font-size: 11px;
}
</style>
