<script setup lang="ts">
defineProps<{
  label: string;
  value: number;
  maximum: number;
  description: string;
}>();
</script>

<template>
  <div
    class="gauge"
  >
    <div
      class="label"
    >
      <small>{{ label }}</small>
      <strong>{{ description }}</strong>
    </div>
    <progress
      :value="value"
      :max="maximum"
      :aria-label="label"
    />
  </div>
</template>

<style scoped>
.gauge {
  display: grid;
  gap: 4px;
  min-width: 0;
}
.label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
small {
  color: #bbab99;
}
progress {
  width: 100%;
  height: 8px;
  appearance: none;
  color: #83bea9;
  background: #333b3f;
  mask-image: repeating-linear-gradient(90deg, #000 0 7px, transparent 7px 9px);
}
progress::-webkit-progress-bar {
  background: #333b3f;
}
progress::-webkit-progress-value {
  background: linear-gradient(#a7d5bc 1px, #71ac9c 1px);
}
progress::-moz-progress-bar {
  background: linear-gradient(#a7d5bc 1px, #71ac9c 1px);
}
</style>
