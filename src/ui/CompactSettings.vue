<script setup lang="ts">
defineProps<{
  saving: boolean;
  soundEnabled: boolean;
  reducedEffects: boolean;
  advancedLighting: boolean;
  workQueueHud: boolean;
}>();
const emit = defineEmits<{
  save: [];
  load: [];
  export: [];
  import: [];
  toggleSound: [];
  toggleEffects: [];
  toggleAdvancedLighting: [];
  toggleWorkQueueHud: [];
}>();
</script>

<template>
  <div
    class="settings"
  >
    <div
      class="choices"
    >
      <button
        type="button"
        :aria-pressed="soundEnabled"
        @click="emit('toggleSound')"
      >
        Sound: {{ soundEnabled ? 'On' : 'Off' }}
      </button>
      <button
        type="button"
        :aria-pressed="!reducedEffects"
        @click="emit('toggleEffects')"
      >
        Light effects: {{ reducedEffects ? 'Off' : 'On' }}
      </button>
    </div>
    <button
      type="button"
      :aria-pressed="workQueueHud"
      title="Top in portrait; side in landscape"
      @click="emit('toggleWorkQueueHud')"
    >
      Work queue: {{ workQueueHud ? 'On' : 'Off' }}
    </button>
    <div
      class="choices"
    >
      <button
        type="button"
        @click="emit('export')"
      >
        Save file
      </button>
      <button
        type="button"
        @click="emit('import')"
      >
        Load file
      </button>
    </div>
    <details>
      <summary>Graphics</summary>
      <button
        type="button"
        :aria-pressed="advancedLighting"
        @click="emit('toggleAdvancedLighting')"
      >
        Advanced lighting: {{ advancedLighting ? 'On' : 'Off' }}
      </button>
    </details>
    <details>
      <summary>Local saves</summary>
      <div
        class="choices"
      >
        <button
          type="button"
          :disabled="saving"
          @click="emit('save')"
        >
          Save
        </button>
        <button
          type="button"
          :disabled="saving"
          @click="emit('load')"
        >
          Load
        </button>
      </div>
    </details>
  </div>
</template>

<style scoped>
.settings {
  display: grid;
  gap: 12px;
}
.choices {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
button {
  flex: 1 1 120px;
  min-height: 44px;
  padding: 8px 12px;
  color: #ffe3ba;
  background: #242129;
  border: 1px solid #62544b;
  font: inherit;
  cursor: pointer;
}
button:hover,
button:focus-visible {
  background: #243b39;
  border-color: #81bca7;
}
button[aria-pressed='true'] {
  border-color: #81bca7;
}
button:disabled {
  opacity: 0.45;
  cursor: default;
}
summary {
  display: list-item;
  min-height: 44px;
  align-content: center;
  color: #c5b69e;
  cursor: pointer;
}
</style>
