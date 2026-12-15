<script setup lang="ts">
import {
  computed,
} from 'vue';

import {
  default as PixelIcon,
} from './PixelIcon.vue';
import type {
  BeltRow,
} from './workBelt.ts';

const props = defineProps<{ rows: readonly BeltRow[] }>();
const emit = defineEmits<{ open: [] }>();
const jobs = computed(() =>
  props.rows.map((row) => ({
    ...row,
    percent:
      row.progress === null ? null : Math.round(Math.max(0, Math.min(1, row.progress)) * 100),
  })));
</script>

<template>
  <aside
    class="work-strip"
    aria-label="Persistent work queue"
  >
    <button
      class="queue-heading"
      type="button"
      aria-label="Open work queue"
      @click="emit('open')"
    >
      <PixelIcon
        name="tasks"
      />
      <span>Jobs</span><b>{{ jobs.length }}</b>
    </button>
    <ul
      v-if="jobs.length"
      aria-label="Queued jobs"
    >
      <li
        v-for="job in jobs"
        :key="job.capabilities.key"
      >
        <button
          type="button"
          :title="job.label + ' · ' + job.text"
          :aria-label="
            job.label + ' · ' + job.text + (job.percent === null ? '' : ' · ' + job.percent + '%')
          "
          @click="emit('open')"
        >
          <span>{{ job.label }}</span>
          <small>{{ job.worker }} · {{ job.text
          }}{{ job.percent === null ? '' : ' · ' + job.percent + '%' }}</small>
          <progress
            v-if="job.percent !== null"
            :value="job.progress ?? 0"
            max="1"
            aria-label="Job progress"
          />
        </button>
      </li>
    </ul>
    <small
      v-else
      class="empty"
    >No queued jobs</small>
  </aside>
</template>

<style scoped>
.work-strip {
  position: absolute;
  inset: max(8px, env(safe-area-inset-top)) max(8px, env(safe-area-inset-right)) auto
    max(8px, env(safe-area-inset-left));
  z-index: 3;
  display: flex;
  align-items: center;
  min-width: 0;
  height: 44px;
  border: 1px solid #52665d;
  border-radius: 4px;
  background: #111a21f5;
  color: #dce6d8;
  font-size: 12px;
}
button {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  min-width: 44px;
  max-width: 180px;
  border: 0;
  background: transparent;
  color: inherit;
  padding: 4px 8px;
  font-size: inherit;
}
button:hover {
  background: #263b36;
}
.queue-heading {
  flex-shrink: 0;
  border-inline-end: 1px solid #52665d;
}
b {
  color: #e8bf87;
}
ul {
  display: flex;
  align-items: center;
  min-width: 0;
  margin: 0;
  padding: 0;
  overflow-x: auto;
  overscroll-behavior: contain;
  touch-action: pan-x;
  list-style: none;
  scrollbar-width: thin;
}
li {
  flex: 0 0 auto;
  border-inline-end: 1px solid #344940;
}
li span,
li small {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
li small {
  color: #b3c4ba;
}
progress {
  position: absolute;
  inset: auto 4px 2px;
  width: calc(100% - 8px);
  height: 2px;
  border: 0;
  appearance: none;
}
progress::-webkit-progress-bar {
  background: #344940;
}
progress::-webkit-progress-value {
  background: #8ed3b3;
}
progress::-moz-progress-bar {
  background: #8ed3b3;
}
.empty {
  padding-inline: 10px;
  color: #a5b3ab;
}
@media (orientation: landscape) {
  .work-strip {
    inset: max(8px, env(safe-area-inset-top)) max(8px, env(safe-area-inset-right)) auto auto;
    flex-direction: column;
    align-items: stretch;
    width: min(180px, 24vw);
    height: auto;
    max-height: calc(100dvh - var(--toolbar-overlay-height) - 16px);
  }
  .queue-heading {
    border-inline-end: 0;
    border-block-end: 1px solid #52665d;
  }
  ul {
    display: block;
    overflow-x: hidden;
    overflow-y: auto;
    touch-action: pan-y;
  }
  li {
    border-inline-end: 0;
    border-block-end: 1px solid #344940;
  }
  li button {
    width: 100%;
    max-width: none;
    justify-content: space-between;
  }
  .empty {
    padding: 10px;
  }
}
</style>
