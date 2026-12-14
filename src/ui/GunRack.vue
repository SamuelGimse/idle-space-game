<script setup lang="ts">
import {
  default as cannonImage,
} from '../assets/mining/cannonBase.png';
import {
  cannonBenefits,
} from '../content/upgradeBenefits.ts';
import type {
  CrewSession,
} from '../sim/session.ts';
import type {
  BowCannonId,
} from '../sim/shipGeometry.ts';
import {
  default as EquipmentLevel,
} from './EquipmentLevel.vue';
import {
  default as PixelIcon,
} from './PixelIcon.vue';
import {
  default as ReadoutGauge,
} from './ReadoutGauge.vue';
import {
  default as ResourceAction,
} from './ResourceAction.vue';
import {
  default as UpgradePreview,
} from './UpgradePreview.vue';

defineProps<{
  mining: NonNullable<CrewSession['miningReadout']>;
  selected: BowCannonId | null;
  manualFlight: boolean;
}>();
const emit = defineEmits<{
  select: [id: BowCannonId | null];
  close: [];
  repair: [id: BowCannonId];
  upgrade: [];
  cancelUpgrade: [];
  move: [id: BowCannonId];
  stop: [];
  toggleAuto: [];
}>();

function label(id: BowCannonId): string {
  return id === 'cannon-port' ? 'Port cannon' : 'Starboard cannon';
}
</script>

<template>
  <aside
    class="gun-rack"
    aria-label="Bow cannons"
  >
    <header
      class="rack-header"
    >
      <strong>Cannons</strong>
      <button
        type="button"
        aria-label="Automatic cannons"
        :aria-pressed="mining.automatic"
        @click="emit('toggleAuto')"
      >
        Auto
      </button>
      <button
        type="button"
        aria-label="Close panel"
        title="Close cannons"
        @click="emit('close')"
      >
        <PixelIcon
          name="close"
        />
      </button>
    </header>
    <p
      class="pair-cooldown"
    >
      <span>{{ Number(mining.cannon.cooldownSeconds.toFixed(2)) }} s cooldown</span>
      <span
        v-if="mining.cooldownRemaining > 0.01"
      >{{ mining.cooldownRemaining.toFixed(1) }} s remaining</span>
    </p>
    <div
      v-for="mount in mining.bowCannons"
      :key="mount.id"
    >
      <button
        type="button"
        class="gun-card"
        :aria-label="label(mount.id)"
        :aria-expanded="selected === mount.id"
        :aria-controls="selected === mount.id ? mount.id + '-actions' : undefined"
        :class="{ damaged: mount.damaged }"
        @click="emit('select', selected === mount.id ? null : mount.id)"
      >
        <span
          class="image"
        ><img
          :src="cannonImage"
          alt=""
        ></span>
        <span
          class="gun-info"
        >
          <strong>{{ label(mount.id) }}</strong>
          <EquipmentLevel
            :level="mining.cannon.level"
            :maximum="mining.cannonMaxLevel"
          />
          <small><i
            aria-hidden="true"
          />{{ mount.damaged ? 'Damaged' : 'Ready' }} ·
            {{ mount.forward ? 'Fore' : 'Aft' }}</small>
        </span>
      </button>
      <div
        v-if="selected === mount.id"
        :id="mount.id + '-actions'"
        class="gun-actions"
        role="group"
        :aria-label="label(mount.id) + ' actions'"
      >
        <button
          v-if="mount.damaged"
          type="button"
          :disabled="!!mining.repairRequirement"
          :aria-label="'Repair ' + label(mount.id).toLowerCase() + ' by EVA'"
          @click="emit('repair', mount.id)"
        >
          Repair
        </button>
        <UpgradePreview
          v-if="mining.next && !mining.upgrade"
          :effects="cannonBenefits(mining.cannon, mining.next)"
        />
        <ResourceAction
          v-if="mining.next && !mining.upgrade"
          label="Upgrade pair"
          :cost="mining.cannonCost"
          :disabled="!mining.canUpgradeCannon"
          @click="emit('upgrade')"
        />
        <button
          type="button"
          :disabled="!mining.canMoveCannon"
          :aria-label="mount.forward ? 'Move aft' : 'Move forward'"
          @click="emit('move', mount.id)"
        >
          {{ mount.forward ? 'Move aft' : 'Move fore' }}
        </button>
        <button
          v-if="mount.damaged ? mining.repairNeedsPark : mining.moveNeedsPark"
          type="button"
          @click="emit('stop')"
        >
          {{ manualFlight ? 'Stop manual flight' : 'Brake / stop' }}
        </button>
        <small
          v-else-if="mount.damaged && mining.repairRequirement"
          class="action-detail"
        >
          {{ mining.repairRequirement }}
        </small>
        <template
          v-if="mining.upgrade && mining.next"
        >
          <ReadoutGauge
            class="action-detail"
            label="Pair upgrade"
            :value="mining.upgrade.progressSeconds"
            :maximum="mining.next.upgradeSeconds"
            :description="mining.upgrade.stage"
          />
          <button
            v-if="mining.upgrade.stage === 'reserved'"
            type="button"
            @click="emit('cancelUpgrade')"
          >
            Cancel upgrade
          </button>
        </template>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.gun-rack {
  position: absolute;
  inset: var(--radar-top) var(--edge-right) auto auto;
  width: min(190px, 41vw);
  max-height: calc(100dvh - var(--radar-top) - var(--toolbar-overlay-height) - 4px);
  overflow-y: auto;
  overscroll-behavior: contain;
  display: grid;
  gap: 5px;
  z-index: 2;
}
.gun-card {
  display: grid;
  width: 100%;
  grid-template-columns: minmax(22px, 25%) minmax(0, 1fr);
  align-items: center;
  gap: 5px;
  min-height: 46px;
  padding: 4px;
  text-align: left;
  font: inherit;
  color: #f3d4ac;
  background: #171c22;
  border: 1px solid #66594d;
  box-shadow: inset 0 -2px #111318;
}
.gun-card:hover,
.gun-card[aria-expanded='true'] {
  border-color: #b7d9c0;
  background: #233433;
}
.pair-cooldown {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  margin: 0;
  color: #d1dcdf;
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}
.rack-header {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 3px 4px;
  border: 1px solid #66594d;
  background: #171c22;
  color: #f3d4ac;
  font-size: 12px;
}
.rack-header strong {
  flex: 1;
}
.rack-header button,
.gun-actions button {
  min-height: 27px;
  background: #242a2d;
  border: 1px solid #66594d;
  color: #f3d4ac;
  font: inherit;
  line-height: 1.05;
  padding: 2px 4px;
}
.rack-header button:hover,
.gun-actions button:enabled:hover {
  border-color: #b7d9c0;
}
.rack-header button[aria-pressed='true'] {
  color: #b7d9c0;
  background: #233433;
}
.rack-header button svg {
  width: 12px;
  height: 12px;
  vertical-align: middle;
}
.gun-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 3px;
  padding: 4px;
  border: 1px solid #66594d;
  border-top: 0;
  background: #171c22;
  color: #e3c9a8;
  font-size: 11px;
}
.gun-actions button:disabled:not(.resource-action) {
  opacity: 0.5;
}
.action-detail {
  grid-column: 1 / -1;
}
.image {
  display: grid;
  place-items: center;
  height: 100%;
  min-height: 30px;
  background: repeating-linear-gradient(0deg, #151b21 0 6px, #253039 6px 7px);
  border: 1px solid #555854;
}
img {
  width: 100%;
  height: 29px;
  object-fit: contain;
  image-rendering: pixelated;
}
.gun-info {
  display: grid;
  min-width: 0;
  gap: 3px;
}
.gun-info strong {
  font-size: 12px;
  line-height: 1;
}
.gun-info small {
  color: #bbc1af;
  font-size: 10px;
  white-space: nowrap;
}
small i {
  display: inline-block;
  width: 5px;
  height: 5px;
  margin-inline-end: 3px;
  background: #8bceab;
}
.damaged small i {
  background: #f3886a;
}
.gun-info :deep(.rail i) {
  width: clamp(3px, 0.6vw, 6px);
}
</style>
