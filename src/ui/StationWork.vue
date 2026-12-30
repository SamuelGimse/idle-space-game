<script setup lang="ts">
import {
  computed,
  nextTick,
  ref,
} from 'vue';

import {
  researchBenefits,
} from '../content/buildBenefits.ts';
import {
  materialNames,
} from '../content/materials.ts';
import {
  isRecipeId,
} from '../content/recipes.ts';
import type {
  CrewSession,
} from '../sim/session.ts';
import {
  default as EquipmentProgress,
} from './EquipmentProgress.vue';
import {
  default as IndustryPanel,
} from './IndustryPanel.vue';
import {
  default as MaterialIcon,
} from './MaterialIcon.vue';
import {
  orderStationWork,
  readStationWork,
} from './stationWork.ts';
import {
  default as StockTarget,
} from './StockTarget.vue';
const props = defineProps<{ session: CrewSession; revision: number; machineId: string }>();
const changed = ref(0);
const selected = ref('');
const selectedCard = ref<InstanceType<typeof window.HTMLElement>>();
const jobsSection = ref<InstanceType<typeof window.HTMLElement>>();
const settings = ref(false);
const notice = ref('');
const query = ref('');
const readout = computed(() => {
  void props.revision;
  void changed.value;
  return readStationWork(props.session, props.machineId);
});
const task = computed(
  () => readout.value.tasks.find((item) => item.id === selected.value) ?? readout.value.tasks[0],
);
const plan = computed(() => {
  const item = task.value;
  if (readout.value.research || !item?.reason || !isRecipeId(item.id)) return null;
  return props.session.craftingPlan(item.id, props.machineId);
});
function confirmPlan(): void {
  const item = task.value;
  const approved = plan.value;
  if (!item || !isRecipeId(item.id) || !approved || approved.reason) return;
  notice.value = props.session.confirmCraftingPlan(item.id, props.machineId, approved)
    ? 'Production plan queued. Materials will move automatically.'
    : 'Plan changed. Review available materials and work slots.';
  changed.value++;
}
const researchDetails = computed(() =>
  readout.value.research && task.value ? researchBenefits(task.value.id) : []);
const automaticRecipes = computed(() => {
  void readout.value;
  return props.session.industry.automaticRecipesFor(props.machineId);
});
function changeAutomatic(event: Event): void {
  if (!(event.target instanceof HTMLSelectElement)) return;
  const value = event.target.value;
  if (value === '' || value === 'available' || isRecipeId(value)) {
    props.session.setIndustryAutomatic(props.machineId, value || null);
    changed.value++;
  }
}
const workshopUpgrade = computed(() => {
  void props.revision;
  void changed.value;
  return ['craftBench', 'makerBench'].includes(props.machineId)
    ? props.session.equipmentOptions.find((option) => option.id === 'workshop')
    : undefined;
});
function upgrade(): void {
  props.session.requestUpgrade('workshop');
  changed.value++;
}
const actionLabel = computed(() => {
  const item = task.value;
  if (!item) return '';
  if (item.learned) return 'Researched';
  if (item.queued) return 'Research queued';
  if (readout.value.research) return 'Research ' + item.name;
  return /^(Craft|Recover) /.test(item.name) ? item.name : 'Make ' + item.name;
});
const matches = computed(() =>
  readout.value.tasks.filter((item) =>
    (item.name + ' ' + item.result).toLowerCase().includes(query.value.toLowerCase())));
async function selectTask(id: string): Promise<void> {
  selected.value = id;
  await nextTick();
  selectedCard.value?.focus({ preventScroll: true });
  selectedCard.value?.scrollIntoView({ block: 'nearest' });
}
function order(): void {
  if (!task.value) return;
  selected.value = task.value.id;
  notice.value = orderStationWork(props.session, props.machineId, task.value.id)
    ? 'Order queued · materials will be delivered here'
    : 'Order could not start · check the requirements below';
  changed.value++;
  void nextTick(() => jobsSection.value?.scrollIntoView({ block: 'nearest' }));
}
function cancel(id: string): void {
  props.session.cancelProduction(id);
  changed.value++;
}
</script>
<template>
  <section
    class="station-work"
    :aria-label="readout.research ? 'Research station' : 'Workshop bench'"
  >
    <p
      class="purpose"
    >
      {{
        readout.research
          ? 'Unlock machines and recipes through research.'
          : 'Make components. Finished parts go to the Cargo Hold.'
      }}
    </p>
    <EquipmentProgress
      v-if="workshopUpgrade"
      :option="workshopUpgrade"
      @upgrade="upgrade"
    />
    <nav
      aria-label="Station views"
    >
      <button
        type="button"
        :aria-pressed="!settings"
        @click="settings = false"
      >
        {{ readout.research ? 'Research' : 'Crafting' }}
      </button>
      <button
        type="button"
        :aria-pressed="settings"
        @click="settings = true"
      >
        Settings
      </button>
    </nav>
    <template
      v-if="!settings"
    >
      <p
        class="station-state"
      >
        {{ readout.stationReason ?? 'Station operational' }} · {{ readout.jobs.length }} orders
      </p>
      <p
        v-if="notice"
        role="status"
      >
        {{ notice }}
      </p>
      <section
        v-if="readout.jobs.length"
        ref="jobsSection"
        class="station-jobs"
        aria-label="Station orders"
      >
        <h3>In progress</h3>
        <div
          v-for="job in readout.jobs"
          :key="job.id"
          class="job"
        >
          <strong>{{ job.label }}</strong><span>{{ job.status }} · {{ job.worker }}</span>
          <progress
            v-if="job.progress !== null"
            :value="job.progress"
            :max="1"
            :aria-label="job.label + ' progress'"
          />
          <button
            v-if="job.canCancel"
            type="button"
            @click="cancel(job.id)"
          >
            Cancel {{ job.label }}
          </button>
        </div>
      </section>
      <div
        class="task-layout"
      >
        <article
          v-if="task"
          ref="selectedCard"
          tabindex="-1"
          class="selected-task"
          aria-label="Selected station task"
        >
          <small>{{ readout.research ? 'Research result' : 'You will make' }}</small>
          <h3>{{ task.name }}</h3>
          <p
            class="blocker"
          >
            {{ task.reason ?? 'Materials ready · queue this task' }}
          </p>
          <button
            class="start-task primary"
            type="button"
            :disabled="!!task.reason"
            @click="order"
          >
            {{ actionLabel }}
          </button>
          <section
            v-if="plan && !plan.reason"
            class="craft-plan"
            aria-label="Production plan"
          >
            <strong>Make missing components automatically</strong>
            <ol>
              <li
                v-for="(step, index) in plan.steps"
                :key="step.recipeId + step.stationId + index"
              >
                {{ step.label }}
              </li>
            </ol>
            <small>Uses available materials:</small>
            <ul>
              <li
                v-for="input in plan.required"
                :key="input.material"
              >
                {{ input.quantity }} {{ materialNames[input.material] }}
              </li>
            </ul>
            <button
              type="button"
              class="start-task primary"
              @click="confirmPlan"
            >
              Confirm {{ plan.steps.length }} work orders
            </button>
          </section>
          <small
            v-else-if="plan?.reason"
          >{{ plan.reason }}</small>
          <p
            class="result"
          >
            {{ task.result }}
          </p>
          <ul
            v-if="researchDetails.length"
            class="inputs"
            aria-label="Technology benefits"
          >
            <li
              v-for="benefit in researchDetails"
              :key="benefit.name"
            >
              <strong>{{ benefit.name }}</strong><small>{{ benefit.use }}</small>
            </li>
          </ul>
          <small>Materials · available / required</small>
          <ul
            class="inputs"
            aria-label="Materials required"
          >
            <li
              v-for="input in task.inputs"
              :key="input.material"
              :class="{ missing: input.available < input.quantity }"
            >
              <MaterialIcon
                :material="input.material"
              /><span>{{
                materialNames[input.material]
              }}</span><strong>{{ input.available }} / {{ input.quantity }}</strong>
            </li>
          </ul>
          <label
            v-if="automaticRecipes.length"
            class="station-auto"
          >Auto production
            <select
              :value="readout.machine?.autoRecipeId ?? ''"
              aria-label="Automatic product"
              @change="changeAutomatic"
            >
              <option
                value=""
              >Off</option>
              <option
                value="available"
              >Available materials</option>
              <option
                v-for="recipe in automaticRecipes"
                :key="recipe.id"
                :value="recipe.id"
              >
                {{ recipe.label }}
              </option>
            </select>
          </label>
          <StockTarget
            v-if="readout.machine?.autoRecipeId"
            :target="readout.machine.autoStockTarget ?? null"
            @change="session.setIndustryStockTarget(machineId, $event)"
          />
          <p
            class="timing"
          >
            {{ task.seconds }} s base duration · {{ task.power }} W
          </p>
          <small
            class="power-state"
          >{{ readout.power }}</small>
        </article>
        <section
          class="task-catalogue"
          aria-label="Station catalogue"
        >
          <label>{{ readout.research ? 'Technologies' : 'Available recipes'
          }}<input
            v-model="query"
            type="search"
            :aria-label="readout.research ? 'Find technology' : 'Find bench recipe'"
            placeholder="Search name or result…"
          ></label>
          <div
            class="task-list"
          >
            <button
              v-for="item in matches"
              :key="item.id"
              type="button"
              :aria-pressed="task?.id === item.id"
              @click="selectTask(item.id)"
            >
              <strong>{{ item.name }}</strong><span>{{ item.result }}</span><small>{{ item.reason ?? 'Ready to queue' }}</small>
            </button>
          </div>
          <p
            v-if="!matches.length"
          >
            No matching recipes or technologies.
          </p>
        </section>
      </div>
    </template>
    <section
      v-else
      aria-label="Station settings"
    >
      <IndustryPanel
        :session="session"
        :revision="changed + props.revision"
        :rooms="session.shipRooms"
        :machine-id="machineId"
      />
    </section>
  </section>
</template>
<style scoped>
.station-work {
  color: #d4e0da;
  font-size: 12px;
  min-width: 0;
}
.purpose {
  margin: 0 0 12px;
  line-height: 1.5;
  color: #b5c8bd;
}
nav {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
button,
input,
select {
  min-height: 44px;
  font: inherit;
}
nav button,
.task-list button {
  background: #18282d;
  border: 1px solid #435e60;
  color: inherit;
  padding: 9px;
  border-radius: 4px;
}
button[aria-pressed='true'] {
  border-color: #accfa8;
  background: #263b36;
}
.craft-plan {
  display: grid;
  gap: 6px;
  margin: 8px 0;
  padding: 8px;
  border: 1px solid #668d79;
  border-radius: 4px;
}
.craft-plan ol,
.craft-plan ul {
  margin: 0;
  padding-inline-start: 20px;
}
.station-state {
  color: #b9dbb2;
  margin-bottom: 4px;
}
.power-state,
.timing {
  font-size: 11px;
  color: #a6b7ae;
  line-height: 1.5;
}
.task-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 14px;
  align-items: start;
}
.selected-task {
  padding: 12px;
  background: #17242a;
  border: 1px solid #516c62;
  border-radius: 5px;
  min-width: 0;
}
h3 {
  margin: 5px 0 8px;
  color: #edd6a6;
  font-size: 15px;
  overflow-wrap: anywhere;
}
.result {
  line-height: 1.5;
  margin: 6px 0 12px;
}
.inputs {
  list-style: none;
  margin: 0;
  padding: 0;
}
.inputs li {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 8px 0;
  flex-wrap: wrap;
}
.inputs strong {
  margin-left: auto;
}
.missing,
.blocker {
  color: #e1bb8f;
}
.blocker {
  line-height: 1.5;
}
.start-task {
  width: 100%;
  padding: 10px;
  background: #304b3a;
  border: 1px solid #a1c59b;
  color: #ecf1df;
  border-radius: 4px;
  font-weight: bold;
  white-space: normal;
}
.start-task:disabled {
  opacity: 0.7;
  background: #283232;
  border-color: #626c65;
}
label {
  display: grid;
  gap: 6px;
  font-weight: bold;
}
input,
select {
  width: 100%;
  box-sizing: border-box;
  background: #14242a;
  border: 1px solid #536869;
  color: inherit;
  padding: 8px;
}
.task-list {
  display: grid;
  gap: 6px;
  max-height: 390px;
  overflow-y: auto;
  margin-top: 8px;
}
.task-list button {
  display: grid;
  gap: 5px;
  text-align: left;
  width: 100%;
  white-space: normal;
  overflow-wrap: anywhere;
}
.task-list button span,
.task-list button small {
  font-size: 11px;
  line-height: 1.5;
  font-weight: normal;
}
.task-list button small {
  color: #d3b691;
}
.station-jobs {
  border-bottom: 1px solid #42564f;
  padding-bottom: 10px;
  margin-bottom: 12px;
}
.job {
  display: grid;
  gap: 6px;
  padding: 6px 0;
}
.job progress {
  width: 100%;
  accent-color: #a8ceac;
}
.job button {
  justify-self: start;
  background: transparent;
  color: #d6c19b;
  border: 1px solid #665f50;
  padding: 6px;
}
@media (max-height: 600px) {
  .station-work {
    display: flex;
    flex-direction: column;
  }
  .purpose,
  .equipment-progress {
    order: 1;
    margin-top: 8px;
  }
}
@media (max-width: 700px) {
  .task-layout {
    grid-template-columns: minmax(0, 1fr);
  }
  .task-list {
    max-height: none;
    overflow: visible;
  }
}
</style>
