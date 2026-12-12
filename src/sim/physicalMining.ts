import {
  stationFor,
} from '../content/home.ts';
import type {
  Inventory,
} from './inventory.ts';
import type {
  Destination,
  Journey,
} from './journey.ts';
import {
  type CannonSnapshot,
  MiningCannon,
} from './miningCannon.ts';
import type {
  FloorTile,
  Ship,
} from './ship.ts';
import {
  miningMounts,
} from './shipGeometry.ts';
import type {
  TransportWorker,
} from './transportPolicy.ts';
import type {
  Universe,
} from './universe.ts';

const collectorLevels = [
  { level: 1, range: 260, capacity: 4, speed: 40, watts: 20, bars: 0, seconds: 0 },
  { level: 2, range: 360, capacity: 6, speed: 60, watts: 25, bars: 3, seconds: 45 },
  { level: 3, range: 480, capacity: 8, speed: 90, watts: 30, bars: 8, seconds: 120 },
] as const;

type CollectorUpgrade = {
  targetLevel: number;
  stage: 'reserved' | 'carrying' | 'working';
  progressSeconds: number;
};

export type MiningSnapshot = {
  cannon: CannonSnapshot;
  collectorLevel: number;
  collectorEnabled: boolean;
  buffer: readonly string[];
  carrying: string | null;
  oreCarrier?: TransportWorker | null;
  delivered: readonly string[];
  collectorUpgrade: CollectorUpgrade | null;
} & (
  | { version: 1 | 2; cannonFirst: boolean; inbound: string | null }
  | { version: 3; inbound: readonly string[] }
);

type PowerAllocation = { cannon: number; collector: number };
const zeroPower: PowerAllocation = { cannon: 0, collector: 0 };
const upgradeKey = 'mining:collector-upgrade';

function compareId(first: string, second: string): number {
  return first < second ? -1 : first > second ? 1 : 0;
}

function arrived(travel: Journey, destination: Destination): boolean {
  return (
    travel.active?.id === destination.id &&
    travel.state === 'arrived' &&
    !travel.yielded &&
    destination.tiles.some((tile) => tile.x === travel.position.x && tile.y === travel.position.y)
  );
}

export class PhysicalMining {
  cannon: MiningCannon;
  collectorEnabled = true;
  private level = 1;
  private inbound: string[] = [];
  private buffer: string[] = [];
  private carrying: string | null = null;
  private carrier: TransportWorker | null = null;
  private delivered: string[] = [];
  private magnetUpgrade: CollectorUpgrade | null = null;
  private power = zeroPower;

  private readonly world: Ship;
  private readonly universe: Universe;
  private readonly inventory: Inventory;

  constructor(world: Ship, universe: Universe, inventory: Inventory) {
    this.world = world;
    this.universe = universe;
    this.inventory = inventory;
    this.cannon = new MiningCannon(universe, inventory);
  }

  get collector() {
    const level = collectorLevels[this.level - 1];
    if (!level) throw new Error('Invalid collector level');
    return level;
  }

  get collectorNext() {
    return collectorLevels[this.level] ?? null;
  }

  get collectorUpgrade() {
    return this.magnetUpgrade ? { ...this.magnetUpgrade } : null;
  }

  get pendingCount(): number {
    return Number(!!this.cannon.upgrade) + Number(!!this.magnetUpgrade);
  }

  get carriedMaterial() {
    if (this.carrying) return 'ironOre' as const;
    if (this.cannon.upgrade?.stage === 'carrying' || this.magnetUpgrade?.stage === 'carrying')
      return 'ironBar' as const;
    return null;
  }

  get oreCarrier(): TransportWorker | null {
    return this.carrier;
  }

  get callumCargo() {
    return this.carrier === 'pip' ? null : this.carriedMaterial;
  }

  get pipCargo() {
    return this.carrier === 'pip' ? ('ironOre' as const) : null;
  }

  private compactDelivered(id: string): void {
    const retired = new Set(this.cannon.retireDelivered(id, new Set(this.delivered)));
    if (retired.size) this.delivered = this.delivered.filter((entry) => !retired.has(entry));
  }

  get storageReserved(): number {
    return Number(!!this.carrying);
  }

  private mounts(position: FloorTile) {
    const mounts = miningMounts(this.world);
    if (!mounts) return null;
    return {
      cannon: { x: position.x + mounts.cannon.x, y: position.y + mounts.cannon.y },
      collector: { x: position.x + mounts.collector.x, y: position.y + mounts.collector.y },
    };
  }

  private captureCandidates(intake: FloorTile): string[] {
    const { capacity, range } = this.collector;
    const free = capacity - this.buffer.length;
    if (!this.collectorEnabled || this.magnetUpgrade || free === 0) return [];
    const eligible = this.cannon.fragments.flatMap(({ id, position }) => {
      if (position.y < intake.y) return [];
      const distance = Math.hypot(position.x - intake.x, position.y - intake.y);
      return distance <= range ? [{ id, distance }] : [];
    });
    const inRange = new Set(eligible.map(({ id }) => id));
    const selected = this.inbound.filter((id) => inRange.has(id));
    if (selected.length === free) return selected;
    const waiting = eligible
      .filter(({ id }) => !selected.includes(id))
      .sort((a, b) => a.distance - b.distance || compareId(a.id, b.id));
    return [...selected, ...waiting.slice(0, free - selected.length).map(({ id }) => id)];
  }

  tick(dt: number, position: FloorTile, operational: boolean, watts: number): void {
    const mounts = this.mounts(position);
    if (!mounts) return;
    this.inbound = operational ? this.captureCandidates(mounts.collector) : [];
    const requestCannon = operational && this.cannon.wantsPower(mounts.cannon, true);
    const available = Math.max(0, watts);
    const collector =
      this.inbound.length && available >= this.collector.watts ? this.collector.watts : 0;
    const cannon =
      requestCannon && available - collector >= this.cannon.settings.watts
        ? this.cannon.settings.watts
        : 0;
    this.power = { cannon, collector };
    const captured = this.cannon.tick(dt, {
      muzzle: mounts.cannon,
      operational,
      grantedWatts: cannon,
      southFacing: true,
      ...(collector
        ? { capture: { ids: this.inbound, intake: mounts.collector, speed: this.collector.speed } }
        : {}),
    });
    if (captured.length) {
      this.buffer.push(...captured);
      this.inbound = this.inbound.filter((id) => !captured.includes(id));
    }
  }

  private get collectorActive(): boolean {
    return this.collectorEnabled && this.power.collector > 0;
  }

  get readout() {
    const delivered = this.delivered.length + this.cannon.retiredDelivered;
    const carrying = Number(!!this.carrying);
    return {
      cannon: this.cannon.settings,
      next: this.cannon.nextUpgrade,
      automatic: this.cannon.automaticEnabled,
      upgrade: this.cannon.upgrade,
      collector: this.collector,
      collectorNext: this.collectorNext,
      collectorUpgrade: this.collectorUpgrade,
      collectorEnabled: this.collectorEnabled,
      collectorActive: this.collectorActive,
      power: this.power,
      incoming: this.inbound.length,
      buffered: this.buffer.length,
      carrying,
      delivered,
      captured: this.buffer.length + carrying + delivered,
      oreCarrier: this.oreCarrier,
      activeFragments: this.cannon.activeFragments,
      fragments: this.cannon.fragmentCount,
    };
  }

  get visuals() {
    const mounts = miningMounts(this.world);
    return mounts
      ? {
        ...mounts,
        collector: {
          ...mounts.collector,
          range: this.collector.range,
          active: this.collectorActive,
        },
        projectiles: this.cannon.projectiles,
        fragments: this.cannon.fragments,
        impacts: this.cannon.impacts,
      }
      : null;
  }

  get powerAllocation(): PowerAllocation {
    return this.power;
  }

  get debrisSites() {
    return this.cannon.debrisSources.flatMap(({ id, count }) => {
      const target = this.universe.target(id);
      return target ? [{ id, count, name: target.name, position: target.position }] : [];
    });
  }

  requestCannon(operational: boolean): boolean {
    return !this.magnetUpgrade && this.cannon.requestUpgrade(operational);
  }

  requestCollector(operational: boolean): boolean {
    const next = this.collectorNext;
    if (!operational || !next || this.pendingCount || this.carriedMaterial) return false;
    if (!this.inventory.reserve(upgradeKey, 'ironBar', next.bars)) return false;
    this.magnetUpgrade = { targetLevel: next.level, stage: 'reserved', progressSeconds: 0 };
    return true;
  }

  cancelCollector(): boolean {
    if (this.magnetUpgrade?.stage !== 'reserved') return false;
    this.inventory.release(upgradeKey);
    this.magnetUpgrade = null;
    return true;
  }

  private job(
    travel: Journey,
    id: string,
    stationId: 'coffin' | 'collectorIntake' | 'miningCannon',
  ) {
    const station = stationFor(stationId, this.world);
    return station && travel.canReach(station) ? { ...station, id } : null;
  }

  destination(
    travel: Journey,
    storageSpace: boolean,
    worker: TransportWorker = 'callum',
    allowOre = true,
  ): Destination | null {
    if (this.carrying)
      return this.carrier === worker ? this.job(travel, 'mining:ore-deliver', 'coffin') : null;
    const upgrade = this.cannon.upgrade ?? this.magnetUpgrade;
    if (upgrade) {
      if (worker !== 'callum') return null;
      const kind = this.cannon.upgrade ? 'cannon' : 'collector';
      const station = kind === 'cannon' ? 'miningCannon' : 'collectorIntake';
      if (upgrade.stage === 'reserved') {
        if (!this.job(travel, 'mining:check', station)) return null;
        return this.job(travel, 'mining:' + kind + '-pickup', 'coffin');
      }
      const workId = kind === 'cannon' ? 'mining:cannon-install' : 'mining:collector-work';
      return this.job(travel, workId, station);
    }
    if (
      !allowOre ||
      !this.buffer.length ||
      !storageSpace ||
      !this.job(travel, 'mining:check', 'coffin')
    )
      return null;
    return this.job(travel, 'mining:ore-pickup', 'collectorIntake');
  }

  work(
    travel: Journey,
    dt: number,
    storageSpace: boolean,
    deposit: () => void,
    worker: TransportWorker = 'callum',
    allowOre = true,
  ): boolean {
    const target = this.destination(travel, storageSpace, worker, allowOre);
    if (!target || !arrived(travel, target)) return false;
    switch (target.id) {
      case 'mining:ore-pickup': {
        if (!storageSpace || this.carrying) return false;
        this.carrying = this.buffer.shift() ?? null;
        this.carrier = this.carrying ? worker : null;
        return !!this.carrying;
      }
      case 'mining:ore-deliver': {
        if (!this.carrying) return false;
        deposit();
        this.delivered.push(this.carrying);
        this.compactDelivered(this.carrying);
        this.carrying = null;
        this.carrier = null;
        return true;
      }
      case 'mining:cannon-pickup':
        return this.cannon.pickupUpgrade();
      case 'mining:cannon-install':
        return this.cannon.upgrade?.stage === 'carrying'
          ? this.cannon.deliverUpgrade()
          : this.cannon.workUpgrade(dt);
      case 'mining:collector-pickup': {
        const next = this.collectorNext;
        const upgrade = this.magnetUpgrade;
        if (!next || upgrade?.stage !== 'reserved') return false;
        if (!this.inventory.withdraw(upgradeKey, 'ironBar', next.bars)) return false;
        this.magnetUpgrade = { ...upgrade, stage: 'carrying' };
        return true;
      }
      case 'mining:collector-work': {
        const upgrade = this.magnetUpgrade;
        const next = this.collectorNext;
        if (!upgrade || !next) return false;
        if (upgrade.stage === 'carrying') {
          this.magnetUpgrade = { ...upgrade, stage: 'working' };
          return true;
        }
        if (upgrade.stage !== 'working') return false;
        const progressSeconds = upgrade.progressSeconds + dt;
        if (progressSeconds + 1e-8 < next.seconds) {
          this.magnetUpgrade = { ...upgrade, progressSeconds };
          return false;
        }
        this.level = next.level;
        this.magnetUpgrade = null;
        return true;
      }
      default:
        return false;
    }
  }

  snapshot(): Extract<MiningSnapshot, { version: 3 }> {
    return {
      version: 3,
      cannon: this.cannon.snapshot(),
      collectorLevel: this.level,
      collectorEnabled: this.collectorEnabled,
      inbound: [...this.inbound],
      buffer: [...this.buffer],
      carrying: this.carrying,
      oreCarrier: this.carrier,
      delivered: [...this.delivered],
      collectorUpgrade: this.collectorUpgrade,
    };
  }

  restore(saved: MiningSnapshot): void {
    const level = collectorLevels[saved.collectorLevel - 1];
    const inbound =
      saved.version === 3 ? saved.inbound : saved.inbound === null ? [] : [saved.inbound];
    if (
      (saved.version !== 1 && saved.version !== 2 && saved.version !== 3) ||
      saved.cannon.version !== Math.min(saved.version, 2) ||
      (saved.version === 1 && saved.oreCarrier !== undefined) ||
      !Number.isInteger(saved.collectorLevel) ||
      !level ||
      typeof saved.collectorEnabled !== 'boolean' ||
      (saved.version !== 3 && typeof saved.cannonFirst !== 'boolean') ||
      !Array.isArray(saved.buffer) ||
      !Array.isArray(saved.delivered) ||
      !Array.isArray(inbound) ||
      saved.buffer.length + inbound.length > level.capacity
    )
      throw new Error('Invalid collector save');
    const carrier = saved.version === 1 ? (saved.carrying ? 'callum' : null) : saved.oreCarrier;
    if (
      (saved.carrying && carrier !== 'callum' && carrier !== 'pip') ||
      (!saved.carrying && carrier !== null)
    )
      throw new Error('Invalid mining carrier');
    const cannon = MiningCannon.fromSnapshot(this.universe, this.inventory, saved.cannon);
    const collected = new Set(cannon.collectedIds);
    const debris = new Set(cannon.fragments.map(({ id }) => id));
    const custody = [
      ...saved.buffer,
      ...saved.delivered,
      ...(saved.carrying ? [saved.carrying] : []),
    ];
    if (
      new Set(custody).size !== custody.length ||
      custody.length !== collected.size ||
      custody.some((id) => !collected.has(id)) ||
      new Set(inbound).size !== inbound.length ||
      inbound.some((id) => !debris.has(id)) ||
      (saved.carrying !== null && typeof saved.carrying !== 'string') ||
      (saved.cannon.upgrade && saved.collectorUpgrade) ||
      (saved.carrying &&
        (saved.cannon.upgrade?.stage === 'carrying' ||
          saved.collectorUpgrade?.stage === 'carrying'))
    )
      throw new Error('Invalid mining custody');
    const upgrade = saved.collectorUpgrade;
    if (upgrade) {
      const next = collectorLevels[saved.collectorLevel];
      if (
        !next ||
        upgrade.targetLevel !== next.level ||
        !['reserved', 'carrying', 'working'].includes(upgrade.stage) ||
        !Number.isFinite(upgrade.progressSeconds) ||
        upgrade.progressSeconds < 0 ||
        upgrade.progressSeconds >= next.seconds ||
        (upgrade.stage !== 'working' && upgrade.progressSeconds !== 0)
      )
        throw new Error('Invalid collector upgrade');
      if (upgrade.stage === 'reserved' && !this.inventory.reserve(upgradeKey, 'ironBar', next.bars))
        throw new Error('Missing collector upgrade material');
    }
    this.cannon = cannon;
    this.level = level.level;
    this.collectorEnabled = saved.collectorEnabled;
    this.inbound = [...inbound];
    this.buffer = [...saved.buffer];
    this.carrying = saved.carrying;
    this.carrier = carrier ?? null;
    this.delivered = [...saved.delivered];
    for (const id of saved.delivered) this.compactDelivered(id);
    this.magnetUpgrade = upgrade ? { ...upgrade } : null;
    this.power = zeroPower;
  }
}
