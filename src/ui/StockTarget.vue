<script setup lang="ts">
import {
  useTemplateRef,
} from 'vue';

defineProps<{ target: number | null }>();
const emit = defineEmits<{ change: [value: number | null] }>();

const stockInput = useTemplateRef('stockInput');

function update(): void {
  const input = stockInput.value;
  if (!input || !input.validity.valid) return;
  emit('change', input.value === '' ? null : Number(input.value));
}
</script>

<template>
  <label
    class="stock-target"
  >
    Maintain cargo stock per solid product
    <input
      ref="stockInput"
      type="number"
      min="1"
      max="100000"
      step="1"
      :value="target ?? ''"
      placeholder="Unlimited"
      aria-label="Automatic stock target"
      @change="update"
    >
  </label>
</template>

<style scoped>
.stock-target {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
input {
  background: #18282d;
  color: #dce6d8;
  border: 1px solid #52665d;
  width: 105px;
  min-height: 44px;
  padding: 5px;
}
</style>
