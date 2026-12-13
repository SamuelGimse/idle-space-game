<script setup lang="ts">
defineProps<{
  placementDescription: string;
  placementValid: boolean;
  placementCorridor: boolean;
}>();
const emit = defineEmits<{
  nudge: [dx: number, dy: number];
  rotate: [];
  mirror: [];
  lane: [];
  confirm: [];
  dismiss: [];
}>();
</script>

<template>
  <div
    class="placement"
  >
    <strong>Place blueprint</strong>
    <small>{{ placementDescription }}</small>
    <small
      v-if="placementCorridor"
    >Pick a hull connection or cycle through the positions with the arrows. Gold marks the
      entrance.</small>
    <small
      v-else
    >Click a grid position or use the arrows. Gold marks the hatch.</small>
    <div
      class="build-actions"
    >
      <button
        type="button"
        aria-label="Move blueprint left"
        @click="emit('nudge', -1, 0)"
      >
        ←
      </button>
      <button
        type="button"
        aria-label="Move blueprint up"
        @click="emit('nudge', 0, -1)"
      >
        ↑
      </button>
      <button
        type="button"
        aria-label="Move blueprint down"
        @click="emit('nudge', 0, 1)"
      >
        ↓
      </button>
      <button
        type="button"
        aria-label="Move blueprint right"
        @click="emit('nudge', 1, 0)"
      >
        →
      </button>
      <button
        type="button"
        @click="emit('rotate')"
      >
        Rotate 90°
      </button>
      <button
        type="button"
        @click="emit('mirror')"
      >
        Mirror
      </button>
      <button
        v-if="placementCorridor"
        type="button"
        @click="emit('lane')"
      >
        Swap lane
      </button>
      <button
        type="button"
        :disabled="!placementValid"
        @click="emit('confirm')"
      >
        Confirm blueprint
      </button>
      <button
        type="button"
        @click="emit('dismiss')"
      >
        Cancel placement
      </button>
    </div>
  </div>
</template>

<style scoped>
.placement {
  display: grid;
  gap: 6px;
  border: 1px solid #457583;
  padding: 8px;
}
.build-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
}
small {
  color: #b2a18a;
}
</style>
