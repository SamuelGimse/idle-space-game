<script setup lang="ts">
import {
  computed,
  onMounted,
  onUnmounted,
  ref,
  useTemplateRef,
  watch,
} from 'vue';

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
  capacity: string;
}>();
const emit = defineEmits<{
  close: [];
  cargo: [];
  construction: [];
  action: [row: BeltRow, action: WorkAction];
  assign: [id: string, assignment: TransportMode | 'default'];
}>();

const belt = useTemplateRef<HTMLDivElement>('belt');
const filter = ref<'all' | BeltKind>('all');
const filters = [
  { id: 'all', label: 'All' },
  { id: 'manual', label: 'Work' },
  { id: 'restoration', label: 'Repair' },
  { id: 'production', label: 'Production' },
  { id: 'construction', label: 'Build' },
] as const;
const selectedKey = ref<string | null>(null);
const index = ref(0);
const pageSize = ref(4);
let resize: InstanceType<typeof window.ResizeObserver> | undefined;
const rows = computed(() =>
  props.rows.filter((row) => filter.value === 'all' || row.kind === filter.value));
const maxIndex = computed(() => Math.max(0, rows.value.length - pageSize.value));
const visibleRows = computed(() => rows.value.slice(index.value, index.value + pageSize.value));
const selected = computed(() =>
  visibleRows.value.find((row) => row.capabilities.key === selectedKey.value));
const total = computed(() => rows.value.length);
const visibleCount = computed(() =>
  total.value
    ? `${index.value + 1}–${Math.min(index.value + pageSize.value, total.value)}/${total.value}`
    : '0');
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
  filter.value = kind;
  index.value = 0;
  selectedKey.value = null;
}

function page(direction: number): void {
  index.value = Math.max(0, Math.min(maxIndex.value, index.value + direction * pageSize.value));
}

function measure(): void {
  if (belt.value) pageSize.value = Math.max(1, Math.floor((belt.value.clientWidth + 6) / 130));
}

watch(maxIndex, () => {
  if (index.value > maxIndex.value) index.value = maxIndex.value;
});

onMounted(() => {
  if (!belt.value) return;
  resize = new window.ResizeObserver(measure);
  resize.observe(belt.value);
  measure();
});
onUnmounted(() => resize?.disconnect());
</script>

<template>
  <section
    class="conveyor"
    aria-label="Work PC"
  >
    <header>
      <strong>Work PC</strong>
      <small
        v-if="available"
      >{{ capacity }} slots</small>
      <button
        type="button"
        class="close"
        aria-label="Close panel"
        @click="emit('close')"
      >
        ×
      </button>
    </header>
    <template
      v-if="available"
    >
      <div
        class="belt-tools"
        role="group"
        aria-label="Queue filters"
      >
        <button
          v-for="item in filters"
          :key="item.id"
          type="button"
          :aria-pressed="filter === item.id"
          @click="setFilter(item.id)"
        >
          {{ item.label }}
        </button>
        <button
          type="button"
          class="build-pc"
          aria-label="Open Construction PC"
          title="Construction PC and equipment upgrades"
          @click="emit('construction')"
        >
          PC ↗
        </button>
      </div>
      <div
        class="belt-frame"
      >
        <button
          v-if="total > visibleRows.length"
          type="button"
          aria-label="Previous jobs"
          :disabled="index === 0"
          @click="page(-1)"
        >
          ‹
        </button>
        <div
          ref="belt"
          class="belt"
          role="region"
          aria-label="Queued jobs"
        >
          <button
            v-for="row in visibleRows"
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
            <small>{{ row.text }}</small>
            <progress
              v-if="row.progress !== null"
              :value="row.progress"
              max="1"
              aria-label="Job progress"
            />
          </button>
          <small
            v-if="!total"
            class="empty"
          >No jobs in this queue</small>
        </div>
        <button
          v-if="total > visibleRows.length"
          type="button"
          aria-label="Next jobs"
          :disabled="index === maxIndex"
          @click="page(1)"
        >
          ›
        </button>
      </div>
      <div
        class="belt-detail"
      >
        <small
          aria-live="polite"
        >{{ visibleCount }}</small>
        <template
          v-if="selected"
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
        </template>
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
  gap: 4px;
  padding: 5px 8px;
  background: #111119f7;
  border: 1px solid #79614c;
  border-top-color: #b09166;
  box-shadow:
    0 4px #09080e,
    0 5px 18px #0009;
  color: #f0d7b2;
  font-size: 12px;
}
header,
.belt-tools,
.belt-frame,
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
  flex: 1;
  min-width: 0;
  gap: 5px;
  padding: 4px;
  min-height: 53px;
  align-items: stretch;
  border-block: 2px solid #665644;
  background: repeating-linear-gradient(90deg, #211e27 0 11px, #362d32 11px 13px);
}
.crate {
  display: grid;
  align-content: center;
  min-width: 0;
  height: auto;
  flex: 1 1 0;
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
  .belt-tools,
  .belt-detail {
    flex-wrap: wrap;
  }
  button,
  select {
    min-height: 30px;
  }
  .belt-detail strong {
    flex-basis: 75px;
  }
}
</style>
