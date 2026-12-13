<script setup lang="ts">
import {
  computed,
  onMounted,
  ref,
  useTemplateRef,
} from 'vue';

import type {
  DiscoveryEntry,
} from '../sim/deepSpace.ts';
import {
  type ChartMarkers,
  containingSector,
} from '../sim/galacticMap.ts';
import type {
  CrewSession,
} from '../sim/session.ts';
import {
  default as GalacticChart,
} from './GalacticChart.vue';

const props = defineProps<{
  session: CrewSession;
  revision: number;
  initialContact: string | null;
}>();
const emit = defineEmits<{ close: [] }>();

const dialog = useTemplateRef('dialog');
onMounted(() => dialog.value?.showModal());
const tab = ref<'chart' | 'contacts' | 'archive'>(props.initialContact ? 'contacts' : 'chart');
const selected = ref<{ id: string; kind: 'signal' | 'structure' } | null>(
  props.initialContact ? { id: props.initialContact, kind: 'signal' } : null,
);
const filter = ref('all');
const search = ref('');
const archiveLimit = ref(12);
const message = ref('');
const actionsRevision = ref(0);
const tabs = [
  { id: 'chart', label: 'Galactic map' },
  { id: 'contacts', label: 'Survey contacts' },
  { id: 'archive', label: 'Discovery archive' },
] as const;
const categories = [
  { id: 'all', label: 'All discoveries' },
  { id: 'encounter', label: 'Encounters' },
  { id: 'fauna', label: 'Fauna' },
  { id: 'sample', label: 'Biological samples' },
  { id: 'structure', label: 'Structures' },
  { id: 'planet', label: 'Planet surveys' },
  { id: 'artifact', label: 'Artifacts' },
  { id: 'history', label: 'Histories' },
] as const;
const methodLabel: Record<string, string> = {
  observe: 'Observation',
  scan: 'Scan',
  probe: 'Probe survey',
  eva: 'EVA',
  decode: 'Decoded transmission',
};
const deep = computed(() => props.session.deepSpace);
const telemetry = computed(() => {
  void props.revision;
  void actionsRevision.value;
  return deep.value?.telemetry;
});
const contacts = computed(() => {
  void props.revision;
  return deep.value?.nearby ?? [];
});
const structures = computed(() => {
  void props.revision;
  return deep.value?.nearbyStructures ?? [];
});
const signal = computed(() => {
  void actionsRevision.value;
  const site = selected.value;
  const space = deep.value;
  void props.revision;
  return space && site?.kind === 'signal'
    ? space.archive.readContact(site.id, space.context)
    : undefined;
});
const structure = computed(() => {
  void props.revision;
  void actionsRevision.value;
  return selected.value?.kind === 'structure'
    ? deep.value?.structure(selected.value.id)
    : undefined;
});
const entries = computed(() => {
  void props.revision;
  void actionsRevision.value;
  return deep.value?.archive.entries ?? [];
});
const recordedAnomaly = computed(() => {
  const site = selected.value;
  if (site?.kind !== 'signal') return;
  return entries.value.find(({ id, kind }) => id === site.id && kind === 'encounter');
});
const progress = computed(() => {
  void props.revision;
  void actionsRevision.value;
  return deep.value?.archive.progress;
});
const searched = computed(() => {
  const text = search.value.trim().toLowerCase();
  return entries.value.filter(
    (entry) =>
      (filter.value === 'all' || entry.kind === filter.value) &&
      (!text ||
        entry.name.toLowerCase().includes(text) ||
        entry.findings.some((evidence) => evidence.detail.toLowerCase().includes(text))),
  );
});
const shown = computed(() => searched.value.slice(0, archiveLimit.value));
const markers = computed<ChartMarkers | null>(() => {
  const ship = telemetry.value;
  if (!ship) return null;
  const activeContacts = new Set(contacts.value.map(({ contact }) => contact.id));
  return {
    ship: ship.ship,
    waypoint: ship.waypoint,
    signals: [
      ...entries.value
        .filter((entry) => !activeContacts.has(entry.id))
        .map((entry) => ({
          position: entry.position,
          color: entry.kind === 'structure' ? '#e5ba7a' : '#9bddce',
          ...(entry.kind === 'encounter' ? { anomaly: { id: entry.id, name: entry.name } } : {}),
        })),
      ...structures.value.map((entry) => ({ position: entry.position, color: '#e5ba7a' })),
      ...contacts.value.map(({ contact, finding }) => ({
        position: contact.position,
        color: '#9bddce',
        ...(contact.kind === 'encounter'
          ? { anomaly: { id: contact.id, name: finding?.name ?? contact.name } }
          : {}),
      })),
    ],
  };
});
const canCourse = computed(() => {
  void props.revision;
  return !props.session.exclusiveExteriorWork && !props.session.systems.evaLocked;
});
const probe = computed(() => {
  void props.revision;
  return props.session.probeReadout;
});
const eva = computed(() => {
  void props.revision;
  return props.session.evaReadout;
});
const reaction = computed(() => {
  void props.revision;
  return props.session.ellie.wildlifeReaction;
});
const signalProbeReason = computed(() =>
  signal.value?.canProbe ? props.session.surveyProbeRequirement(signal.value.contact.id) : null);
const samplingSignal = computed(
  () => eva.value?.kind === 'sample' && eva.value.targetId === signal.value?.contact.id,
);
const sampleReason = computed(() =>
  signal.value?.contact.kind === 'fauna' && !signal.value.sample && !samplingSignal.value
    ? props.session.faunaSampleRequirement(signal.value.contact.id)
    : null);
const structureProbeReason = computed(() =>
  structure.value?.charted ? props.session.surveyProbeRequirement(structure.value.id) : null);

function switchTo(next: (typeof tabs)[number]['id']): void {
  tab.value = next;
  message.value = '';
}

function select(kind: 'signal' | 'structure', id: string): void {
  selected.value = { kind, id };
  switchTo('contacts');
}

function charted(x: number, y: number, span: number): boolean {
  const first = Math.floor(span / 2);
  const last = Math.ceil(span / 2) - 1;
  return deep.value?.archive.hasSurveyIn(x - first, y - first, x + last, y + last) ?? false;
}

function act(ok: boolean, success: string, failure: string): void {
  message.value = ok ? success : failure;
  actionsRevision.value++;
}

function toggleLights(): void {
  if (!deep.value) return;
  deep.value.lights = !deep.value.lights;
  actionsRevision.value++;
}

const exteriorLights = computed(() => {
  void actionsRevision.value;
  return deep.value?.lights ?? false;
});

function course(address: Parameters<CrewSession['setSurveyCourse']>[0]): void {
  act(
    props.session.setSurveyCourse(address),
    'Autopilot course set.',
    'No safe approach from the current position. Check flight controls and try a nearby sector.',
  );
}

function capture(id: string, method: 'observe' | 'scan' | 'decode'): void {
  act(
    deep.value?.observeContact(id, method) ?? false,
    'New evidence logged.',
    'No new reading. Check distance and let the signal settle.',
  );
}

function scanStructure(id: string): void {
  act(
    deep.value?.scanStructure(id) ?? false,
    'Docking points plotted.',
    'Move into radar range to survey the structure.',
  );
}

function launch(id: string): void {
  act(
    props.session.launchSurveyProbe(id),
    'Survey probe ordered.',
    'Probe unavailable. Check approach, cradle and crew.',
  );
}

function dispatch(id: string): void {
  act(
    props.session.requestSurveyEva(id),
    'Callum is preparing for survey EVA.',
    'No clear tether route. Check the docking point and Airlock.',
  );
}

function collectSample(id: string): void {
  act(
    props.session.requestFaunaSample(id),
    'Callum is taking a syringe and securing the tether.',
    'The tether route is blocked. Reposition the ship and try again.',
  );
}

function chartEntry(entry: DiscoveryEntry): void {
  course(
    entry.kind === 'encounter'
      ? { contact: entry.id }
      : { sector: containingSector(entry.position) },
  );
}
</script>

<template>
  <dialog
    ref="dialog"
    class="survey"
    aria-labelledby="survey-title"
    @cancel.prevent="emit('close')"
  >
    <header
      class="survey-header"
    >
      <div>
        <h2
          id="survey-title"
        >
          Deep Space Exploration
        </h2>
        <small
          v-if="telemetry"
        >Sector {{ telemetry.address.sector.x }}, {{ telemetry.address.sector.y }} ·
          {{ telemetry.biome.name
          }}<template
            v-if="telemetry.transition"
          >
            / {{ telemetry.transition.name }}</template></small>
      </div>
      <button
        type="button"
        class="close-survey"
        aria-label="Close Deep Space Exploration"
        @click="emit('close')"
      >
        ×
      </button>
    </header>
    <nav
      aria-label="Exploration views"
    >
      <button
        v-for="view in tabs"
        :key="view.id"
        type="button"
        :aria-pressed="tab === view.id"
        @click="switchTo(view.id)"
      >
        {{ view.label }}
      </button>
      <button
        type="button"
        :aria-pressed="exteriorLights"
        @click="toggleLights"
      >
        Exterior lights {{ exteriorLights ? 'on' : 'off' }}
      </button>
    </nav>
    <div
      v-if="telemetry?.interference"
      class="warning"
    >
      Gravitational interference · radar reduced to {{ Math.round(telemetry.radarRange) }} px.
    </div>
    <p
      v-if="reaction"
      class="reaction"
    >
      {{ reaction }}
    </p>
    <div
      v-if="probe?.surveying || eva?.active"
      class="mission"
    >
      <span
        v-if="probe?.surveying"
      >Survey probe · {{ probe.status }}</span>
      <span
        v-else-if="eva?.active"
      >{{ eva.kind === 'sample' ? 'Sampling EVA' : 'EVA' }} · {{ eva.phase }} ·
        {{ Math.round(eva.cableLength) }} px tether</span>
      <button
        v-if="probe?.surveying"
        type="button"
        @click="props.session.probe?.recall()"
      >
        Recall survey probe
      </button>
      <button
        v-else-if="eva?.active"
        type="button"
        @click="props.session.recallEva()"
      >
        Recall EVA
      </button>
    </div>
    <p
      v-if="message"
      class="notice"
      role="status"
    >
      {{ message }}
    </p>

    <GalacticChart
      v-if="tab === 'chart' && markers"
      :markers="markers"
      :revision="revision"
      :course-allowed="canCourse"
      :has-surveyed="charted"
      @course="course({ sector: $event })"
      @contact="select('signal', $event)"
    />

    <div
      v-else-if="tab === 'contacts'"
      class="discoveries"
    >
      <aside
        class="contact-list"
        aria-label="Nearby contacts and structures"
      >
        <p
          v-if="!contacts.length && !structures.length"
        >
          No contacts in range. Plot a course from the galactic map to continue the survey.
        </p>
        <button
          v-for="entry in contacts"
          :key="entry.contact.id"
          type="button"
          :aria-pressed="selected?.id === entry.contact.id"
          @click="select('signal', entry.contact.id)"
        >
          <strong>{{ entry.finding?.name ?? entry.contact.name }}</strong>
          <small>{{ Math.round(entry.distance) }} px ·
            {{ entry.contact.kind === 'encounter' ? 'Anomaly' : 'Fauna' }}</small>
        </button>
        <button
          v-for="site in structures"
          :key="site.id"
          type="button"
          :aria-pressed="selected?.id === site.id"
          @click="select('structure', site.id)"
        >
          <strong>{{ site.name }}</strong><small>Structure</small>
        </button>
      </aside>

      <article
        v-if="signal"
        class="contact-detail"
      >
        <h3>{{ signal.finding?.name ?? signal.contact.name }}</h3>
        <p>{{ signal.description }}</p>
        <small>{{ Math.round(signal.distance) }} px · {{ signal.contact.state }}</small>
        <small
          v-if="signal.signalClass"
        >{{
          signal.signalClass === 'echo' ? 'Echo source' : 'Independent source'
        }}</small>
        <small
          v-if="signal.equipmentTrace"
        >Equipment trace · probe inspection available</small>
        <p
          v-if="signal.nextScanIn > 0"
        >
          Next stable signal window in {{ Math.ceil(signal.nextScanIn) }} s.
        </p>
        <p
          v-if="signal.fragments > 0"
        >
          Signal fragments received · {{ signal.fragments }}
        </p>
        <div
          class="actions"
        >
          <button
            type="button"
            :disabled="!canCourse"
            @click="course({ contact: signal.contact.id })"
          >
            {{ signal.contact.kind === 'encounter' ? 'Set course' : 'Approach contact' }}
          </button>
          <button
            type="button"
            :disabled="!signal.canObserve"
            @click="capture(signal.contact.id, 'observe')"
          >
            Observe
          </button>
          <button
            type="button"
            :disabled="!signal.canScan"
            @click="capture(signal.contact.id, 'scan')"
          >
            Scan contact
          </button>
          <button
            v-if="signal.canDecode"
            type="button"
            @click="capture(signal.contact.id, 'decode')"
          >
            Decode transmission
          </button>
          <button
            v-if="signal.canProbe"
            type="button"
            :disabled="!!signalProbeReason"
            @click="launch(signal.contact.id)"
          >
            Launch survey probe
          </button>
          <button
            v-if="signal.canEva"
            type="button"
            :disabled="!eva?.canStart || !deep?.canStartEva(signal.contact.id)"
            @click="dispatch(signal.contact.id)"
          >
            Order survey EVA
          </button>
          <button
            v-if="signal.contact.kind === 'fauna' && !signal.sample && !samplingSignal"
            type="button"
            :disabled="!!sampleReason"
            @click="collectSample(signal.contact.id)"
          >
            Collect sample by EVA
          </button>
        </div>
        <small
          v-if="sampleReason"
        >{{ sampleReason }}</small>
        <div
          v-if="signal.sample"
          class="evidence"
        >
          <strong>Sample aboard · {{ signal.sample.name }}</strong>
          <p>{{ signal.sample.findings[0]?.detail }}</p>
        </div>
        <small
          v-if="signalProbeReason"
        >{{ signalProbeReason }}</small>
        <div
          v-for="finding in signal.finding?.findings"
          :key="finding.method + finding.detail"
          class="evidence"
        >
          <strong>{{ methodLabel[finding.method] ?? finding.method }}</strong>
          <p>{{ finding.detail }}</p>
        </div>
      </article>

      <article
        v-else-if="recordedAnomaly"
        class="contact-detail"
      >
        <h3>{{ recordedAnomaly.name }}</h3>
        <p>Last recorded position</p>
        <div
          class="actions"
        >
          <button
            type="button"
            :disabled="!canCourse"
            @click="chartEntry(recordedAnomaly)"
          >
            Set course
          </button>
        </div>
      </article>

      <article
        v-else-if="structure"
        class="contact-detail"
      >
        <h3>{{ structure.name }}</h3>
        <p>{{ structure.description }}</p>
        <div
          class="actions"
        >
          <button
            v-if="!structure.charted"
            type="button"
            :disabled="!structure.withinRange"
            @click="scanStructure(structure.id)"
          >
            Scan structure
          </button>
          <button
            v-if="structure.charted && !deep?.finding(structure.id, 'probe')"
            type="button"
            :disabled="!!structureProbeReason"
            @click="launch(structure.id)"
          >
            Launch survey probe
          </button>
        </div>
        <template
          v-if="structure.charted"
        >
          <small>{{ structure.signal }}</small>
          <small
            v-if="structureProbeReason"
          >{{ structureProbeReason }}</small>
          <section
            v-for="dock in structure.docks"
            :key="dock.id"
            class="mooring"
          >
            <header>
              <div>
                <strong>{{ dock.name }}</strong>
                <small>{{
                  dock.docked ? 'Docking position held' : dock.distance + ' px to docking position'
                }}</small>
              </div>
              <button
                type="button"
                :disabled="!canCourse || dock.docked"
                @click="course({ structure: structure.id, dock: dock.id })"
              >
                Approach dock
              </button>
            </header>
            <ol>
              <li
                v-for="chamber in dock.chambers"
                :key="chamber.id"
              >
                <div>
                  <strong>{{ chamber.name }}</strong>
                  <small>{{
                    chamber.complete
                      ? 'Surveyed'
                      : chamber.accessible
                        ? Math.round(chamber.duration) + ' s fieldwork'
                        : 'Survey the previous chamber to find the access route'
                  }}</small>
                  <p
                    v-if="chamber.description"
                  >
                    {{ chamber.description }}
                  </p>
                </div>
                <button
                  v-if="chamber.accessible && !chamber.complete"
                  type="button"
                  :disabled="!dock.docked || !eva?.canStart"
                  @click="dispatch(chamber.id)"
                >
                  Explore by EVA
                </button>
              </li>
            </ol>
          </section>
        </template>
      </article>
      <p
        v-else-if="contacts.length || structures.length"
      >
        Select a contact to read its signal or set a course.
      </p>
    </div>

    <section
      v-else-if="tab === 'archive'"
      class="archive"
    >
      <p
        v-if="progress"
      >
        Survey rank {{ progress.level }} · {{ progress.surveys }} records ·
        {{ progress.species }} species · {{ progress.decoded }} decoded ·
        {{ progress.artifacts }} artifacts
      </p>
      <div
        class="filters"
      >
        <label>
          <span>Discovery type</span>
          <select
            v-model="filter"
          >
            <option
              v-for="item in categories"
              :key="item.id"
              :value="item.id"
            >
              {{ item.label }}
            </option>
          </select>
        </label>
        <label>
          <span>Search discoveries</span>
          <input
            v-model="search"
            type="search"
          >
        </label>
      </div>
      <p
        v-if="!shown.length"
      >
        No matching discoveries. Survey a contact, collect a sample or explore a ruin to create a
        record.
      </p>
      <details
        v-for="entry in shown"
        :key="entry.id"
      >
        <summary>{{ entry.name }}</summary>
        <small>{{ entry.kind }} · sector {{ containingSector(entry.position).x }},
          {{ containingSector(entry.position).y }}</small>
        <div
          v-for="finding in entry.findings"
          :key="finding.method + finding.detail"
          class="evidence"
        >
          <strong>{{ methodLabel[finding.method] ?? finding.method }}</strong>
          <p>{{ finding.detail }}</p>
        </div>
        <div
          class="actions"
        >
          <button
            v-if="entry.kind === 'structure' && !entry.id.startsWith('chamber|')"
            type="button"
            @click="select('structure', entry.id)"
          >
            Open docking chart
          </button>
          <button
            type="button"
            :disabled="!canCourse"
            @click="chartEntry(entry)"
          >
            {{ entry.kind === 'encounter' ? 'Set course' : 'Plot course to sector' }}
          </button>
        </div>
      </details>
      <button
        v-if="searched.length > archiveLimit"
        type="button"
        @click="archiveLimit += 12"
      >
        Show more records
      </button>
    </section>
  </dialog>
</template>

<style scoped>
.survey {
  width: min(810px, calc(100% - 1rem));
  max-height: calc(100dvh - 1.25rem);
  overflow: auto;
  box-sizing: border-box;
  color: #e0eceb;
  background: #111b23;
  border: 1px solid #6e939a;
  border-radius: 0.55rem;
  box-shadow: 0 12px 44px #000b;
  padding: clamp(0.65rem, 2.6vw, 1.2rem);
}
.survey::backdrop {
  background: #04090dc9;
}
.survey-header,
.mooring header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.65rem;
}
.survey h2,
.survey h3 {
  margin: 0 0 0.3rem;
  line-height: 1.1;
}
.survey nav,
.filters,
.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.4rem;
}
.survey nav {
  margin-block: 0.85rem 0.7rem;
  padding-bottom: 0.6rem;
  border-bottom: 1px solid #38505b;
}
.survey :deep(:where(button, input, select):not(.map-grid button)) {
  min-height: 2.15rem;
  padding: 0.25rem 0.55rem;
  border: 1px solid #4b646d;
  border-radius: 0.22rem;
  background: #1d2b34;
  color: #e0eceb;
  font: inherit;
}
.survey :deep(:where(button):not(.map-grid button):enabled:hover) {
  background: #334c54;
  cursor: pointer;
}
.survey :deep(:where(button, input, select):not(.map-grid button):focus-visible) {
  outline: 2px solid #b6e3d5;
  outline-offset: 2px;
}
.survey :deep(button:disabled) {
  opacity: 0.5;
}
.survey button[aria-pressed='true'] {
  background: #28464e;
  border-color: #83baa9;
}
.close-survey {
  min-width: 2.4rem;
  font-size: 1.2rem;
}
.survey small {
  display: block;
  color: #bacbd1;
}
.survey p {
  margin: 0.3rem 0 0.65rem;
  line-height: 1.35;
}
.notice,
.reaction,
.mission,
.warning {
  font-size: 0.9rem;
  color: #bce3d7;
  padding: 0.45rem 0.6rem;
  border-left: 2px solid #62a696;
  background: #182932;
}
.reaction {
  color: #e2c998;
  border-color: #b4905d;
}
.warning {
  border-color: #d89369;
  color: #ffd9a2;
}
.mission {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.45rem;
  margin-bottom: 0.5rem;
}
.discoveries {
  display: grid;
  grid-template-columns: minmax(165px, 0.8fr) minmax(0, 2fr);
  gap: 0.75rem;
}
.contact-list {
  display: grid;
  align-content: start;
  gap: 0.35rem;
  max-height: min(45vh, 400px);
  overflow-y: auto;
}
.contact-list button {
  text-align: left;
}
.contact-list small,
.mooring small {
  margin-top: 0.15rem;
}
.contact-detail,
.archive details {
  padding: 0.65rem;
  border: 1px solid #334c56;
  background: #0d161e;
  border-radius: 0.3rem;
}
.archive details + details,
.archive > button,
.evidence,
.mooring,
.actions {
  margin-top: 0.48rem;
}
.evidence,
.mooring {
  border-top: 1px solid #334c56;
  padding-top: 0.55rem;
}
.mooring li {
  margin-bottom: 0.55rem;
}
.mooring ol {
  padding-left: 1.4rem;
  margin-bottom: 0.35rem;
}
.archive summary {
  color: #d6f3e9;
  cursor: pointer;
}
.filters label {
  display: grid;
  font-size: 0.85rem;
  gap: 0.18rem;
}
.filters {
  margin-bottom: 0.55rem;
}
@media (max-width: 570px) {
  .discoveries {
    grid-template-columns: minmax(0, 1fr);
  }
  .contact-list {
    max-height: 10rem;
  }
}
</style>
