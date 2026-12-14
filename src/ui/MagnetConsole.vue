<script setup lang="ts">
import {
  collectorBenefits,
} from '../content/upgradeBenefits.ts';
import type {
  CrewSession,
} from '../sim/session.ts';
import {
  default as EquipmentLevel,
} from './EquipmentLevel.vue';
import {
  default as ResourceAction,
} from './ResourceAction.vue';
import {
  default as UpgradePreview,
} from './UpgradePreview.vue';

defineProps<{
  mining: NonNullable<CrewSession['miningReadout']>;
  canTransfer: boolean;
}>();
defineEmits<{
  transfer: [];
  upgrade: [];
  cancelUpgrade: [];
}>();
</script>

<template>
  <section
    class="magnet-console"
    aria-label="Magnet controls"
  >
    <EquipmentLevel
      :level="mining.collector.level"
      :maximum="mining.collectorMaxLevel"
    />
    <dl>
      <div>
        <dt>Range</dt>
        <dd>{{ mining.collector.range }} px</dd>
      </div>
      <div>
        <dt>Pull speed</dt>
        <dd>{{ mining.collector.speed }} px/s</dd>
      </div>
      <div>
        <dt>Transfer batch</dt>
        <dd>{{ mining.collector.unloadBatch }} / 2 s</dd>
      </div>
      <div>
        <dt>Power</dt>
        <dd>{{ mining.power.collector }} / {{ mining.collector.watts }} W</dd>
      </div>
      <div>
        <dt>Buffer</dt>
        <dd>{{ mining.buffered }}</dd>
      </div>
      <div>
        <dt>Status</dt>
        <dd>
          {{
            !mining.ready
              ? 'Restore Cargo Hold'
              : mining.collectorBlocked
                ? 'Cargo full'
                : mining.carrierLabel !== 'Waiting'
                  ? `${mining.carrierLabel} transferring`
                  : mining.collectorActive
                    ? 'Collecting'
                    : 'Standby'
          }}
        </dd>
      </div>
    </dl>
    <div
      class="actions"
    >
      <button
        type="button"
        :disabled="!canTransfer"
        @click="$emit('transfer')"
      >
        Transfer to storage
      </button>
      <ResourceAction
        v-if="mining.collectorNext && !mining.collectorUpgrade"
        label="Upgrade collector"
        :cost="mining.collectorCost"
        :disabled="!mining.canUpgradeCollector"
        @click="$emit('upgrade')"
      />
    </div>
    <UpgradePreview
      v-if="mining.collectorNext && !mining.collectorUpgrade"
      :effects="collectorBenefits(mining.collector, mining.collectorNext)"
    />
    <template
      v-if="mining.collectorUpgrade"
    >
      <small>Upgrade: {{ mining.collectorUpgrade.stage }} ·
        {{ Math.floor(mining.collectorUpgrade.progressSeconds) }} s worked</small>
      <button
        type="button"
        :disabled="mining.collectorUpgrade.stage !== 'reserved'"
        @click="$emit('cancelUpgrade')"
      >
        Cancel upgrade
      </button>
    </template>
  </section>
</template>

<style scoped>
.magnet-console {
  display: grid;
  gap: 0.75rem;
}
.actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
}
dl {
  display: grid;
  gap: 0.5rem;
  margin: 0;
}
dl > div {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.25rem 1rem;
}
dt,
small {
  color: #9fb7c8;
}
dd {
  margin: 0;
  color: #d7edf4;
}
button {
  min-height: 44px;
  padding: 0.6rem 0.75rem;
  border: 1px solid #487180;
  border-radius: 6px;
  background: #18313e;
  color: #e5f5f8;
  font: inherit;
  cursor: pointer;
}
button:disabled {
  opacity: 0.5;
  cursor: default;
}
button:focus-visible {
  outline: 2px solid #93d9ef;
  outline-offset: 2px;
}
@media (max-height: 520px) {
  .actions {
    grid-row: 1;
  }
}
</style>
