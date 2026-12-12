<script setup lang="ts">
import {
  computed,
  ref,
} from 'vue';

import {
  expansionModuleNames,
} from '../content/expansionEquipment.ts';
import type {
  BuildKind,
} from '../sim/buildQueue.ts';
import type {
  BuildRow,
  CrewSession,
} from '../sim/session.ts';
import {
  capabilityReason,
} from '../sim/workCapabilities.ts';
import {
  default as ReadoutGauge,
} from './ReadoutGauge.vue';

const props = defineProps<{
  rows: readonly BuildRow[];
  canOrder: boolean;
  placementActive: boolean;
  placementDescription: string;
  placementValid: boolean;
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
const orderHelp = computed(() =>
  props.advancedModulesAvailable
    ? 'Corridors open after material delivery. Rooms take 180 seconds of active work to seal.'
    : '1 Iron bar per prototype module · place an outline before construction.');
const expansionKinds = ['advancedWorkshop', 'robotBay', 'probeBay', 'droneDock'] as const;
const corridors = [
  { kind: 'corridor-straight', label: 'Straight corridor' },
  { kind: 'corridor-corner', label: 'Corner corridor' },
  { kind: 'corridor-tee', label: 'T-junction corridor' },
  { kind: 'corridor-cross', label: 'Cross corridor' },
] as const;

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
    <strong>Build queue</strong>
    <small
      v-if="!manageOnly"
    >{{ orderHelp }}</small>
    <div
      v-if="roomExpansion && !manageOnly"
      class="build-actions"
    >
      <small>Rooms {{ roomExpansion.rooms }}/{{ roomExpansion.limit }} · 3 metal plates</small>
      <button
        type="button"
        :disabled="!canOrder || !roomExpansion.canAdd"
        @click="emit('add', 'hullRoom')"
      >
        Build hull room
      </button>
    </div>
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
      v-if="!manageOnly"
      class="build-actions"
    >
      <button
        type="button"
        :disabled="!canOrder"
        @click="emit('add', 'workshop')"
      >
        Queue workshop module
      </button>
      <button
        type="button"
        :disabled="!canOrder"
        @click="emit('add', 'storage')"
      >
        Queue storage module
      </button>
      <template
        v-if="advancedModulesAvailable"
      >
        <button
          v-for="kind in expansionKinds"
          :key="kind"
          type="button"
          :disabled="!canOrder"
          @click="emit('add', kind)"
        >
          Queue {{ expansionModuleNames[kind]
          }}<template
            v-if="kind === 'droneDock'"
          >
            · 2 mechanical parts
          </template>
        </button>
      </template>
      <template
        v-if="corridorsAvailable"
      >
        <button
          v-for="corridor in corridors"
          :key="corridor.kind"
          type="button"
          :disabled="!canOrder"
          @click="emit('add', corridor.kind)"
        >
          Queue {{ corridor.label }}
        </button>
      </template>
    </div>
    <div
      class="queue-list"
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
        >{{ index + 1 }}. {{ order.label }}<small>{{ order.status }}</small></span>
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
