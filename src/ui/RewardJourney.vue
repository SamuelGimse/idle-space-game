<script setup lang="ts">
import {
  computed,
} from 'vue';

import type {
  RewardGoal,
  RewardPayoffs,
} from '../sim/rewardPayoffs.ts';
import {
  default as FeedbackIcon,
} from './FeedbackIcon.vue';
const props = defineProps<{ readout: RewardPayoffs }>();
const emit = defineEmits<{ inspect: [goal: RewardGoal]; watchRobot: [id: string]; archive: [] }>();
const firstTrips = computed(() => props.readout.robots.filter((robot) => robot.firstTrip));
const keepsakes = computed(() =>
  props.readout.keepsakes.map((item) => ({
    ...item,
    icon:
      item.kind === 'sample'
        ? ('sample' as const)
        : item.kind === 'milestone'
          ? ('robot' as const)
          : ('discovery' as const),
  })));
</script>
<template>
  <section
    class="reward-journey"
    aria-label="Next reward"
  >
    <button
      v-if="readout.goal"
      class="next-goal"
      type="button"
      @click="emit('inspect', readout.goal)"
    >
      <small>Next reward <span
        v-if="readout.goal.ready"
      >· READY</span></small>
      <strong>{{ readout.goal.title }}</strong>
      <span>{{ readout.goal.benefit }}</span>
      <progress
        :value="readout.goal.progress"
        :max="1"
        :aria-label="readout.goal.title + ' progress'"
      />
      <small>{{ readout.goal.detail }}</small>
    </button>
    <button
      v-for="robot in firstTrips"
      :key="robot.id"
      class="first-trip"
      type="button"
      @click="emit('watchRobot', robot.id)"
    >
      {{ robot.name }}’s first delivery <span>Watch →</span>
    </button>
    <details
      v-if="keepsakes.length"
      class="keepsakes"
    >
      <summary>Keepsakes · {{ keepsakes.length }}</summary>
      <p>Your finds and milestones, displayed aboard the ship.</p>
      <ul>
        <li
          v-for="item in keepsakes"
          :key="item.id"
        >
          <FeedbackIcon
            :kind="item.icon"
          /><span><strong>{{ item.name }}</strong><small>{{ item.detail }}</small></span>
        </li>
      </ul>
      <button
        type="button"
        @click="emit('archive')"
      >
        View discovery archive
      </button>
    </details>
  </section>
</template>
<style scoped>
.reward-journey {
  padding: 8px 0;
  color: #c1d5cd;
  font-size: 11px;
}
.next-goal {
  display: grid;
  width: 100%;
  gap: 4px;
  padding: 9px;
  border: 1px solid #739b7c55;
  border-radius: 4px;
  background: #a1c78708;
  color: inherit;
  text-align: left;
}
.next-goal strong {
  color: #e8d4a6;
  font-size: 12px;
}
.next-goal small {
  color: #a9bdb4;
}
progress {
  width: 100%;
  height: 5px;
  accent-color: #9cc794;
}
.first-trip {
  width: 100%;
  padding: 10px 4px;
  background: transparent;
  color: #bce1c5;
  border: 0;
  text-align: left;
}
.first-trip span {
  float: right;
}
summary {
  min-height: 44px;
  display: flex;
  align-items: center;
  cursor: pointer;
}
ul {
  list-style: none;
  padding: 0;
  margin: 6px 0;
  max-height: 170px;
  overflow: auto;
}
li {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 9px;
}
li :deep(svg) {
  flex: 0 0 32px;
  width: 32px;
  height: 32px;
}
li span {
  min-width: 0;
}
li strong,
li small {
  display: block;
  overflow-wrap: anywhere;
}
li small {
  color: #99aea8;
}
.keepsakes > button {
  min-height: 44px;
  padding: 6px;
  color: #cee2d7;
  background: transparent;
  border: 1px solid #536d65;
  border-radius: 3px;
}
p {
  color: #8fa89c;
  font-size: 10px;
}
</style>
