<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  useTemplateRef,
  watch,
} from 'vue';

import {
  default as FeedbackIcon,
} from './FeedbackIcon.vue';
import type {
  RewardBundle,
} from './feedbackQueue.ts';
import {
  default as MaterialIcon,
} from './MaterialIcon.vue';
import {
  default as PixelIcon,
} from './PixelIcon.vue';

const props = defineProps<{ reward: RewardBundle | null; reduced: boolean }>();
const emit = defineEmits<{
  dismiss: [];
  inspect: [target: 'skills' | 'cargo' | 'discovery' | 'equipment' | 'ship'];
}>();
const dialog = useTemplateRef<InstanceType<typeof window.HTMLDialogElement>>('dialog');
const continueButton = useTemplateRef<HTMLButtonElement>('continueButton');
let previousFocus: InstanceType<typeof window.HTMLElement> | null = null;
const events = computed(() => props.reward?.events ?? []);
const isLevel = computed(() => events.value.some((event) => event.kind === 'level'));
const isSalvage = computed(() => events.value.some((event) => event.kind === 'salvage'));
const primaryEvent = computed(
  () => events.value.find((event) => event.title === props.reward?.title) ?? events.value[0],
);
const isEquipment = computed(() =>
  events.value.some((event) =>
    ['upgrade', 'installation', 'research', 'computer'].includes(event.kind)));
const isShip = computed(() => events.value.some((event) => ['room', 'robot'].includes(event.kind)));
const action = computed(() =>
  isLevel.value
    ? 'View skills'
    : isSalvage.value
      ? 'View cargo'
      : isEquipment.value
        ? 'View equipment'
        : isShip.value
          ? 'Back to ship'
          : 'View discovery');
const confetti = computed(
  () =>
    !props.reduced &&
    events.value.some((event) =>
      ['level', 'upgrade', 'installation', 'room', 'robot', 'research'].includes(event.kind)),
);
const confettiPieces = computed(() =>
  Array.from(
    { length: events.value.some((event) => event.celebration === 'large') ? 32 : 16 },
    (_, id) => ({ id, echo: id >= 16 }),
  ));
const subtitle = computed(() =>
  isSalvage.value
    ? 'Recovered and recorded aboard your ship'
    : isLevel.value
      ? 'Your work is making a difference'
      : 'Another step forward for your ship');

function inspect(): void {
  emit(
    'inspect',
    isLevel.value
      ? 'skills'
      : isSalvage.value
        ? 'cargo'
        : isEquipment.value
          ? 'equipment'
          : isShip.value
            ? 'ship'
            : 'discovery',
  );
}

watch(
  () => props.reward?.id,
  async () => {
    if (props.reward) {
      if (!dialog.value?.open) {
        previousFocus =
          window.document.activeElement instanceof window.HTMLElement
            ? window.document.activeElement
            : null;
        dialog.value?.showModal();
      }
      await nextTick();
      continueButton.value?.focus();
    } else {
      dialog.value?.close();
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
      previousFocus = null;
    }
  },
  { immediate: true, flush: 'post' },
);

onBeforeUnmount(() => {
  dialog.value?.close();
});
</script>

<template>
  <dialog
    ref="dialog"
    class="reward-modal"
    :class="{ reduced }"
    aria-labelledby="reward-heading"
    aria-describedby="reward-subtitle"
    @cancel.prevent="emit('dismiss')"
    @keydown.stop
    @keyup.stop
    @click.stop
  >
    <template
      v-if="reward"
    >
      <div
        v-if="confetti"
        :key="reward.id"
        class="confetti"
        aria-hidden="true"
      >
        <i
          v-for="piece in confettiPieces"
          :key="piece.id"
          :class="{ echo: piece.echo }"
        />
      </div>
      <header>
        <span
          class="emblem"
        ><FeedbackIcon
          :kind="primaryEvent?.kind ?? 'order'"
          :evolved="primaryEvent?.celebration === 'large'"
        /></span>
        <span
          class="eyebrow"
        >EXPEDITION RECORD</span>
        <h2
          id="reward-heading"
        >
          {{ reward.title }}
        </h2>
        <p
          id="reward-subtitle"
        >
          {{ subtitle }}
        </p>
        <button
          type="button"
          class="close"
          aria-label="Close reward"
          @click="emit('dismiss')"
        >
          <PixelIcon
            name="close"
          />
        </button>
      </header>
      <div
        class="results"
      >
        <section
          v-for="event in events"
          :key="event.id"
          class="result-card"
          :class="{ 'level-card': event.kind === 'level' }"
        >
          <div
            class="result-heading"
          >
            <FeedbackIcon
              :kind="event.kind"
              :evolved="event.celebration === 'large'"
            />
            <h3>{{ event.title }}</h3>
          </div>
          <p
            v-if="!event.source.includes(':') && !event.source.startsWith('sector')"
            class="source"
          >
            {{ event.source }}
          </p>
          <div
            v-for="(line, index) in event.lines"
            :key="index"
            class="reward-line"
            :class="{ rare: line.rarity && !['Common', 'Uncommon'].includes(line.rarity) }"
          >
            <MaterialIcon
              v-if="line.material"
              :material="line.material"
            />
            <FeedbackIcon
              v-else
              class="line-icon"
              :kind="line.rarity ? 'discovery' : event.kind"
              :evolved="event.celebration === 'large'"
            />
            <div
              class="line-copy"
            >
              <strong>{{ line.label }}</strong><small
                v-if="line.detail"
              >{{ line.detail }}</small>
            </div>
            <b
              class="result-value"
            >{{ line.value }}</b>
          </div>
        </section>
      </div>
      <footer>
        <button
          ref="continueButton"
          type="button"
          class="continue"
          @click="emit('dismiss')"
        >
          Continue <span
            aria-hidden="true"
          >→</span>
        </button>
        <button
          type="button"
          class="inspect"
          @click="inspect"
        >
          {{ action }}
        </button>
      </footer>
    </template>
  </dialog>
</template>

<style scoped>
.reward-modal {
  width: min(540px, calc(100vw - 28px));
  max-height: calc(100dvh - 32px);
  padding: 0;
  overflow: auto;
  border: 2px solid #c4a276;
  border-radius: 7px;
  background: #111b20;
  color: #e9e0cf;
  box-shadow:
    0 18px 80px #000a,
    inset 0 0 0 4px #23343b;
  font: inherit;
}
.reward-modal::backdrop {
  background: #030a11b8;
  backdrop-filter: blur(3px);
}
header {
  position: relative;
  padding: 22px 24px 19px;
  text-align: center;
  border-bottom: 1px solid #465052;
  background: radial-gradient(ellipse at top, #374644, #182329 75%);
}
.eyebrow {
  display: block;
  margin: 8px 0 7px;
  font-size: 10px;
  letter-spacing: 0.2em;
  color: #a3bcad;
}
.emblem {
  display: inline-grid;
  place-items: center;
  width: 88px;
  height: 88px;
  background: radial-gradient(ellipse, #b4cfa31c, transparent 72%);
}
.emblem :deep(svg) {
  width: 80px;
  height: 80px;
}
h2 {
  margin: 0;
  font-size: clamp(24px, 5vw, 32px);
  color: #ffda9f;
  line-height: 1.2;
}
header p {
  margin: 9px 0 0;
  font-size: 11px;
  color: #b1c4be;
}
.close {
  position: absolute;
  right: 9px;
  top: 9px;
  display: grid;
  place-items: center;
  padding: 5px;
}
.results {
  display: grid;
  gap: 10px;
  padding: 16px;
}
.result-card {
  padding: 12px;
  border: 1px solid #3c5054;
  background: #18262b;
}
.result-heading {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 8px;
}
.result-heading :deep(svg) {
  width: 26px;
  height: 26px;
}
.result-card h3 {
  margin: 0;
  font-size: 12px;
  color: #a3d6b7;
}
.source {
  margin: 0 0 7px;
  font-size: 10px;
  color: #a1b1b1;
  overflow-wrap: anywhere;
}
.reward-line {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 10px 0;
  border-top: 1px solid #334348;
}
.line-icon {
  width: 26px;
  height: 26px;
}
.line-copy {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: 5px;
}
.line-copy strong {
  font-size: 12px;
  overflow-wrap: anywhere;
}
.line-copy small {
  font-size: 10px;
  line-height: 1.6;
  color: #afc1bd;
}
.result-value {
  color: #f8d9a2;
  font-size: 15px;
  white-space: nowrap;
}
.rare {
  border-inline-start: 3px solid #bc9be8;
  padding-inline-start: 9px;
  background: #aa7bef0a;
}
.level-card .result-value {
  font-size: 23px;
  color: #c1ecc2;
}
footer {
  position: sticky;
  bottom: 0;
  display: grid;
  gap: 8px;
  padding: 14px 16px 16px;
  background: #111b20f5;
  border-top: 1px solid #3b4c4f;
}
button {
  font: inherit;
  cursor: pointer;
  border: 1px solid #5e6a65;
  color: #d4e2d8;
  background: #233438;
  min-height: 34px;
}
button:focus-visible {
  outline: 2px solid #ffe0a0;
  outline-offset: 3px;
}
.continue {
  display: flex;
  justify-content: space-between;
  padding: 12px 15px;
  background: #dfbd83;
  color: #1d2424;
  font-weight: 700;
  min-height: 44px;
}
.inspect {
  font-size: 11px;
  background: transparent;
}
.confetti {
  position: absolute;
  inset: 0;
  overflow: hidden;
  height: 260px;
  pointer-events: none;
  z-index: 1;
}
.confetti i {
  position: absolute;
  top: -10px;
  left: 10%;
  width: 5px;
  height: 8px;
  background: #d8bd7e;
  animation: reward-confetti 1.1s ease-out both;
}
.confetti i:nth-child(4n) {
  left: 28%;
  background: #8ddac0;
  animation-delay: 0.08s;
}
.confetti i:nth-child(4n + 1) {
  left: 45%;
  background: #d7a6cb;
  animation-delay: 0.16s;
}
.confetti i:nth-child(4n + 2) {
  left: 65%;
  background: #a4c9e1;
  animation-delay: 0.24s;
}
.confetti i:nth-child(4n + 3) {
  left: 84%;
  animation-delay: 0.12s;
}
.confetti i:nth-child(2n) {
  width: 7px;
  height: 4px;
  animation-duration: 1.4s;
}
.confetti i:nth-child(8n + 1) {
  left: 6%;
}
.confetti i:nth-child(8n + 2) {
  left: 18%;
}
.confetti i:nth-child(8n + 3) {
  left: 30%;
}
.confetti i:nth-child(8n + 4) {
  left: 42%;
}
.confetti i:nth-child(8n + 5) {
  left: 54%;
}
.confetti i:nth-child(8n + 6) {
  left: 66%;
}
.confetti i:nth-child(8n + 7) {
  left: 78%;
}
.confetti i:nth-child(8n) {
  left: 90%;
}
.confetti i:nth-child(n + 9) {
  animation-delay: 0.3s;
}
.confetti i.echo {
  animation-delay: 0.6s;
}
@keyframes reward-confetti {
  from {
    transform: translate(-12px, -5px) rotate(0);
    opacity: 1;
  }
  to {
    transform: translate(25px, 245px) rotate(190deg);
    opacity: 0;
  }
}
.reward-modal[open]:not(.reduced) .emblem {
  animation: reward-emblem 0.45s ease-out;
}
@keyframes reward-emblem {
  from {
    transform: scale(0.8);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .confetti {
    display: none;
  }
  .reward-modal[open] .emblem {
    animation: none;
  }
}
@media (max-width: 480px) {
  header {
    padding: 20px 15px 15px;
  }
  .emblem {
    width: 76px;
    height: 76px;
  }
  .emblem :deep(svg) {
    width: 72px;
    height: 72px;
  }
  .results {
    padding: 10px;
  }
  .reward-line {
    gap: 7px;
  }
  .result-value {
    font-size: 13px;
  }
}
</style>
