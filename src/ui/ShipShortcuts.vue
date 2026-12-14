<script setup lang="ts">
import {
  default as PixelIcon,
} from './PixelIcon.vue';

defineProps<{ workspace: string; panel: string }>();
const emit = defineEmits<{ navigate: [destination: string] }>();
const shortcuts = [
  { id: 'computer', label: 'Work PC', text: 'Work', icon: 'tasks' },
  { id: 'build', label: 'Construction PC', text: 'Build', icon: 'build' },
  { id: 'robot', label: 'Pip', text: 'Pip', icon: 'robot' },
  { id: 'inventory', label: 'Inventory', text: 'Cargo', icon: 'cargo' },
  { id: 'flight', label: 'Navigation', text: 'Flight', icon: 'helm' },
  { id: 'radar', label: 'Radar', text: 'Radar', icon: 'radar' },
  { id: 'settings', label: 'Settings', text: 'Settings', icon: 'settings' },
  { id: 'hide', label: 'Hide controls', text: 'Hide', icon: 'eye' },
] as const;
</script>

<template>
  <nav
    class="panel ship-toolbar"
    aria-label="Ship controls"
  >
    <button
      v-for="item in shortcuts"
      :key="item.id"
      type="button"
      :aria-label="item.label"
      :aria-pressed="item.id === 'radar' ? panel === 'radar' : workspace === item.id"
      @click="emit('navigate', item.id)"
    >
      <PixelIcon
        :name="item.icon"
      /><span>{{ item.text }}</span>
    </button>
  </nav>
</template>

<style scoped>
nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}
button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  color: #ffe3ba;
  background: #242129;
  border: 1px solid #62544b;
  min-height: 42px;
  padding: 5px 10px;
  font-size: 14px;
}
button:hover,
button[aria-pressed='true'] {
  color: #dcffe9;
  background: #243b39;
  border-color: #81bca7;
}
</style>
