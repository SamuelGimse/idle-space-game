import {
  equipmentBatch,
  equipmentMaxLevel,
  equipmentTier,
  equipmentUpgradeCost,
  exteriorEquipmentScale,
  validEquipmentLevel,
} from '../content/equipmentProgression.ts';
import {
  stationFor,
} from '../content/home.ts';
import {
  AmbientDebris,
  type AmbientDebrisSave,
} from './ambientDebris.ts';
import type {
  Inventory,
  MaterialId,
} from './inventory.ts';
import type {
  Destination,
  Journey,
} from './journey.ts';
import {
  type CannonSnapshot,
  type CannonTuning,
  fragmentSource,
  MiningCannon,
} from './miningCannon.ts';
import type {
  FloorTile,
  Ship,
} from './ship.ts';
import {
  type BowCannonId,
  bowCannonIds,
  isBowCannonId,
  miningMounts,
  orientedHull,
  rotateShipPoint,
  segmentTouchesRectangle,
  type ShipTurn,
} from './shipGeometry.ts';
import type {
  TransportWorker,
} from './transportPolicy.ts';
import type {
  Universe,
} from './universe.ts';

// Cover the bow muzzle offsets, level-one firing range and asteroid fragment spawn.
const compactCollectorRangeBonus = 360;
const collectorLevels = [
  { level: 1, range: 260, capacity: 4, speed: 40, watts: 20, bars: 0, seconds: 0 },
  { level: 2, range: 360, capacity: 6, speed: 60, watts: 25, bars: 3, seconds: 45 },
  { level: 3, range: 480, capacity: 8, speed: 90, watts: 30, bars: 8, seconds: 120 },
] as const;

function collectorLevel(level: number, expanded: boolean) {
  if (!validEquipmentLevel(level) || (!expanded && level > collectorLevels.length)) return null;
  const entry = collectorLevels[level - 1];
  const unloadBatch = expanded ? equipmentBatch(level) : 1;
  if (entry)
    return {
      ...entry,
      range: expanded
        ? (level === 1 ? 320 : entry.range) + compactCollectorRangeBonus
        : entry.range,
      material: 'ironBar' as const,
      unloadBatch,
    };
  const cost = equipmentUpgradeCost(level);
  const higher = level - collectorLevels.length;
  const tier = equipmentTier(level);
  return {
    level,
    material: cost.material,
    range: 480 + compactCollectorRangeBonus + higher * 14 + tier * 30,
    capacity: 8 + Math.floor(higher / 2) + 3 * tier,
    speed: 90 + higher * 3 + 8 * tier,
    watts: 30 + tier * 2,
    bars: cost.quantity,
    seconds: cost.seconds,
    unloadBatch,
  };
}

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
  damagedCannons?: readonly BowCannonId[];
  forwardCannons?: readonly BowCannonId[];
  unloadingProgress?: number;
  ambient?: AmbientDebrisSave;
} & (
  | { version: 1 | 2; cannonFirst: boolean; inbound: string | null }
  | { version: 3; inbound: readonly string[] }
);

type PowerAllocation = { cannon: number; collector: number };
const zeroPower: PowerAllocation = { cannon: 0, collector: 0 };
const upgradeKey = 'mining:collector-upgrade';
const unloadItemSeconds = 2;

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

export type CollectedMaterial = MaterialId;

export class PhysicalMining {
  onCapture: ((id: string, point: FloorTile) => void) | null = null;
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
  private damagedCannons = new Set<BowCannonId>();
  private forwardCannons = new Set<BowCannonId>();
  private unloadingProgress = 0;
  private readonly ambient: AmbientDebris | null;

  private readonly world: Ship;
  private readonly universe: Universe;
  private readonly inventory: Inventory;

  private readonly heading: () => ShipTurn;
  additionalCannons: () => readonly {
    id: string;
    muzzle: FloorTile;
    tuning: Partial<CannonTuning>;
    level: number;
  }[] = () => [];
  additionalCollectors: () => number = () => 0;
  collectorMounts: () => readonly {
    id: string;
    position: FloorTile;
    range: number;
    speed: number;
    watts: number;
    material?: MaterialId;
  }[] = () => [];
  private collectorRoutes: Record<string, { intake: FloorTile; speed: number }> = {};
  private poweredCollectorMounts: {
    position: FloorTile;
    range: number;
    speed: number;
    material?: MaterialId;
  }[] = [];

  constructor(
    world: Ship,
    universe: Universe,
    inventory: Inventory,
    heading: () => ShipTurn = () => 0,
  ) {
    this.world = world;
    this.universe = universe;
    this.inventory = inventory;
    this.heading = heading;
    this.cannon = new MiningCannon(universe, inventory, this.collectorNorth);
    this.ambient = world.starterDeck ? new AmbientDebris(universe) : null;
    if (world.starterDeck) this.damagedCannons = new Set(bowCannonIds);
  }

  get canOperateCannon(): boolean {
    return (
      !this.world.starterDeck ||
      this.damagedCannons.size < bowCannonIds.length ||
      this.additionalCannons().length > 0
    );
  }

  get bufferedCount(): number {
    return this.buffer.length;
  }

  get bufferCapacity(): number | null {
    return this.collectorNorth ? null : this.collector.capacity;
  }

  get collectorNorth(): boolean {
    return this.world.starterDeck === true;
  }

  get collectorOn(): boolean {
    const room = this.world.starterDeck ? 'storage' : 'collection';
    return this.collectorEnabled && !this.world.lockedRooms?.has(room);
  }

  cannonNeedsRepair(id: BowCannonId): boolean {
    return this.damagedCannons.has(id);
  }

  repairCannon(id: BowCannonId): boolean {
    return this.damagedCannons.delete(id);
  }

  cannonRepairPoint(id: BowCannonId): FloorTile | undefined {
    return miningMounts(this.world, this.forwardCannons)?.bow.find((mount) => mount.id === id)
      ?.repair;
  }

  get activeBowMuzzle(): FloorTile | undefined {
    return miningMounts(this.world, this.forwardCannons)?.bow.find(
      (mount) => !this.damagedCannons.has(mount.id),
    )?.muzzle;
  }

  moveCannon(id: BowCannonId): boolean {
    if (!this.cannonRepairPoint(id) || this.cannon.upgrade) return false;
    if (!this.forwardCannons.delete(id)) this.forwardCannons.add(id);
    return true;
  }

  get collector() {
    const level = collectorLevel(this.level, this.collectorNorth);
    if (!level) throw new Error('Invalid collector level');
    const extra = this.collectorMounts().length ? 0 : this.additionalCollectors();
    return { ...level, range: level.range + extra * 40, speed: level.speed + extra * 15 };
  }

  get collectorNext() {
    const next = collectorLevel(this.level + 1, this.collectorNorth);
    if (!next) return null;
    const extra = this.collectorMounts().length ? 0 : this.additionalCollectors();
    return { ...next, range: next.range + extra * 40, speed: next.speed + extra * 15 };
  }

  get collectorUpgrade() {
    return this.magnetUpgrade ? { ...this.magnetUpgrade } : null;
  }

  get pendingCount(): number {
    return Number(!!this.cannon.upgrade) + Number(!!this.magnetUpgrade);
  }

  ambientFragments(at = this.universe.time) {
    return this.ambient?.fragments(at) ?? [];
  }

  fragmentMaterial(id: string): CollectedMaterial {
    const ambient = this.ambient?.material(id);
    if (ambient) return ambient;
    const source = fragmentSource(id);
    const target = source ? this.universe.target(source) : undefined;
    return target?.kind === 'wreck'
      ? 'scrap'
      : target?.kind === 'comet'
        ? this.cannon.cometFragmentMaterial(id)
        : (target?.mineral ?? target?.ore ?? 'ironOre');
  }

  get carriedMaterial() {
    if (this.carrying) return this.fragmentMaterial(this.carrying);
    if (this.cannon.upgrade?.stage === 'carrying')
      return this.cannon.nextUpgrade?.upgradeMaterial ?? null;
    if (this.magnetUpgrade?.stage === 'carrying') return this.collectorNext?.material ?? null;
    return null;
  }

  get oreCarrier(): TransportWorker | null {
    return this.carrier;
  }

  get callumCargo() {
    return this.carrier === 'pip' ? null : this.carriedMaterial;
  }

  get pipCargo() {
    return this.carrier === 'pip' && this.carrying ? this.fragmentMaterial(this.carrying) : null;
  }

  private recordDelivery(id: string): void {
    if (this.ambient?.deliver(id)) return;
    this.delivered.push(id);
    this.compactDelivered(id);
  }

  private compactDelivered(id: string): void {
    const retired = new Set(this.cannon.retireDelivered(id, new Set(this.delivered)));
    if (retired.size) this.delivered = this.delivered.filter((entry) => !retired.has(entry));
  }

  get storageReserved(): number {
    return Number(!!this.carrying);
  }

  private mounts(position: FloorTile) {
    const mounts = miningMounts(this.world, this.forwardCannons);
    if (!mounts) return null;
    const turn = this.heading();
    const offset = (point: FloorTile) => {
      const rotated = rotateShipPoint(point, turn);
      return { x: position.x + rotated.x, y: position.y + rotated.y };
    };
    return {
      cannon: offset(mounts.cannon),
      collector: offset(mounts.collector),
      collectorRangeOrigin: offset(mounts.collectorRangeOrigin),
      bow: mounts.bow.map(({ id, muzzle }) => ({ id, muzzle: offset(muzzle) })),
    };
  }

  private shotClearance(position: FloorTile, muzzle: FloorTile) {
    const parts = orientedHull(this.world, this.heading());
    const origin = { x: muzzle.x - position.x, y: muzzle.y - position.y };
    return (point: FloorTile): boolean => {
      const end = { x: point.x - position.x, y: point.y - position.y };
      return !parts.some((part) => segmentTouchesRectangle(origin, end, part));
    };
  }

  private captureCandidates(origin: FloorTile, intake: FloorTile, anchor: FloorTile): string[] {
    const { range } = this.collector;
    const free = (this.bufferCapacity ?? Infinity) - this.buffer.length;
    if (!this.collectorEnabled || this.magnetUpgrade || free <= 0) return [];
    this.collectorRoutes = {};
    const eligible = [...this.cannon.fragments, ...this.ambientFragments()].flatMap((fragment) => {
      const { id } = fragment;
      const previous = 'captureAnchor' in fragment ? fragment.captureAnchor : undefined;
      const position = previous
        ? {
          x: fragment.position.x + anchor.x - previous.x,
          y: fragment.position.y + anchor.y - previous.y,
        }
        : fragment.position;
      if (!this.world.starterDeck && position.y < intake.y) return [];
      const distance = Math.hypot(position.x - origin.x, position.y - origin.y);
      const extra = this.poweredCollectorMounts.find(
        (mount) =>
          (!mount.material || mount.material === this.fragmentMaterial(id)) &&
          Math.hypot(position.x - mount.position.x, position.y - mount.position.y) <= mount.range,
      );
      if (extra) this.collectorRoutes[id] = { intake: extra.position, speed: extra.speed };
      return extra || distance <= range ? [{ id, distance: extra?.material ? -1 : distance }] : [];
    });
    const inRange = new Set(eligible.map(({ id }) => id));
    const selected = this.inbound.filter((id) => inRange.has(id));
    if (selected.length === free) return selected;
    const selectedIds = new Set(selected);
    const waiting = eligible
      .filter(({ id }) => !selectedIds.has(id))
      .sort((a, b) => a.distance - b.distance || compareId(a.id, b.id));
    return [...selected, ...waiting.slice(0, free - selected.length).map(({ id }) => id)];
  }

  tick(
    dt: number,
    position: FloorTile,
    operational: boolean | { readonly cannon: boolean; readonly collector: boolean },
    watts: number,
  ): void {
    const mounts = this.mounts(position);
    if (!mounts) return;
    const canFire = typeof operational === 'boolean' ? operational : operational.cannon;
    const canCollect = typeof operational === 'boolean' ? operational : operational.collector;
    let collectorMountWatts = 0;
    this.poweredCollectorMounts = canCollect
      ? this.collectorMounts().flatMap((mount) => {
        if (watts - collectorMountWatts - this.collector.watts < mount.watts) return [];
        collectorMountWatts += mount.watts;
        const offset = rotateShipPoint(mount.position, this.heading());
        return [{ ...mount, position: { x: position.x + offset.x, y: position.y + offset.y } }];
      })
      : [];
    this.ambient?.refresh(
      position,
      Math.max(
        this.collector.range,
        ...this.poweredCollectorMounts.map(
          (mount) =>
            mount.range + Math.hypot(mount.position.x - position.x, mount.position.y - position.y),
        ),
      ),
    );
    this.inbound = canCollect
      ? this.captureCandidates(mounts.collectorRangeOrigin, mounts.collector, position)
      : [];
    const available = Math.max(0, watts);
    const collector =
      this.inbound.length && available >= this.collector.watts
        ? this.collector.watts + collectorMountWatts
        : 0;
    const turn = this.heading();
    const extra = this.additionalCannons().map((mount) => {
      const offset = rotateShipPoint(mount.muzzle, turn);
      return { ...mount, muzzle: { x: position.x + offset.x, y: position.y + offset.y } };
    });
    const allMounts = [
      ...mounts.bow.map((mount) => ({ ...mount, tuning: {} as Partial<CannonTuning> })),
      ...extra,
    ];
    const bow = canFire
      ? allMounts.flatMap(({ id, muzzle, tuning }) => {
        if (isBowCannonId(id) && this.damagedCannons.has(id)) return [];
        const clearShot = this.shotClearance(position, muzzle);
        return this.cannon.wantsPower(muzzle, null, clearShot, tuning)
          ? [{ id, muzzle, clearShot, tuning }]
          : [];
      })
      : [];
    const poweredBow = bow.filter(
      (mount) => (mount.tuning.watts ?? this.cannon.settings.watts) <= available - collector,
    );
    const readyMounts = poweredBow.filter((mount) =>
      this.cannon.mountReady(mount.id, dt, mount.tuning));
    const firingMounts = readyMounts.length ? readyMounts : poweredBow;
    const selected = firingMounts.length
      ? firingMounts[(this.cannon.shotSequence - 1) % firingMounts.length]
      : undefined;
    const charging =
      this.canOperateCannon &&
      this.cannon.automaticEnabled &&
      !this.cannon.upgrade &&
      this.cannon.recharge < 1;
    const requestCannon =
      canFire &&
      (this.world.starterDeck
        ? !!selected || charging
        : this.cannon.wantsPower(mounts.cannon, 'south'));
    const cannon =
      requestCannon &&
      available - collector >= (selected?.tuning.watts ?? this.cannon.settings.watts)
        ? (selected?.tuning.watts ?? this.cannon.settings.watts)
        : 0;
    this.power = { cannon, collector };
    const capture = collector
      ? {
        ids: this.inbound,
        intake: mounts.collector,
        anchor: position,
        speed: this.collector.speed,
        routes: this.collectorRoutes,
      }
      : undefined;
    const captured = this.cannon.tick(dt, {
      muzzle: selected?.muzzle ?? mounts.bow[0]?.muzzle ?? mounts.cannon,
      operational: canFire,
      ...(selected && this.world.starterDeck
        ? { mountId: selected.id, tuning: selected.tuning }
        : {}),
      grantedWatts: cannon,
      southFacing: !this.world.starterDeck,
      ...(this.world.starterDeck ? { clearShot: selected?.clearShot ?? (() => false) } : {}),
      ...(capture ? { capture } : {}),
    });
    captured.push(...(this.ambient?.tick(dt, capture) ?? []));
    if (captured.length) {
      this.buffer.push(...captured);
      this.inbound = this.inbound.filter((id) => !captured.includes(id));
      for (const id of captured)
        this.onCapture?.(id, this.collectorRoutes[id]?.intake ?? mounts.collector);
    }
  }

  private get collectorActive(): boolean {
    return this.collectorEnabled && this.power.collector > 0;
  }

  get readout() {
    const delivered =
      this.delivered.length + this.cannon.retiredDelivered + (this.ambient?.delivered ?? 0);
    const carrying = Number(!!this.carrying);
    return {
      cannon: this.cannon.settings,
      cannonMaxLevel: this.cannon.maxLevel,
      recharge: this.cannon.recharge,
      cooldownRemaining: this.cannon.cooldownRemaining,
      next: this.cannon.nextUpgrade,
      automatic: this.cannon.automaticEnabled,
      upgrade: this.cannon.upgrade,
      collector: this.collector,
      collectorMaxLevel: this.collectorNorth ? equipmentMaxLevel : collectorLevels.length,
      collectorNext: this.collectorNext,
      collectorUpgrade: this.collectorUpgrade,
      collectorEnabled: this.collectorEnabled,
      collectorActive: this.collectorActive,
      power: this.power,
      incoming: this.inbound.length,
      buffered: this.buffer.length,
      bufferCapacity: this.bufferCapacity,
      bowCannons: this.world.starterDeck
        ? bowCannonIds.map((id) => ({
          id,
          damaged: this.damagedCannons.has(id),
          forward: this.forwardCannons.has(id),
        }))
        : [],
      unloadSecondsRemaining:
        this.world.starterDeck && this.buffer.length
          ? unloadItemSeconds - this.unloadingProgress
          : null,
      carrying,
      delivered,
      ambientDelivered: this.ambient?.delivered ?? 0,
      captured: this.buffer.length + carrying + delivered,
      oreCarrier: this.oreCarrier,
      activeFragments: this.cannon.activeFragments,
      fragments: this.cannon.fragmentCount,
    };
  }

  aimVector(muzzle: FloorTile, position: FloorTile, id: string): FloorTile | undefined {
    if (isBowCannonId(id) && this.damagedCannons.has(id)) return undefined;
    const turn = this.heading();
    const mount = rotateShipPoint(muzzle, turn);
    const origin = { x: position.x + mount.x, y: position.y + mount.y };
    const aim = this.cannon.aimVector(
      origin,
      null,
      this.shotClearance(position, origin),
      this.additionalCannons().find((mount) => mount.id === id)?.tuning,
    );
    const inverse = (4 - turn) % 4;
    return aim ? rotateShipPoint(aim, inverse) : undefined;
  }

  get visuals() {
    const mounts = miningMounts(this.world, this.forwardCannons);
    return mounts
      ? {
        ...mounts,
        bow: [
          ...mounts.bow.map((mount) => ({
            ...mount,
            range: this.cannon.settings.range,
            damaged: this.damagedCannons.has(mount.id),
            scale: exteriorEquipmentScale(this.cannon.level),
          })),
          ...this.additionalCannons().map((mount) => ({
            id: mount.id,
            muzzle: mount.muzzle,
            repair: mount.muzzle,
            range: mount.tuning.range ?? this.cannon.settings.range,
            damaged: false,
            scale: exteriorEquipmentScale(mount.level),
          })),
        ],
        collector: {
          ...mounts.collector,
          rangeOrigin: mounts.collectorRangeOrigin,
          range: this.collector.range,
          active: this.collectorActive,
          enabled: this.collectorOn,
          buffered: this.bufferedCount > 0,
          scale: this.collectorNorth ? exteriorEquipmentScale(this.level) : 1,
        },
        automatic: this.cannon.automaticEnabled,
        cannonRange: this.cannon.settings.range,
        recharge: this.cannon.recharge,
        beams: this.cannon.beams,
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
      return target
        ? [
          {
            id,
            count,
            name: target.name,
            position: target.position,
            seed: target.kind === 'comet',
          },
        ]
        : [];
    });
  }

  requestCannon(operational: boolean, instant = false): boolean {
    return (
      !this.magnetUpgrade &&
      this.cannon.requestUpgrade(operational && this.canOperateCannon, instant)
    );
  }

  debrisWaypoint(parentId: string, ship: FloorTile): FloorTile | undefined {
    const mounts = miningMounts(this.world, this.forwardCannons);
    if (!mounts || !this.collectorOn) return undefined;
    const origin = rotateShipPoint(mounts.collectorRangeOrigin, this.heading());
    const pieces = this.cannon.fragments.filter((fragment) => fragment.parentId === parentId);
    if (
      pieces.some(
        (fragment) =>
          this.inbound.includes(fragment.id) ||
          Math.hypot(
            fragment.position.x - ship.x - origin.x,
            fragment.position.y - ship.y - origin.y,
          ) <= this.collector.range,
      )
    )
      return undefined;
    const piece = pieces
      .filter((fragment) => fragment.parentId === parentId && !this.inbound.includes(fragment.id))
      .sort(
        (a, b) =>
          Math.hypot(a.position.x - ship.x, a.position.y - ship.y) -
          Math.hypot(b.position.x - ship.x, b.position.y - ship.y),
      )[0];
    if (!piece) return undefined;
    const offset = rotateShipPoint({ x: 0, y: this.collectorNorth ? 60 : -60 }, this.heading());
    return { x: piece.position.x - origin.x + offset.x, y: piece.position.y - origin.y + offset.y };
  }

  requestCollector(operational: boolean, instant = false): boolean {
    const next = this.collectorNext;
    if (!operational || !next || this.pendingCount || this.carriedMaterial) return false;
    if (!this.inventory.reserve(upgradeKey, next.material, next.bars)) return false;
    if (instant) {
      if (!this.inventory.withdraw(upgradeKey, next.material, next.bars)) return false;
      this.level = next.level;
      return true;
    }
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
    deposit: (material: CollectedMaterial) => void,
    worker: TransportWorker = 'callum',
    allowOre = true,
    freeStorage = Infinity,
  ): boolean {
    const target = this.destination(travel, storageSpace, worker, allowOre);
    if (!target || !arrived(travel, target)) return false;
    switch (target.id) {
      case 'mining:ore-pickup': {
        if (!storageSpace || this.carrying) return false;
        if (this.world.starterDeck) {
          const item = this.buffer[0];
          if (!item || !Number.isFinite(dt) || dt <= 0) return false;
          const progress = this.unloadingProgress + dt;
          if (progress + 1e-8 < unloadItemSeconds) {
            this.unloadingProgress = progress;
            return false;
          }
          const items = this.buffer.splice(0, Math.min(this.collector.unloadBatch, freeStorage));
          for (const fragment of items) {
            deposit(this.fragmentMaterial(fragment));
            this.recordDelivery(fragment);
          }
          this.unloadingProgress = 0;
          return items.length > 0;
        }
        this.carrying = this.buffer.shift() ?? null;
        this.carrier = this.carrying ? worker : null;
        return !!this.carrying;
      }
      case 'mining:ore-deliver': {
        if (!this.carrying) return false;
        deposit(this.fragmentMaterial(this.carrying));
        this.recordDelivery(this.carrying);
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
        if (!this.inventory.withdraw(upgradeKey, next.material, next.bars)) return false;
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
    const ambient = this.ambient?.snapshot();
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
      ...(ambient ? { ambient } : {}),
      ...(this.world.starterDeck
        ? {
          damagedCannons: bowCannonIds.filter((id) => this.damagedCannons.has(id)),
          ...(this.forwardCannons.size
            ? { forwardCannons: bowCannonIds.filter((id) => this.forwardCannons.has(id)) }
            : {}),
          unloadingProgress: this.unloadingProgress,
        }
        : {}),
    };
  }

  restore(saved: MiningSnapshot): void {
    const level = collectorLevel(saved.collectorLevel, this.collectorNorth);
    const damaged = saved.damagedCannons ?? (this.world.starterDeck ? bowCannonIds : []);
    const forward = saved.forwardCannons ?? [];
    const progress = saved.unloadingProgress ?? 0;
    const inbound =
      saved.version === 3 ? saved.inbound : saved.inbound === null ? [] : [saved.inbound];
    if (
      (saved.version !== 1 && saved.version !== 2 && saved.version !== 3) ||
      (saved.cannon.version !== Math.min(saved.version, 2) &&
        !(
          saved.version === 3 &&
          this.collectorNorth &&
          (saved.cannon.version === 3 || saved.cannon.version === 4)
        )) ||
      (saved.version === 1 && saved.oreCarrier !== undefined) ||
      (saved.ambient !== undefined && (!this.ambient || saved.version !== 3)) ||
      !Number.isInteger(saved.collectorLevel) ||
      !level ||
      typeof saved.collectorEnabled !== 'boolean' ||
      (saved.version !== 3 && typeof saved.cannonFirst !== 'boolean') ||
      !Array.isArray(saved.buffer) ||
      !Array.isArray(saved.delivered) ||
      !Array.isArray(inbound) ||
      (!this.collectorNorth && saved.buffer.length + inbound.length > level.capacity) ||
      !Array.isArray(damaged) ||
      damaged.some((id) => typeof id !== 'string' || !isBowCannonId(id)) ||
      new Set(damaged).size !== damaged.length ||
      !Array.isArray(forward) ||
      forward.some((id) => typeof id !== 'string' || !isBowCannonId(id)) ||
      new Set(forward).size !== forward.length ||
      (!this.world.starterDeck && (damaged.length > 0 || forward.length > 0 || progress !== 0)) ||
      !Number.isFinite(progress) ||
      progress < 0 ||
      progress >= unloadItemSeconds ||
      (progress > 0 && (!saved.buffer.length || saved.carrying))
    )
      throw new Error('Invalid collector save');
    const carrier = saved.version === 1 ? (saved.carrying ? 'callum' : null) : saved.oreCarrier;
    if (
      (saved.carrying && carrier !== 'callum' && carrier !== 'pip') ||
      (!saved.carrying && carrier !== null)
    )
      throw new Error('Invalid mining carrier');
    const cannon = MiningCannon.fromSnapshot(
      this.universe,
      this.inventory,
      saved.cannon,
      this.collectorNorth,
    );
    this.ambient?.restore(saved.ambient);
    const collected = new Set([...cannon.collectedIds, ...(this.ambient?.heldIds ?? [])]);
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
      saved.delivered.some((id) => this.ambient?.material(id) !== undefined) ||
      new Set(inbound).size !== inbound.length ||
      inbound.some((id) => !debris.has(id) && !this.ambient?.available(id)) ||
      (saved.carrying !== null && typeof saved.carrying !== 'string') ||
      (saved.cannon.upgrade && saved.collectorUpgrade) ||
      (saved.carrying &&
        (saved.cannon.upgrade?.stage === 'carrying' ||
          saved.collectorUpgrade?.stage === 'carrying'))
    )
      throw new Error('Invalid mining custody');
    const upgrade = saved.collectorUpgrade;
    if (upgrade) {
      const next = collectorLevel(saved.collectorLevel + 1, this.collectorNorth);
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
      if (
        upgrade.stage === 'reserved' &&
        !this.inventory.reserve(upgradeKey, next.material, next.bars)
      )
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
    this.damagedCannons = new Set(damaged);
    this.forwardCannons = new Set(forward);
    this.unloadingProgress = progress;
    this.power = zeroPower;
  }
}
