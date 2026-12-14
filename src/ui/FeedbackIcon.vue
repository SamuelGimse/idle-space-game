<script setup lang="ts">
import {
  computed,
} from 'vue';

import type {
  FeedbackKind,
} from '../sim/gameFeedback.ts';
import {
  feedbackIconArt,
  feedbackIconFills,
} from './feedbackIconArt.ts';

const props = defineProps<{ kind: FeedbackKind; evolved?: boolean }>();
const design = computed(() =>
  props.kind === 'upgrade' && props.evolved ? 'evolution' : props.kind);
const art = computed(() => feedbackIconArt[design.value]);
</script>

<template>
  <svg
    class="feedback-icon"
    :class="[art.palette, `kind-${kind}`, `design-${design}`]"
    viewBox="0 0 64 64"
    aria-hidden="true"
    focusable="false"
    shape-rendering="crispEdges"
  >
    <path
      class="outer-rim"
      d="M14 3h36l11 11v36L50 61H14L3 50V14Z"
    />
    <path
      class="rim-light"
      d="M14 3h36l11 11H50V8H16L8 16v32l-5-5V14Z"
    />
    <path
      class="plate"
      d="M16 8h32l8 8v32l-8 8H16l-8-8V16Z"
    />
    <path
      class="plate-light"
      d="M16 10h32l6 6v11H10V16Z"
    />
    <path
      class="ground"
      d="M20 48h24l8 6H12Z"
    />
    <path
      v-for="([shade, path], index) in art.layers"
      :key="index"
      :fill="feedbackIconFills[shade]"
      :d="path"
    />
    <path
      class="rivets"
      d="M10 18h2v3h-2zM52 18h2v3h-2zM10 43h2v3h-2zM52 43h2v3h-2z"
    />
  </svg>
</template>

<style scoped>
.feedback-icon {
  display: block;
  width: 32px;
  height: 32px;
  flex: 0 0 auto;
}
.gold {
  --icon-rim: #85653f;
  --icon-dark: #5c382b;
  --icon-mid: #b67b3f;
  --icon-accent: #efb558;
  --icon-glow: #ffe5a0;
}
.cyan {
  --icon-rim: #3d7582;
  --icon-dark: #153b52;
  --icon-mid: #327b92;
  --icon-accent: #76d7e8;
  --icon-glow: #b5f7ee;
}
.green {
  --icon-rim: #547b58;
  --icon-dark: #244435;
  --icon-mid: #4b865a;
  --icon-accent: #92d293;
  --icon-glow: #d4f3ae;
}
.violet {
  --icon-rim: #6b5988;
  --icon-dark: #383050;
  --icon-mid: #766299;
  --icon-accent: #c1a4e2;
  --icon-glow: #e2c3f7;
}
.copper {
  --icon-rim: #805747;
  --icon-dark: #542f2b;
  --icon-mid: #9f6147;
  --icon-accent: #e4a177;
  --icon-glow: #ffd2ac;
}
.blue {
  --icon-rim: #526a8e;
  --icon-dark: #223450;
  --icon-mid: #486c9e;
  --icon-accent: #8fb8e7;
  --icon-glow: #c9e4ff;
}
.outer-rim {
  fill: var(--icon-rim);
}
.rim-light {
  fill: var(--icon-glow);
  opacity: 0.4;
}
.plate {
  fill: #14232b;
}
.plate-light {
  fill: #20323b;
}
.ground {
  fill: #0b141b;
  opacity: 0.65;
}
.rivets {
  fill: #a3b5b7;
  opacity: 0.55;
}
</style>
