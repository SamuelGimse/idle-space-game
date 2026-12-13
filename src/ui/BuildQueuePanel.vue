<script setup lang="ts">
import {
  computed,
  ref,
} from 'vue';

import {
  buildCapabilities,
} from '../content/buildBenefits.ts';
import {
  industryRooms,
  isIndustryRoomKind,
} from '../content/industryRooms.ts';
import {
  buildCatalog,
  type BuildKind,
} from '../sim/buildQueue.ts';
import {
  materialCostDescription,
} from '../sim/materialCost.ts';
import type {
  BuildRow,
  CrewSession,
} from '../sim/session.ts';
import {
  capabilityReason,
} from '../sim/workCapabilities.ts';
import {
  default as CapabilityPreview,
} from './CapabilityPreview.vue';
import {
  default as IndustryArt,
} from './IndustryArt.vue';
import {
  default as PixelIcon,
} from './PixelIcon.vue';
import {
  default as ReadoutGauge,
} from './ReadoutGauge.vue';
import {
  default as ResourceCost,
} from './ResourceCost.vue';

const props = defineProps<{
  rows: readonly BuildRow[];
  canOrder: boolean;
  placementActive: boolean;
  docked?: boolean;
  equipmentOverview?: boolean;
  costs: CrewSession['buildCosts'];
  manageOnly?: boolean;
  advancedModulesAvailable?: boolean;
  corridorsAvailable?: boolean;
  roomExpansion?: CrewSession['roomExpansion'];
}>();

const emit = defineEmits<{
  add: [kind: BuildKind];
  move: [id: string, index: number];
  cancel: [id: string];
  pause: [id: string, paused: boolean];
  place: [id: string];
}>();
const dragging = ref<string | null>(null);
const categories = [
  { id: 'rooms', label: 'Rooms', icon: 'build' },
  { id: 'corridors', label: 'Corridors', icon: 'route' },
  { id: 'modules', label: 'Modules', icon: 'cargo' },
  { id: 'equipment', label: 'Equipment', icon: 'power' },
] as const;
type BuildCategory = (typeof categories)[number]['id'];
const category = ref<BuildCategory | null>(null);
const shownCategories = computed(() =>
  categories.filter(
    ({ id }) =>
      id === 'rooms' ||
      (id === 'corridors' && props.corridorsAvailable) ||
      (id === 'modules' && props.advancedModulesAvailable) ||
      (id === 'equipment' && props.equipmentOverview),
  ));
const plans = [
  ...Object.entries(industryRooms).map(([kind, room]) => ({
    kind: kind as keyof typeof industryRooms,
    category: 'rooms' as const,
    title: room.name,
    action: 'Build ' + room.name,
    shape: 'room-shape',
  })),
  { kind: 'hullRoom', category: 'rooms', action: 'Build hull room', shape: 'room-shape' },
  {
    kind: 'workshop',
    category: 'rooms',
    title: 'Workshop',
    action: 'Queue workshop module',
    shape: 'room-shape tool-room',
  },
  {
    kind: 'storage',
    category: 'rooms',
    title: 'Storage',
    action: 'Queue storage module',
    shape: 'room-shape cargo-room',
  },
  { kind: 'advancedWorkshop', category: 'modules', shape: 'room-shape tool-room' },
  { kind: 'robotBay', category: 'modules', shape: 'room-shape robot-room' },
  { kind: 'probeBay', category: 'modules', shape: 'room-shape probe-room' },
  { kind: 'droneDock', category: 'modules', shape: 'room-shape drone-room' },
  { kind: 'alienResearchLab', category: 'modules', shape: 'room-shape probe-room' },
  { kind: 'corridor-straight', category: 'corridors', shape: 'corridor-straight' },
  { kind: 'corridor-corner', category: 'corridors', shape: 'corridor-corner' },
  { kind: 'corridor-tee', category: 'corridors', shape: 'corridor-tee' },
  { kind: 'corridor-cross', category: 'corridors', shape: 'corridor-cross' },
] as const satisfies readonly {
  kind: BuildKind;
  category: BuildCategory;
  title?: string;
  action?: string;
  shape: string;
}[];
const visiblePlans = computed(() =>
  plans
    .filter(
      (plan) =>
        (!props.docked || plan.category === category.value) &&
        shownCategories.value.some(({ id }) => id === plan.category) &&
        (plan.kind !== 'hullRoom' || !!props.roomExpansion) &&
        (!isIndustryRoomKind(plan.kind) || props.advancedModulesAvailable),
    )
    .map((plan) => ({
      ...plan,
      title: 'title' in plan ? plan.title : buildCatalog[plan.kind],
      action: 'action' in plan ? plan.action : 'Queue ' + buildCatalog[plan.kind],
      cost: props.costs[plan.kind],
      capability: buildCapabilities(plan.kind),
    })));

function chooseCategory(next: BuildCategory): void {
  category.value = category.value === next ? null : next;
}

function startDrag(event: DragEvent, id: string): void {
  dragging.value = id;
  event.dataTransfer?.setData('text/plain', id);
}

function drop(index: number): void {
  if (dragging.value) emit('move', dragging.value, index);
  dragging.value = null;
}
</script>

<template>
  <section
    class="build-queue"
    aria-label="Construction orders"
  >
    <small
      v-if="!manageOnly && !docked"
    >Place an outline before construction.</small>
    <div
      v-if="docked && !manageOnly && !placementActive"
      class="build-categories"
      role="group"
      aria-label="Build categories"
    >
      <button
        v-for="item in shownCategories"
        :key="item.id"
        type="button"
        :aria-expanded="category === item.id"
        @click="chooseCategory(item.id)"
      >
        <PixelIcon
          :name="item.icon"
        />{{ item.label }}
      </button>
    </div>
    <div
      v-if="!manageOnly && (!docked || !placementActive) && visiblePlans.length"
      class="blueprint-catalog"
      :class="{ cards: docked }"
      role="group"
      aria-label="Blueprints"
    >
      <article
        v-for="plan in visiblePlans"
        :key="plan.kind"
        class="blueprint-card"
      >
        <button
          type="button"
          :disabled="!canOrder || (plan.kind === 'hullRoom' && !roomExpansion?.canAdd)"
          :aria-label="plan.action"
          :title="materialCostDescription(plan.cost)"
          @click="emit('add', plan.kind)"
        >
          <IndustryArt
            v-if="isIndustryRoomKind(plan.kind)"
            :kind="plan.kind"
          />
          <i
            v-else
            class="blueprint"
            :class="plan.shape"
            aria-hidden="true"
          />
          <strong>{{ plan.title }}</strong>
          <ResourceCost
            :cost="plan.cost"
          />
          <small
            v-if="plan.kind === 'hullRoom' && roomExpansion"
          >{{ roomExpansion.rooms }}/{{ roomExpansion.limit }} rooms</small>
        </button>
        <CapabilityPreview
          :capability="plan.capability"
          compact
        />
      </article>
    </div>
    <div
      v-if="docked && equipmentOverview && category === 'equipment' && !placementActive"
    >
      <slot
        name="equipment"
      />
    </div>
    <div
      class="queue-list"
      role="region"
      aria-label="Build queue"
    >
      <small
        v-if="rows.length === 0"
      >No build orders</small>
      <div
        v-for="(order, index) in rows"
        :key="order.id"
        class="build-order"
        :draggable="!order.locked"
        @dragstart="startDrag($event, order.id)"
        @dragover.prevent
        @drop.prevent="drop(index)"
        @dragend="dragging = null"
      >
        <span
          class="build-label"
        ><i
          class="blueprint"
          :class="plans.find((plan) => plan.kind === order.kind)?.shape"
          aria-hidden="true"
        />{{ order.label }}<small>{{ order.status }}</small><ResourceCost
          :cost="order.cost"
        /></span>
        <button
          type="button"
          :aria-label="'Move ' + order.id + ' up'"
          :disabled="!order.capabilities.actions.moveUp.allowed"
          :title="capabilityReason(order.capabilities.actions.moveUp)"
          @click="emit('move', order.id, index - 1)"
        >
          ↑
        </button>
        <button
          type="button"
          :aria-label="'Move ' + order.id + ' down'"
          :disabled="!order.capabilities.actions.moveDown.allowed"
          :title="capabilityReason(order.capabilities.actions.moveDown)"
          @click="emit('move', order.id, index + 1)"
        >
          ↓
        </button>
        <button
          v-if="!manageOnly"
          type="button"
          :disabled="order.locked"
          @click="emit('place', order.id)"
        >
          {{ order.placed ? 'Move blueprint' : 'Place' }}
        </button>
        <button
          v-if="order.capabilities.actions.resume.allowed"
          type="button"
          @click="emit('pause', order.id, false)"
        >
          Resume
        </button>
        <button
          v-else
          type="button"
          :disabled="!order.capabilities.actions.pause.allowed"
          :title="capabilityReason(order.capabilities.actions.pause)"
          @click="emit('pause', order.id, true)"
        >
          Pause
        </button>
        <button
          type="button"
          :disabled="!order.capabilities.actions.cancel.allowed"
          :title="capabilityReason(order.capabilities.actions.cancel)"
          @click="emit('cancel', order.id)"
        >
          Cancel
        </button>
        <ReadoutGauge
          v-if="order.progress !== null"
          class="build-progress"
          :label="`Construction progress · ${order.label}`"
          :value="order.progress"
          :maximum="1"
          :description="`${Math.floor(order.progress * 100)}%`"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
.blueprint {
  display: inline-block;
  flex: 0 0 18px;
  width: 18px;
  height: 16px;
  margin-inline-end: 4px;
  vertical-align: middle;
  background: #8fd7cb;
}
.room-shape {
  border: 1px solid #8fd7cb;
  background: repeating-linear-gradient(90deg, #172c32 0 4px, #3d676b 4px 5px);
  box-shadow: inset 0 0 0 1px #21393d;
}
.blueprint-catalog,
.build-categories {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.blueprint-catalog {
  align-items: flex-start;
}
.build-categories {
  position: sticky;
  top: 0;
  z-index: 1;
  padding-block: 2px;
  background: #111e25;
}
.blueprint-catalog button,
.build-categories button {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  gap: 4px;
  background: #193038;
  border: 1px solid #426e76;
  color: #dffcfa;
}
.blueprint-catalog button:hover,
.build-categories button:hover,
.build-categories button[aria-expanded='true'] {
  border-color: #a7d4ca;
  background: #25444b;
}
.blueprint-catalog button:disabled {
  opacity: 0.65;
}
.blueprint-catalog .blueprint {
  flex-basis: 22px;
  width: 22px;
  margin-inline-end: 2px;
}
.blueprint-catalog.cards button {
  display: grid;
  grid-template-columns: 30px minmax(0, 1fr);
  flex: 0 1 150px;
  align-content: center;
  text-align: start;
}
.blueprint-card {
  display: grid;
  align-content: start;
  gap: 5px;
  flex: 0 1 230px;
  min-width: 0;
  padding: 5px;
  border: 1px solid #37535c;
}
.blueprint-card > button {
  width: 100%;
}
.blueprint-card > button :deep(.industry-art) {
  width: 64px;
  height: 64px;
  grid-row: span 3;
}
.blueprint-catalog.cards button:has(.industry-art) {
  grid-template-columns: 64px minmax(0, 1fr);
  flex-basis: 190px;
}
.blueprint-catalog.cards .blueprint {
  grid-row: span 2;
  width: 26px;
  height: 25px;
}
.blueprint-catalog.cards .resource-cost {
  justify-self: start;
}
.blueprint-catalog.cards small {
  grid-column: 2;
}
.blueprint-catalog .room-shape {
  background-position: center;
}
.blueprint-catalog .tool-room {
  background: repeating-linear-gradient(90deg, #172c32 0 5px, #57928d 5px 6px);
}
.blueprint-catalog .cargo-room {
  background: linear-gradient(90deg, #335e63 47%, #96c7bf 48% 53%, #335e63 54%);
}
.blueprint-catalog .robot-room {
  border-inline-width: 3px;
  background: radial-gradient(ellipse at center, #9ec5ac 29%, #284650 31%);
}
.blueprint-catalog .probe-room {
  background: linear-gradient(90deg, #284650 32%, #80bbb7 33% 66%, #284650 67%);
}
.blueprint-catalog .drone-room {
  background: radial-gradient(
    circle at center,
    #a5d9bb 20%,
    #1b3544 21% 39%,
    #5d8a88 40% 48%,
    #284650 49%
  );
}
.corridor-straight {
  clip-path: polygon(0 31%, 100% 31%, 100% 68%, 0 68%);
}
.corridor-corner {
  clip-path: polygon(0 30%, 69% 30%, 69% 100%, 34% 100%, 34% 67%, 0 67%);
}
.corridor-tee {
  clip-path: polygon(0 30%, 100% 30%, 100% 68%, 67% 68%, 67% 100%, 33% 100%, 33% 68%, 0 68%);
}
.corridor-cross {
  clip-path: polygon(
    33% 0,
    67% 0,
    67% 31%,
    100% 31%,
    100% 68%,
    67% 68%,
    67% 100%,
    33% 100%,
    33% 68%,
    0 68%,
    0 31%,
    33% 31%
  );
}

.queue-list {
  display: grid;
  gap: 4px;
  max-height: 220px;
  overflow-y: auto;
  scrollbar-gutter: stable;
}
.build-queue {
  display: grid;
  gap: 8px;
  width: 100%;
}
.build-order {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
}
.build-order {
  padding: 5px;
  border-bottom: 1px solid #5a4136;
  cursor: grab;
}
.build-label {
  flex: 1 1 140px;
}
.build-progress {
  flex-basis: 100%;
}
small {
  display: block;
  color: #b2a18a;
}
</style>
