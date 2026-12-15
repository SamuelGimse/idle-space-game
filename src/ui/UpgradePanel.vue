<script setup lang="ts">
import {
  computed,
  ref,
} from 'vue';

import type {
  CrewSession,
} from '../sim/session.ts';
import {
  buyUpgrade,
  readUpgradeCatalog,
  type UpgradeEntry,
  type UpgradeGroup,
} from '../sim/upgradeCatalog.ts';
import {
  default as ResourceAction,
} from './ResourceAction.vue';
import {
  default as UpgradePreview,
} from './UpgradePreview.vue';

const props = defineProps<{ session: CrewSession; revision: number }>();
const changed = ref(0);
const notice = ref('');
const groups = computed(() => {
  void props.revision;
  void changed.value;
  const entries = readUpgradeCatalog(props.session);
  return (['Machines', 'Robots', 'Ship', 'Equipment'] as const satisfies readonly UpgradeGroup[])
    .map((name) => ({ name, entries: entries.filter((entry) => entry.group === name) }))
    .filter((group) => group.entries.length);
});
function upgrade(entry: UpgradeEntry): void {
  notice.value = buyUpgrade(props.session, entry.action)
    ? entry.name + ' upgraded'
    : 'Upgrade unavailable. Check materials and requirements.';
  changed.value++;
}
</script>

<template>
  <section
    class="upgrade-hub"
    aria-label="All upgrades"
  >
    <p>Upgrades apply instantly.</p>
    <p
      v-if="notice"
      class="upgrade-status"
      role="status"
    >
      {{ notice }}
    </p>
    <section
      v-for="group in groups"
      :key="group.name"
      :aria-label="group.name + ' upgrades'"
    >
      <h3>{{ group.name }}</h3>
      <div
        class="upgrade-list"
      >
        <article
          v-for="entry in group.entries"
          :key="entry.id"
          :aria-label="entry.name"
          class="upgrade-item"
        >
          <header>
            <strong>{{ entry.name }}</strong>
            <span>L{{ entry.level }}/{{ entry.maximum }}</span>
          </header>
          <UpgradePreview
            :effects="entry.effects"
          />
          <ResourceAction
            :label="entry.maxed ? 'Maximum level' : 'Upgrade'"
            :accessible-label="entry.label + ' · ' + entry.name"
            :cost="entry.cost"
            :disabled="!entry.canBuy"
            @click="upgrade(entry)"
          />
          <small
            v-if="entry.requirement && !entry.maxed"
          >{{ entry.requirement }}</small>
        </article>
      </div>
    </section>
  </section>
</template>

<style scoped>
.upgrade-hub,
.upgrade-hub > section,
.upgrade-list {
  display: grid;
  gap: 8px;
  min-width: 0;
}
p,
h3 {
  margin: 0;
}
p,
small {
  color: #bac8c4;
  font-size: 12px;
}
h3 {
  font-size: 13px;
  color: #e9d7b9;
}
.upgrade-list {
  grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
}
.upgrade-item {
  display: grid;
  align-content: start;
  gap: 4px;
  min-width: 0;
  padding: 8px;
  border: 1px solid #3d5357;
  border-radius: 4px;
  background: #16252a;
}
header {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
}
header span {
  white-space: nowrap;
  color: #a5c9bd;
}
.upgrade-item :deep(.resource-action) {
  min-height: 44px;
  width: 100%;
  text-align: left;
}
</style>
