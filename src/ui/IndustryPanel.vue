<script setup lang="ts">
import {
  computed,
  ref,
} from 'vue';

import {
  extractionRecipes,
  industryRecipes,
  industryUpgrades,
  isIndustryRecipe,
  technologies,
} from '../content/industryCatalog.ts';
import {
  materialNames,
} from '../content/materials.ts';
import {
  type RecipeId,
  recipeInputs,
} from '../content/recipes.ts';
import type {
  CrewSession,
} from '../sim/session.ts';
import type {
  Room,
} from '../sim/ship.ts';
import {
  default as InventoryGrid,
} from './InventoryGrid.vue';
import {
  default as ResourceCost,
} from './ResourceCost.vue';

const props = defineProps<{
  session: CrewSession;
  revision: number;
  rooms: readonly Room[];
  roomId?: string;
}>();
const changed = ref(0);
const tab = ref('recipes');
const selectedRoom = ref(props.roomId ?? 'makerLab');
const selectedMachine = ref('');
const query = ref('');
const warpTarget = ref('wreck');
const echoSource = ref('');
const warpTargets = computed(() => {
  void props.revision;
  return props.session.systems.universe.knownIds.map((id) => ({
    id,
    name: props.session.systems.target(id)?.name ?? id,
  }));
});
const notice = ref('');
const model = computed(() => {
  void props.revision;
  void changed.value;
  return props.session.industry.snapshot();
});
const rooms = computed(() =>
  props.rooms.filter((room) => !room.corridor && room.id !== 'main-corridor'));
const machines = computed(() =>
  model.value.machines.filter((machine) => !props.roomId || machine.roomId === props.roomId));
const stock = computed(() => {
  void props.revision;
  void changed.value;
  return props.session.materialStock;
});
const recipes = computed(() =>
  [...industryRecipes, ...extractionRecipes]
    .filter((recipe) => recipe.label.toLowerCase().includes(query.value.toLowerCase()))
    .map((recipe) => {
      const inputs = recipeInputs(recipe);
      const missing = inputs.filter(
        (input) => stock.value[input.material].available < input.quantity,
      );
      const requirement = props.session.industry.requirement(
        recipe.id as RecipeId,
        selectedMachine.value || undefined,
      );
      return {
        ...recipe,
        cost: {
          material: inputs[0]?.material ?? 'ironOre',
          quantity: inputs[0]?.quantity ?? 0,
          available: stock.value[inputs[0]?.material ?? 'ironOre'].available,
          committed: false,
          others: inputs
            .slice(1)
            .map((input) => ({
              ...input,
              available: stock.value[input.material].available,
              committed: false,
            })),
        },
        requirement: requirement ?? (missing.length ? 'Missing materials' : ''),
        disabled:
          !!requirement ||
          missing.length > 0 ||
          !props.session.canOrder ||
          !props.session.workshopRestored,
      };
    }));
const research = computed(() => {
  void model.value;
  return technologies
    .filter((tech) => tech.id !== 'T00' && props.session.industry.technologyVisible(tech.id))
    .map((tech) => ({
      ...tech,
      requirement: props.session.industry.researchRequirement(tech.id),
      cost:
        tech.inputs
          .map((input) => `${input.quantity} ${materialNames[input.material]}`)
          .join(' + ') || 'No materials',
    }));
});
const upgrades = computed(() => {
  void model.value;
  return industryUpgrades.map((entry) => ({
    ...entry,
    requirement: props.session.industry.requirement(entry.id as RecipeId, selectedMachine.value),
  }));
});
const robotReadout = computed(() => {
  void props.revision;
  void changed.value;
  return props.session.industryRobots.readout;
});
const tabs = ['recipes', 'machines', 'research', 'finds', 'materials'] as const;

function action(run: () => boolean | undefined): void {
  const success = run();
  notice.value =
    success === false
      ? 'Check materials, technology, machine compatibility, free room space and tank connections.'
      : '';
  changed.value++;
}
function order(id: string): void {
  if (!isIndustryRecipe(id)) return;
  action(() =>
    props.session.requestIndustryRecipe(id, selectedRoom.value, selectedMachine.value || undefined));
}
function restoreFind(id: string): void {
  action(() => props.session.restoreIndustryFind(id));
}
function connectTank(id: string, event: Event): void {
  if (!(event.target instanceof HTMLSelectElement)) return;
  const tankId = event.target.value;
  const tank = model.value.machines.find((machine) => machine.id === tankId);
  const fluid = tank?.fluid;
  if (tank && fluid) action(() => props.session.industry.connect(id, tank.id, fluid));
}
function assignFluid(id: string, event: Event): void {
  if (!(event.target instanceof HTMLSelectElement)) return;
  const fluid = event.target.value;
  if (
    fluid === 'cloudGas' ||
    fluid === 'stellarPlasma' ||
    fluid === 'coolant' ||
    fluid === 'driveFuel' ||
    fluid === 'fusionFuel'
  )
    action(() => props.session.industry.assignFluid(id, fluid));
}
</script>

<template>
  <section
    class="industry-panel"
    aria-label="Industry and research"
  >
    <nav
      aria-label="Industry views"
    >
      <button
        v-for="view in tabs"
        :key="view"
        type="button"
        :aria-pressed="tab === view"
        @click="tab = view"
      >
        {{ view }}
      </button>
    </nav>
    <p
      v-if="!session.workshopRestored"
    >
      Restore Workshop to begin industrial construction.
    </p>
    <label>Installation room
      <select
        v-model="selectedRoom"
        aria-label="Installation room"
      >
        <option
          v-for="room in rooms"
          :key="room.id"
          :value="room.id"
        >
          {{ room.moduleKind ?? room.id }} · {{ room.id }}
        </option>
      </select>
    </label>
    <label>Machine instance
      <select
        v-model="selectedMachine"
        aria-label="Machine instance"
      >
        <option
          value=""
        >First compatible machine</option>
        <option
          v-for="machine in machines"
          :key="machine.id"
          :value="machine.id"
        >
          {{ machine.kind }} · {{ machine.id }} · L{{ machine.level }}
        </option>
      </select>
    </label>
    <small
      v-for="robot in robotReadout"
      :key="robot.id"
    >{{ robot.id }} · {{ robot.role }} · {{ robot.slot }} · {{ robot.status }}</small>
    <p
      v-if="notice"
      role="status"
    >
      {{ notice }}
    </p>
    <template
      v-if="tab === 'recipes'"
    >
      <label>Find recipe
        <input
          v-model="query"
          type="search"
          aria-label="Find recipe"
        ></label>
      <small>Ingredients are reserved together. Inputs and outputs travel physically; machines keep
        separate queues.</small>
      <article
        v-for="recipe in recipes"
        :key="recipe.id"
      >
        <strong>{{ recipe.id }} · {{ recipe.label }}</strong>
        <small>{{ recipe.machine }} · {{ recipe.durationSeconds }} s · {{ recipe.powerWatts }} W</small>
        <ResourceCost
          :cost="recipe.cost"
        />
        <small
          v-if="recipe.requirement"
        >{{ recipe.requirement }}</small>
        <button
          type="button"
          :disabled="recipe.disabled"
          @click="order(recipe.id)"
        >
          {{ recipe.installs ? 'Install' : 'Produce' }} {{ recipe.label }}
        </button>
      </article>
    </template>
    <template
      v-else-if="tab === 'research'"
    >
      <article
        v-for="tech in research"
        :key="tech.id"
      >
        <strong>{{ tech.id }} · {{ tech.name }}</strong><small>{{ tech.cost }} · {{ tech.seconds }} s at Research Lab</small>
        <small>{{ tech.requirement ?? 'Ready for research' }}</small>
        <small>{{ tech.unlocks.join(' · ') }}</small>
        <button
          type="button"
          :disabled="!!tech.requirement || !session.canOrder"
          @click="order(tech.id)"
        >
          Research {{ tech.name }}
        </button>
      </article>
    </template>
    <template
      v-else-if="tab === 'machines'"
    >
      <article
        v-for="machine in machines"
        :key="machine.id"
      >
        <strong>{{ machine.kind }} · {{ machine.id }}</strong>
        <small>{{ machine.roomId }} · L{{ machine.level }} ·
          {{ machine.installed ? 'Installed' : 'Under construction' }} ·
          {{ Math.floor(machine.health * 100) }}% condition</small>
        <button
          type="button"
          :disabled="!machine.installed"
          @click="action(() => session.industry.toggle(machine.id))"
        >
          {{ machine.enabled ? 'Switch off' : 'Switch on' }}
        </button>
        <button
          v-if="machine.health < 1"
          type="button"
          @click="action(() => session.repairIndustryMachine(machine.id))"
        >
          Repair · 1 Service kit
        </button>
        <label
          v-if="machine.kind === 'Fluid Tank'"
        >Dedicated substance
          <select
            :value="machine.fluid ?? ''"
            aria-label="Tank substance"
            @change="assignFluid(machine.id, $event)"
          >
            <option
              value=""
            >Choose substance</option>
            <option
              value="cloudGas"
            >Cloud gas</option>
            <option
              value="stellarPlasma"
            >Stellar plasma</option>
            <option
              value="coolant"
            >Coolant</option>
            <option
              value="driveFuel"
            >Drive fuel</option>
            <option
              value="fusionFuel"
            >Fusion fuel</option>
          </select>
        </label>
        <label
          v-else
        >Pipe to tank
          <select
            aria-label="Connect tank"
            @change="connectTank(machine.id, $event)"
          >
            <option
              value=""
            >Choose tank</option>
            <template
              v-for="tank in model.machines"
              :key="tank.id"
            ><option
              v-if="tank.kind === 'Fluid Tank' && tank.fluid"
              :value="tank.id"
            >
              {{ tank.id }} · {{ tank.fluid }}
            </option></template>
          </select>
        </label>
        <small
          v-if="machine.links.length"
        >Connected: {{ machine.links.join(', ') }}</small>
        <button
          v-for="link in machine.links"
          :key="link"
          type="button"
          @click="action(() => session.industry.disconnect(machine.id, link))"
        >
          Disconnect {{ link }}
        </button>
        <small
          v-if="machine.kind === 'Battery Bank'"
        >Stored energy: {{ Math.floor(machine.charge) }} / {{ 3600 * machine.level }} J</small>
        <template
          v-if="machine.kind === 'Warp Drive'"
        >
          <small>Jump reserve: {{ Math.floor(machine.charge) }} / 7200 J · 2 Coolant per jump</small>
          <select
            v-model="warpTarget"
            aria-label="Warp destination"
          >
            <option
              v-for="target in warpTargets"
              :key="target.id"
              :value="target.id"
            >
              {{ target.name }}
            </option>
          </select>
          <button
            type="button"
            @click="action(() => session.requestWarp(warpTarget))"
          >
            Jump to mapped destination
          </button>
        </template>
        <small
          v-if="machine.fuelSeconds"
        >Fuel remaining: {{ Math.ceil(machine.fuelSeconds) }} s</small>
      </article>
      <details>
        <summary>Equipment refits</summary>
        <article
          v-for="upgrade in upgrades"
          :key="upgrade.id"
        >
          <strong>{{ upgrade.id }} · {{ upgrade.name }}</strong><small>{{ upgrade.requirement }}</small><button
            type="button"
            :disabled="!!upgrade.requirement"
            @click="order(upgrade.id)"
          >
            Refit selected instance
          </button>
        </article>
      </details>
    </template>
    <template
      v-else-if="tab === 'finds'"
    >
      <p
        v-if="!model.finds.length"
      >
        Salvage wrecks to recover individual equipment and relics.
      </p>
      <article
        v-for="find in model.finds"
        :key="find.id"
      >
        <svg
          class="find-icon"
          viewBox="0 0 24 24"
          aria-hidden="true"
          shape-rendering="crispEdges"
        >
          <rect
            x="2"
            y="3"
            width="20"
            height="18"
            fill="#493b4b"
          />
          <rect
            :x="4 + (find.appearance % 7)"
            y="5"
            width="10"
            height="6"
            fill="#b6b4cb"
          />
          <rect
            x="5"
            :y="12 + (find.appearance % 4)"
            width="14"
            height="2"
            fill="#c89c67"
          />
        </svg>
        <strong>{{ find.name }} · {{ find.rarity }}</strong><small>{{ find.id }} · {{ find.age }} years · {{ find.origin }}</small>
        <small>{{ find.history }}</small><small>Quality {{ Math.round(find.quality * 100) }}% · power demand ×{{
          find.drawback.toFixed(2)
        }}
          · L{{ find.level }}</small><small>Efficiency {{ find.traits.efficiency.toFixed(2) }} · capacity
          {{ find.traits.capacity }} · {{ find.location }}</small>
        <button
          v-if="!find.restored"
          type="button"
          @click="restoreFind(find.id)"
        >
          Restore · 1 Service kit + 1 Circuit
        </button>
        <template
          v-else
        >
          <template
            v-if="session.industry.hasTechnology('T24')"
          >
            <select
              v-model="echoSource"
              aria-label="Echo source"
            >
              <option
                value=""
              >
                Choose original effect
              </option>
              <option
                v-for="original in model.finds"
                :key="original.id"
                :value="original.id"
              >
                {{ original.name }} · {{ original.id }}
              </option>
            </select>
            <button
              type="button"
              @click="action(() => session.industry.bindEcho(echoSource, find.id))"
            >
              Bind original effect
            </button>
            <button
              v-if="find.echoSourceId"
              type="button"
              @click="action(() => session.industry.unbindEcho(find.id))"
            >
              Return original effect
            </button>
          </template>
          <button
            type="button"
            :disabled="find.level >= 5"
            @click="action(() => session.upgradeIndustryFind(find.id))"
          >
            Upgrade · 1 Frame + 1 Circuit
          </button>
          <button
            type="button"
            @click="action(() => session.industry.moveFind(find.id, 'equipped'))"
          >
            Equip
          </button>
          <button
            type="button"
            @click="action(() => session.industry.moveFind(find.id, 'museum'))"
          >
            Display in museum
          </button>
          <button
            type="button"
            @click="action(() => session.industry.moveFind(find.id, 'storage'))"
          >
            Store
          </button>
        </template>
      </article>
    </template>
    <InventoryGrid
      v-else
      :ore="stock.ironOre"
      :bars="stock.ironBar"
      :stock="stock"
    />
  </section>
</template>

<style scoped>
.find-icon {
  width: 32px;
  height: 32px;
  image-rendering: pixelated;
}
.industry-panel {
  display: grid;
  gap: 8px;
  min-width: 0;
}
nav {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
label {
  display: grid;
  gap: 4px;
}
article {
  display: grid;
  gap: 5px;
  padding: 8px;
  border: 1px solid #675044;
  background: #211c22;
}
button,
select,
input {
  min-height: 34px;
  max-width: 100%;
  color: #ffe2b4;
  background: #211c22;
  border: 1px solid #876040;
  padding: 5px 8px;
  font: inherit;
}
button:disabled {
  opacity: 0.45;
}
button[aria-pressed='true'] {
  background: #57422f;
}
small {
  display: block;
  color: #c0ae96;
}
</style>
