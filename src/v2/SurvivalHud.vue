<script setup lang="ts">
import {
  computed,
  ref,
  watch,
} from 'vue';

import {
  bossName,
  type Faction,
  factions,
} from './factions.ts';
import {
  default as GearIcon,
} from './GearIcon.vue';
import {
  clock,
  hull,
  isBoss,
  isWeaponChoice,
  type LevelChoice,
  needed,
  nextBossType,
  repairRate,
  type Run,
  wave,
} from './survival.ts';
import {
  arsenal,
  items,
  type weaponMounts,
  weaponStats,
  weaponUpgradePrice,
} from './survivalGear.ts';
import {
  artwork,
} from './swarmArt.ts';
const props = defineProps<{
  mounts: ReturnType<typeof weaponMounts>;
  run: Run;
  paused: boolean;
  credits: string;
  mining: string;
}>();
defineEmits<{
  pause: [];
  resume: [];
  retry: [];
  faction: [faction: Faction];
  shop: [];
  friendly: [];
  choose: [id: LevelChoice];
}>();
const restarting = ref(false);
watch(
  () => props.paused,
  () => {
    restarting.value = false;
  },
);
const choices = computed(() => {
  const r = props.run;
  return r.offers.map((id) => {
    if (isWeaponChoice(id)) {
      const rank = r.weapons[id];
      const before = weaponStats(r, id, rank);
      const after = weaponStats(r, id, rank + 1);
      return {
        id,
        rarity: 'refit',
        label: 'Free upgrade',
        name: arsenal[id].name,
        detail: 'MK ' + rank + ' → ' + (rank + 1) + ' · Save ⬡ ' + weaponUpgradePrice(r, id),
        changes: Object.keys(after)
          .filter((k) => before[k] !== after[k])
          .map((k) => k + ' ' + before[k] + ' → ' + after[k]),
      };
    }
    const item = items[id];
    const count = r.levels[id] + 1;
    return {
      id,
      rarity: item.rarity,
      label: item.rarity + ' · ×' + count,
      name: item.name,
      detail: item.detail(count),
      changes: [],
    };
  });
});
const damaged = computed(() => props.run.hp < hull(props.run));
const repairing = computed(() => damaged.value && !props.run.hurt);
const boss = computed(() => props.run.enemies.find((e) => isBoss(e.kind)));
</script>
<template>
  <div
    v-if="!paused && !run.offers.length && run.hp > 0"
    class="telemetry"
  >
    <button
      class="pause"
      aria-label="Pause Survival"
      title="Pause · Esc"
      @click="$emit('pause')"
    >
      Ⅱ
    </button>
    <div
      class="meter"
    >
      <div>
        <b>WAVE {{ wave(run) }}</b><strong>{{ clock(run.time) }}</strong><span>KILLS {{ run.kills }}</span>
      </div>
      <div
        class="rail"
        :class="{ repairing }"
      >
        <progress
          aria-label="Hull"
          :value="run.hp"
          :max="hull(run)"
        />
      </div>
      <div>
        <span>HULL {{ Math.ceil(run.hp) }} / {{ hull(run) }}
          <em
            v-if="run.levels.shield"
          > +{{ Math.ceil(run.shield) }}</em></span><em>LV {{ run.level }} · {{ run.xp }} / {{ needed(run) }} XP</em>
      </div>
      <div
        class="rail xp"
      >
        <progress
          aria-label="Combat XP"
          :value="run.xp"
          :max="needed(run)"
        />
      </div>
      <div
        class="mining-status"
      >
        <span>AUTO-MINE</span><em>{{ mining }}</em>
      </div>
      <button
        class="mobile-shop"
        @click="$emit('shop')"
      >
        ⬡ {{ credits }} · Upgrade →
      </button>
      <div
        v-if="boss"
        class="boss"
      >
        {{ bossName(run.faction, boss.kind) }}
        <progress
          :value="boss.hp"
          :max="boss.max"
        />
      </div>
      <div
        v-else-if="run.nextBoss - run.time < 6"
        class="boss"
      >
        {{ bossName(run.faction, nextBossType(run.nextBoss)) }} INBOUND ·
        {{ Math.ceil(run.nextBoss - run.time) }}s
      </div>
      <div
        v-if="damaged"
        class="repair"
        :class="{ repairing }"
      >
        <span>HULL REPAIR</span>
        <span
          v-if="repairing"
        >+{{ repairRate(run) }} HP/s</span>
        <span
          v-else
        >IN {{ Math.ceil(run.hurt) }}s</span>
      </div>
    </div>
  </div>
  <div
    v-else
    class="veil"
    role="dialog"
    aria-modal="true"
    aria-label="Survival"
  >
    <div
      class="console"
      :class="{ upgrading: run.offers.length }"
    >
      <div
        class="eyebrow"
      >
        <i /> {{ run.time ? run.faction.toUpperCase() : 'ODYSSEY' }} &nbsp; / &nbsp; SURVIVAL &nbsp;
        · &nbsp; RUN {{ run.round }} <i />
      </div>
      <template
        v-if="run.offers.length && run.hp > 0"
      >
        <h1>Combat level {{ run.level }}</h1>
        <p>The battle is paused. Choose one reward.</p>
        <div
          class="choices"
        >
          <button
            v-for="(choice, index) in choices"
            :key="choice.id"
            :class="choice.rarity"
            @click="$emit('choose', choice.id)"
          >
            <GearIcon
              :gear="choice.id"
            />
            <small>{{ index + 1 }} &nbsp; / &nbsp; {{ choice.label }}</small>
            <strong>{{ choice.name }}</strong>
            <span>{{ choice.detail }}</span>
            <span
              v-if="choice.changes.length"
              class="changes"
            >{{ choice.changes.join('\n') }}</span>
          </button>
        </div>
      </template>
      <template
        v-else
      >
        <svg
          v-if="run.time"
          class="crest"
          viewBox="0 0 100 100"
        >
          <circle
            cx="50"
            cy="50"
            r="43"
            stroke-dasharray="52 15.54"
          />
          <circle
            cx="50"
            cy="50"
            r="36"
            opacity=".35"
          />
          <path
            d="M50 18 24 72 50 59 76 72Z M50 34V53M46 67 50 80 54 67 M4 50h14M82 50h14"
          />
        </svg>
        <h1>{{ run.hp <= 0 ? 'Ship lost' : run.time ? 'Flight paused' : 'Blackout' }}</h1>
        <p
          v-if="run.hp <= 0"
        >
          The hull failed in wave {{ wave(run) }}. Your next run starts with a fresh ship. Friendly
          progress is safe.
        </p>
        <p
          v-else-if="!run.time"
        >
          Your bot mines automatically. Click an asteroid to prioritize it. Collect cyan cores for
          items. Buy weapons in Build → Combat.
        </p>
        <p
          v-else
        >
          Sales pay for weapons and mining equipment. Collect cyan cores for stackable items.
        </p>
        <button
          v-if="run.time && run.hp > 0"
          class="store"
          @click="$emit('shop')"
        >
          ⬡ {{ credits }} · Open upgrades →
        </button>
        <fieldset
          v-if="!run.time && !run.serial && run.hp > 0"
          class="factions"
        >
          <legend>Enemy faction · one per run</legend>
          <div>
            <button
              v-for="f in factions"
              :key="f"
              type="button"
              :aria-pressed="f === run.faction"
              @click="$emit('faction', f)"
            >
              <img
                :src="artwork[f].sheet"
                alt=""
                width="1536"
                height="1024"
              >
              <strong>{{ f }}</strong>
            </button>
          </div>
        </fieldset>
        <div
          class="stats"
        >
          <span><small>{{ run.time ? 'TIME' : 'CONTROL' }}</small>{{ run.time ? clock(run.time) : 'WASD / Drag' }}</span>
          <span><small>{{ run.time ? 'KILLS' : 'HULL LOSS' }}</small>{{ run.time ? run.kills : 'Run ends' }}</span>
          <span><small>BEST TIME</small>{{ clock(run.best) }}</span>
          <span
            v-if="run.bestKills"
          ><small>BEST KILLS</small>{{ run.bestKills }}</span>
        </div>
        <button
          v-if="run.hp <= 0"
          class="launch"
          @click="$emit('retry')"
        >
          Prepare next run ↗
        </button>
        <button
          v-else
          class="launch"
          @click="$emit('resume')"
        >
          {{ run.time ? 'Resume flight' : 'Launch survival' }} ↗
        </button>
      </template>
      <div
        v-if="!run.offers.length && run.time"
        class="kit"
      >
        <template
          v-for="(rank, key) in run.weapons"
          :key="key"
        >
          <span
            v-if="rank"
            class="gun"
          ><GearIcon
            :gear="key"
          />{{ arsenal[key].name }} ×{{
            mounts.filter((m) => m.id === key).length
          }}
            · MK {{ rank }}</span>
        </template>
        <template
          v-for="(count, id) in run.levels"
          :key="id"
        >
          <span
            v-if="count"
            :title="items[id].detail(count)"
            :class="items[id].rarity"
          ><GearIcon
            :gear="id"
          />{{ items[id].name }} · {{ count }}</span>
        </template>
      </div>
      <button
        class="leave"
        @click="$emit('friendly')"
      >
        ← Back to Friendly
      </button>
      <button
        v-if="paused && run.time && run.hp > 0 && !run.offers.length"
        class="leave"
        @click="restarting ? $emit('retry') : (restarting = true)"
      >
        {{ restarting ? 'Discard this run and restart?' : 'New run' }}
      </button>
    </div>
  </div>
</template>
<style scoped>
button {
  font: inherit;
  cursor: pointer;
  color: inherit;
  background: none;
  border: 0;
  touch-action: manipulation;
}
button:focus-visible {
  outline: 2px solid #fff;
}
.telemetry {
  position: absolute;
  top: 22px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 10px;
  font: bold 11px/1.5 monospace;
  letter-spacing: 0.6px;
  text-shadow: 0 1px 4px black;
  z-index: 2;
}
.mobile-shop {
  display: none;
}
@media (max-width: 850px), (max-height: 550px) {
  .mobile-shop {
    display: block;
    color: #ffbc6c;
    font: inherit;
    margin: auto;
  }
}
.pause {
  width: 35px;
  height: 35px;
  color: #ffd1ac;
  background: #181316dc;
  border: 1px solid #ad785d;
  font-size: 16px;
}
.pause:hover {
  background: #66341c;
}
.meter {
  width: 260px;
  background: #070b12cd;
  padding: 6px 12px;
}
.meter div {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 4px;
}
.meter b,
.boss {
  color: #ff9062;
}
.meter strong {
  font-size: 15px;
}
.meter em {
  color: #77e3ec;
  font-style: normal;
}
.meter .rail {
  background: #3b262d;
  height: 5px;
  margin: 4px 0;
}
.rail progress {
  width: 100%;
  height: 100%;
  border: none;
  appearance: none;
  background: transparent;
  accent-color: #fe8954;
}
.rail progress::-webkit-progress-bar {
  background: transparent;
}
.rail progress::-webkit-progress-value {
  background: #fe8954;
}
.meter .repair {
  position: absolute;
  top: 100%;
  right: 0;
  gap: 12px;
  padding: 2px 10px;
  background: #070b12e6;
  color: #ffc18c;
  font-size: 10px;
  pointer-events: none;
}
.meter .repair.repairing {
  color: #81edbc;
}
.repairing progress::-webkit-progress-value {
  background: #62dca6;
}
.repairing progress::-moz-progress-bar {
  background: #62dca6;
}
.meter .mining-status {
  font-size: 10px;
  color: #afbfca;
  margin-top: 6px;
}
.meter .xp {
  height: 3px;
  background: #213943;
}
.xp progress::-webkit-progress-value {
  background: #5edfe9;
}
progress {
  accent-color: #ff4a4a;
  width: 54%;
  height: 7px;
}
.veil {
  position: fixed;
  inset: 0;
  display: grid;
  place-items: center;
  overflow: auto;
  touch-action: pan-y;
  z-index: 90;
  background: radial-gradient(ellipse at 50% 50%, #121c2880, #04070bdc);
  backdrop-filter: blur(4px);
  padding: 12px;
  box-sizing: border-box;
}
.console {
  width: min(440px, 100%);
  margin: auto;
  box-sizing: border-box;
  text-align: center;
  padding: 30px;
  color: #edf1f4;
  background: linear-gradient(145deg, #202731f7, #090f17 62%);
  border: 1px solid #46515b;
  border-top: 2px solid #ee9764;
  box-shadow: 0 24px 80px #01050bc9;
  touch-action: pan-y;
}
.eyebrow,
small {
  font: 600 10px/1.4 monospace;
  letter-spacing: 1.6px;
  color: #f2b289;
}
.eyebrow {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: center;
}
.eyebrow i {
  height: 1px;
  flex: 1;
  background: #a6775b75;
}
h1 {
  font-size: clamp(27px, 4.3vw, 42px);
  margin: 10px 0;
  letter-spacing: -1px;
}
svg {
  width: 34px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linejoin: round;
  color: #8fe4ee;
}
.crest {
  width: 86px;
  margin-top: 22px;
  color: #ff9960;
  filter: drop-shadow(0 0 12px #ff753950);
}
p,
.choices span {
  font-size: 14px;
  line-height: 1.55;
  color: #adbecb;
  margin: 6px auto 20px;
}
.factions {
  border: none;
  padding: 0;
  margin: 14px 0;
  min-width: 0;
}
.factions legend {
  color: #b2c7d3;
  font: 600 11px/1.3 monospace;
  letter-spacing: 1px;
  text-transform: uppercase;
  margin: 0 auto 10px;
}
.factions div {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 7px;
}
.factions button {
  background: #050a10;
  border: 1px solid #384553;
  border-radius: 6px;
  padding: 5px 2px 9px;
  color: #c2d1dd;
  font-size: 14px;
}
.factions img {
  display: block;
  width: 100%;
  height: auto;
  mix-blend-mode: screen;
  margin-bottom: 5px;
}
.factions button:hover {
  background: #152432;
}
.factions button[aria-pressed='true'] {
  background: #221a18;
  border-color: #ffa871;
  box-shadow: inset 0 -2px #ffa871;
  color: #ffba87;
}
.factions button[aria-pressed='true'] strong::before {
  content: '✓ ';
}

.stats {
  display: flex;
  justify-content: space-around;
  gap: 15px;
  border-block: 1px solid #8ba6b233;
  padding: 15px 0;
  margin: 22px auto;
  font-size: 15px;
  font-weight: 600;
}
.stats small,
.choices small {
  display: block;
  margin-bottom: 5px;
  color: #8da0af;
}
.launch {
  width: 100%;
  padding: 14px;
  background: #f4a26b;
  color: #19100c;
  font-weight: 700;
}
.launch:hover {
  background: #ffca98;
}
.store {
  padding: 10px 16px;
  border: 1px solid #be8c53;
  color: #ffcc87;
}
.kit {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 5px;
  margin-top: 14px;
  max-height: clamp(84px, 22vh, 240px);
  overflow-y: auto;
}
.kit .gear-icon {
  width: 24px;
}
.kit span {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  border: 1px solid #395365;
  padding: 5px;
  color: #aadce4;
  font: 11px monospace;
}
.leave {
  margin-top: 16px;
  font-size: 13px;
  color: #b0c1cf;
  padding: 8px;
}
.leave:hover {
  color: white;
}
.upgrading {
  width: min(760px, 100%);
  border-top-color: #77e3ec;
}
.choices {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}
.choices button {
  border: 1px solid #415669;
  background: linear-gradient(140deg, #1a2e3ccc, #0a141f);
  text-align: left;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.choices button,
.kit span {
  --accent: #aac9d1;
}
.choices .refit {
  --accent: #ffcf76;
  background: linear-gradient(145deg, #392b19, #14191f);
}
.choices .changes {
  white-space: pre-line;
  color: #ffdfa4;
  line-height: 1.55;
}
.choices .Rare,
.kit .Rare {
  --accent: #ffb660;
}
.choices .Uncommon,
.kit .Uncommon {
  --accent: #79dfbc;
}
.kit .gun {
  color: #ffe0af;
  border-color: #ad8055;
}
.choices button {
  border-top: 2px solid var(--accent);
}
.choices small,
.kit span {
  color: var(--accent);
}
.choices .gear-icon {
  width: clamp(76px, 12vw, 106px);
  align-self: center;
  margin: 2px 0 6px;
  filter: drop-shadow(0 4px 5px #0008);
}
.choices small {
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
.choices button:hover {
  border-color: #86e0df;
  background: #1c3945;
}
.choices strong {
  font-size: 17px;
}
.choices span {
  font-size: 13px;
  margin: 0;
}
@media (max-height: 810px) {
  .console:has(.kit) .crest {
    display: none;
  }
  .console:has(.kit) {
    padding-block: 16px;
  }
}
@media (max-width: 720px), (max-height: 550px) {
  .telemetry {
    top: 6px;
    gap: 4px;
  }
  .meter {
    width: min(245px, 70vw);
    padding: 3px 6px;
    font-size: 10px;
  }
  .meter .rail {
    margin: 2px 0;
  }
  .crest {
    width: 50px;
    margin-top: 8px;
  }
  .console {
    padding: 15px;
  }
  .stats {
    gap: 7px;
    font-size: 12px;
    margin: 10px auto;
    padding: 8px 0;
  }
  .leave {
    margin-top: 4px;
  }
}
@media (max-width: 580px) {
  .choices {
    grid-template-columns: 1fr;
  }
  .choices button {
    display: grid;
    grid-template-columns: 64px 1fr;
    gap: 4px 12px;
    padding: 10px;
  }
  .choices .gear-icon {
    width: 64px;
    margin: 0;
    grid-row: span 3;
    align-self: center;
  }
  .choices .changes {
    grid-column: 2;
  }
  .choices small {
    margin: 0;
  }
}
@media (max-height: 490px) {
  .crest {
    display: none;
  }
  h1 {
    margin: 4px 0;
    font-size: 23px;
  }
  p {
    margin: 4px 0 9px;
  }
  .choices button {
    padding: 10px;
    gap: 5px;
  }
  .choices .gear-icon {
    width: 50px;
    margin: 0;
  }
}
@media (min-width: 550px) and (max-height: 510px) {
  .console:has(.factions) {
    display: grid;
    width: min(730px, 100%);
    grid-template-columns: 1fr 1.1fr;
    column-gap: 18px;
    align-items: center;
  }
  .factions {
    grid-column: 2;
    grid-row: 1 / 4;
    margin: 0;
  }
  .factions ~ .stats {
    width: 100%;
  }
  .factions ~ .leave {
    grid-column: 1 / -1;
    margin: 0 auto;
  }
}
</style>
