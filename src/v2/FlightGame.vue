<script setup lang="ts">
import {
  computed,
  onMounted,
  onUnmounted,
  reactive,
  ref,
} from 'vue';

import {
  default as CrewPortrait,
} from './CrewPortrait.vue';
import {
  designAt,
  designs,
} from './designs.ts';
import {
  available,
  equipment,
  needsSlot,
  power,
  price,
  type Upgrade,
  upgrades,
} from './equipment.ts';
import {
  type Controls,
  launch,
  newGame,
  note,
  order,
  planned,
  restore,
  saveKey,
  stow,
  surveyStatus,
  targets,
  tick,
  wreckSignal,
} from './game.ts';
import {
  amount,
  capacity,
  type Item,
  items,
  nameOf,
  quote,
  send,
  unit,
  unload,
  unlocked,
} from './industry.ts';
import {
  isMiner,
  miners,
  points,
} from './miners.ts';
import {
  type Body,
  cell,
  distance,
  isOre,
  profile,
  sector,
} from './space.ts';
import {
  createView,
} from './view.ts';
const canvas = ref<HTMLCanvasElement>(),
  overlay = ref<HTMLCanvasElement>();
const warning = ref('');
function load() {
  try {
    return restore(localStorage.getItem(saveKey));
  } catch {
    warning.value = 'Could not open this save. Playing without saving.';
    return newGame();
  }
}
const g = reactive(load());
const tabs = ['Radar', 'Sales pod', 'Build', 'Upgrade', 'Crew'] as const;
type Panel = (typeof tabs)[number];
const paths = {
  Radar: 'M20 12a8 8 0 1 1-8-8 M16 12a4 4 0 1 1-4-4 M12 12 21 3 M17 3h4v4',
  'Sales pod': 'M3 7 12 2 21 7v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M8 5l9 5',
  Upgrade: 'M12 21V4m-7 7 7-7 7 7M5 18l7-7 7 7',
  Build: 'M3 12h18M12 3v18M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  Crew: 'M8 20h8a4 4 0 0 0 4-4v-6a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v6a4 4 0 0 0 4 4M12 6V2M9 12v2M15 12v2M2 12v3M22 12v3',
};
const panel = ref<Panel | null>(null);
const revealZoom = 1.4;
const inside = ref(g.zoom >= revealZoom);
function resetView() {
  view?.resetCamera();
  orbitMode.value = false;
  cutaway(false);
}
function cutaway(value: boolean) {
  inside.value = value;
  view?.setRoof(!value);
}
function designStep(delta: number) {
  g.design = (g.design + delta + designs.length) % designs.length;
  cutaway(false);
}
const placing = ref<Upgrade | null>(null);
const sectorId = computed(() => {
  const p = cell(g.position);
  return p.x + ',' + p.y;
});
const here = computed(() => {
  const [x = 0, y = 0] = sectorId.value.split(',').map(Number);
  return { x, y };
});
const biome = computed(() => profile(here.value.x, here.value.y));
const watts = computed(() => power(g.level));
const plan = computed(() => planned(g));
const free = computed(() => power(plan.value.level).free);
const speed = computed(() => Math.hypot(g.velocity.x, g.velocity.y) / 10);
const loadCount = computed(() => amount(g.pod));
const manifest = computed(() => items.filter((i) => unlocked(g, i)));
const contacts = computed(() =>
  targets(g)
    .filter(
      (b) => distance(b, g.position) < 620 && (b.kind !== 'wreck' || distance(b, g.position) < 330),
    )
    .sort((a, b) => distance(a, g.position) - distance(b, g.position)));
const map = computed(() => {
  const list = [];
  for (let i = 0; i < 25; i++) {
    const x = here.value.x + (i % 5) - 2,
      y = here.value.y + Math.floor(i / 5) - 2;
    const place = profile(x, y),
      visited = g.visited.includes(x + ',' + y);
    list.push({
      x,
      y,
      title: place.name,
      current: i === 12,
      visited,
      label: i === 12 ? '◆' : visited ? '•' : place.name.slice(0, 2),
      planet: sector(x, y).some((b) => b.kind === 'planet'),
    });
  }
  return list;
});
const status = computed(() =>
  g.trip
    ? 'Returning in ' + Math.ceil(g.trip) + 's'
    : loadCount.value + ' / ' + capacity(g) + ' loaded');
const selection = computed(() =>
  placing.value && isMiner(placing.value)
    ? points.flatMap((_, i) => (plan.value.mounts[i] ? [] : [i]))
    : placing.value === 'room'
      ? [plan.value.slots.length]
      : plan.value.slots.flatMap((slot, i) => (slot ? [] : [i])));
function toggle(tab: Panel | null) {
  panel.value = panel.value === tab ? null : tab;
  placing.value = null;
}
function choose(i: Item) {
  g.sell = g.sell.includes(i) ? g.sell.filter((x) => x !== i) : [...g.sell, i];
  unload(g);
}
function buy(id: Upgrade, bay?: number) {
  if (needsSlot(plan.value.level, id) && bay === undefined) {
    cutaway(!isMiner(id));
    placing.value = id;
    return;
  }
  if (
    order(
      g,
      id,
      bay ??
        Math.max(
          0,
          plan.value.slots.findIndex((slot) => slot === id),
        ),
    )
  )
    placing.value = null;
}
function interact(b: Body) {
  const state = surveyStatus(g, b);
  if (state) {
    note(g, b.name + ' · ' + state);
    return;
  }
  if (isOre(b.kind)) {
    g.priority = b.id;
    note(g, 'Priority · ' + b.name);
    toggle(null);
  } else if (launch(g, b)) toggle(null);
  else note(g, 'Move within 46 m and wait for the bot to return');
}
const action = (b: Body) =>
  isOre(b.kind)
    ? 'Target'
    : b.kind === 'planet'
      ? 'Send probe'
      : b.kind === 'wreck'
        ? 'Salvage'
        : 'Scan';
const stored = (id: Upgrade) => isMiner(id) && g.stowed.includes(id);
const cost = (id: Upgrade) => (stored(id) ? 0 : price(plan.value.level, id));
const choices = computed(() =>
  [...upgrades]
    .sort((a, b) => {
      if (isMiner(a) && isMiner(b)) return cost(a) - cost(b);
      return Number(isMiner(a)) - Number(isMiner(b));
    })
    .filter((id) => {
      const build =
        isMiner(id) ||
        id === 'solar' ||
        id === 'room' ||
        (['smelter', 'press', 'assembly'].includes(id) && !plan.value.level[id]);
      return build === (panel.value === 'Build') && (!isMiner(id) || !plan.value.level[id]);
    })
    .map((id) => {
      const e = equipment[id],
        level = plan.value.level[id];
      return {
        id,
        name: e.name,
        info:
          (e.info[level] ?? e.info.at(-1)) + (e.watts > 0 && !level ? ' · ' + e.watts + ' kW' : ''),
        cost: cost(id),
        reason:
          isMiner(id) && !plan.value.mounts.includes(null)
            ? 'Store a cannon in Upgrade to free a mount'
            : available(plan.value.level, plan.value.slots, id, stored(id) ? Infinity : g.credits),
        level,
      };
    }));
let view: ReturnType<typeof createView> | undefined;
const keys = new Set<string>();
const orbitMode = ref(false);
let drag: { x: number; y: number; id: number; orbit: boolean } | null = null;
let heading: number | undefined;
let throttle = 0;
function key(e: KeyboardEvent) {
  if (e.type === 'keydown' && !e.repeat) {
    if (e.code === 'KeyV') cutaway(!inside.value);
    if (e.code === 'BracketLeft') designStep(-1);
    if (e.code === 'BracketRight') designStep(1);
  }
  if (e.code === 'KeyR' && e.type === 'keydown') resetView();
  if (e.code === 'Escape') toggle(null);
  if (
    [
      'Space',
      'ArrowUp',
      'ArrowDown',
      'ArrowRight',
      'ArrowLeft',
      'KeyQ',
      'KeyE',
      'KeyW',
      'KeyS',
      'KeyA',
      'KeyD',
    ].includes(e.code)
  ) {
    e.preventDefault();
    if (e.type === 'keydown') keys.add(e.code);
    else keys.delete(e.code);
  }
}
function start(e: InstanceType<typeof window.PointerEvent>) {
  if (drag) return;
  canvas.value?.setPointerCapture(e.pointerId);
  drag = {
    x: e.clientX,
    y: e.clientY,
    id: e.pointerId,
    orbit: orbitMode.value || e.button === 2 || e.shiftKey,
  };
}
function move(e: InstanceType<typeof window.PointerEvent>) {
  if (!drag || drag.id !== e.pointerId) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (drag.orbit) {
    view?.orbit(-dx * 0.008);
    drag.x = e.clientX;
    drag.y = e.clientY;
    return;
  }
  if (Math.hypot(dx, dy) > 8) {
    heading = view?.bearing(dx, dy);
    throttle = Math.min(1, Math.hypot(dx, dy) / 75);
  }
}
function stop(e: InstanceType<typeof window.PointerEvent>) {
  if (!drag || drag.id !== e.pointerId) return;
  if (!drag.orbit && e.type === 'pointerup' && heading === undefined) {
    const hit = view?.hit(drag);
    if (hit === 'pod') toggle('Sales pod');
    else if (hit) interact(hit);
    else toggle(null);
  }
  drag = null;
  heading = undefined;
  throttle = 0;
}
function reset() {
  keys.clear();
  drag = null;
  heading = undefined;
  throttle = 0;
}
function controls(): Controls {
  const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
  return {
    turn: held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft'),
    throttle:
      heading === undefined ? held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown') * 0.55 : throttle,
    brake: keys.has('Space'),
    ...(heading === undefined ? {} : { heading }),
  };
}
function zoom(delta: number) {
  const step = delta * (g.zoom < 0.6 || (g.zoom === 0.6 && delta < 0) ? 0.5 : 1);
  g.zoom = Math.round(Math.min(2.6, Math.max(0.25, g.zoom + step)) * 100) / 100;
  if (delta > 0 && g.zoom >= revealZoom) cutaway(true);
  else if (delta < 0 && g.zoom <= 1.25) cutaway(false);
}
let raf = 0,
  last = 0,
  savedAt = 0;
function save() {
  if (warning.value) return;
  try {
    localStorage.setItem(saveKey, JSON.stringify(g));
    savedAt = g.time;
  } catch {
    warning.value = 'Storage unavailable · this flight is temporary';
  }
}
function visibility() {
  reset();
  last = 0;
  save();
}
function draw(now: number) {
  if (!window.document.hidden) {
    let remaining = last ? Math.min(0.45, (now - last) / 1000) : 0;
    const input = controls();
    while (remaining > 0) {
      const dt = Math.min(remaining, 1 / 30);
      const turn = Number(keys.has('KeyE')) - Number(keys.has('KeyQ'));
      if (turn) view?.orbit(turn * dt * 1.6);
      tick(g, input, dt);
      remaining -= dt;
    }
    last = now;
    view?.render();
    if (g.time - savedAt > 3) save();
  }
  raf = window.requestAnimationFrame(draw);
}
onMounted(() => {
  if (!canvas.value || !overlay.value) return;
  try {
    view = createView(canvas.value, overlay.value, g);
    cutaway(inside.value);
  } catch {
    warning.value = 'Three.js requires WebGL 2. Enable hardware acceleration to play.';
    return;
  }
  window.addEventListener('keydown', key);
  window.addEventListener('keyup', key);
  window.addEventListener('blur', reset);
  window.document.addEventListener('visibilitychange', visibility);
  window.addEventListener('pagehide', save);
  raf = window.requestAnimationFrame(draw);
});
onUnmounted(() => {
  save();
  window.cancelAnimationFrame(raf);
  view?.dispose();
  window.removeEventListener('keydown', key);
  window.removeEventListener('keyup', key);
  window.removeEventListener('blur', reset);
  window.document.removeEventListener('visibilitychange', visibility);
  window.removeEventListener('pagehide', save);
});
</script>
<template>
  <main>
    <canvas
      ref="canvas"
      aria-label="Flight deck. Drag to steer or use WASD. Space brakes."
      @contextmenu.prevent
      @pointerdown="start"
      @pointermove="move"
      @pointerup="stop"
      @pointercancel="stop"
      @wheel.prevent="zoom($event.deltaY < 0 ? 0.1 : -0.1)"
    />
    <canvas
      ref="overlay"
      class="overlay"
    />
    <header>
      <button
        class="place"
        @click="toggle('Radar')"
      >
        <svg
          viewBox="0 0 40 40"
        >
          <circle
            cx="20"
            cy="20"
            r="13"
          />
          <ellipse
            cx="20"
            cy="20"
            rx="21"
            ry="6"
            transform="rotate(-35 20 20)"
          />
          <circle
            cx="31"
            cy="7"
            r="2"
          />
        </svg>
        <span><small>SECTOR {{ here.x }} / {{ here.y }}</small><strong>{{ biome.name }}</strong></span>
      </button>
      <button
        class="wallet"
        @click="toggle('Build')"
      >
        <span><small>POWER</small>{{ watts.used }} / {{ watts.total }} kW</span><span><small>CREDITS</small><b>⬡</b> {{ g.credits.toLocaleString() }}</span>
      </button>
    </header>
    <div
      v-if="warning || g.until > g.time || wreckSignal(g)"
      class="message"
      role="status"
    >
      {{ warning || (g.until > g.time ? g.notice : 'Derelict signal · Search this sector') }}
    </div>
    <div
      class="zoom"
    >
      <button
        title="Show inside or outside · V"
        :aria-pressed="inside"
        aria-label="Toggle cutaway"
        :class="{ active: inside }"
        @click="cutaway(!inside)"
      >
        <svg
          viewBox="0 0 24 24"
        >
          <path
            d="m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"
          />
        </svg>
      </button>
      <button
        title="Rotate overhead view · Right drag or Q / E"
        aria-label="Turn map"
        :aria-pressed="orbitMode"
        :class="{ active: orbitMode }"
        @click="orbitMode = !orbitMode"
      >
        <svg
          viewBox="0 0 24 24"
        >
          <path
            d="M3 8h4l2-3h6l2 3h4v12H3z"
          />
          <circle
            cx="12"
            cy="13"
            r="4"
          />
        </svg>
      </button>
      <button
        aria-label="Reset camera"
        title="Reset view · R"
        @click="resetView"
      >
        ↺
      </button>
      <button
        aria-label="Zoom in"
        @click="zoom(0.2)"
      >
        +
      </button><button
        aria-label="Zoom out"
        @click="zoom(-0.2)"
      >
        −
      </button>
    </div>
    <aside
      v-if="panel"
    >
      <div
        class="row title"
      >
        <h2>{{ panel }}</h2>
        <button
          aria-label="Close"
          @click="toggle(null)"
        >
          ×
        </button>
      </div>
      <template
        v-if="panel === 'Sales pod'"
      >
        <div
          class="row"
        >
          <strong>{{
            g.trip ? 'In transit' : loadCount + ' / ' + capacity(g) + ' slots'
          }}</strong><b>⬡ {{ quote(g) }}</b>
        </div>
        <p>
          Choose what Pip loads. Clear a check to keep that item for production. Full pods leave
          automatically.
        </p>
        <div
          class="cargo labels"
        >
          <span>SELL</span><span>ITEM</span><span>HOLD</span><span>POD</span><span>EACH</span>
        </div>
        <label
          v-for="i in manifest"
          :key="i"
          class="cargo"
        >
          <input
            type="checkbox"
            :checked="g.sell.includes(i)"
            @change="choose(i)"
          ><span>{{ nameOf(g, i) }}</span><span>{{ g.stock[i] }}</span><span>{{ g.pod[i] }}</span><b>{{ unit(g, i) }}</b>
        </label>
        <button
          class="primary"
          :disabled="!!g.trip || !loadCount"
          @click="send(g)"
        >
          {{ g.trip ? 'Returns in ' + Math.ceil(g.trip) + 's' : 'Send now' }}
        </button>
      </template>
      <template
        v-else-if="panel === 'Build' || panel === 'Upgrade'"
      >
        <p>
          {{
            g.order
              ? equipment[g.order.id].name + ' · Installing · ' + Math.ceil(g.order.left) + 's'
              : watts.free + ' kW available · Mechanics install while you fly.'
          }}
        </p>
        <details
          v-if="g.order"
        >
          <summary>{{ g.queue.length }} waiting · {{ free }} kW free after installation</summary>
          <p
            v-for="(job, i) in g.queue"
            :key="i"
          >
            {{ i + 1 }} · {{ equipment[job.id].name }} ·
            {{ Math.ceil(g.order.left) + (i + 1) * 12 }}s
          </p>
        </details>
        <template
          v-if="placing"
        >
          <h3>Place {{ equipment[placing].name }}</h3>
          <div
            v-if="isMiner(placing)"
            class="schematic"
          >
            <svg
              viewBox="0 0 360 190"
            >
              <path
                d="M26 74 95 32H228L270 53 335 68 350 94 335 120 270 137 228 158H95L26 116ZM40 95H340M85 54V135H231V54Z"
              />
            </svg>
            <button
              v-for="(pt, i) in points"
              :key="pt.name"
              :aria-label="pt.name"
              :title="pt.name"
              :disabled="!!plan.mounts[i]"
              :class="'point-' + i"
              @click="buy(placing, i)"
            >
              {{ i + 1 }}
            </button>
          </div>
          <button
            v-for="bay in selection"
            :key="bay"
            class="line"
            @click="buy(placing, bay)"
          >
            <span
              v-if="isMiner(placing)"
            >{{ bay + 1 }} · {{ points[bay]?.name }}</span>
            <span
              v-else
            >Bay {{ bay + 1 }} ·
              {{
                (g.design
                  ? ['Aft', 'Forward', 'Forward extension']
                  : ['Port · Midship', 'Starboard · Forward', 'Starboard · Aft extension'])[bay]
              }}</span>
            <b>⬡ {{ cost(placing) }}</b>
          </button>
          <button
            class="primary"
            @click="placing = null"
          >
            Back
          </button>
        </template>
        <template
          v-else
        >
          <div
            v-if="panel === 'Build'"
            class="hull"
          >
            <button
              aria-label="Previous hull"
              @click="designStep(-1)"
            >
              ‹
            </button>
            <span><small>HULL · {{ g.design + 1 }} / {{ designs.length }}</small>{{ designAt(g.design).name }}</span>
            <button
              aria-label="Next hull"
              @click="designStep(1)"
            >
              ›
            </button>
          </div>
          <template
            v-for="e in choices"
            :key="e.id"
          >
            <h3
              v-if="isMiner(e.id) && e.id === choices.find((row) => isMiner(row.id))?.id"
            >
              Mining cannons · {{ plan.mounts.filter((m) => !m).length }} mounts free
            </h3>
            <button
              class="line"
              :disabled="!!e.reason"
              @click="buy(e.id)"
            >
              <span>{{ e.name }}{{ stored(e.id) ? ' · Stored' : '' }}
                <b
                  v-if="e.level"
                >· {{ e.level }}</b><small>{{ e.info }}</small><small
                  v-if="e.reason"
                >{{ e.reason }}</small></span><b
                v-if="e.reason !== 'Complete'"
              >⬡ {{ e.cost }}</b>
            </button>
          </template>
          <template
            v-if="panel === 'Upgrade' && g.mounts.some(Boolean)"
          >
            <h3>Installed cannons</h3>
            <template
              v-for="(id, index) in g.mounts"
              :key="index"
            >
              <button
                v-if="id"
                class="line"
                @click="stow(g, index)"
              >
                <span>{{ miners[id].name }}
                  <small>{{ points[index]?.name }} · Refit free in Build</small></span><b>Store</b>
              </button>
            </template>
          </template>
        </template>
      </template>
      <template
        v-else-if="panel === 'Radar'"
      >
        <div
          class="map"
        >
          <span
            v-for="m in map"
            :key="m.x + ',' + m.y"
            :class="{ current: m.current, seen: m.visited }"
            :title="m.title + ' · ' + m.x + ', ' + m.y"
          >{{ m.label }} {{ m.planet ? '○' : '' }}</span>
        </div>
        <p>◆ Your sector · ○ Planet · • Visited<br>{{ biome.description }}</p>
        <h3>Nearby</h3>
        <button
          v-for="b in contacts"
          :key="b.id"
          class="line"
          @click="interact(b)"
        >
          <span>{{ b.name
          }}<small>{{ Math.round(distance(g.position, b) / 10) }} m ·
            {{
              Math.round(
                ((Math.atan2(b.y - g.position.y, b.x - g.position.x) * 180) / Math.PI + 450) %
                  360,
              )
            }}°</small></span><b>{{ surveyStatus(g, b) || action(b) }}</b>
        </button>
        <p
          v-if="!contacts.length"
        >
          No contacts. Fly into a neighbouring sector.
        </p>
      </template>
      <template
        v-else
      >
        <CrewPortrait />
        <div
          class="line"
        >
          <span>Pip · {{ g.bots.length }} working bot{{ g.bots.length > 1 ? 's' : ''
          }}<small>{{
            g.bots[0] ? 'Delivering to ' + g.bots[0].to : 'Ready for cargo'
          }}</small></span>
        </div>
        <h3>Skills</h3>
        <p>
          Mining {{ 1 + Math.min(8, Math.floor(g.mined / 100)) }} · {{ g.mined }} ore mined<br>Logistics
          {{ 1 + Math.min(5, Math.floor(g.processed / 50)) }} · {{ g.processed }} goods made
        </p>
        <h3>Research</h3>
        <p>
          Production and surveys improve all refined goods automatically.
          {{
            g.research >= 150
              ? 'Maximum grade'
              : 50 - (g.research % 50) + ' points to the next grade.'
          }}
        </p>
        <h3>Field log</h3>
        <p
          v-for="m in g.missions"
          :key="m.target.id"
        >
          {{ m.target.name }} · {{ Math.ceil(m.left) }}s until return
        </p>
        <p
          v-for="entry in g.archive"
          :key="entry"
        >
          {{ entry }}
        </p>
        <p
          v-if="!g.archive.length"
        >
          Click a signal to send a survey bot. Probes and bots return wherever you fly.
        </p>
      </template>
    </aside>
    <footer>
      <div
        class="speed"
      >
        <small>VELOCITY</small>{{ speed.toFixed(1) }} <span>m/s</span><small>{{ Math.round(((((g.angle * 180) / Math.PI) % 360) + 450) % 360) }}°</small>
      </div>
      <nav>
        <button
          v-for="tab in tabs"
          :key="tab"
          :class="{ active: panel === tab }"
          @click="toggle(tab)"
        >
          <svg
            viewBox="0 0 24 24"
          ><path
            :d="paths[tab]"
          /></svg><span>{{ tab }}<small
            v-if="tab === 'Sales pod'"
          >{{ status }}</small></span>
        </button>
      </nav>
      <button
        class="brake"
        @pointerdown="keys.add('Space')"
        @pointerup="keys.delete('Space')"
        @pointerleave="keys.delete('Space')"
        @pointercancel="keys.delete('Space')"
      >
        Brake
      </button>
    </footer>
    <div
      class="hint"
    >
      W / S &nbsp; Thrust &nbsp; · &nbsp; A / D &nbsp; Turn &nbsp; · &nbsp; Space &nbsp; Brake
      &nbsp; · &nbsp; Right drag &nbsp; Turn map &nbsp; · &nbsp; R &nbsp; Reset view &nbsp; · &nbsp;
      V &nbsp; Interior
    </div>
  </main>
</template>

<style scoped>
:global(body) {
  margin: 0;
  background: #080911;
  color: #faf7f2;
  font-family: 'Segoe UI', sans-serif;
}
main {
  position: fixed;
  inset: 0;
  user-select: none;
  touch-action: none;
  overflow: hidden;
  --blue: #a6bdc9;
  --gold: #d6a86f;
  --edge: 1px solid #b5d7ec30;
  --glass: linear-gradient(120deg, #10171bf2, #090c0ff5);
}
canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  touch-action: none;
  cursor: crosshair;
}
.overlay {
  pointer-events: none;
}
button {
  color: inherit;
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
  text-align: left;
  font: inherit;
  touch-action: manipulation;
}
button:hover:not(:disabled),
button.active {
  color: var(--blue);
  background-color: #9fdfff14;
}
button:disabled {
  cursor: default;
  color: #a7b0be;
}
button:disabled b {
  color: #c1ab8e;
}
button:focus-visible {
  outline: 2px solid var(--blue);
}
header,
footer {
  position: absolute;
  display: flex;
  align-items: center;
  justify-content: space-between;
  left: 3%;
  right: 3%;
  pointer-events: none;
}
header {
  top: 26px;
}
header > *,
footer > * {
  pointer-events: auto;
}
.place,
.wallet,
nav,
nav button,
.row,
.line {
  display: flex;
  align-items: center;
  gap: 14px;
}
.place,
.wallet {
  padding: 5px 9px;
  background: #090c1444;
  border-radius: 1px;
}
.place,
.wallet,
.speed,
.brake {
  font-size: 17px;
  font-weight: 600;
  text-shadow: 0 2px 6px #000;
}
svg {
  width: 23px;
  height: 23px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.65;
  stroke-linecap: round;
  stroke-linejoin: round;
  color: var(--blue);
  flex-shrink: 0;
}
.place svg {
  width: 42px;
  height: 42px;
  stroke-width: 1.4;
}
strong {
  font-weight: 600;
  font-size: 21px;
}
small,
.labels,
.hint {
  display: block;
  font-size: 11px;
  color: #adbccd;
  font-weight: 500;
  line-height: 1.6;
}
header small,
.speed small,
.labels {
  letter-spacing: 1.6px;
  font-size: 10px;
}
.wallet {
  gap: 25px;
  text-align: right;
}
b {
  color: var(--gold);
  font-weight: 600;
  white-space: nowrap;
}
footer {
  bottom: 36px;
}
nav,
aside,
.brake,
.zoom,
.message {
  background: var(--glass);
  border: var(--edge);
  box-shadow: 0 7px 28px #0005;
  border-radius: 2px;
}
nav {
  gap: 3px;
  padding: 5px;
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  height: 56px;
}
nav button {
  font-size: 14px;
  font-weight: 600;
  border-radius: 1px;
  white-space: nowrap;
  gap: 9px;
  height: 100%;
  padding: 0 17px;
}
nav button:nth-child(2) {
  min-width: 142px;
}
nav button:nth-child(2) svg {
  color: var(--gold);
}
.speed span {
  font-size: 13px;
  color: #acabbe;
}
.brake {
  padding: 12px 20px;
  text-align: center;
  font-size: 14px;
  touch-action: none;
}
.hint,
.message {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  white-space: nowrap;
  pointer-events: none;
}
.hint {
  bottom: 9px;
}
.message {
  top: 28px;
  font-size: 14px;
  padding: 10px 19px;
  color: var(--gold);
}
.zoom {
  position: absolute;
  left: 3%;
  top: 40%;
  border-radius: 1px;
}
.zoom button.active {
  background: #257787;
  border-radius: 1px;
}
.zoom button svg {
  width: 18px;
  vertical-align: middle;
}
.zoom button,
.title button {
  display: block;
  width: 36px;
  height: 36px;
  font-size: 22px;
  text-align: center;
}
aside {
  position: absolute;
  right: 3%;
  top: 94px;
  width: min(348px, calc(94% - 42px));
  padding: 0 20px 20px;
  max-height: calc(100dvh - 236px);
  overflow: auto;
  touch-action: pan-y;
  scrollbar-width: thin;
  font-size: 14px;
  overscroll-behavior: contain;
}
.title {
  position: sticky;
  top: 0;
  background: #10171b;
  z-index: 1;
  margin: 0 -20px 12px;
  padding: 0 16px 0 20px;
}
h2 {
  font-size: 19px;
  font-weight: 600;
}
h3 {
  font-weight: 600;
  font-size: 15px;
  color: var(--blue);
}
p {
  font-size: 13px;
  color: #bbc8d8;
  line-height: 1.5;
}
.row,
.line {
  justify-content: space-between;
}
.line,
.cargo {
  border-bottom: var(--edge);
  padding: 12px 0;
  width: 100%;
}
.line small {
  font-size: 12px;
  margin-top: 3px;
}
.cargo {
  display: grid;
  grid-template-columns: 42px 1fr 44px 40px 42px;
  align-items: center;
  text-align: right;
  cursor: pointer;
}
.cargo span:first-child {
  text-align: left;
}
.cargo span:nth-child(2) {
  text-align: left;
}
.cargo input {
  width: 17px;
  height: 17px;
  accent-color: var(--blue);
}
.primary {
  display: block;
  margin-top: 18px;
  width: 100%;
  text-align: center;
  padding: 12px;
  border-radius: 1px;
  background: #274652;
  color: var(--blue);
  font-weight: 600;
}
.map {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 2px;
}
.map span {
  font-size: 11px;
  text-align: center;
  background: #0d111d;
  color: #8690a8;
  padding: 7px 0;
}
.map .seen {
  color: var(--blue);
}
.map .current {
  background: #235363;
}
.hull {
  display: flex;
  justify-content: space-between;
  align-items: center;
  text-align: center;
  font-size: 18px;
  background: #86999410;
  border-block: var(--edge);
  padding: 8px;
}
.hull button {
  font-size: 30px;
  text-align: center;
  width: 44px;
  height: 44px;
}
summary {
  cursor: pointer;
  color: var(--gold);
  font-size: 13px;
  margin-bottom: 12px;
}
.schematic {
  position: relative;
  aspect-ratio: 360/190;
  margin: 15px 0;
  background: #060b10;
}
.schematic svg {
  width: 100%;
  height: 100%;
  stroke: #758287;
  fill: #36455044;
}
.schematic button {
  position: absolute;
  transform: translate(-50%, -50%);
  width: 30px;
  height: 30px;
  text-align: center;
  background: #193443;
  border: 1px solid #93c1da;
}
.point-0 {
  left: 66%;
  top: 83%;
}
.point-1 {
  left: 48%;
  top: 14%;
}
.point-2 {
  left: 48%;
  top: 86%;
}
.point-3 {
  left: 28%;
  top: 14%;
}
.point-4 {
  left: 28%;
  top: 86%;
}
.point-5 {
  left: 9%;
  top: 20%;
}
.point-6 {
  left: 9%;
  top: 80%;
}
.point-7 {
  left: 79%;
  top: 24%;
}
.point-8 {
  left: 79%;
  top: 76%;
}
.point-9 {
  left: 14%;
  top: 50%;
}
.schematic button:disabled {
  background: #15191b;
  border-color: #495054;
}
@media (max-width: 850px), (max-height: 550px) {
  header {
    top: 12px;
  }
  .place svg {
    width: 29px;
  }
  .place,
  .wallet {
    gap: 8px;
    font-size: 13px;
  }
  strong {
    font-size: 15px;
  }
  .wallet small,
  header small,
  .speed small {
    font-size: 9px;
    letter-spacing: 0.6px;
  }
  footer {
    bottom: 15px;
  }
  .hint {
    display: none;
  }
  nav {
    height: 51px;
    padding: 3px;
    border-radius: 1px;
  }
  nav button {
    flex-direction: column;
    gap: 3px;
    padding: 5px 5px;
    font-size: 11px;
    justify-content: center;
  }
  nav button:nth-child(2) {
    min-width: 64px;
  }
  nav button small {
    font-size: 9px;
    line-height: 1.1;
  }
  nav svg {
    width: 17px;
    height: 17px;
  }
  .message {
    top: 60px;
    padding: 6px 12px;
    font-size: 12px;
    max-width: 88%;
    white-space: normal;
    width: max-content;
  }
  .brake {
    padding: 12px;
  }
  .speed {
    font-size: 13px;
  }
  .speed span {
    font-size: 11px;
  }
  aside {
    top: 63px;
    max-height: calc(100dvh - 170px);
  }
}
@media (max-width: 555px) {
  footer {
    bottom: 105px;
  }
  nav {
    top: 60px;
  }
  .speed {
    align-self: center;
  }
  .zoom {
    top: 25%;
  }
  .brake {
    padding: 17px 24px;
  }
  aside {
    max-height: calc(100dvh - 250px);
  }
  .message {
    top: 69px;
    z-index: 2;
  }
  aside {
    max-height: calc(52dvh - 80px);
  }
}
@media (max-width: 420px) {
  nav {
    gap: 0;
    width: 96vw;
    justify-content: space-around;
  }
  nav button {
    padding-inline: 2px;
    font-size: 10px;
  }
  nav button small {
    font-size: 8px;
  }
}
</style>
