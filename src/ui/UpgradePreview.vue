<script setup lang="ts">
import type {
  UpgradeEffect,
} from '../content/upgradeBenefits.ts';

defineProps<{ effects: readonly UpgradeEffect[] }>();
</script>

<template>
  <dl
    v-if="effects.length"
    class="upgrade-preview"
    aria-label="Upgrade benefits"
  >
    <div
      v-for="effect in effects"
      :key="effect.label + effect.after"
    >
      <dt>{{ effect.label }}</dt>
      <dd>
        <span
          v-if="effect.before"
          class="before"
        >{{ effect.before }}</span>
        <span
          v-if="effect.before"
          aria-hidden="true"
        >
          →
        </span>
        <strong>{{ effect.after }}</strong>
      </dd>
    </div>
  </dl>
</template>

<style scoped>
.upgrade-preview {
  display: grid;
  gap: 3px;
  margin: 3px 0;
  font-size: 11px;
  width: 100%;
}
.upgrade-preview div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
dt {
  color: #bbc8cc;
}
dd {
  margin: 0;
  color: #93dcc7;
  font-variant-numeric: tabular-nums;
}
.before {
  color: #b8b2a9;
}
strong {
  font-weight: 600;
}
</style>
