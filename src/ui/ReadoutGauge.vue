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
  accent-color: #c49b67;
}
</style>
