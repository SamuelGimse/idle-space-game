<script setup lang="ts">
import type {
  UpgradeEffect,
} from '../content/upgradeBenefits.ts';
import type {
  MaterialCost,
} from '../sim/materialCost.ts';
import type {
  UpgradeKind,
} from '../sim/session.ts';
import {
  default as EquipmentLevel,
} from './EquipmentLevel.vue';
import {
  default as PixelIcon,
} from './PixelIcon.vue';
import {
  default as ResourceCost,
} from './ResourceCost.vue';
import {
  default as UpgradePreview,
} from './UpgradePreview.vue';

type Equipment = Exclude<UpgradeKind, 'basicFuel'>;
const systems = {
  computer: { name: 'Work PC', icon: 'tasks' },
  radar: { name: 'Radar', icon: 'radar' },
  smelter: { name: 'Smelter', icon: 'furnace' },
  greenhouse: { name: 'Greenhouse', icon: 'lamp' },
  workshop: { name: 'Workshop', icon: 'build' },
  probe: { name: 'Mining probe', icon: 'route' },
  cannon: { name: 'Cannons', icon: 'cannon' },
  collector: { name: 'Magnetic collector', icon: 'cargo' },
  processor: { name: 'Pip processor', icon: 'robot' },
  builderTool: { name: 'Pip builder tool', icon: 'robot' },
  electricDrive: { name: 'Auxiliary drive', icon: 'power' },
  boostDrive: { name: 'Drive boost', icon: 'helm' },
  driveTank: { name: 'Drive tank', icon: 'cargo' },
  drivePipe: { name: 'Fuel pipe', icon: 'route' },
} as const satisfies Record<
  Equipment,
  { name: string; icon: InstanceType<typeof PixelIcon>['$props']['name'] }
>;

defineProps<{
  entries: readonly {
    id: Equipment;
    level: number;
    maximum: number;
    cost: MaterialCost | null;
    canOpen: boolean;
    effects: readonly UpgradeEffect[];
  }[];
}>();
const emit = defineEmits<{ open: [id: Equipment] }>();
</script>

<template>
  <section
    class="equipment-overview"
    aria-label="Equipment levels"
  >
    <button
      v-for="entry in entries"
      :key="entry.id"
      type="button"
      class="equipment-card"
      :disabled="!entry.canOpen"
      :aria-label="'Open ' + systems[entry.id].name"
      :title="`${systems[entry.id].name} · Level ${entry.level}/${entry.maximum}`"
      @click="emit('open', entry.id)"
    >
      <strong><PixelIcon
        :name="systems[entry.id].icon"
      />{{ systems[entry.id].name }}</strong>
      <EquipmentLevel
        :level="entry.level"
        :maximum="entry.maximum"
      />
      <ResourceCost
        v-if="entry.cost"
        :cost="entry.cost"
      />
      <UpgradePreview
        :effects="entry.effects"
      />
    </button>
  </section>
</template>

<style scoped>
.equipment-overview {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(143px, 100%), 1fr));
  gap: 4px;
}
.equipment-card {
  display: grid;
  justify-items: start;
  align-content: start;
  gap: 4px;
  height: auto;
  padding: 5px;
  border: 1px solid #426e76;
  background: #193038;
  color: #dffcfa;
  text-align: start;
}
.equipment-card strong {
  display: flex;
  align-items: center;
  gap: 4px;
}
.equipment-card:hover:not(:disabled) {
  border-color: #a7d4ca;
  background: #25444b;
}
.equipment-card:disabled {
  border-color: #46545a;
  background: #181f26;
  color: #b7bbc0;
}
</style>
