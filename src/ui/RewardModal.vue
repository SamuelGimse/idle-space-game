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
import {
  default as SalvageFind,
} from './SalvageFind.vue';

const props = defineProps<{ reward: RewardBundle | null; reduced: boolean }>();
const emit = defineEmits<{
  dismiss: [];
  reveal: [];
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
const isShip = computed(() =>
  events.value.some((event) => ['room', 'robot', 'automation'].includes(event.kind)));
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
          <template
            v-for="(line, index) in event.lines"
            :key="index"
          >
            <SalvageFind
              v-if="event.kind === 'salvage' && line.rarity"
              :line="line"
              :reduced="reduced"
              @reveal="emit('reveal')"
            />
            <div
              v-else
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
          </template>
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
  width: min(440px, calc(100vw - 24px));
  max-height: calc(100dvh - 32px);
  padding: 0;
  overflow: auto;
  border: 1px solid #6b8c7d;
  border-radius: 7px;
  background: var(--ui-surface, #101a20f5);
  color: var(--ui-text, #dce6dc);
  box-shadow: 0 16px 48px #0009;
  font:
    400 12px/1.4 'Fira Code',
    monospace;
}
.reward-modal::backdrop {
  background: #030a11b8;
  backdrop-filter: blur(3px);
}
header {
  position: relative;
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr);
  gap: 3px 12px;
  align-items: center;
  padding: 16px 40px 16px 12px;
  text-align: left;
  border-bottom: 1px solid var(--ui-border, #395157);
  background: #a4c4a606;
}
.eyebrow {
  grid-area: 1 / 2;
  display: block;
  margin: 0;
  font-size: 9px;
  letter-spacing: 0.1em;
  color: #a3bcad;
}
.emblem {
  grid-area: 1 / 1 / 4 / 2;
  display: inline-grid;
  place-items: center;
  width: 64px;
  height: 64px;
  background: radial-gradient(ellipse, #b4cfa31c, transparent 72%);
}
.emblem :deep(svg) {
  width: 56px;
  height: 56px;
}
h2 {
  grid-area: 2 / 2;
  margin: 0;
  font-size: 20px;
  color: #ffda9f;
  line-height: 1.2;
}
header p {
  grid-area: 3 / 2;
  margin: 0;
  font-size: 10px;
  color: #b1c4be;
}
.close {
  position: absolute;
  right: 3px;
  top: 3px;
  display: grid;
  place-items: center;
  padding: 5px;
  width: 34px;
  height: 34px;
  border: 0;
  background: transparent;
}
.close :deep(svg) {
  width: 12px;
  height: 12px;
  fill: currentcolor;
}
.results {
  display: grid;
  gap: 8px;
  padding: 12px;
}
.result-card {
  padding: 10px;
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
  padding: 8px 0;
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
  font-size: 20px;
  color: #c1ecc2;
}
footer {
  position: sticky;
  bottom: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
  padding: 10px 12px 12px;
  background: #111b20f5;
  border-top: 1px solid var(--ui-border, #395157);
}
button {
  font: inherit;
  cursor: pointer;
  border: 1px solid #5e6a65;
  border-radius: 4px;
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
  padding: 8px 12px;
  background: #314d40;
  border-color: #789c82;
  color: #e0edda;
  font-weight: 600;
  min-height: 38px;
}
.inspect {
  font-size: 11px;
  padding: 6px 10px;
  border-color: transparent;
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
    grid-template-columns: 52px minmax(0, 1fr);
    gap: 3px 8px;
    padding: 12px 36px 12px 10px;
  }
  .emblem {
    width: 52px;
    height: 52px;
  }
  .emblem :deep(svg) {
    width: 48px;
    height: 48px;
  }
  h2 {
    font-size: 18px;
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
@media (pointer: coarse) {
  button,
  .continue {
    min-height: 44px;
  }
  .close {
    width: 44px;
    height: 44px;
  }
}
</style>
