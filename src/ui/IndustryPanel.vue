<script setup lang="ts">
import {
  computed,
  nextTick,
  ref,
} from 'vue';

import {
  deviceCapabilities,
  materialCapabilities,
  researchBenefits,
} from '../content/buildBenefits.ts';
import {
  extractionFamilies,
  extractionRecipes,
  fixtureRecipes,
  industryRecipes,
  industryUpgrades,
  isIndustryRecipe,
  technologies,
} from '../content/industryCatalog.ts';
import {
  isIndustryRoomKind,
  roomFittings,
} from '../content/industryRooms.ts';
import {
  installedMachineLevels,
  machineBenefits,
  machineCannon,
  machineTracks,
  upgradedKinds,
} from '../content/machinePerformance.ts';
import {
  isMaterialId,
  type MaterialAmount,
  materialNames,
} from '../content/materials.ts';
import {
  isRecipeId,
  recipeFor,
  type RecipeId,
  recipeInputs,
} from '../content/recipes.ts';
import {
  change,
} from '../content/upgradeBenefits.ts';
import {
  type CannonSide,
  cannonSides,
} from '../sim/industry.ts';
import type {
  MaterialCost,
} from '../sim/materialCost.ts';
import type {
  CrewSession,
} from '../sim/session.ts';
import type {
  Room,
} from '../sim/ship.ts';
import {
  default as CapabilityPreview,
} from './CapabilityPreview.vue';
import {
  default as IndustryArt,
} from './IndustryArt.vue';
import {
  default as InventoryGrid,
} from './InventoryGrid.vue';
import {
  default as PixelIcon,
} from './PixelIcon.vue';
import {
  default as ResourceCost,
} from './ResourceCost.vue';
import {
  default as StockTarget,
} from './StockTarget.vue';
import {
  default as UpgradePreview,
} from './UpgradePreview.vue';
import {
  default as WorkFocusSelect,
} from './WorkFocusSelect.vue';

const props = defineProps<{
  session: CrewSession;
  revision: number;
  rooms: readonly Room[];
  roomId?: string;
  machineId?: string;
  researchOnly?: boolean;
}>();
const changed = ref(0);
const tab = ref(props.researchOnly ? 'research' : props.machineId ? 'machines' : 'recipes');
const selectedRoom = ref(props.roomId ?? 'makerLab');
const selectedMachine = ref(props.machineId ?? '');
const selectedRecipe = ref('R09');
const selectedTech = ref(props.researchOnly ? 'T01' : 'T03');
const techCard = ref<InstanceType<typeof window.HTMLElement>>();
async function selectTech(id: string): Promise<void> {
  selectedTech.value = id;
  if (props.researchOnly) {
    await nextTick();
    techCard.value?.scrollIntoView({ block: 'nearest' });
  }
}
const selectedFind = ref('');
const category = ref(props.roomId ? 'room' : 'components');
const fittings = computed(() => {
  const kind = props.rooms.find((room) => room.id === selectedRoom.value)?.moduleKind;
  return kind && isIndustryRoomKind(kind) ? roomFittings[kind] : [];
});
const query = ref('');
const warpTarget = ref('wreck');
const echoSource = ref('');
const notice = ref('');
const model = computed(() => {
  void props.revision;
  void changed.value;
  return props.session.industry.snapshot();
});
const stock = computed(() => {
  void props.revision;
  void changed.value;
  return props.session.materialStock;
});
const rooms = computed(() =>
  props.rooms.filter(
    (room) => !room.corridor && room.id !== 'main-corridor' && !room.id.startsWith('cross-'),
  ));
const machines = computed(() =>
  model.value.machines.filter((entry) => !props.roomId || entry.roomId === props.roomId));
const machine = computed(
  () => machines.value.find((entry) => entry.id === selectedMachine.value) ?? machines.value[0],
);
const automaticRecipes = computed(() => {
  void model.value;
  return machine.value ? props.session.industry.automaticRecipesFor(machine.value.id) : [];
});
const automaticRecipeId = computed(() =>
  machine.value?.autoRecipeId === 'smeltIron' ? 'R06' : (machine.value?.autoRecipeId ?? ''));
const furnaceWorking = computed(() => {
  void props.revision;
  void changed.value;
  return !!machine.value && props.session.workingFurnaces.includes(machine.value.id);
});
function changeMountTarget(event: Event, mineral: boolean): void {
  if (!(event.target instanceof HTMLSelectElement) || !machine.value) return;
  const value = event.target.value;
  const unit = machine.value;
  if (mineral && value && !isMaterialId(value)) return;
  action(() =>
    props.session.industry.setTarget(
      unit.id,
      mineral ? (unit.targetId ?? null) : value || null,
      mineral ? (isMaterialId(value) ? value : null) : (unit.targetMaterial ?? null),
    ));
}
function changeAutomatic(event: Event): void {
  if (!(event.target instanceof HTMLSelectElement) || !machine.value) return;
  const id = machine.value.id;
  const recipe = event.target.value;
  if (!recipe) action(() => props.session.setIndustryAutomatic(id, null));
  else if (recipe === 'available' || isRecipeId(recipe))
    action(() => props.session.setIndustryAutomatic(id, recipe));
}
const finds = computed(() => model.value.finds);
function machineIdentity(id: string): string | undefined {
  const original = model.value.machines.find((machine) => machine.id === id)?.originalFindId;
  return model.value.finds.find((find) => find.id === original)?.definitionId;
}
const find = computed(
  () => finds.value.find((entry) => entry.id === selectedFind.value) ?? finds.value[0],
);
const commissionedRobot = computed(
  () =>
    !!find.value &&
    model.value.machines.some((machine) => machine.originalFindId === find.value?.id),
);
const findNeedsRestoration = computed(
  () =>
    !!find.value &&
    (!find.value.restored || (find.value.kind === 'robot' && !commissionedRobot.value)),
);
const warpTargets = computed(() => {
  void props.revision;
  return props.session.systems.universe.knownIds.map((id) => ({
    id,
    name: props.session.systems.target(id)?.name ?? id,
  }));
});
const fluidMachines = [
  'Refinery',
  'Gas Scoop',
  'Star Collector',
  'Fusion Plant',
  'Warp Drive',
  'Boost Engine',
  'Pulse Mining Laser',
];

function costFor(inputs: readonly MaterialAmount[]): MaterialCost {
  const first = inputs[0] ?? { material: 'ironOre' as const, quantity: 0 };
  return {
    ...first,
    available: stock.value[first.material].available,
    committed: false,
    others: inputs.slice(1).map((input) => ({
      ...input,
      available: stock.value[input.material].available,
      committed: false,
    })),
  };
}
function installationEffects(kind: string) {
  const previous = upgradedKinds[kind];
  const target = model.value.machines.find(
    (unit) =>
      unit.kind === previous &&
      unit.installed &&
      (!selectedMachine.value || unit.id === selectedMachine.value),
  );
  const level = installedMachineLevels[kind] ?? target?.level ?? 1;
  const effects = machineBenefits(kind, target?.level ?? level, level)
    .filter((effect) => effect.label !== 'Output')
    .map((effect) => (target ? effect : { label: effect.label, after: effect.after }));
  if (previous) {
    const oldProducts = new Set(
      deviceCapabilities(previous).products.map((product) => product.name),
    );
    for (const product of deviceCapabilities(kind).products)
      if (!oldProducts.has(product.name)) effects.push({ label: 'Unlocks', after: product.name });
    effects.unshift({ label: 'Replaces', after: previous });
  }
  return effects;
}
const recipes = computed(() =>
  [...industryRecipes, ...extractionRecipes, ...fixtureRecipes]
    .filter((entry) => entry.label.toLowerCase().includes(query.value.toLowerCase()))
    .filter(
      (entry) =>
        query.value ||
        (category.value === 'room'
          ? !!entry.installs && (!fittings.value.length || fittings.value.includes(entry.installs))
          : category.value === 'components'
            ? !!entry.output
            : category.value === 'extraction'
              ? entry.id.startsWith('X')
              : !!entry.installs && !entry.id.startsWith('X')),
    )
    .map((entry) => {
      const inputs = recipeInputs(entry);
      const requirement = props.session.industry.requirement(
        entry.id as RecipeId,
        selectedMachine.value || undefined,
      );
      return {
        ...entry,
        cost: costFor(inputs),
        requirement:
          requirement ??
          (inputs.some((input) => stock.value[input.material].available < input.quantity)
            ? 'Waiting for materials'
            : ''),
        disabled: !!requirement || !props.session.canOrder || !props.session.workshopRestored,
        effects: entry.installs ? installationEffects(entry.installs) : [],
        capability: entry.output
          ? materialCapabilities(entry.output.material)
          : deviceCapabilities(entry.installs ?? entry.label),
      };
    }));
const recipe = computed(
  () => recipes.value.find((entry) => entry.id === selectedRecipe.value) ?? recipes.value[0],
);
const goalPlan = computed(() => {
  const item = recipe.value;
  if (!item?.output || item.requirement !== 'Waiting for materials' || !isRecipeId(item.id))
    return null;
  return props.session.craftingPlan(item.id, selectedMachine.value);
});
function confirmGoal(): void {
  const item = recipe.value;
  const plan = goalPlan.value;
  if (!item || !isRecipeId(item.id) || !plan || plan.reason) return;
  notice.value = props.session.confirmCraftingPlan(item.id, selectedMachine.value, plan)
    ? 'Production plan queued. Materials will move automatically.'
    : 'Plan changed. Review available materials and work slots.';
  changed.value++;
}
const mountSide = ref<CannonSide | ''>('');
const cannonPlacement = computed(
  () => !!recipe.value?.installs && !!machineCannon(recipe.value.installs, 1),
);
const placementSides = computed(() => {
  void model.value;
  return cannonPlacement.value && recipe.value?.installs
    ? props.session.industry.cannonPlacementSides(recipe.value.installs, selectedRoom.value)
    : [];
});
const selectedSide = computed(() =>
  mountSide.value
    ? placementSides.value.includes(mountSide.value)
      ? mountSide.value
      : undefined
    : placementSides.value[0]);
const research = computed(() => {
  void model.value;
  return technologies
    .filter((entry) => entry.id !== 'T00' && props.session.industry.technologyVisible(entry.id))
    .map((entry) => ({
      ...entry,
      cost: costFor(entry.inputs),
      requirement: props.session.industry.researchRequirement(entry.id),
    }));
});
const tech = computed(
  () => research.value.find((entry) => entry.id === selectedTech.value) ?? research.value[0],
);
const selectedTechBenefits = computed(() => (tech.value ? researchBenefits(tech.value.id) : []));
const techPrerequisites = computed(() =>
  (tech.value?.requires ?? []).map((id) => ({
    id,
    name: technologies.find((entry) => entry.id === id)?.name ?? id,
    learned: props.session.industry.hasTechnology(id),
  })));
const upgrades = computed(() => {
  void model.value;
  const unit = machine.value;
  if (!unit) return [];
  const levels = industryUpgrades
    .filter(
      (entry) => machineTracks[entry.track]?.includes(unit.kind) && entry.level === unit.level + 1,
    )
    .map((entry) => ({
      id: entry.id,
      name: entry.name,
      time: entry.time,
      effects: machineBenefits(unit.kind, unit.level, entry.level, !unit.id.startsWith('machine:')),
    }));
  const replacements = industryRecipes
    .filter((entry) => entry.installs && upgradedKinds[entry.installs] === unit.kind)
    .map((entry) => ({
      id: entry.id,
      name: entry.label,
      time: entry.durationSeconds,
      effects: installationEffects(entry.installs ?? entry.label),
    }));
  return [...levels, ...replacements].map((entry) => ({
    ...entry,
    cost: costFor(recipeInputs(recipeFor(entry.id as RecipeId))),
    requirement: props.session.industry.requirement(entry.id as RecipeId, unit.id),
  }));
});
const refitEffects = computed(() =>
  machine.value && machine.value.level < 5
    ? machineBenefits(
      machine.value.kind,
      machine.value.level,
      machine.value.level + 1,
      !machine.value.id.startsWith('machine:'),
    )
    : []);
const findEffects = computed(() => {
  const item = find.value;
  if (!item || item.level >= 5) return [];
  const source = item.echoSourceId
    ? model.value.finds.find((entry) => entry.id === item.echoSourceId)
    : item;
  if (!source) return [];
  const bonus = Math.max(0, source.traits.efficiency / source.drawback - 1) * 100;
  return [
    change(
      'Equipped work bonus',
      bonus * (1 + (source.level - 1) * 0.1),
      bonus * (1 + (source.level - 1 + (item.echoSourceId ? 0 : 1)) * 0.1),
      '%',
    ),
  ];
});
const droneTarget = ref('');
const drones = computed(() => {
  void props.revision;
  void changed.value;
  return props.session.industryDrones.readout;
});
const robots = computed(() => {
  void props.revision;
  void changed.value;
  return props.session.industryRobots.readout;
});
const selectedUtility = computed(() =>
  robots.value.find((robot) => robot.id === machine.value?.id && robot.role === 'utilityBot'));
const tabs = [
  { id: 'recipes', label: 'Crafting', icon: 'furnace' },
  { id: 'machines', label: 'Machines', icon: 'power' },
  { id: 'research', label: 'Research', icon: 'radar' },
  { id: 'finds', label: 'Finds', icon: 'eye' },
  { id: 'materials', label: 'Materials', icon: 'cargo' },
] as const;
const fluids = ['cloudGas', 'stellarPlasma', 'coolant', 'driveFuel', 'fusionFuel'] as const;

function action(run: () => boolean | undefined): void {
  notice.value = run() === false ? 'Check materials, room space and connections.' : '';
  changed.value++;
}
function order(id: string, target = selectedMachine.value): void {
  if (isIndustryRecipe(id))
    action(() =>
      props.session.requestIndustryRecipe(
        id,
        selectedRoom.value,
        target || undefined,
        recipe.value?.id === id && cannonPlacement.value ? selectedSide.value : undefined,
      ));
}
function roomName(id: string): string {
  return props.session.roomReadout(id).name;
}
function unitName(id: string): string {
  return id.startsWith('machine:') ? '#' + id.slice(8) : 'Core';
}
function connectTank(id: string, event: Event): void {
  if (!(event.target instanceof HTMLSelectElement)) return;
  const tankId = event.target.value;
  const tank = model.value.machines.find((entry) => entry.id === tankId);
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
    :class="{ 'research-console': researchOnly }"
    :aria-label="researchOnly ? 'Research' : 'Industry and research'"
  >
    <nav
      v-if="!researchOnly"
      class="console-tabs"
      aria-label="Industry views"
    >
      <button
        v-for="view in tabs"
        :key="view.id"
        type="button"
        :aria-pressed="tab === view.id"
        @click="
          tab = view.id;
          notice = '';
        "
      >
        <PixelIcon
          :name="view.icon"
        />{{ view.label }}
      </button>
      <small
        v-if="robots.length"
        class="fleet-count"
      ><PixelIcon
        name="robot"
      />{{ robots.length }} online</small>
    </nav>
    <p
      v-if="!session.workshopRestored"
      class="notice"
    >
      Restore Workshop to begin.
    </p>
    <p
      v-if="notice"
      class="notice"
      role="status"
    >
      {{ notice }}
    </p>
    <div
      v-if="tab === 'recipes'"
      class="console-layout"
    >
      <div
        class="catalogue"
      >
        <div
          class="catalogue-tools"
        >
          <div
            class="category-tabs"
            aria-label="Recipe categories"
          >
            <button
              v-for="group in ['room', 'components', 'equipment', 'extraction']"
              :key="group"
              type="button"
              :aria-pressed="category === group"
              @click="
                category = group;
                query = '';
              "
            >
              {{ group }}
            </button>
          </div>
          <input
            v-model="query"
            type="search"
            aria-label="Find recipe"
            placeholder="Find recipe…"
          >
        </div>
        <div
          class="thumbnail-grid"
          aria-label="Recipe catalogue"
        >
          <button
            v-for="entry in recipes"
            :key="entry.id"
            class="thumbnail"
            type="button"
            :aria-label="'Select ' + entry.label + ' ' + entry.id"
            :aria-pressed="recipe?.id === entry.id"
            :class="{ locked: entry.disabled }"
            @click="selectedRecipe = entry.id"
          >
            <IndustryArt
              :kind="entry.installs ?? entry.machine ?? entry.label"
              :material="entry.output?.material"
            />
            <span>{{ entry.label }}</span><small>{{ entry.id }}</small>
          </button>
          <small
            v-if="!recipes.length"
            class="empty"
          >No matching recipes.</small>
        </div>
      </div>
      <article
        v-if="recipe"
        class="console-detail recipe-detail"
        aria-label="Selected recipe"
      >
        <header>
          <strong>{{ recipe.label }}</strong><small>{{ recipe.id }}</small>
        </header>
        <div
          class="machine-stage"
        >
          <IndustryArt
            :kind="recipe.machine ?? recipe.label"
          /><span
            class="flow-arrow"
          >›</span><IndustryArt
            :kind="recipe.installs ?? recipe.label"
            :material="recipe.output?.material"
          />
        </div>
        <div
          class="readings"
        >
          <span><PixelIcon
            name="tasks"
          />{{ recipe.durationSeconds }} s</span><span><PixelIcon
            name="power"
          />{{ recipe.powerWatts }} W</span><small>{{ recipe.machine }}</small>
        </div>
        <ResourceCost
          :cost="recipe.cost"
        />
        <UpgradePreview
          :effects="recipe.effects"
        />
        <CapabilityPreview
          :capability="recipe.capability"
        />
        <label
          v-if="recipe.installs"
        >Room<select
          v-model="selectedRoom"
          aria-label="Installation room"
        >
          <option
            v-for="room in rooms"
            :key="room.id"
            :value="room.id"
          >
            {{ roomName(room.id) }}
          </option>
        </select></label>
        <label
          v-if="!recipe.installs"
        >Station<select
          v-model="selectedMachine"
          aria-label="Machine instance"
        >
          <option
            value=""
          >Auto · compatible station</option>
          <option
            v-for="unit in machines"
            :key="unit.id"
            :value="unit.id"
          >
            {{ unit.kind }} {{ unitName(unit.id) }}
          </option>
        </select></label>
        <label
          v-if="cannonPlacement"
        >Hull side<select
          v-model="mountSide"
          aria-label="Cannon hull side"
        >
          <option
            value=""
          >Automatic free mount</option>
          <option
            v-for="side in cannonSides"
            :key="side"
            :value="side"
            :disabled="!placementSides.includes(side)"
          >
            {{ side }}
          </option>
        </select></label>
        <small
          v-if="cannonPlacement && !placementSides.length"
        >No free exterior mount in this room. Choose another room.</small>
        <small
          v-if="recipe.requirement"
          class="requirement"
        >{{ recipe.requirement }}</small>
        <section
          v-if="goalPlan && !goalPlan.reason"
          class="research-benefits"
          aria-label="Production plan"
        >
          <strong>Make missing components automatically</strong>
          <ol>
            <li
              v-for="(step, index) in goalPlan.steps"
              :key="step.recipeId + step.stationId + index"
            >
              {{ step.label }}
            </li>
          </ol>
          <small
            v-for="input in goalPlan.required"
            :key="input.material"
          >{{ input.quantity }} {{ materialNames[input.material] }}</small>
          <button
            class="primary-action"
            type="button"
            @click="confirmGoal"
          >
            Confirm {{ goalPlan.steps.length }} work orders
          </button>
        </section>
        <button
          class="primary-action"
          type="button"
          :disabled="
            recipe.disabled ||
              (cannonPlacement && (!placementSides.length || (!!mountSide && !selectedSide)))
          "
          :aria-label="(recipe.installs ? 'Install ' : 'Produce ') + recipe.label"
          @click="order(recipe.id)"
        >
          <PixelIcon
            :name="recipe.installs ? 'build' : 'tasks'"
          />{{
            recipe.installs ? 'Install' : 'Produce'
          }}
        </button>
      </article>
    </div>
    <div
      v-else-if="tab === 'machines'"
      class="console-layout"
    >
      <div
        class="thumbnail-grid machine-grid"
        aria-label="Installed machines"
      >
        <button
          v-for="unit in machines"
          :key="unit.id"
          type="button"
          class="thumbnail"
          :aria-label="'Inspect ' + unit.kind + ' ' + unit.id"
          :aria-pressed="machine?.id === unit.id"
          :class="{ damaged: unit.health < 1, locked: !unit.installed }"
          @click="selectedMachine = unit.id"
        >
          <IndustryArt
            :kind="unit.kind"
            :identity="machineIdentity(unit.id)"
            :level="unit.level"
          /><span>{{ unit.kind }}</span><small><i
            :class="{ off: !unit.enabled || !unit.installed }"
          />L{{ unit.level }} ·
            {{ unitName(unit.id) }}</small>
        </button>
      </div>
      <article
        v-if="machine"
        class="console-detail"
        aria-label="Selected machine"
      >
        <header>
          <strong>{{ machine.kind }}</strong><small>L{{ machine.level }} · {{ unitName(machine.id) }}</small>
        </header>
        <div
          class="machine-stage"
          :class="{
            dimmed: !machine.enabled || !machine.installed,
            'furnace-working': furnaceWorking,
          }"
        >
          <IndustryArt
            :kind="machine.kind"
            :identity="machineIdentity(machine.id)"
            :level="machine.level"
          />
        </div>
        <label
          v-if="machine.mount"
        >Target<select
          :value="machine.targetId ?? ''"
          aria-label="Mount target"
          @change="changeMountTarget($event, false)"
        >
          <option
            value=""
          >Nearest valid target</option>
          <option
            v-for="target in warpTargets"
            :key="target.id"
            :value="target.id"
          >
            {{ target.name }}
          </option>
        </select></label>
        <label
          v-if="machine.mount"
        >Mineral<select
          :value="machine.targetMaterial ?? ''"
          aria-label="Mount mineral"
          @change="changeMountTarget($event, true)"
        >
          <option
            value=""
          >Any mineral</option>
          <option
            v-for="material in [
              'ironOre',
              'copperOre',
              'titaniumOre',
              'silicates',
              'waterIce',
              'coreMineral',
              'prismDust',
            ]"
            :key="material"
            :value="material"
          >
            {{ material }}
          </option>
        </select></label>
        <small
          v-if="machine.heat"
        >Heat {{ Math.floor(machine.heat) }}% ·
          {{ machine.coolingSeconds ? 'Coolant active' : 'Passive cooling' }}</small>
        <div
          class="readings"
        >
          <small>{{ roomName(machine.roomId) }}</small><span>{{
            machine.installed ? (machine.enabled ? 'Online' : 'Off') : 'Building'
          }}</span>
        </div>
        <label
          class="condition"
        >Condition
          <meter
            :value="machine.health"
            min="0"
            max="1"
          />{{ Math.floor(machine.health * 100) }}%</label>
        <div
          v-if="
            machine.id.startsWith('machine:') &&
              !machine.mount &&
              !machine.kind.endsWith('Bot') &&
              !machine.kind.endsWith('Drone')
          "
          class="actions"
        >
          <select
            v-model="selectedRoom"
            aria-label="Move machine to room"
          >
            <option
              v-for="room in rooms"
              :key="room.id"
              :value="room.id"
            >
              {{ roomName(room.id) }}
            </option>
          </select>
          <button
            type="button"
            title="1 Service kit · physical relocation"
            @click="
              action(() =>
                session.relocateIndustryMachine(machine!.id, selectedRoom, machine!.orientation),
              )
            "
          >
            Move
          </button>
          <button
            type="button"
            title="1 Service kit · physical rotation"
            @click="
              action(() =>
                session.relocateIndustryMachine(
                  machine!.id,
                  machine!.roomId,
                  ((machine!.orientation + 90) % 360) as 0 | 90 | 180 | 270,
                ),
              )
            "
          >
            Rotate 90°
          </button>
        </div>
        <WorkFocusSelect
          v-if="selectedUtility"
          :focus="selectedUtility.focus"
          @change="action(() => session.industryRobots.setWorkFocus(selectedUtility!.id, $event))"
        />
        <button
          v-if="machine.kind.endsWith('Bot') || machine.kind.endsWith('Drone')"
          type="button"
          title="1 Service kit · replaces the previous calibration"
          @click="action(() => session.calibrateIndustryRobot(machine!.id))"
        >
          Calibrate · {{ ((machine.calibration ?? 0) * 100).toFixed(1) }}% economy
        </button>
        <button
          v-if="['Ship Scanner', 'Survey Radar', 'Deep Radar'].includes(machine.kind)"
          type="button"
          :disabled="!session.systems.orbitTarget"
          @click="action(() => session.surveyIndustryLayers())"
        >
          Survey orbital layers
        </button>
        <div
          v-if="automaticRecipes.length"
          class="auto-production"
        >
          <label><PixelIcon
            name="tasks"
          />Auto<select
            :value="automaticRecipeId"
            aria-label="Automatic product"
            @change="changeAutomatic"
          >
            <option
              value=""
            >Off</option>
            <option
              value="available"
            >Available</option>
            <option
              v-for="entry in automaticRecipes"
              :key="entry.id"
              :value="entry.id"
            >
              {{ entry.label }}
            </option>
          </select></label>
          <StockTarget
            v-if="machine.autoRecipeId"
            :target="machine.autoStockTarget ?? null"
            @change="action(() => session.setIndustryStockTarget(machine!.id, $event))"
          />
          <small>{{ session.industry.automaticStatus(machine.id) }} · no Work slot</small>
        </div>
        <div
          class="actions"
        >
          <button
            type="button"
            :disabled="!machine.installed"
            @click="action(() => session.industry.toggle(machine!.id))"
          >
            <PixelIcon
              name="power"
            />{{ machine.enabled ? 'Off' : 'On' }}
          </button>
          <button
            v-if="machine.health < 1"
            type="button"
            title="1 Service kit"
            @click="action(() => session.repairIndustryMachine(machine!.id))"
          >
            <PixelIcon
              name="build"
            />Repair
          </button>
          <button
            v-if="
              machine.mount &&
                machine.level < 5 &&
                extractionFamilies.some(([name]) => name === machine?.kind)
            "
            type="button"
            title="1 Frame + 1 Circuit + 1 Service kit"
            @click="action(() => session.refitIndustryMount(machine!.id))"
          >
            <PixelIcon
              name="build"
            />Refit L{{ machine.level + 1 }}
          </button>
          <UpgradePreview
            v-if="
              machine.mount &&
                machine.level < 5 &&
                extractionFamilies.some(([name]) => name === machine?.kind)
            "
            :effects="refitEffects"
          />
          <div
            v-for="upgrade in upgrades"
            :key="upgrade.id"
            class="upgrade-option"
          >
            <UpgradePreview
              :effects="upgrade.effects"
            />
            <ResourceCost
              :cost="upgrade.cost"
            />
            <small>{{
              session.starterDeck ? 'Applies instantly' : upgrade.time + ' s work'
            }}</small>
            <small
              v-if="upgrade.requirement"
            >{{ upgrade.requirement }}</small>
            <button
              type="button"
              :disabled="!!upgrade.requirement || (!session.starterDeck && !session.canOrder)"
              @click="order(upgrade.id, machine.id)"
            >
              {{ upgrade.name }}
            </button>
          </div>
        </div>
        <div
          v-if="drones.some((unit) => unit.id === machine?.id)"
          class="drone-controls"
        >
          <label>Mission target<select
            v-model="droneTarget"
            aria-label="Drone target"
          >
            <option
              value=""
            >Choose target</option>
            <option
              v-for="target in warpTargets"
              :key="target.id"
              :value="target.id"
            >
              {{ target.name }}
            </option>
          </select></label>
          <small
            v-for="unit in drones.filter((entry) => entry.id === machine?.id)"
            :key="unit.id"
          >{{ unit.phase }} · {{ Math.floor(unit.charge / 36) }}% ·
            {{ unit.slot ?? 'Docked' }}</small>
          <div
            class="actions"
          >
            <button
              type="button"
              :disabled="!droneTarget"
              @click="action(() => session.industryDrones.request(machine!.id, droneTarget))"
            >
              Launch
            </button><button
              type="button"
              @click="action(() => session.industryDrones.recall(machine!.id))"
            >
              Recall
            </button><button
              type="button"
              :disabled="!droneTarget"
              @click="action(() => session.industryDrones.setAutomatic(machine!.id, droneTarget))"
            >
              Auto target
            </button><button
              type="button"
              @click="action(() => session.industryDrones.setAutomatic(machine!.id, '*'))"
            >
              Auto next
            </button><button
              type="button"
              @click="action(() => session.industryDrones.setAutomatic(machine!.id, null))"
            >
              Auto off
            </button>
          </div>
        </div>
        <button
          v-if="
            [
              'Sofa',
              'Dining Table',
              'Shower',
              'Telescope',
              'Recovery Bed',
              'Toy Shelf',
              'Family Picture',
              'Growing Bed',
              'Coffee Maker',
              'Wall Screen',
              'Bunk',
            ].includes(machine.kind)
          "
          type="button"
          @click="action(() => session.director.enqueue(machine!.id))"
        >
          {{ machine.kind === 'Growing Bed' ? 'Harvest' : 'Visit' }}
        </button>
        <label
          v-if="machine.kind === 'Fluid Tank'"
        >Tank<select
          :value="machine.fluid ?? ''"
          aria-label="Tank substance"
          @change="assignFluid(machine!.id, $event)"
        >
          <option
            value=""
          >Choose substance</option>
          <option
            v-for="fluid in fluids"
            :key="fluid"
            :value="fluid"
          >
            {{ materialNames[fluid] }}
          </option>
        </select></label>
        <div
          v-if="machine.kind === 'Fluid Tank'"
          class="readings"
        >
          <span>{{ session.industry.tanks.readout(machine.id).quantity }} /
            {{ session.industry.tanks.readout(machine.id).capacity }} units</span>
          <span>{{ session.industry.tanks.readout(machine.id).reserved }} reserved</span>
          <button
            type="button"
            :disabled="!machine.fluid || session.industry.tanks.unallocated(machine.fluid) <= 0"
            @click="action(() => session.industry.loadTank(machine!.id))"
          >
            Load stored fluid
          </button>
        </div>
        <label
          v-if="fluidMachines.includes(machine.kind)"
        >Inlet / outlet<select
          aria-label="Connect tank"
          @change="connectTank(machine!.id, $event)"
        >
          <option
            value=""
          >Connect tank…</option>
          <template
            v-for="tank in model.machines"
            :key="tank.id"
          ><option
            v-if="tank.kind === 'Fluid Tank' && tank.fluid"
            :value="tank.id"
          >
            {{ materialNames[tank.fluid] }} {{ unitName(tank.id) }}
          </option></template>
        </select></label>
        <div
          v-if="machine.links.length && machine.kind !== 'Pipe'"
          class="actions"
        >
          <button
            v-for="link in machine.links"
            :key="link"
            type="button"
            @click="action(() => session.industry.disconnect(machine!.id, link))"
          >
            Disconnect {{ unitName(link) }}
          </button>
        </div>
        <small
          v-if="machine.quality !== undefined"
        >Build quality {{ Math.round(machine.quality * 100) }}%</small>
        <small
          v-if="machine.exteriorOrderId"
        >Awaiting exterior assembly / service · reachable Airlock required</small>
        <label
          v-if="['Battery Bank', 'Warp Drive', 'Drive Reactor'].includes(machine.kind)"
          class="condition"
        ><PixelIcon
          name="power"
        /><meter
          :value="machine.charge"
          :max="machine.kind === 'Warp Drive' ? 7200 : 3600 * machine.level"
        />{{ Math.floor(machine.charge) }} J</label>
        <template
          v-if="machine.kind === 'Warp Drive'"
        >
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
          </select><button
            class="primary-action"
            type="button"
            @click="action(() => session.requestWarp(warpTarget))"
          >
            <PixelIcon
              name="helm"
            />Jump · 2 Coolant
          </button>
        </template>
        <small
          v-if="machine.fuelSeconds"
        >{{ Math.ceil(machine.fuelSeconds) }} s fuel</small>
      </article>
    </div>
    <div
      v-else-if="tab === 'research'"
      class="console-layout"
    >
      <div
        class="thumbnail-grid research-grid"
        role="group"
        aria-label="Technology catalogue"
      >
        <button
          v-for="entry in research"
          :key="entry.id"
          type="button"
          class="thumbnail"
          :aria-label="'Inspect ' + entry.name"
          :aria-pressed="tech?.id === entry.id"
          :class="{
            learned: model.technologies.includes(entry.id),
            locked: !!entry.requirement && !model.technologies.includes(entry.id),
          }"
          @click="selectTech(entry.id)"
        >
          <IndustryArt
            :kind="entry.unlocks[0] ?? 'Research Lab'"
          /><span>{{ entry.name }}</span><small>{{ entry.id }}<span
            v-if="model.technologies.includes(entry.id)"
          > ✓</span></small>
        </button>
      </div>
      <article
        v-if="tech"
        ref="techCard"
        class="console-detail"
        aria-label="Selected technology"
      >
        <header>
          <strong>{{ tech.name }}</strong><small>{{ tech.id }}</small>
        </header>
        <div
          class="machine-stage"
        >
          <IndustryArt
            kind="Research Lab"
          /><span
            class="flow-arrow"
          >›</span><IndustryArt
            :kind="tech.unlocks[0] ?? 'Research Lab'"
          />
        </div>
        <div
          class="readings"
        >
          <span><PixelIcon
            name="tasks"
          />{{ Math.max(1, tech.seconds) }} s</span><span>Research Lab</span>
        </div>
        <ResourceCost
          :cost="tech.cost"
        />
        <small
          v-if="tech.unlocks.length"
          class="unlocks"
        >Unlocks {{ tech.unlocks.join(' · ') }}</small>
        <ul
          v-if="selectedTechBenefits.length"
          class="research-benefits"
          aria-label="Technology benefits"
        >
          <li
            v-for="benefit in selectedTechBenefits"
            :key="benefit.name"
          >
            <strong>{{ benefit.name }}</strong><small>{{ benefit.use }}</small>
          </li>
        </ul>
        <small>Discovery: {{ tech.trigger }}</small>
        <ul
          v-if="techPrerequisites.length"
          class="research-benefits"
          aria-label="Required technologies"
        >
          <li
            v-for="entry in techPrerequisites"
            :key="entry.id"
          >
            {{ entry.name }} · {{ entry.learned ? 'Researched' : 'Required' }}
          </li>
        </ul>
        <small
          class="requirement"
        >{{ tech.requirement ?? 'Ready for research' }}</small>
        <button
          class="primary-action"
          type="button"
          :aria-label="'Research ' + tech.name"
          :disabled="!!tech.requirement || !session.canOrder"
          @click="order(tech.id, '')"
        >
          <PixelIcon
            name="radar"
          />Research
        </button>
      </article>
    </div>
    <div
      v-else-if="tab === 'finds'"
      class="console-layout"
    >
      <div
        class="thumbnail-grid"
        aria-label="Recovered finds"
      >
        <button
          v-for="entry in finds"
          :key="entry.id"
          type="button"
          class="thumbnail"
          :aria-label="'Inspect ' + entry.name + ' ' + entry.id"
          :aria-pressed="find?.id === entry.id"
          @click="selectedFind = entry.id"
        >
          <IndustryArt
            :kind="entry.kind"
            :identity="entry.definitionId"
          /><span>{{ entry.name }}</span><small>{{ entry.rarity }} · L{{ entry.level }}</small>
        </button>
        <div
          v-if="!finds.length"
          class="empty"
        >
          <IndustryArt
            kind="relic"
          /><strong>Uncharted stories</strong><small>Recover equipment and relics from wrecks.</small>
        </div>
      </div>
      <article
        v-if="find"
        class="console-detail"
        aria-label="Selected find"
      >
        <header>
          <strong>{{ find.name }}</strong><small>{{ find.rarity }}</small>
        </header>
        <div
          class="machine-stage"
        >
          <IndustryArt
            :kind="find.kind"
            :identity="find.definitionId"
          />
        </div>
        <div
          class="readings"
        >
          <span>{{ find.age }} years</span><span>L{{ find.level }} · {{ find.location }}</span>
        </div>
        <small>{{ find.origin }}</small><small>{{ find.history }}</small>
        <UpgradePreview
          :effects="findEffects"
        />
        <button
          v-if="!find.analyzed"
          type="button"
          title="Research Lab · 1 Circuit · 30 seconds"
          @click="action(() => session.industry.analyzeFind(find!.id))"
        >
          Analyze original
        </button>
        <small
          v-if="find.analyzed"
        >Archive linked · {{ session.industry.relatedFinds(find.id).length }} related
          originals</small>
        <small
          v-if="session.industry.researchQuestions(find.id).length"
        >Research leads: {{ session.industry.researchQuestions(find.id).join(' · ') }}</small>
        <small>Quality {{ Math.round(find.quality * 100) }}% · efficiency ×{{
          find.traits.efficiency.toFixed(2)
        }}
          · demand ×{{ find.drawback.toFixed(2) }}</small>
        <button
          v-if="findNeedsRestoration"
          class="primary-action"
          type="button"
          :title="
            find.kind === 'robot'
              ? 'Robot Bay · 1 Robot Parts + 1 Service kit + 1 Circuit'
              : '1 Service kit + 1 Circuit'
          "
          @click="action(() => session.restoreIndustryFind(find!.id))"
        >
          <PixelIcon
            name="build"
          />{{ find.kind === 'robot' ? 'Commission' : 'Restore' }}
        </button>
        <template
          v-else
        >
          <div
            class="actions"
          >
            <button
              type="button"
              @click="action(() => session.industry.moveFind(find!.id, 'equipped'))"
            >
              Equip
            </button><button
              type="button"
              :disabled="commissionedRobot"
              @click="action(() => session.industry.moveFind(find!.id, 'museum'))"
            >
              Display
            </button><button
              type="button"
              :disabled="commissionedRobot"
              @click="action(() => session.industry.moveFind(find!.id, 'storage'))"
            >
              Store
            </button><button
              type="button"
              :disabled="find.level >= 5"
              title="1 Frame + 1 Circuit"
              @click="action(() => session.upgradeIndustryFind(find!.id))"
            >
              Refit
            </button>
          </div>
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
                v-for="original in finds"
                :key="original.id"
                :value="original.id"
              >
                {{ original.name }}
              </option>
            </select>
            <div
              class="actions"
            >
              <button
                type="button"
                @click="action(() => session.industry.bindEcho(echoSource, find!.id))"
              >
                Bind echo
              </button><button
                v-if="find.echoSourceId"
                type="button"
                @click="action(() => session.industry.unbindEcho(find!.id))"
              >
                Return effect
              </button>
            </div>
          </template>
        </template>
      </article>
    </div>
    <InventoryGrid
      v-else
      :ore="stock.ironOre"
      :bars="stock.ironBar"
      :stock="stock"
    />
  </section>
</template>

<style scoped>
.research-benefits {
  display: grid;
  gap: 5px;
  padding: 0;
  list-style: none;
  margin: 5px 0;
}
.research-benefits li {
  display: grid;
  gap: 2px;
  padding: 5px;
  border-left: 2px solid #729a82;
}

.machine-stage.furnace-working {
  background: radial-gradient(ellipse at center, #d66a2770, transparent 72%);
}
.upgrade-option {
  display: grid;
  gap: 5px;
  width: 100%;
  padding: 6px;
  border: 1px solid #37535c;
}
.machine-stage.furnace-working :deep(svg),
.machine-stage.furnace-working :deep(img) {
  filter: brightness(1.2) drop-shadow(0 0 7px #f8a345);
}
.industry-panel {
  width: min(100%, 960px);
  margin-inline: auto;
  min-width: 0;
  padding: 6px;
  color: #edd5ad;
  background: #11151bf5;
  border: 1px solid #765c43;
  box-shadow: inset 0 0 0 2px #20222b;
  font-size: 11px;
}
.console-tabs,
.category-tabs,
.actions,
.readings,
.console-detail header,
.catalogue-tools {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}
.console-tabs {
  padding-bottom: 6px;
  border-bottom: 1px solid #4e4136;
  margin-bottom: 6px;
}
button,
select,
input {
  width: auto;
  min-width: 0;
  min-height: 30px;
  padding: 4px 7px;
  color: #ead3ac;
  background: #25232a;
  border: 1px solid #65503e;
  font: inherit;
}
button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  cursor: pointer;
}
button:hover,
button[aria-pressed='true'] {
  border-color: #d1a56e;
  background: #46342b;
  color: #ffe0a3;
}
button:focus-visible,
input:focus-visible,
select:focus-visible {
  outline: 2px solid #93c1b3;
  outline-offset: 1px;
}
button:disabled {
  opacity: 0.45;
  cursor: default;
}
button :deep(svg),
.readings :deep(svg),
.condition :deep(svg),
.fleet-count :deep(svg) {
  width: 14px;
  height: 14px;
}
.console-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 290px;
  gap: 8px;
  height: 300px;
  min-width: 0;
}
.catalogue {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  min-height: 0;
  gap: 5px;
}
.catalogue-tools {
  gap: 4px;
}
.catalogue-tools input {
  width: 130px;
  flex: 1;
}
.category-tabs button {
  min-height: 26px;
  text-transform: capitalize;
  padding: 3px 5px;
}
.thumbnail-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(94px, 1fr));
  gap: 4px;
  overflow-y: auto;
  align-content: start;
  padding: 2px 4px 2px 2px;
  min-width: 0;
}
.thumbnail {
  position: relative;
  flex-direction: column;
  min-height: 104px;
  padding: 5px 3px;
  gap: 3px;
  border-color: #46403a;
  background: radial-gradient(ellipse at 50% 38%, #293237 0, #191d24 65%);
  text-align: center;
}
.thumbnail :deep(.industry-art) {
  width: 54px;
  height: 54px;
}
.thumbnail > span:not(.industry-art) {
  max-width: 100%;
  line-height: 1.2;
}
.thumbnail small {
  font-size: 9px;
  color: #b2a18a;
}
.thumbnail.locked :deep(.industry-art) {
  opacity: 0.48;
  filter: saturate(0.5);
}
.thumbnail.damaged {
  border-color: #bd7756;
}
.thumbnail.learned {
  border-color: #648e7d;
}
.thumbnail i {
  display: inline-block;
  width: 5px;
  height: 5px;
  margin-right: 4px;
  background: #9cccaa;
  box-shadow: 0 0 4px #9cccaa88;
}
.thumbnail i.off {
  background: #7c7166;
  box-shadow: none;
}
.console-detail {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 7px;
  min-width: 0;
  overflow: auto;
  padding: 8px;
  border: 1px solid #62513f;
  background: #1a1b23;
  box-shadow: inset 0 0 0 2px #22252b;
}
.console-detail header {
  justify-content: space-between;
  color: #ffe1ad;
}
.console-detail header small {
  color: #ad9980;
}
.machine-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 92px;
  flex-shrink: 0;
  gap: 12px;
  border-block: 1px solid #3c3a37;
  background: radial-gradient(ellipse at center, #33423f77, #10151b 72%);
}
.machine-stage :deep(.industry-art) {
  width: 76px;
  height: 76px;
}
.machine-stage.dimmed :deep(.industry-art) {
  opacity: 0.4;
}
.flow-arrow {
  color: #bfab7b;
  font-size: 26px;
}
.readings {
  justify-content: space-between;
  color: #c2b397;
  font-size: 10px;
}
.readings span,
.fleet-count {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.fleet-count {
  margin-inline-start: auto;
  color: #9dbcac;
}
.console-detail :deep(.resource-cost) {
  align-self: flex-start;
  flex-wrap: wrap;
  justify-content: flex-start;
  max-width: 100%;
  min-height: 25px;
  border-color: #595346;
  background: #16201f;
}
.console-detail :deep(.resource-cost b) {
  font-size: 12px;
}
.console-detail label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 10px;
}
.console-detail label select {
  flex: 1;
  width: 0;
}
.console-detail small {
  color: #b8a88f;
  font-size: 10px;
  line-height: 1.4;
}
.console-detail .requirement {
  color: #c9ac7b;
}
.primary-action {
  align-self: flex-start;
  min-width: 96px;
  border-color: #a37d51;
  background: #4a3627;
  box-shadow: inset 0 1px #9d784b66;
  margin-top: auto;
}
.actions button {
  padding: 3px 6px;
  min-height: 28px;
}
.condition meter {
  width: 80px;
  height: 8px;
  flex: 1;
  accent-color: #94b5a1;
}
.empty {
  display: flex;
  grid-column: 1 / -1;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 35px 15px;
  color: #b5a083;
}
.notice {
  margin: 4px 0;
  color: #e2b77f;
}
.industry-panel > :deep(.inventory) {
  max-height: 300px;
  overflow: auto;
}
@media (max-width: 700px) {
  .industry-panel {
    padding: 4px;
  }
  .console-tabs {
    gap: 3px;
  }
  .console-tabs button {
    padding: 4px;
    min-height: 32px;
  }
  .console-tabs :deep(svg) {
    display: none;
  }
  .console-layout {
    grid-template-columns: minmax(0, 1fr) 220px;
    height: 280px;
    gap: 4px;
  }
  .thumbnail-grid {
    grid-template-columns: repeat(auto-fill, minmax(74px, 1fr));
  }
  .thumbnail {
    min-height: 90px;
    font-size: 10px;
  }
  .thumbnail :deep(.industry-art) {
    width: 44px;
    height: 44px;
  }
  .console-detail {
    padding: 6px;
    gap: 5px;
  }
  .machine-stage {
    min-height: 68px;
  }
  .machine-stage :deep(.industry-art) {
    width: 58px;
    height: 58px;
  }
  .fleet-count {
    display: none;
  }
}
@media (max-width: 430px) {
  .console-layout {
    grid-template-columns: minmax(0, 1fr) 190px;
  }
  .category-tabs {
    gap: 2px;
  }
  .category-tabs button {
    font-size: 9px;
    padding: 2px;
  }
  .thumbnail-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .readings {
    gap: 2px;
  }
}
.research-console .console-layout {
  grid-template-columns: minmax(0, 1fr);
  height: auto;
  gap: 8px;
}
.research-console .console-detail {
  order: -1;
  overflow: visible;
}
.research-console .machine-stage,
.research-console .thumbnail :deep(.industry-art) {
  display: none;
}
.research-console .research-grid {
  grid-template-columns: repeat(auto-fit, minmax(min(180px, 100%), 1fr));
  overflow: visible;
}
.research-console .thumbnail {
  flex-direction: row;
  justify-content: space-between;
  min-height: 44px;
  padding: 8px;
  font-size: 12px;
  text-align: left;
}
.research-console .primary-action {
  min-height: 44px;
  width: 100%;
  margin-top: 2px;
}
.research-console .unlocks {
  order: 1;
}
</style>
