<script setup lang="ts">
import {
  isWorkFocus,
  type WorkFocus,
  workFocuses,
} from '../sim/workFocus.ts';

defineProps<{ focus: WorkFocus }>();
const emit = defineEmits<{ change: [focus: WorkFocus] }>();

function change(event: Event): void {
  if (event.target instanceof HTMLSelectElement && isWorkFocus(event.target.value))
    emit('change', event.target.value);
}
</script>

<template>
  <label
    class="work-focus"
  >Preferred production work
    <select
      :value="focus"
      aria-label="Preferred production work"
      @change="change"
    >
      <option
        v-for="choice in workFocuses"
        :key="choice"
        :value="choice"
      >
        {{ choice }}
      </option>
    </select>
    <small>Applies to jobs of equal priority.</small>
  </label>
</template>

<style scoped>
.work-focus {
  display: grid;
  gap: 5px;
  margin-block: 8px;
}
select {
  color: #dce6d8;
  background: #18282d;
  border: 1px solid #52665d;
  min-height: 44px;
  text-transform: capitalize;
}
</style>
