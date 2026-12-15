<script setup lang="ts">
import {
  computed,
  nextTick,
  ref,
} from 'vue';

import {
  isSpecializedSkill,
  type SpecializedSkill,
} from '../content/skillTrees.ts';
import {
  type CrewSkill,
  type EngineeringBranch,
  engineeringBranches,
} from '../sim/crewProgression.ts';
import type {
  CrewSession,
} from '../sim/session.ts';
import type {
  WorkFocus,
} from '../sim/workFocus.ts';
import {
  default as PixelIcon,
} from './PixelIcon.vue';
import {
  default as ReadoutGauge,
} from './ReadoutGauge.vue';
import {
  default as WorkFocusSelect,
} from './WorkFocusSelect.vue';

const props = defineProps<{ progress: CrewSession['crewProgress'] }>();
const emit = defineEmits<{
  engineeringBranch: [branch: EngineeringBranch | null];
  workFocus: [focus: WorkFocus];
  alienLab: [];
  specialization: [skill: SpecializedSkill, branch: 'a' | 'b' | null];
}>();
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

type BranchId = 'a' | 'b' | EngineeringBranch;
type Milestone = { level: number; label: string; detail: string };
type Branch = { id: BranchId; name: string; effects: readonly Milestone[] };
const overviewOpen = ref(true);
const selectedSkill = ref<CrewSkill>('mechanics');
const overviewButtons = ref<HTMLButtonElement[]>([]);
const overviewBack = ref<HTMLButtonElement | null>(null);
const overview = computed(() =>
  props.progress.skills.map((entry) => ({
    ...entry,
    ...skills[entry.skill],
    experience: experienceText(entry.earned, entry.required),
    accessibleLabel:
      skills[entry.skill].name +
      ' skill tree, level ' +
      entry.level +
      ', ' +
      experienceText(entry.earned, entry.required),
    speedBonus: entry.speed > 1 ? '+' + ((entry.speed - 1) * 100).toFixed(1) + '% speed' : '',
    path:
      entry.skill === 'engineering'
        ? props.progress.engineering.branch && branchCards[props.progress.engineering.branch].name
        : entry.branch && entry.choices?.[entry.branch === 'a' ? 0 : 1].name,
  })));
const current = computed(() =>
  props.progress.skills.find((entry) => entry.skill === selectedSkill.value));
const info = computed(() => skills[selectedSkill.value]);
const activeBranch = computed(() =>
  selectedSkill.value === 'engineering'
    ? props.progress.engineering.branch
    : (current.value?.branch ?? null));
const branches = computed<readonly Branch[]>(() => {
  if (selectedSkill.value === 'engineering')
    return engineeringBranches.map((id) => ({
      id,
      name: branchCards[id].name,
      effects: branchCards[id].effects,
    }));
  return (
    current.value?.choices?.map((choice, index) => ({
      id: index === 0 ? 'a' : 'b',
      name: choice.name,
      effects: choice.effects.map((detail, tier) => ({
        level: [3, 8, 15][tier] ?? 15,
        label: ['Specialization', 'Advanced practice', 'Mastery'][tier] ?? 'Mastery',
        detail,
      })),
    })) ?? []
  );
});
const previewId = ref<BranchId>('a');

const preview = computed(
  () => branches.value.find((branch) => branch.id === previewId.value) ?? branches.value[0],
);
const chosen = computed(() => !!preview.value && activeBranch.value === preview.value.id);
const canChoose = computed(() =>
  selectedSkill.value === 'engineering'
    ? props.progress.engineering.unlocked
    : (current.value?.level ?? 1) >= 3);
const requirement = computed(() => {
  if ((current.value?.level ?? 1) < 3) return info.value.name + ' L3 required';
  return selectedSkill.value === 'engineering' && !props.progress.engineering.unlocked
    ? 'Bring the Build PC online'
    : '';
});
const actionLabel = computed(() =>
  chosen.value
    ? 'Selected specialization'
    : requirement.value || 'Choose ' + (preview.value?.name ?? 'specialization'));
const milestones = computed<readonly Milestone[]>(() => {
  if (preview.value) return preview.value.effects;
  if (selectedSkill.value === 'alienResearch') {
    const levels = [1, 8, 15];
    const next = (1 + Math.floor(((current.value?.level ?? 1) - 1) / 7)) * 7 + 1;
    if (next > 15) levels.push(next);
    return levels.map((level) => ({
      level,
      label: 1 + Math.floor((level - 1) / 7) + ' specimen slot' + (level === 1 ? '' : 's'),
      detail: 'Capacity for active specimen bonuses in the Alien Research Lab.',
    }));
  }
  const next = (current.value?.level ?? 1) + 1;
  const remaining = Math.ceil(
    Math.max(0, (current.value?.required ?? 0) - (current.value?.earned ?? 0)),
  );
  return [
    {
      level: 1,
      label: 'Harvest and cultivate',
      detail: 'Growing food and harvesting crops earns Farming XP.',
    },
    {
      level: next,
      label: 'Next farming level',
      detail:
        'Earn ' + remaining + ' more XP. Crop growth improves automatically as Farming levels up.',
    },
  ];
});
async function openSkill(skill: CrewSkill): Promise<void> {
  selectedSkill.value = skill;
  previewId.value = activeBranch.value ?? branches.value[0]?.id ?? 'a';
  overviewOpen.value = false;
  await nextTick();
  overviewBack.value?.focus();
}
async function openOverview(): Promise<void> {
  overviewOpen.value = true;
  await nextTick();
  overviewButtons.value
    .find((button) => button.id === 'skill-overview-' + selectedSkill.value)
    ?.focus();
}
function choose(): void {
  const branch = preview.value;
  if (!branch || !canChoose.value || chosen.value) return;
  if (
    selectedSkill.value === 'engineering' &&
    (branch.id === 'shipwright' || branch.id === 'installer')
  )
    emit('engineeringBranch', branch.id);
  else if (isSpecializedSkill(selectedSkill.value) && (branch.id === 'a' || branch.id === 'b'))
    emit('specialization', selectedSkill.value, branch.id);
}
function state(level: number): 'active' | 'ready' | 'locked' {
  if ((current.value?.level ?? 1) < level) return 'locked';
  return !branches.value.length || chosen.value ? 'active' : 'ready';
}
function stateLabel(level: number): string {
  if (state(level) === 'locked') return 'L' + level + ' required';
  if (!branches.value.length) return 'Unlocked';
  if (selectedSkill.value === 'engineering' && !canChoose.value && !chosen.value)
    return 'Build PC required';
  return chosen.value ? 'Active' : 'Available';
}
function experienceText(earned: number, required: number): string {
  return Math.floor(earned + 1e-8) + ' / ' + required + ' XP';
}
</script>

<template>
  <section
    class="skills"
    :class="overviewOpen ? undefined : selectedSkill"
    aria-label="Callum skills"
  >
    <ReadoutGauge
      class="overall"
      :label="'Callum · L' + progress.overall.level"
      :value="progress.overall.earned"
      :maximum="progress.overall.required"
      :description="experienceText(progress.overall.earned, progress.overall.required)"
    />
    <WorkFocusSelect
      v-if="overviewOpen"
      :focus="progress.workFocus"
      @change="emit('workFocus', $event)"
    />
    <ul
      v-if="overviewOpen"
      class="skill-overview"
      aria-label="All skills"
    >
      <li
        v-for="entry in overview"
        :key="entry.skill"
      >
        <button
          :id="'skill-overview-' + entry.skill"
          ref="overviewButtons"
          class="skill-card"
          :class="entry.skill"
          type="button"
          :title="entry.source"
          :aria-label="entry.accessibleLabel"
          @click="openSkill(entry.skill)"
        >
          <span
            class="overview-heading"
          >
            <PixelIcon
              :name="entry.icon"
            />
            <strong>{{ entry.name }}</strong>
            <b
              class="level-badge"
            >L{{ entry.level }}</b>
          </span>
          <progress
            :value="entry.earned"
            :max="entry.required"
            :aria-label="entry.name + ' XP'"
          />
          <span
            class="overview-xp"
          >{{ entry.experience }}</span>
          <span
            v-if="entry.bonus || entry.speedBonus"
            class="overview-bonus"
          >
            <span
              v-if="entry.bonus"
            >{{ entry.bonus }}</span>
            <span
              v-if="entry.speedBonus"
            >{{ entry.speedBonus }}</span>
          </span>
          <span
            v-if="entry.path"
            class="overview-path"
          >{{ entry.path }}</span>
        </button>
      </li>
    </ul>
    <template
      v-else-if="current"
    >
      <button
        ref="overviewBack"
        class="overview-back"
        type="button"
        @click="openOverview"
      >
        ← All skills
      </button>
      <article
        class="skill-root"
        :aria-label="info.name + ' progress'"
      >
        <header>
          <PixelIcon
            :name="info.icon"
          />
          <h3>{{ info.name }}</h3>
          <b
            class="level-badge"
          >L{{ current.level }}</b>
        </header>
        <div
          class="xp-copy"
        >
          <span>{{ experienceText(current.earned, current.required) }}</span><span>Next · L{{ current.level + 1 }}</span>
        </div>
        <progress
          :value="current.earned"
          :max="current.required"
          :aria-label="info.name + ' XP'"
        />
        <p
          v-if="current.bonus || current.speed > 1"
          class="skill-bonus"
        >
          <span
            v-if="current.bonus"
          >{{ current.bonus }}</span><span
            v-if="current.speed > 1"
          >+{{ ((current.speed - 1) * 100).toFixed(1) }}% speed</span>
        </p>
      </article>
      <template
        v-if="branches.length"
      >
        <div
          class="tree-stem"
          aria-hidden="true"
        />
        <div
          class="branch-heading"
        >
          <h4>Specialization</h4>
          <small>Unlocks at L3</small>
        </div>
        <div
          class="branch-picker"
          role="group"
          :aria-label="info.name + ' specializations'"
        >
          <button
            v-for="branch in branches"
            :key="branch.id"
            type="button"
            class="branch-option"
            :aria-label="'Preview ' + branch.name"
            :aria-pressed="preview?.id === branch.id"
            @click="previewId = branch.id"
          >
            <span
              class="branch-name"
            >{{ branch.name }}</span><small
              v-if="activeBranch === branch.id"
            >Chosen path</small>
          </button>
        </div>
        <div
          class="branch-action"
        >
          <button
            class="choose-branch"
            type="button"
            :disabled="!canChoose || chosen"
            @click="choose"
          >
            {{ actionLabel }}
          </button>
          <button
            v-if="selectedSkill === 'engineering' && progress.engineering.unlocked && activeBranch"
            class="queue-order"
            type="button"
            @click="emit('engineeringBranch', null)"
          >
            Use queue order
          </button>
        </div>
      </template>
      <section
        class="tree-detail"
        :aria-label="info.name + ' skill tree'"
      >
        <header
          class="path-heading"
        >
          <h4>
            {{
              preview?.name ?? (selectedSkill === 'farming' ? 'Crop growth' : 'Specimen capacity')
            }}
          </h4>
          <small
            v-if="preview"
          >L3 → L8 → L15</small>
        </header>
        <ol
          class="skill-path"
        >
          <li
            v-for="node in milestones"
            :key="node.level"
            :class="state(node.level)"
          >
            <article
              class="perk-node"
            >
              <header>
                <b>L{{ node.level }} · {{ node.label }}</b><small
                  class="node-state"
                >{{ stateLabel(node.level) }}</small>
              </header>
              <p>{{ node.detail }}</p>
            </article>
          </li>
        </ol>
        <p
          v-if="preview"
          class="tree-note"
        >
          Chosen-path perks unlock automatically as this skill reaches L3, L8 and L15.
        </p>
        <div
          v-if="selectedSkill !== 'farming'"
          class="training-note"
        >
          <strong>Training</strong>
          <p
            class="skill-source"
          >
            {{ info.source }}
          </p>
        </div>
        <button
          v-if="selectedSkill === 'alienResearch'"
          class="lab-link"
          type="button"
          @click="emit('alienLab')"
        >
          Open Alien Research Lab
        </button>
      </section>
    </template>
  </section>
</template>

<style scoped>
.skills {
  --accent: #a7cbb5;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
  min-width: 0;
  padding: 2px;
  color: var(--ui-text, #dce6dc);
  overflow-wrap: normal;
}
.skills.mechanics,
.skill-card.mechanics {
  --accent: #83c8b6;
}
.skills.engineering,
.skills.piloting,
.skill-card.engineering,
.skill-card.piloting {
  --accent: #e2b77b;
}
.skills.crafting,
.skills.mining,
.skill-card.crafting,
.skill-card.mining {
  --accent: #e4a47e;
}
.skills.robotics,
.skills.alienResearch,
.skill-card.robotics,
.skill-card.alienResearch {
  --accent: #97bde0;
}
.skills > * {
  min-width: 0;
}
.overall {
  padding: 0 2px;
}
.overall :deep(.label) {
  font-size: 10px;
}
.skill-overview {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 172px), 1fr));
  gap: 7px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.skill-overview li {
  min-width: 0;
}
.skills .skill-overview .skill-card {
  display: grid;
  align-content: start;
  justify-items: stretch;
  gap: 6px;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 72px;
  padding: 8px;
  border: 1px solid var(--ui-border, #395157);
  border-top: 2px solid var(--accent);
  border-radius: 5px;
  background: #16252a;
  text-align: left;
  white-space: normal;
  overflow-wrap: normal;
  word-break: normal;
}
.overview-heading {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 12px;
  line-height: 1.35;
  color: #e4eadc;
}
.overview-heading strong {
  font-weight: 600;
  overflow-wrap: break-word;
}
.overview-heading .level-badge {
  padding: 2px 5px;
  white-space: nowrap;
}
.overview-xp,
.overview-bonus,
.overview-path {
  font-size: 11px;
  line-height: 1.35;
  overflow-wrap: break-word;
}
.overview-xp {
  color: var(--ui-muted, #a1b7b1);
}
.overview-bonus {
  display: grid;
  gap: 2px;
  color: var(--accent);
}
.overview-path {
  color: #b3d8b9;
}
.skills button.overview-back:enabled {
  justify-self: start;
  min-height: 44px;
  padding: 8px 12px;
}
.skill-root {
  padding: 10px;
  border: 1px solid var(--ui-border, #395157);
  border-top: 2px solid var(--accent);
  border-radius: 6px;
  background: #16252a;
}
.skill-root > header,
.xp-copy,
.branch-heading,
.path-heading,
.perk-node header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}
h3,
h4,
p {
  margin: 0;
}
h3 {
  flex: 1;
  font-size: 15px;
  font-weight: 600;
  color: #e4eadc;
}
h4 {
  font-size: 12px;
  font-weight: 600;
}
.level-badge {
  padding: 2px 7px;
  border: 1px solid #5d6f66;
  border-radius: 4px;
  color: var(--accent);
  font-size: 12px;
}
.xp-copy {
  margin-block: 8px 4px;
  color: var(--ui-muted, #a1b7b1);
  font-size: 11px;
}
.skill-root progress,
.skill-card progress {
  display: block;
  width: 100%;
  height: 6px;
  border: 0;
  border-radius: 2px;
  background: #2b3d42;
  appearance: none;
  accent-color: var(--accent);
}
progress::-webkit-progress-bar {
  background: #2b3d42;
}
progress::-webkit-progress-value {
  background: var(--accent);
}
progress::-moz-progress-bar {
  background: var(--accent);
}
.skill-source,
.skill-bonus {
  margin-top: 9px;
  font-size: 12px;
  line-height: 1.5;
  overflow-wrap: break-word;
}
.skill-source {
  color: #b6c7bf;
}
.skill-bonus {
  display: grid;
  gap: 3px;
  color: var(--accent);
}
.tree-stem {
  justify-self: center;
  width: 1px;
  height: 12px;
  margin-block: -10px;
  background: #547165;
}
.branch-heading {
  color: #cadbd0;
}
.branch-heading small,
.path-heading small {
  flex-shrink: 0;
  color: var(--ui-muted, #a1b7b1);
  font-size: 10px;
}
.branch-picker {
  position: relative;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  padding-top: 12px;
}
.branch-picker::before {
  position: absolute;
  inset: 0 25% auto;
  height: 1px;
  background: #547165;
  content: '';
}
.skills .branch-option {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: center;
  align-items: start;
  justify-items: start;
  gap: 4px;
  min-width: 0;
  min-height: 52px;
  padding: 9px 10px;
  text-align: left;
  white-space: normal;
  overflow-wrap: normal;
  word-break: normal;
  font-size: 12px;
}
.branch-option::before {
  position: absolute;
  inset: auto auto 100% 50%;
  width: 1px;
  height: 12px;
  background: #547165;
  content: '';
}
.branch-name {
  display: block;
  width: 100%;
  max-width: 100%;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
  overflow-wrap: break-word;
}
.branch-option small {
  display: block;
  color: #9fd0b2;
  font-size: 10px;
}
.branch-action {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.skills .choose-branch {
  min-height: 44px;
  padding: 8px 12px;
  border-color: #6c927c;
  background: #2a4337;
  color: #dfebd8;
  white-space: normal;
  overflow-wrap: normal;
}
.skills .choose-branch:disabled {
  opacity: 1;
  border-color: #3b5051;
  background: #162428;
  color: #a7b9b1;
  cursor: default;
}
.skills .queue-order {
  min-height: 44px;
  background: transparent;
  border-color: transparent;
}
.tree-detail {
  display: grid;
  gap: 10px;
}
.path-heading {
  color: #d2e0d4;
}
.skill-path {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.skill-path li {
  position: relative;
  min-width: 0;
  padding-left: 26px;
}
.skill-path li::before {
  position: absolute;
  top: 19px;
  left: 8px;
  width: 9px;
  height: 9px;
  border: 1px solid #62766f;
  border-radius: 50%;
  background: #142126;
  content: '';
}
.skill-path li:not(:last-child)::after {
  position: absolute;
  inset: 29px auto -20px 12px;
  width: 1px;
  background: #3b5350;
  content: '';
}
.skill-path li.active::before {
  background: var(--accent);
  border-color: var(--accent);
}
.perk-node {
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid #344b4e;
  border-radius: 5px;
  background: #142126;
}
.perk-node header {
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 8px;
}
.perk-node b {
  color: #d2dfd4;
  font-size: 11px;
  font-weight: 600;
}
.node-state {
  color: #a6b7b3;
  font-size: 10px;
}
.active .perk-node {
  border-color: #607e6b;
  background: #1c302b;
}
.active .node-state {
  color: #b3d8b9;
}
.perk-node p {
  margin-top: 6px;
  color: #c4d1ca;
  font-size: 12px;
  line-height: 1.55;
  overflow-wrap: break-word;
  word-break: normal;
}
.tree-note {
  color: var(--ui-muted, #a1b7b1);
  font-size: 11px;
  line-height: 1.5;
}
.training-note strong {
  color: var(--ui-muted, #a1b7b1);
  font-size: 11px;
  font-weight: 500;
}
.skills .lab-link {
  justify-self: start;
  min-height: 44px;
}
@media (min-width: 640px) {
  .branch-name {
    font-size: 14px;
  }
}
</style>
