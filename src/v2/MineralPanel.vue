<script setup lang="ts">
import {
  computed,
  ref,
} from 'vue';

import {
  equipment,
} from './equipment.ts';
import type {
  Game,
} from './game.ts';
import {
  goods,
  productionPath,
  unit,
} from './industry.ts';
import {
  bar,
  colour,
  isOre,
  metalName,
  minerals,
  type Ore,
  survivalMinerals,
  survivalRarity,
} from './minerals.ts';
import {
  remaining,
  vein,
} from './mining.ts';
import {
  requirementText,
  unlocked,
} from './oreFilter.ts';
import {
  type Body,
  distance,
  type Point,
  span,
  vicinity,
} from './space.ts';

const props = defineProps<{ g: Game; here: Point }>();
const emit = defineEmits<{ track: [rock: Body] }>();
const query = ref('');
const modes = ['In range', 'All', 'Collected'] as const;
const mode = ref<(typeof modes)[number]>('In range');
const rocks = computed(() =>
  vicinity({ x: props.here.x * span, y: props.here.y * span }, 5)
    .filter((b) => isOre(b.kind) && remaining(props.g, b) > 0)
    .map((b) => vein(props.g, b)));
const closest = computed(() => {
  const best = new Map<Ore, Body>();
  const origin = props.g.position;
  for (const b of rocks.value) {
    if (!isOre(b.kind)) continue;
    const found = best.get(b.kind);
    if (!found || distance(b, origin) < distance(found, origin)) best.set(b.kind, b);
  }
  return best;
});
const catalog = props.g.survival ? survivalMinerals : minerals;
const rows = computed(() =>
  catalog
    .flatMap((m) => {
      const rock = closest.value.get(m.id);
      const seen = props.g.discovered.includes(m.id);
      const q = query.value.trim().toLowerCase();
      if (!q && ((mode.value === 'Collected' && !seen) || (mode.value === 'In range' && !rock)))
        return [];
      const product = bar(m.metal);
      const path = productionPath(product, props.g);
      if (
        q &&
        ![
          m.name,
          m.symbol,
          m.metal,
          m.formula.normalize('NFKC'),
          m.formula,
          ...path.map((r) => goods[r.output].name),
        ].some((s) => s.toLowerCase().includes(q))
      )
        return [];
      return [
        {
          m,
          seen,
          product,
          rock,
          path,
          meters: rock ? Math.round(distance(rock, props.g.position) / 10) : Infinity,
        },
      ];
    })
    .sort((a, b) => (mode.value === 'In range' ? a.meters - b.meters : 0)));
</script>
<template>
  <section
    class="minerals"
  >
    <header>
      <b>Mineral survey</b><span>{{ catalog.filter((m) => g.discovered.includes(m.id)).length }} /
        {{ catalog.length }} collected</span>
    </header>
    <input
      v-model="query"
      type="search"
      aria-label="Find mineral or element"
      placeholder="Find mineral, element or product"
      @keydown.stop
      @keydown.esc="query = ''"
    >
    <div
      class="filters"
    >
      <button
        v-for="filter in modes"
        :key="filter"
        :class="{ chosen: !query && mode === filter }"
        @click="
          mode = filter;
          query = '';
        "
      >
        {{ filter }}
      </button>
    </div>
    <p>
      Scanning 11 × 11 sectors. Choose a distance to track a deposit. Change auto-mining in Ore
      filter.
    </p>
    <p
      v-if="!rows.length"
    >
      {{
        query
          ? 'No mineral matches this search.'
          : mode === 'Collected'
            ? 'Collect a fragment to record your first mineral.'
            : 'No deposits in range.'
      }}
    </p>
    <article
      v-for="{ m, rock, seen, product, path, meters } in rows"
      :key="m.id"
    >
      <div
        class="top"
      >
        <div
          class="symbol"
        >
          <svg
            width="4"
            height="36"
            aria-hidden="true"
          >
            <rect
              width="4"
              height="36"
              :fill="colour(m.tint)"
            />
          </svg>
          {{ m.symbol }}
        </div>
        <div
          class="identity"
        >
          <b>{{ m.name }}<em
            v-if="seen"
          > ✓</em></b><small>{{ m.formula }}</small>
        </div>
        <button
          v-if="rock"
          :aria-label="'Track ' + m.name"
          @click="emit('track', rock)"
        >
          ◇ {{ meters }} m
        </button>
        <small
          v-else
        >Out of range</small>
      </div>
      <div
        class="facts"
      >
        <strong>⬡ {{ unit(g, m.id) }}</strong><span>{{ m.effort }} HP per unit</span><span>{{
          g.survival ? survivalRarity[m.id] : (m.frequency * 100).toFixed(2) + '% of rocks'
        }}</span>
      </div>
      <small
        v-if="!unlocked(g, m.id)"
      >Locked · {{ requirementText(m.id, !!g.survival) }}</small>
      <small
        v-else-if="g.ignoredOres.includes(m.id)"
      >Off · Ore filter</small>
      <details>
        <summary>
          Smelter {{ g.survival ? 1 : m.tier }} → {{ metalName(m.metal) }} · ⬡
          {{ unit(g, product) }}
        </summary>
        <div
          v-for="r in path"
          :key="r.output"
          class="step"
        >
          <small>{{ r.input.map((i) => goods[i].name).join(' + ') }}</small>
          <div
            class="top"
          >
            <b>{{ goods[r.output].name }}</b><strong>⬡ {{ unit(g, r.output) }}</strong>
          </div>
          <small
            :class="{ ready: g.level[r.id] >= r.min }"
          >{{ equipment[r.id].name }} {{ r.min }} {{ g.level[r.id] >= r.min ? '✓' : '' }}</small>
        </div>
        <small>Hold {{ g.stock[m.id] }} · Pod {{ g.pod[m.id] }} ·
          {{
            g.level.smelter >= (g.survival ? 1 : m.tier)
              ? 'Refining enabled'
              : 'Needs smelter level ' + (g.survival ? 1 : m.tier)
          }}</small>
      </details>
    </article>
  </section>
</template>
<style scoped>
button {
  font: inherit;
  cursor: pointer;
  color: inherit;
  background: none;
  border: 0;
}
input {
  box-sizing: border-box;
}
.minerals {
  font-size: 13px;
  color: #dbe7ed;
}
header,
.top,
.facts,
.filters {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
header {
  margin: 16px 0 12px;
}
header span,
p,
small {
  color: #a4bac6;
  font-size: 12px;
}
p,
small,
details {
  line-height: 1.5;
}
input {
  width: 100%;
  background: #090f14;
  border: 1px solid #354752;
  color: #e5f2ff;
  padding: 10px 8px;
  font: inherit;
}
.filters button {
  padding: 10px 0;
  flex: 1;
  color: #abc0cc;
  text-align: center;
  border-bottom: 2px solid transparent;
}
.filters .chosen {
  border-color: #84d6df;
  color: #a1e1e5;
}
article {
  padding: 13px 0;
  border-top: 1px solid #34424a;
}
.symbol {
  background: #18242c;
  position: relative;
  padding: 8px 0;
  min-width: 38px;
  text-align: center;
  font: 600 17px monospace;
}
.symbol svg {
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
}
.identity {
  flex: 1;
  overflow-wrap: anywhere;
}
small {
  display: block;
}
em {
  font-style: normal;
  color: #8edabf;
}
.top button {
  padding: 9px 7px;
  font-size: 12px;
  background: #1c323b;
  color: #9fe4ee;
}
.facts {
  font-size: 12px;
  color: #b4c7d1;
  margin: 9px 0 6px;
  flex-wrap: wrap;
}
strong {
  color: #f2c37e;
}
summary {
  color: #99cdd8;
  cursor: pointer;
  font-size: 12px;
}
.step {
  padding: 7px 8px;
  margin-top: 4px;
  background: #142027;
  border-left: 2px solid #325866;
}
.step small {
  margin: 0;
}
.step strong {
  white-space: nowrap;
}
.ready {
  color: #81d8b4;
}
details small {
  margin-top: 6px;
}
</style>
