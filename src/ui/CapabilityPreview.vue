<script setup lang="ts">
import {
  ref,
} from 'vue';

import type {
  Capability,
} from '../content/buildBenefits.ts';
import {
  default as IndustryArt,
} from './IndustryArt.vue';

defineProps<{ capability: Capability; compact?: boolean }>();
const expanded = ref(false);
function toggle(event: Event): void {
  expanded.value = Boolean((event.currentTarget as { readonly open?: boolean } | null)?.open);
}
</script>

<template>
  <div
    class="capability-preview"
  >
    <small>{{ capability.summary }}</small>
    <component
      :is="compact ? 'details' : 'div'"
      v-if="capability.machines.length || capability.products.length"
      @toggle="toggle"
    >
      <summary
        v-if="compact"
      >
        {{ capability.machines.length ? 'Equipment & products' : 'Recipes & uses' }}
      </summary>
      <template
        v-if="!compact || expanded"
      >
        <div
          v-if="capability.machines.length"
          class="chips"
          aria-label="Supported equipment"
        >
          <span
            v-for="name in capability.machines"
            :key="name"
          >
            <IndustryArt
              :kind="name"
            />{{ name }}
          </span>
        </div>
        <div
          v-if="capability.products.length"
          class="chips"
          aria-label="Possible products"
        >
          <span
            v-for="product in capability.products"
            :key="product.name + product.requirement"
          >
            <IndustryArt
              :kind="product.name"
            />
            <span>{{ product.name
            }}<small
              v-if="product.requirement"
            >{{ product.requirement }}</small></span>
          </span>
        </div>
        <small
          v-if="capability.products.some((product) => product.requirement)"
        >Recipes require their listed research.</small>
      </template>
    </component>
  </div>
</template>

<style scoped>
.capability-preview {
  display: grid;
  gap: 5px;
  width: 100%;
  text-align: start;
}
small,
summary {
  font-size: 11px;
  color: #b9cbd0;
}
summary {
  cursor: pointer;
  padding-block: 4px;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-block: 4px;
}
.chips > span {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 3px;
  border: 1px solid #37535c;
  background: #15282e;
  font-size: 11px;
}
.chips small {
  display: block;
  font-size: 9px;
  color: #ccad7b;
}
.chips :deep(.industry-art) {
  width: 26px;
  height: 26px;
  flex-shrink: 0;
}
</style>
