<script setup lang="ts">
import {
  computed,
  ref,
} from 'vue';

import {
  type CrewSession,
} from '../sim/session.ts';
import {
  isTransportMode,
  type TransportMode,
  transportModeLabels,
  transportModes,
} from '../sim/transportPolicy.ts';
import {
  type Assignment,
  capabilityReason,
  type WorkAction,
} from '../sim/workCapabilities.ts';
import {
  default as PixelIcon,
} from './PixelIcon.vue';
import {
  default as ResourceAction,
} from './ResourceAction.vue';
import {
  beltAction,
  type BeltKind,
  type BeltRow,
} from './workBelt.ts';

const jobIcons = {
  manual: 'tasks',
  restoration: 'build',
  production: 'furnace',
  construction: 'build',
} as const;
const props = defineProps<{
  rows: readonly BeltRow[];
  available: boolean;
  industryAvailable?: boolean;
  capacity: string;
  upgrade?: ReturnType<CrewSession['installationsAt']>[number] | undefined;
}>();
const emit = defineEmits<{
  close: [];
  cargo: [];
  construction: [];
  upgrade: [];
  action: [row: BeltRow, action: WorkAction];
  assign: [id: string, assignment: TransportMode | 'default'];
}>();

const filter = ref<'all' | BeltKind>('all');
const showIndustry = ref(false);
const filters = [
  { id: 'all', label: 'All' },
  { id: 'manual', label: 'Work' },
  { id: 'restoration', label: 'Repair' },
  { id: 'production', label: 'Production' },
  { id: 'construction', label: 'Build' },
] as const;
const selectedKey = ref<string | null>(null);
const rows = computed(() =>
  props.rows.filter((row) => filter.value === 'all' || row.kind === filter.value));
const selected = computed(() =>
  rows.value.find((row) => row.capabilities.key === selectedKey.value));
const actions = computed(() => {
  const row = selected.value;
  if (!row) return [];
  const list: WorkAction[] = ['priority', 'moveUp', 'moveDown', 'pause', 'resume', 'cancel'];
  return list.filter((action) => row.capabilities.actions[action].allowed);
});
const assignments = computed(() => {
  const row = selected.value;
  if (!row || row.kind !== 'production') return [];
  const choices: readonly Assignment[] = ['default', ...transportModes];
  return choices.map((id) => ({
    id,
    label: id === 'default' ? 'Default worker' : transportModeLabels[id],
    allowed: row.capabilities.assignments[id].allowed,
  }));
});

function changeAssignment(event: Event): void {
  const row = selected.value;
  if (!row || row.kind !== 'production' || !(event.target instanceof HTMLSelectElement)) return;
  const mode = event.target.value;
  if (mode === 'default' || isTransportMode(mode)) emit('assign', row.id, mode);
}

function setFilter(kind: typeof filter.value): void {
  showIndustry.value = false;
  filter.value = kind;
  selectedKey.value = null;
}
</script>

<template>
  <section
    class="conveyor"
    :class="{ 'industry-open': available && showIndustry }"
    aria-label="Work PC"
  >
    <header>
      <strong>Work PC</strong>
      <small
        v-if="available"
      >{{ capacity }} slots</small>
      <div
        v-if="available"
        class="belt-tools"
        role="group"
        aria-label="Queue filters"
      >
        <button
          v-for="item in filters"
          :key="item.id"
          type="button"
          :aria-pressed="!showIndustry && filter === item.id"
          @click="setFilter(item.id)"
        >
          {{ item.label }}
        </button>
        <button
          v-if="industryAvailable"
          type="button"
          :aria-pressed="showIndustry"
          @click="showIndustry = !showIndustry"
        >
          Industry
        </button>
        <button
          type="button"
          class="build-pc"
          aria-label="Open Construction PC"
          title="Construction PC and new blueprints"
          @click="emit('construction')"
        >
          PC ↗
        </button>
      </div>
      <button
        type="button"
        class="close"
        aria-label="Close panel"
        @click="emit('close')"
      >
        ×
      </button>
    </header>
    <div
      v-if="available && showIndustry"
      class="industry-content"
    >
      <slot />
    </div>
    <template
      v-else-if="available"
    >
      <ResourceAction
        v-if="upgrade"
        class="pc-upgrade"
        :label="upgrade.label"
        :cost="upgrade.cost"
        :disabled="!upgrade.canOrder"
        @click="emit('upgrade')"
      />
      <div
        :key="filter"
        class="belt"
        role="region"
        aria-label="Queued jobs"
      >
        <button
          v-for="row in rows"
          :key="row.capabilities.key"
          type="button"
          class="crate"
          :class="row.kind"
          :aria-pressed="selectedKey === row.capabilities.key"
          :title="row.label + ' · ' + row.text"
          @click="selectedKey = row.capabilities.key"
        >
          <strong><PixelIcon
            :name="jobIcons[row.kind]"
          />{{ row.label }}</strong>
          <small>{{ row.worker }} · {{ row.text }}</small>
          <progress
            v-if="row.progress !== null"
            :value="row.progress"
            max="1"
            aria-label="Job progress"
          />
        </button>
        <small
          v-if="!rows.length"
          class="empty"
        >No jobs in this queue</small>
      </div>
      <div
        v-if="selected"
        class="belt-detail"
      >
        <strong
          :title="selected.label"
        >{{ selected.label }}</strong>
        <button
          v-for="action in actions"
          :key="action"
          type="button"
          :aria-label="
            action === 'moveUp'
              ? 'Move earlier'
              : action === 'moveDown'
                ? 'Move later'
                : beltAction(action)
          "
          @click="emit('action', selected, action)"
        >
          {{ action === 'priority' ? (selected.priority ?? 'Priority') : beltAction(action) }}
        </button>
        <select
          v-if="assignments.length"
          :value="selected.capabilities.requestedAssignment ?? 'default'"
          :disabled="!assignments.some((choice) => choice.allowed)"
          aria-label="Assign worker"
          @change="changeAssignment"
        >
          <option
            v-for="choice in assignments"
            :key="choice.id"
            :value="choice.id"
            :disabled="!choice.allowed"
          >
            {{ choice.label }}
          </option>
        </select>
        <small
          v-if="!actions.length && !assignments.length"
          :title="capabilityReason(selected.capabilities.actions.cancel)"
        >{{ selected.text }}</small>
      </div>
    </template>
    <div
      v-else
      class="offline"
    >
      <small>Work PC is offline.</small>
      <button
        type="button"
        @click="emit('cargo')"
      >
        Restore Cargo Hold
      </button>
    </div>
  </section>
</template>

<style scoped>
.crate strong svg {
  width: 12px;
  height: 12px;
  margin-inline-end: 3px;
  vertical-align: middle;
}
.conveyor {
  position: relative;
  min-width: 0;
  width: 100%;
  display: grid;
  align-self: end;
  gap: 3px;
  padding: 3px max(8px, env(safe-area-inset-right)) 3px max(8px, env(safe-area-inset-left));
  background: #111119ef;
  border-block: 1px solid #79614c;
  border-top-color: #b09166;
  box-shadow:
    0 4px #09080e,
    0 5px 18px #0009;
  color: #f0d7b2;
  font-size: 12px;
}
.conveyor.industry-open {
  max-height: calc(100dvh - var(--toolbar-overlay-height, 60px) - var(--edge-top, 8px) - 8px);
  grid-template-rows: auto minmax(0, 1fr);
}
.industry-content {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  touch-action: pan-y;
}
header,
.belt-tools,
.belt-detail,
.offline {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 4px;
}
header strong {
  color: #ffe1a7;
  font-size: 14px;
}
header .close,
.build-pc {
  margin-inline-start: auto;
}
button,
select {
  min-width: 0;
  height: 25px;
  padding: 2px 6px;
  color: #f0d7b2;
  background: #25212a;
  font: inherit;
  border: 1px solid #634e43;
}
button:hover,
button[aria-pressed='true'] {
  color: #ffe0a5;
  border-color: #d0a56c;
  background: #4a352b;
}
button:disabled {
  opacity: 0.4;
}
small {
  color: #c6b498;
}
.belt {
  display: flex;
  flex-wrap: wrap;
  min-width: 0;
  gap: 5px;
  padding: 2px 4px;
  min-height: 42px;
  max-height: var(--hud-content-limit);
  overflow: auto;
  overscroll-behavior: contain;
  touch-action: pan-y;
  align-items: stretch;
  border-block: 2px solid #665644;
  background: repeating-linear-gradient(90deg, #211e27 0 11px, #362d32 11px 13px);
}
.crate {
  display: grid;
  align-content: center;
  min-width: 0;
  height: auto;
  flex: 1 1 145px;
  max-width: 180px;
  gap: 3px;
  padding: 3px 6px;
  text-align: left;
  border: 1px solid #9a7a53;
  border-inline-start: 4px solid #bd9561;
  background: linear-gradient(#493a37, #27242e);
  box-shadow: inset 0 1px #a78a61;
}
.crate.production {
  border-inline-start-color: #8abfba;
}
.crate.restoration {
  border-inline-start-color: #dd9877;
}
.crate.construction {
  border-inline-start-color: #ae9cc4;
}
.crate strong,
.crate small,
.belt-detail strong {
  display: block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.crate progress {
  width: 100%;
  height: 4px;
  accent-color: #cba572;
}
.empty {
  align-self: center;
  padding-inline: 7px;
}
.pc-upgrade {
  justify-self: start;
}
.belt-detail {
  min-height: 25px;
}
.belt-detail strong {
  flex: 1 1 100px;
}
.belt-detail button,
.belt-detail select {
  flex-shrink: 0;
}
@media (max-width: 550px) {
  .conveyor {
    padding: 4px;
  }
  header,
  .belt-tools,
  .belt-detail {
    flex-wrap: wrap;
  }
  .belt-tools {
    order: 1;
    flex-basis: 100%;
  }
  button,
  select {
    min-height: 28px;
  }
  .belt-detail strong {
    flex-basis: 75px;
  }
}
</style>
