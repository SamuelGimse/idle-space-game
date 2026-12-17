<script setup lang="ts">
import {
  computed,
  ref,
} from 'vue';

import type {
  Game,
} from './game.ts';
import {
  amountText,
  deliverySeconds,
  droneCount,
  fleetCost,
  type FleetItem,
  legacyBonus,
  type Perk,
  perkIds,
  perks,
  prestige,
  routeMultiplier,
  saleMultiplier,
} from './legacy.ts';
import {
  beltOres,
} from './oreFilter.ts';

const props = defineProps<{ game: Game; fleet?: boolean }>();
defineEmits<{ hire: [item: FleetItem]; unlock: [perk: Perk]; depart: [] }>();
const stars = computed(() => prestige(props.game));
const confirming = ref(false);
const drones = computed(() => droneCount(props.game));
const beltRate = computed(() => (beltOres(props.game).length * 60) / deliverySeconds);
const routes = computed(() => props.game.fleet.routes);
const rate = computed(() =>
  props.game.time > 0 ? (60 * props.game.career.earned) / props.game.time : 0);
</script>
<template>
  <section>
    <div
      class="chart"
      :class="{ gold: !fleet }"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 112 84"
      >
        <g
          transform="rotate(-26 56 42)"
          stroke="currentColor"
          fill="none"
        >
          <ellipse
            cx="56"
            cy="42"
            rx="50"
            ry="20"
            opacity=".38"
          />
          <ellipse
            cx="56"
            cy="42"
            rx="34"
            ry="13"
            opacity=".55"
          />
          <circle
            cx="22"
            cy="42"
            r="2"
            fill="currentColor"
          />
          <circle
            cx="106"
            cy="42"
            r="2"
            fill="currentColor"
          />
        </g>
        <path
          d="M56 18 L60 37 73 42 60 47 56 66 52 47 39 42 52 37Z"
          fill="currentColor"
        />
      </svg>
      <small>EXPEDITION {{ game.legacy.departures + 1 }} · {{ fleet ? 'FLEET' : 'PRESTIGE' }}</small>
      <strong
        v-if="fleet"
      >{{ amountText(rate) }} cr/min</strong>
      <strong
        v-else
      >✦ {{ amountText(stars.available) }} available</strong>
      <span
        v-if="fleet"
      >Average pod income this flight</span>
      <span
        v-else
      >+{{ legacyBonus(game.legacy) }}% permanent sales</span>
    </div>
    <template
      v-if="fleet"
    >
      <p
        v-if="!game.level.smelter"
      >
        {{
          game.survival
            ? 'Install a smelter to open trade routes. Assign mining and drill bots in Upgrade → Mining.'
            : 'Install your first smelter to hire belt drones and open trade routes.'
        }}
      </p>
      <p
        v-else-if="!game.survival"
      >
        Fleet contracts last until you choose to start a new expedition. They use no ship power or
        room slots.
      </p>
      <button
        v-if="!game.survival"
        class="offer"
        :disabled="!game.level.smelter || game.credits < fleetCost(game, 'drones')"
        @click="$emit('hire', 'drones')"
      >
        <span>Belt drones · {{ drones
        }}<small>+{{ beltRate }} ore/min per drone · follows ore filter</small></span><b>⬡ {{ amountText(fleetCost(game, 'drones')) }}</b>
      </button>
      <p
        v-if="!game.survival"
      >
        Every {{ deliverySeconds }} seconds, each drone delivers one unit of each eligible mineral
        from hematite, chalcopyrite and rutile. Select them under Radar → Ore filter.
      </p>
      <div
        v-if="drones && !game.survival"
        class="row"
      >
        <b>{{ drones * beltRate }} ore/min</b><span>Next load in {{ Math.ceil(deliverySeconds - game.fleet.clock) }}s</span>
      </div>
      <button
        class="offer"
        :disabled="!game.level.smelter || game.credits < fleetCost(game, 'routes')"
        @click="$emit('hire', 'routes')"
      >
        <span>Trade routes · {{ routes
        }}<small>×{{ routeMultiplier(routes).toFixed(2) }} → ×{{
          routeMultiplier(routes + 1).toFixed(2)
        }}
          sales</small></span><b>⬡ {{ amountText(fleetCost(game, 'routes')) }}</b>
      </button>
      <p>Each route pays 10% more on your next departures. Every tenth route adds another 50%.</p>
      <div
        class="row"
      >
        <span>Next 50% boost</span><b>Route {{ routes - (routes % 10) + 10 }}</b>
      </div>
      <progress
        :value="routes % 10"
        max="10"
        aria-label="Trade route milestone"
      />
      <p>
        Routes and prestige together pay ×{{ saleMultiplier(game).toFixed(2) }} on top of the pod
        premium.
      </p>
    </template>
    <template
      v-else
    >
      <div
        class="row"
      >
        <span>Lifetime pod sales</span><b>⬡ {{ amountText(stars.sales) }}</b>
      </div>
      <progress
        :value="stars.progress"
        max="1"
        aria-label="Next prestige star"
      />
      <div
        class="row"
      >
        <span>Next star at {{ amountText(stars.next) }}</span><b>{{ amountText(stars.next - stars.sales) }} to go</b>
      </div>
      <template
        v-if="confirming"
      >
        <div
          class="confirm"
        >
          <strong>Start expedition {{ game.legacy.departures + 2 }}?</strong>
          <p>
            You keep Callum, Ellie, Pip, your hull style, settings, lifetime sales and permanent
            upgrades.
          </p>
          <p>
            This replaces the current save. The ship, extra bots, cargo, credits, fleet, skills,
            research, missions and exploration reset.
          </p>
          <p
            v-if="game.trip"
          >
            The pod is away. Leaving now forfeits its {{ amountText(game.quote) }} credits.
          </p>
          <b>+{{ stars.pending }} ✦ · +{{ (stars.owned + stars.pending) * 10 }}% total sales</b>
          <button
            class="action"
            @click="confirming = false"
          >
            Keep flying
          </button>
          <button
            class="restart"
            @click="$emit('depart')"
          >
            Confirm restart with a small ship
          </button>
        </div>
      </template>
      <template
        v-else
      >
        <p>
          Only sales paid on return count. Keep flying as long as you like. A fresh start banks all
          pending stars for +10% sales each.
        </p>
        <button
          class="action"
          :disabled="!stars.pending"
          @click="confirming = true"
        >
          {{
            stars.pending
              ? 'Review restart · +' + stars.pending + ' ✦'
              : 'Restart unlocks at ' + amountText(stars.next) + ' sales credits'
          }}
        </button>
        <h3>Permanent upgrades</h3>
        <p>Spend banked stars here. Your sales bonus stays in full.</p>
        <button
          v-for="id in perkIds"
          :key="id"
          class="offer"
          :disabled="stars.available <= game.legacy.perks[id]"
          @click="$emit('unlock', id)"
        >
          <span>{{ perks[id][0] }} · {{ game.legacy.perks[id] }}<small>{{ perks[id][1] }}</small></span>
          <b>✦ {{ game.legacy.perks[id] + 1 }}</b>
        </button>
        <p>
          Current sales ⬡ {{ amountText(game.career.earned) }} · Best finished run ⬡
          {{ amountText(game.legacy.bestSales) }}
        </p>
      </template>
    </template>
  </section>
</template>
<style scoped>
section {
  --accent: #91dbe2;
  font-size: 14px;
  line-height: 1.42;
  padding-top: 12px;
}
.chart {
  background: radial-gradient(circle at 84% 50%, #23414e 0, transparent 36%), #111f27;
  border: 1px solid #86cfeb38;
  position: relative;
  overflow: hidden;
  padding: 12px 14px;
  margin-bottom: 14px;
  color: var(--accent);
}
.gold {
  background: radial-gradient(circle at 84% 50%, #4f3821 0, transparent 38%), #251f1b;
  color: #ffd499;
  border-color: #e8ab5444;
}
.chart svg {
  position: absolute;
  right: -4px;
  top: 4px;
  width: 32%;
  height: 90%;
}
.chart strong {
  display: block;
  font-size: 22px;
  margin: 4px 0;
}
.chart small {
  font-size: 10px;
  letter-spacing: 1.3px;
  font-weight: 600;
}
.chart span,
p,
.row,
button small {
  color: #b3c4cf;
  font-size: 12px;
}
p {
  margin: 10px 0 14px;
}
.row,
.offer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
button {
  font: inherit;
  color: inherit;
  cursor: pointer;
  width: 100%;
  padding: 12px 8px;
  border: none;
  background: none;
  touch-action: manipulation;
}
button small {
  display: block;
  margin-top: 3px;
}
.offer {
  border-bottom: var(--edge);
  text-align: left;
}
.offer b,
.row b,
.confirm b {
  white-space: nowrap;
  color: #f5c483;
  font-size: 13px;
}
.offer:disabled b {
  color: #9ba4ae;
}
button:disabled {
  cursor: default;
}
h3 {
  font-weight: 600;
  font-size: 15px;
  margin: 20px 0 0;
}
.action {
  font-weight: 600;
  background: #21454d;
  border: 1px solid #48797d;
  color: #c6faff;
  margin-top: 6px;
}
.action:disabled {
  background: #1b262c;
  color: #adbec9;
  border-color: #52616a;
}
.confirm {
  border-left: 2px solid #e0995c;
  padding: 12px;
  margin-top: 12px;
  background: #cb8b4d10;
}
.restart {
  color: #ffc68e;
  margin-top: 10px;
  border: 1px solid #9d643b;
}
button:hover:enabled {
  background-color: #84d1e429;
}
progress {
  display: block;
  width: 100%;
  height: 5px;
  border: 0;
  margin: 7px 0;
  background: #263944;
  accent-color: var(--accent);
}
progress::-webkit-progress-bar {
  background: #263944;
}
progress::-webkit-progress-value {
  background: var(--accent);
}
</style>
