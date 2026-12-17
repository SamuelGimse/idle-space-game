<script setup lang="ts">
import {
  computed,
  ref,
} from 'vue';

import type {
  Game,
} from './game.ts';
import {
  unit,
} from './industry.ts';
import {
  metalName,
  metals,
  minerals,
  type Ore,
  survivalOres,
  survivalRarity,
} from './minerals.ts';
import {
  requirementText,
  unlocked,
} from './oreFilter.ts';

const props = defineProps<{ game: Game }>();
const emit = defineEmits<{ change: [items: Ore[], action: 'on' | 'off' | 'only'] }>();
const query = ref('');
const all = props.game.survival ? survivalOres : minerals.map((m) => m.id);
const rows = computed(() =>
  metals
    .filter((m) => all.includes(m.minerals[0][0]))
    .map((m) => {
      const items = m.minerals.map(([id]) => id).filter((id) => all.includes(id));
      const count = items.filter((id) => !props.game.ignoredOres.includes(id)).length;
      const available = unlocked(props.game, m.minerals[0][0]);
      return { m, items, available, count };
    }));
const active = computed(() => rows.value.filter((row) => row.available && row.count));
const matches = computed(() =>
  rows.value.filter(({ m, items }) => {
    const q = query.value.trim().toLowerCase();
    return (
      !q ||
      [
        m.symbol,
        m.id,
        ...m.minerals
          .filter(([id]) => items.includes(id))
          .flatMap(([, name, formula]) => [name, formula, formula.normalize('NFKC')]),
      ].some((s) => s.toLowerCase().includes(q))
    );
  }));
</script>
<template>
  <section
    class="filter"
  >
    <header>
      <span>Auto-mining</span><strong>{{ active.length }} / {{ rows.length }} elements</strong>
    </header>
    <p
      v-if="game.survival"
    >
      Choose ores to mine. A single smelter can refine all four.
    </p>
    <p
      v-else
    >
      Each weapon skips ores it cannot mine. Belt drones and probes follow your selection. Expand an
      element to choose specific minerals.
    </p>
    <div
      class="tools"
    >
      <input
        v-model="query"
        type="search"
        placeholder="Element or mineral"
        aria-label="Search ore filters"
        @keydown.stop
        @keydown.esc="query = ''"
      >
      <button
        @click="emit('change', all, 'on')"
      >
        All
      </button>
      <button
        @click="emit('change', all, 'off')"
      >
        None
      </button>
    </div>
    <p
      v-if="!active.length"
      class="paused"
    >
      Mining paused · Select an available ore
    </p>
    <p
      v-if="!matches.length"
    >
      No matching ores
    </p>
    <article
      v-for="{ m, items, count, available } in matches"
      :key="m.id"
      :class="{ locked: !available }"
    >
      <div
        class="row"
      >
        <button
          class="element"
          :aria-label="'Mine ' + metalName(m.id)"
          :disabled="!available"
          :aria-pressed="count === items.length ? 'true' : count ? 'mixed' : 'false'"
          @click="emit('change', items, count === items.length ? 'off' : 'on')"
        >
          <b>{{ m.symbol }}</b>
          <span>{{ metalName(m.id)
          }}<small
            v-if="game.survival"
          >{{ m.minerals[0][1] }} · {{ survivalRarity[m.minerals[0][0]] }} · ⬡
            {{ unit(game, m.minerals[0][0]) }}</small><small
            v-if="!available"
          >{{
            requirementText(items[0] ?? m.minerals[0][0], !!game.survival)
          }}</small><small
            v-else-if="!game.survival"
          >{{ count }} / {{ items.length }} minerals</small></span>
          <i>{{
            !available ? 'Locked' : count === items.length ? '✓ On' : count ? 'Some' : 'Off'
          }}</i>
        </button>
        <button
          v-if="available"
          class="only"
          :aria-label="'Only ' + metalName(m.id)"
          @click="emit('change', items, 'only')"
        >
          Only
        </button>
      </div>
      <details
        v-if="available && !game.survival"
      >
        <summary>Minerals</summary>
        <label
          v-for="[id, name, formula] in m.minerals"
          :key="id"
        >
          <input
            type="checkbox"
            :checked="!game.ignoredOres.includes(id)"
            @change="emit('change', [id], game.ignoredOres.includes(id) ? 'on' : 'off')"
          >
          {{ name }}<small>{{ formula }}</small>
        </label>
      </details>
    </article>
  </section>
</template>
<style scoped>
.filter {
  padding: 4px 0 8px;
  color: #d8e4e8;
  font-size: 13px;
}
header,
.tools,
.row,
label,
.element {
  display: flex;
  align-items: center;
  gap: 8px;
}
header {
  justify-content: space-between;
  font-size: 14px;
}
strong,
.element[aria-pressed='true']:enabled i,
.element[aria-pressed='mixed'] i {
  color: #87e6de;
}
p,
small,
summary {
  color: #98acb8;
  line-height: 1.45;
}
input,
button {
  color: inherit;
  background: none;
  border: 0;
  font: inherit;
}
button,
summary,
label {
  cursor: pointer;
}
input[type='search'],
.tools button,
.only {
  border: 1px solid #36515d;
  padding: 8px;
  border-radius: 3px;
  background: #101e26;
}
input[type='search'] {
  flex: 1;
  min-width: 0;
}
.tools {
  padding-bottom: 12px;
}
article {
  padding: 8px 0;
  border-top: 1px solid #263944;
}
button:enabled:hover,
summary:hover,
label:hover {
  color: #bceef9;
  background: #18313c;
}
.element {
  flex: 1;
  min-width: 0;
  text-align: left;
  padding: 4px 0;
}
.element b {
  font: 600 17px monospace;
  text-align: center;
  width: 38px;
  flex-shrink: 0;
  color: #bedce7;
}
.element:enabled[aria-pressed='true'] b {
  color: #8ee7dd;
}
span {
  flex: 1;
}
small {
  display: block;
  font-size: 11px;
  margin-top: 2px;
}
i {
  font: 600 11px system-ui;
  color: #91a6b0;
}
.locked .element {
  cursor: default;
  color: #a7b8c1;
}
.locked b {
  color: #82959e;
}
.locked i,
.paused {
  color: #e6bc7d;
}
.only {
  font-size: 12px;
}
details {
  margin-left: 46px;
}
summary {
  font-size: 12px;
  padding: 4px 0;
}
label {
  padding: 6px 0;
}
label small {
  margin-left: auto;
}
input[type='checkbox'] {
  accent-color: #88e5d9;
}
</style>
