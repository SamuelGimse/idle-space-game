<script setup lang="ts">
import {
  computed,
  ref,
} from 'vue';

import {
  copies,
} from './equipment.ts';
import type {
  Game,
} from './game.ts';
import {
  type Perk,
  prestige,
} from './legacy.ts';
import {
  default as LegacyPanel,
} from './LegacyPanel.vue';
import {
  fields,
  goalsFor,
  gradeThresholds,
  maxPoints,
  metallurgy,
  objective,
  projectName,
  rank,
  skillList,
  stage,
  studies,
  type Study,
  thresholds,
} from './progression.ts';
const props = defineProps<{ game: Game }>();
defineEmits<{ focus: [id: Study]; depart: []; unlock: [id: Perk] }>();
const page = ref('Projects');
const c = computed(() => props.game.career);
const level = computed(() => rank(c.value.xp));
const goals = computed(() => goalsFor(props.game));
const task = computed(() => objective(props.game));
const quality = computed(() => {
  const points = props.game.research;
  const tier = metallurgy(points);
  const last = gradeThresholds[tier - 1] ?? 0;
  const next = gradeThresholds[tier];
  return { mk: tier + 1, next, percent: next ? (100 * (points - last)) / (next - last) : 100 };
});
const projects = computed(() =>
  fields.map((id) => {
    const points = c.value.points[id],
      tier = stage(points);
    const start = thresholds[tier - 1] ?? 0,
      end = thresholds[tier] ?? maxPoints;
    return {
      id,
      tier,
      points,
      ...studies[id],
      end,
      percent: end === start ? 100 : (100 * (points - start)) / (end - start),
    };
  }));
</script>
<template>
  <section>
    <div
      class="rank"
    >
      <div
        class="emblem"
      >
        {{ level.level }}
      </div>
      <div
        class="stretch"
      >
        <div
          class="pair"
        >
          <strong>Expedition level</strong><b>{{ Math.floor(level.within) }} / {{ level.needed }} XP</b>
        </div>
        <div
          class="bar"
        >
          <svg
            viewBox="0 0 100 1"
            preserveAspectRatio="none"
          >
            <rect
              :width="(100 * level.within) / level.needed + '%'"
              height="1"
            />
          </svg>
        </div>
        <small>Each level grants 5 research points</small>
      </div>
    </div>
    <button
      class="goal"
      @click="page = 'Missions'"
    >
      <span
        class="pair"
      ><b>{{ task.name }}</b><strong>{{ Math.floor(task.current) }} / {{ task.need }}</strong></span>
      <small>{{ task.hint }} · +{{ task.reward }} XP</small>
    </button>
    <div
      class="switch"
    >
      <button
        v-for="tab in game.survival
          ? ['Projects', 'Skills', 'Missions']
          : ['Projects', 'Skills', 'Missions', 'Prestige']"
        :key="tab"
        :class="{ chosen: page === tab }"
        @click="page = tab"
      >
        {{ tab
        }}{{
          tab === 'Prestige' && (prestige(game).pending || prestige(game).available) ? ' ✦' : ''
        }}
      </button>
    </div>
    <LegacyPanel
      v-if="page === 'Prestige'"
      :game="game"
      @depart="$emit('depart')"
      @unlock="$emit('unlock', $event)"
    />
    <template
      v-else-if="page === 'Projects'"
    >
      <p>
        Choose a focus. Mining, trade, production and exploration fund it automatically.
        <span
          v-if="!game.survival"
        >{{
          game.level.lab
            ? 'Lab adds ' + game.level.lab * 5 * copies(game.slots, 'lab') + ' RP/min.'
            : 'Build a lab to earn extra RP.'
        }}</span>
      </p>
      <button
        v-for="s in projects"
        :key="s.id"
        :disabled="s.tier === thresholds.length"
        class="project"
        :class="{ selected: c.focus === s.id && s.tier < thresholds.length }"
        @click="$emit('focus', s.id)"
      >
        <span
          class="pair"
        ><strong>{{ s.name }}<em>{{ s.tier }} / {{ thresholds.length }}</em></strong><b>{{
          s.tier === thresholds.length ? 'COMPLETE' : c.focus === s.id ? 'IN RESEARCH' : 'FOCUS'
        }}</b></span>
        <small>{{ s.effect }} per tier</small>
        <span
          class="bar"
        ><svg
          viewBox="0 0 100 1"
          preserveAspectRatio="none"
        >
          <rect
            :width="s.percent + '%'"
            height="1"
          /></svg></span>
        <span
          v-if="s.tier < thresholds.length"
          class="pair"
        ><small>{{ projectName(s.id, s.tier) }}</small><small>{{ Math.floor(s.points) }} / {{ s.end }} RP</small></span>
      </button>
      <div
        class="item"
      >
        <strong>Metallurgy · Mk {{ quality.mk }} / {{ gradeThresholds.length + 1 }}</strong><small>+1 per processed unit · +10 per survey · +25% base value per grade.</small>
        <div
          class="bar"
        >
          <svg
            viewBox="0 0 100 1"
            preserveAspectRatio="none"
          >
            <rect
              :width="quality.percent + '%'"
              height="1"
            />
          </svg>
        </div>
        <small>{{
          quality.next
            ? game.research + ' / ' + quality.next + ' to Mk ' + (quality.mk + 1)
            : 'Mastered'
        }}</small>
      </div>
    </template>
    <template
      v-else-if="page === 'Skills'"
    >
      <p>Permanent bonuses earned through use.</p>
      <div
        v-for="s in skillList(game)"
        :key="s.id"
        class="item"
      >
        <div
          class="pair"
        >
          <strong>{{ s.name }}</strong><b>{{ s.tier }} / {{ s.cap }}</b>
        </div>
        <small>{{ s.effect }} per level</small>
        <div
          class="bar"
        >
          <svg
            viewBox="0 0 100 1"
            preserveAspectRatio="none"
          >
            <rect
              :width="(s.progress / s.step) * 100 + '%'"
              height="1"
            />
          </svg>
        </div>
        <small>{{
          s.tier === s.cap ? 'Mastered' : s.progress + ' / ' + s.step + ' ' + s.unit
        }}</small>
      </div>
    </template>
    <template
      v-else
    >
      <p>
        {{ c.completed }} / {{ goals.length }} objectives<span
          v-if="!game.survival"
        >
          · {{ c.runs }} freight contracts</span>
      </p>
      <div
        v-for="(goal, index) in goals"
        :key="goal.name"
        class="item"
        :class="{ selected: index === c.completed }"
      >
        <div
          class="pair"
        >
          <strong>{{ index + 1 }} · {{ goal.name }}</strong><b>{{ index < c.completed ? 'Completed' : '+' + (20 + index * 10) + ' XP' }}</b>
        </div>
        <small>{{ goal.hint }}</small>
      </div>
    </template>
  </section>
</template>
<style scoped>
section {
  --accent: #9cdadd;
  color: #eef4f5;
  font-size: 14px;
  line-height: 1.45;
}
button {
  display: block;
  font: inherit;
  background: none;
  color: inherit;
  cursor: pointer;
  width: 100%;
  text-align: left;
  padding: 0;
  border: none;
}
button:hover:enabled {
  background-color: #9bd9e311;
}
button:disabled {
  cursor: default;
}
.rank,
.pair,
.switch {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.rank {
  margin: 18px 0;
}
.stretch {
  flex: 1;
}
.emblem {
  border: 1px solid #90c9d46b;
  background: #253941;
  color: var(--accent);
  width: 50px;
  line-height: 50px;
  font-size: 24px;
  font-weight: 600;
  text-align: center;
}
b {
  font-size: 12px;
  color: #efc689;
  font-weight: 600;
}
strong {
  font-weight: 600;
}
small,
p,
em {
  color: #acbec9;
  display: block;
  font-size: 12px;
  font-style: normal;
}
p {
  font-size: 13px;
}
em {
  display: inline;
  margin-left: 8px;
}
.bar {
  display: block;
  background: #2a373f;
  height: 4px;
  margin: 7px 0;
  overflow: hidden;
}
.bar svg {
  height: 100%;
  width: 100%;
  display: block;
  fill: #84c6ce;
}
.goal {
  background: #d4aa6410;
  border-left: 2px solid var(--gold);
  padding: 10px 12px;
  margin-bottom: 16px;
}
.goal b {
  font-size: 14px;
}
.switch {
  gap: 0;
  border-bottom: var(--edge);
}
.switch button {
  text-align: center;
  font-size: clamp(10px, 3vw, 13px);
  padding: 10px 0;
  border-bottom: 2px solid transparent;
  color: #adbec9;
}
.switch .chosen {
  color: white;
  background: #9ad0e010;
  border-color: var(--accent);
}
.project,
.item {
  padding: 12px 10px;
  border-bottom: var(--edge);
  border-left: 2px solid transparent;
}
.project b {
  font-size: 10px;
  letter-spacing: 1px;
  color: #9bbbc6;
}
.selected {
  border-left-color: var(--accent);
  background: #79ddeb0f;
}
.selected b {
  color: #acebf1;
}
</style>
