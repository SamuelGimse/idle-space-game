<script setup lang="ts">
import {
  computed,
  ref,
} from 'vue';

import {
  buildCatalog,
  type BuildKind,
  buildMaterial,
  buildQuantity,
} from '../sim/buildQueue.ts';
import type {
  MaterialId,
  StockView,
} from '../sim/inventory.ts';
import {
  materialNames,
} from '../sim/inventoryGrid.ts';
import type {
  BuildRow,
  CrewSession,
} from '../sim/session.ts';
import {
  capabilityReason,
} from '../sim/workCapabilities.ts';
import {
  default as MaterialCost,
} from './MaterialCost.vue';
import {
  default as PixelIcon,
} from './PixelIcon.vue';
import {
  default as ReadoutGauge,
} from './ReadoutGauge.vue';

const props = defineProps<{
  rows: readonly BuildRow[];
  canOrder: boolean;
  placementActive: boolean;
  placementDescription: string;
  placementValid: boolean;
  docked?: boolean;
  equipmentAvailable?: boolean;
  stock?: Partial<Record<MaterialId, StockView>>;
  manageOnly?: boolean;
  advancedModulesAvailable?: boolean;
  corridorsAvailable?: boolean;
  placementCorridor?: boolean;
  roomExpansion?: CrewSession['roomExpansion'];
  builtSections?: CrewSession['builtSections'];
}>();

const emit = defineEmits<{
  add: [kind: BuildKind];
  move: [id: string, index: number];
  cancel: [id: string];
  pause: [id: string, paused: boolean];
  place: [id: string];
  nudge: [dx: number, dy: number];
  rotate: [];
  mirror: [];
  lane: [];
  confirm: [];
  dismiss: [];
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
      (id === 'equipment' && props.equipmentAvailable),
  ));
const plans = [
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
        (plan.kind !== 'hullRoom' || !!props.roomExpansion),
    )
    .map((plan) => {
      const material = buildMaterial(plan.kind);
      return {
        ...plan,
        title: 'title' in plan ? plan.title : buildCatalog[plan.kind],
        action: 'action' in plan ? plan.action : 'Queue ' + buildCatalog[plan.kind],
        material,
        quantity: buildQuantity(plan.kind),
        available: props.stock?.[material]?.available ?? 0,
      };
    }));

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
      v-if="placementActive && !manageOnly"
      class="placement"
    >
      <strong>Place blueprint</strong>
      <small>{{ placementDescription }}</small>
      <small
        v-if="placementCorridor"
      >Pick a hull connection or cycle through the positions with the arrows. Gold marks the
        entrance.</small>
      <small
        v-else
      >Click a grid position or use the arrows. Gold marks the hatch.</small>
      <div
        class="build-actions"
      >
        <button
          type="button"
          aria-label="Move blueprint left"
          @click="emit('nudge', -1, 0)"
        >
          ←
        </button>
        <button
          type="button"
          aria-label="Move blueprint up"
          @click="emit('nudge', 0, -1)"
        >
          ↑
        </button>
        <button
          type="button"
          aria-label="Move blueprint down"
          @click="emit('nudge', 0, 1)"
        >
          ↓
        </button>
        <button
          type="button"
          aria-label="Move blueprint right"
          @click="emit('nudge', 1, 0)"
        >
          →
        </button>
        <button
          type="button"
          @click="emit('rotate')"
        >
          Rotate 90°
        </button>
        <button
          type="button"
          @click="emit('mirror')"
        >
          Mirror
        </button>
        <button
          v-if="placementCorridor"
          type="button"
          @click="emit('lane')"
        >
          Swap lane
        </button>
        <button
          type="button"
          :disabled="!placementValid"
          @click="emit('confirm')"
        >
          Confirm blueprint
        </button>
        <button
          type="button"
          @click="emit('dismiss')"
        >
          Cancel placement
        </button>
      </div>
    </div>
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
      <button
        v-for="plan in visiblePlans"
        :key="plan.kind"
        type="button"
        :disabled="!canOrder || (plan.kind === 'hullRoom' && !roomExpansion?.canAdd)"
        :aria-label="plan.action"
        :title="`${plan.quantity} × ${materialNames[plan.material]} · ${plan.available} available`"
        @click="emit('add', plan.kind)"
      >
        <i
          class="blueprint"
          :class="plan.shape"
          aria-hidden="true"
        />
        <strong>{{ plan.title }}</strong>
        <MaterialCost
          :material="plan.material"
          :quantity="plan.quantity"
          :available="plan.available"
        />
        <small
          v-if="plan.kind === 'hullRoom' && roomExpansion"
        >{{ roomExpansion.rooms }}/{{ roomExpansion.limit }} rooms</small>
      </button>
    </div>
    <div
      v-if="
        !manageOnly &&
          equipmentAvailable &&
          (!docked || (category === 'equipment' && !placementActive))
      "
      class="equipment-catalog"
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
        />{{ order.label }}<small>{{ order.status }}</small></span>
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
    <div
      v-if="!manageOnly && builtSections?.length"
      class="build-actions"
    >
      <strong>Built sections</strong>
      <button
        v-for="section in builtSections"
        :key="section.id"
        type="button"
        @click="emit('place', section.id)"
      >
        Relocate {{ section.label }} · {{ section.id }}
      </button>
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
.build-categories,
.equipment-catalog {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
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
.blueprint-catalog.cards .blueprint {
  grid-row: span 2;
  width: 26px;
  height: 25px;
}
.blueprint-catalog.cards .material-cost {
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
.placement {
  display: grid;
  gap: 6px;
  border: 1px solid #457583;
  padding: 8px;
}
.build-actions,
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
