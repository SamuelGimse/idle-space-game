import {
  cannonLevel,
  cannonLevels,
  cannonMaxLevel,
} from '../content/miningCannonCatalog.ts';
import type {
  Inventory,
  MaterialId,
} from './inventory.ts';
import type {
  FloorTile,
} from './ship.ts';
import {
  cometContainsSeeds,
  hashCoordinates,
  isRichAsteroid,
  type SpaceTarget,
  type SpaceTargetId,
  type Universe,
} from './universe.ts';

const projectileSpeed = 320;
const fragmentDrag = 0.8;
const maxFragments = 4096;
const maxProjectiles = 32;
const firstComet = 'sector:0:0:comet';
export const cometIceYield = 8;
const fixedStep = 1 / 30;
const epsilon = 1e-8;
export const miningImpactLifetime = 0.55;

export type MiningImpact = {
  readonly id: number;
  readonly targetId: SpaceTargetId;
  readonly position: FloorTile;
  readonly age: number;
  readonly shattered: boolean;
  readonly ice?: true;
};

type Projectile = {
  readonly id: number;
  readonly targetId: SpaceTargetId;
  readonly position: FloorTile;
  readonly velocity: FloorTile;
  readonly remainingRange: number;
  readonly damage: number;
};

type Fragment = {
  readonly id: string;
  readonly parentId: SpaceTargetId;
  readonly ordinal: number;
  readonly quantity: 1;
  readonly captureAnchor?: FloorTile;
  readonly position: FloorTile;
  readonly velocity: FloorTile;
};

type Upgrade = {
  readonly targetLevel: number;
  readonly stage: 'reserved' | 'carrying' | 'working';
  readonly progressSeconds: number;
};

type FiringDirection = 'east' | 'south' | FloorTile | null;
type ShotClearance = (end: FloorTile) => boolean;

function forwardProjection(direction: FiringDirection, x: number, y: number): number {
  if (direction === 'east') return x;
  if (direction === 'south') return y;
  return direction ? x * direction.x + y * direction.y : 1;
}

export type CannonSnapshot = {
  readonly version: 1 | 2 | 3 | 4;
  readonly level: number;
  readonly automatic: boolean;
  readonly cooldown: number;
  readonly nextShotId: number;
  readonly damage: readonly (readonly [SpaceTargetId, number])[];
  readonly emitted: readonly (readonly [SpaceTargetId, number])[];
  readonly retired?: readonly (readonly [SpaceTargetId, number])[];
  readonly projectiles: readonly Projectile[];
  readonly fragments: readonly Fragment[];
  readonly collected: readonly string[];
  readonly upgrade: Upgrade | null;
  readonly mountCooldowns?: readonly (readonly [string, number])[];
};

export type CannonTuning = ReturnType<typeof cannonLevel> & {
  readonly targetId?: string;
  readonly mineral?: MaterialId;
  readonly beam?: boolean;
  readonly wreck?: boolean;
};

export type CannonContext = {
  readonly tuning?: Partial<CannonTuning>;
  readonly muzzle: FloorTile;
  readonly operational: boolean;
  readonly grantedWatts: number;
  readonly southFacing?: boolean;
  readonly eastFacing?: boolean;
  readonly forward?: FloorTile;
  readonly clearShot?: ShotClearance;
  readonly capture?: {
    ids: readonly string[];
    intake: FloorTile;
    anchor?: FloorTile;
    speed: number;
    routes?: Readonly<Record<string, { intake: FloorTile; speed: number }>>;
  };
  readonly mountId?: string;
};

function compareId(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function gap(point: FloorTile, target: SpaceTarget): number {
  return Math.max(
    0,
    Math.hypot(target.position.x - point.x, target.position.y - point.y) - target.radius,
  );
}

function validPoint(point: FloorTile): boolean {
  return (
    !!point &&
    Number.isFinite(point.x) &&
    Number.isFinite(point.y) &&
    Math.abs(point.x) <= 4_100_000_000 &&
    Math.abs(point.y) <= 4_100_000_000
  );
}

function maximumHealth(target: SpaceTarget, expanded = false): number {
  return target.kind === 'comet'
    ? 2
    : expanded && isRichAsteroid(target)
      ? target.stock * 2
      : Math.ceil(target.stock / 2);
}

function seedComet(id: SpaceTargetId): boolean {
  return id === firstComet || cometContainsSeeds(id);
}

function fragmentYield(target: SpaceTarget): number {
  return target.kind === 'comet' ? cometIceYield + Number(seedComet(target.id)) : target.stock;
}

function fragmentId(parentId: string, ordinal: number): string {
  return 'fragment:' + parentId + ':' + ordinal;
}

export function fragmentSource(id: string): SpaceTargetId | undefined {
  return /^fragment:(.+):(\d+)$/.exec(id)?.[1];
}

function reservationId(level: number): string {
  return 'cannon-upgrade-' + level;
}

function copyMotion<
  T extends { position: FloorTile; velocity: FloorTile; captureAnchor?: FloorTile },
>(item: T): T {
  return {
    ...item,
    position: { ...item.position },
    velocity: { ...item.velocity },
    ...(item.captureAnchor ? { captureAnchor: { ...item.captureAnchor } } : {}),
  };
}

/** Earliest swept-circle contact, including grazing and initial overlap. */
export function projectileContact(
  start: FloorTile,
  end: FloorTile,
  center: FloorTile,
  radius: number,
): number {
  const x = start.x - center.x;
  const y = start.y - center.y;
  const outside = x * x + y * y - radius * radius;
  if (outside <= 0) return 0;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const squared = dx * dx + dy * dy;
  if (squared === 0) return Infinity;
  const dot = x * dx + y * dy;
  const discriminant = dot * dot - squared * outside;
  if (dot >= 0 || discriminant < 0) return Infinity;
  const fraction = (-dot - Math.sqrt(discriminant)) / squared;
  return fraction >= 0 && fraction <= 1 ? fraction : Infinity;
}

/** Isolated Phase 5 model. The session must supply real power and an exterior muzzle. */
export class MiningCannon {
  onImpact: ((impact: MiningImpact) => void) | null = null;
  private currentLevel = 1;
  private automatic = true;
  private cooldown = 0;
  private readonly mountCooldowns = new Map<string, number>();
  extractionAllowed: (target: SpaceTarget) => boolean = () => true;
  targetPreference: (target: SpaceTarget) => number = () => 0;
  onMountShot: (id: string) => void = () => undefined;
  onBeam: (id: string, seconds: number) => void = () => undefined;
  private beamSegments: { from: FloorTile; to: FloorTile; pulse: boolean }[] = [];
  get beams() {
    return this.beamSegments;
  }
  private nextShotId = 1;
  private readonly damage = new Map<SpaceTargetId, number>();
  private readonly emitted = new Map<SpaceTargetId, number>();
  private readonly retired = new Map<SpaceTargetId, number>();
  private retiredTotal = 0;
  private shots: Projectile[] = [];
  private debris: Fragment[] = [];
  private visibleImpacts: MiningImpact[] = [];
  private collected = new Set<string>();
  private pending: Upgrade | null = null;

  private readonly universe: Universe;
  private readonly inventory: Inventory;
  private readonly expanded: boolean;

  constructor(universe: Universe, inventory: Inventory, expanded = false) {
    this.universe = universe;
    this.inventory = inventory;
    this.expanded = expanded;
  }

  get level(): number {
    return this.currentLevel;
  }

  get settings() {
    return cannonLevel(this.level, this.expanded);
  }

  get maxLevel(): number {
    return cannonMaxLevel(this.expanded);
  }

  get nextUpgrade() {
    return this.level < this.maxLevel ? cannonLevel(this.level + 1, this.expanded) : null;
  }

  get recharge(): number {
    return 1 - this.cooldown / this.settings.cooldownSeconds;
  }

  get cooldownRemaining(): number {
    return this.cooldown;
  }

  get automaticEnabled(): boolean {
    return this.automatic;
  }

  get upgrade(): Upgrade | null {
    return this.pending ? { ...this.pending } : null;
  }

  get projectiles(): readonly Projectile[] {
    return this.shots.map(copyMotion);
  }

  get fragments(): readonly Fragment[] {
    return this.debris.map(copyMotion);
  }

  get impacts(): readonly MiningImpact[] {
    return this.visibleImpacts;
  }

  setAutomatic(enabled: boolean): void {
    this.automatic = enabled;
  }

  private canHit(target: SpaceTarget | undefined): target is SpaceTarget {
    return (
      target?.kind === 'asteroid' ||
      (this.expanded && (target?.kind === 'comet' || target?.kind === 'wreck'))
    );
  }

  private yieldsFragments(target: SpaceTarget): boolean {
    return (
      target.kind === 'asteroid' ||
      (this.expanded && (target.kind === 'wreck' || target.kind === 'comet'))
    );
  }

  hasReleasedSeed(id: SpaceTargetId): boolean {
    return seedComet(id) && (this.emitted.has(id) || this.retired.has(id));
  }

  cometFragmentMaterial(id: string): 'frozenSeeds' | 'waterIce' {
    const source = fragmentSource(id);
    return source && seedComet(source) && id === fragmentId(source, 0) ? 'frozenSeeds' : 'waterIce';
  }

  breakComet(id: SpaceTargetId, source: FloorTile): boolean {
    const comet = this.universe.target(id);
    if (!this.expanded || comet?.kind !== 'comet' || !validPoint(source)) return false;
    const quantity = fragmentYield(comet);
    if (this.activeFragments + quantity > maxFragments) return false;
    if (!this.universe.consume(id)) return false;
    this.damage.delete(id);
    const dx = source.x - comet.position.x;
    const dy = source.y - comet.position.y;
    const distance = Math.hypot(dx, dy);
    const direction = distance > epsilon ? { x: dx / distance, y: dy / distance } : { x: -1, y: 0 };
    const position = {
      x: comet.position.x + direction.x * (comet.radius + 4),
      y: comet.position.y + direction.y * (comet.radius + 4),
    };
    for (let ordinal = 0; ordinal < quantity; ordinal++) {
      this.emitFragment(id, ordinal, position, { x: direction.x * 30, y: direction.y * 30 });
    }
    this.emitted.set(id, quantity);
    return true;
  }

  private targetHealth(target: SpaceTarget): number {
    return this.universe.remaining(target.id)
      ? (this.damage.get(target.id) ?? maximumHealth(target, this.expanded))
      : 0;
  }

  health(id: SpaceTargetId): number | null {
    const target = this.universe.target(id);
    return this.canHit(target) ? this.targetHealth(target) : null;
  }

  healthBar(target: SpaceTarget): number | undefined {
    const health = this.damage.get(target.id);
    if (health !== undefined && this.universe.remaining(target.id))
      return health / maximumHealth(target, this.expanded);
    if (this.visibleImpacts.some((impact) => impact.shattered && impact.targetId === target.id))
      return 0;
    return undefined;
  }

  get collectedIds(): readonly string[] {
    return [...this.collected].sort(compareId);
  }

  get retiredDelivered(): number {
    return this.retiredTotal;
  }

  get activeFragments(): number {
    return this.debris.length + this.collected.size;
  }

  get fragmentCount(): number {
    return this.debris.length;
  }

  get debrisSources(): readonly { id: SpaceTargetId; count: number }[] {
    const counts = new Map<SpaceTargetId, number>();
    for (const fragment of this.debris)
      counts.set(fragment.parentId, (counts.get(fragment.parentId) ?? 0) + 1);
    return [...counts.entries()].map(([id, count]) => ({ id, count }));
  }

  get shotSequence(): number {
    return this.nextShotId;
  }

  /** Compact delivered batches, retaining their ordinal prefix for later hits. */
  retireDelivered(id: string, delivered: ReadonlySet<string>): readonly string[] {
    const parent = fragmentSource(id);
    if (!parent) return [];
    const quantity = this.emitted.get(parent);
    if (!quantity) return [];
    const retired = this.retired.get(parent) ?? 0;
    const ids = Array.from({ length: quantity - retired }, (_, ordinal) =>
      fragmentId(parent, retired + ordinal));
    if (!ids.every((entry) => this.collected.has(entry) && delivered.has(entry))) return [];
    for (const entry of ids) this.collected.delete(entry);
    this.emitted.delete(parent);
    this.retired.set(parent, quantity);
    this.retiredTotal += quantity - retired;
    return ids;
  }

  mountReady(id: string, dt: number, tuning?: Partial<CannonTuning>): boolean {
    return !!tuning?.beam || (this.mountCooldowns.get(id) ?? 0) <= dt + epsilon;
  }

  wantsPower(
    muzzle: FloorTile,
    direction: FiringDirection = null,
    clearShot?: ShotClearance,
    tuning?: Partial<CannonTuning>,
  ): boolean {
    return (
      this.automatic &&
      !this.pending &&
      !!this.nearest(muzzle, direction, clearShot, tuning?.range, tuning)
    );
  }

  aimVector(
    muzzle: FloorTile,
    direction: FiringDirection,
    clearShot?: ShotClearance,
    tuning?: Partial<CannonTuning>,
  ): FloorTile | undefined {
    if (!this.automatic || this.pending) return undefined;
    const target = this.nearest(muzzle, direction, clearShot, tuning?.range, tuning);
    return target
      ? { x: target.position.x - muzzle.x, y: target.position.y - muzzle.y }
      : undefined;
  }

  private nearest(
    muzzle: FloorTile,
    direction: FiringDirection,
    clearShot?: ShotClearance,
    range = this.settings.range,
    selection?: Partial<CannonTuning>,
  ): SpaceTarget | undefined {
    return this.universe
      .around(muzzle, range)
      .filter(
        (target) =>
          this.canHit(target) &&
          (selection?.wreck ? target.kind === 'wreck' : target.kind !== 'wreck') &&
          (!selection?.targetId || target.id === selection.targetId) &&
          (!selection?.mineral ||
            (target.kind === 'comet' ? 'waterIce' : (target.mineral ?? target.ore ?? 'ironOre')) ===
              selection.mineral) &&
          this.extractionAllowed(target) &&
          this.targetHealth(target) > 0 &&
          !this.universe.hasExtractionReservation(target.id) &&
          forwardProjection(
            direction,
            target.position.x - muzzle.x,
            target.position.y - muzzle.y,
          ) >= 0 &&
          gap(muzzle, target) <= range &&
          (!this.yieldsFragments(target) ||
            this.activeFragments +
              (target.kind === 'comet'
                ? fragmentYield(target)
                : this.universe.remaining(target.id)) <=
              maxFragments) &&
          (!clearShot || clearShot(this.shotEnd(muzzle, target.position, target))),
      )
      .sort(
        (a, b) =>
          this.targetPreference(a) - this.targetPreference(b) ||
          gap(muzzle, a) - gap(muzzle, b) ||
          compareId(a.id, b.id),
      )[0];
  }

  private shotEnd(start: FloorTile, end: FloorTile, target: SpaceTarget): FloorTile {
    const fraction = Math.min(1, projectileContact(start, end, target.position, target.radius));
    return {
      x: start.x + (end.x - start.x) * fraction,
      y: start.y + (end.y - start.y) * fraction,
    };
  }

  private fire(
    muzzle: FloorTile,
    target: SpaceTarget,
    direction: FiringDirection,
    clearShot?: ShotClearance,
    settings = this.settings,
  ): void {
    this.cooldown = settings.cooldownSeconds;
    const count = Math.min(settings.salvo, maxProjectiles - this.shots.length);
    for (let index = 0; index < count && this.nextShotId < Number.MAX_SAFE_INTEGER; index++) {
      this.fireShot(muzzle, target, direction, settings, clearShot);
    }
  }

  private fireShot(
    muzzle: FloorTile,
    target: SpaceTarget,
    direction: FiringDirection,
    settings: ReturnType<typeof cannonLevel>,
    clearShot?: ShotClearance,
  ): void {
    const id = this.nextShotId++;
    const random = hashCoordinates(id, this.level, 43) / 4294967296;
    const spread = ((random * 2 - 1) * settings.spreadDegrees * Math.PI) / 180;
    const bearing = Math.atan2(target.position.y - muzzle.y, target.position.x - muzzle.x);
    let aim = bearing + spread;
    if (forwardProjection(direction, Math.cos(aim), Math.sin(aim)) <= 0) return;
    if (clearShot) {
      const end = {
        x: muzzle.x + Math.cos(aim) * settings.range,
        y: muzzle.y + Math.sin(aim) * settings.range,
      };
      // A miss may pass the target, but the launch must still clear the hull.
      if (!clearShot(this.shotEnd(muzzle, end, target))) aim = bearing;
    }
    this.shots.push({
      id,
      targetId: target.id,
      position: { ...muzzle },
      velocity: { x: Math.cos(aim) * projectileSpeed, y: Math.sin(aim) * projectileSpeed },
      remainingRange: settings.range,
      damage: settings.damage,
    });
  }

  private emitFragment(
    parentId: SpaceTargetId,
    ordinal: number,
    position: FloorTile,
    velocity: FloorTile,
  ): void {
    this.debris.push({
      id: fragmentId(parentId, ordinal),
      parentId,
      ordinal,
      quantity: 1,
      position,
      velocity,
    });
  }

  private hit(target: SpaceTarget, shot: Projectile, impact: FloorTile): void {
    if (!this.canHit(target) || this.universe.hasExtractionReservation(target.id)) return;
    const health = this.targetHealth(target);
    if (health <= 0) return;
    const remainingHealth = health - shot.damage > epsilon ? health - shot.damage : 0;
    const progressive = this.expanded && target.kind === 'asteroid';
    if (remainingHealth > 0 && !progressive) {
      this.damage.set(target.id, remainingHealth);
      return;
    }
    if (target.kind === 'comet') {
      this.breakComet(target.id, impact);
      return;
    }
    const stock = this.universe.remaining(target.id);
    const emitted = this.emitted.get(target.id) ?? this.retired.get(target.id) ?? 0;
    const fraction = 1 - remainingHealth / maximumHealth(target, this.expanded);
    // Include earlier drops, but exclude ore taken by other miners. Whole units accrue
    // with lost health; keep the final unit inside until the asteroid is destroyed.
    const quantity =
      remainingHealth === 0
        ? stock
        : Math.max(
          0,
          Math.min(stock - 1, Math.floor((stock + emitted) * fraction + epsilon) - emitted),
        );
    // Defer the entire hit if its drops will not fit; never damage away unregistered ore.
    if (this.debris.length + this.collected.size + quantity > maxFragments) return;
    const dx = impact.x - target.position.x;
    const dy = impact.y - target.position.y;
    const bearing = Math.atan2(dy, dx);
    for (let index = 0; index < quantity; index++) {
      const ordinal = emitted + index;
      const spread = hashCoordinates(shot.id, ordinal, 430) / 4294967296;
      const angle = progressive ? bearing + (spread - 0.5) * Math.PI : spread * Math.PI * 2;
      const speed = 20 + (hashCoordinates(shot.id, ordinal, 431) / 4294967296) * 30;
      if (!this.universe.consume(target.id)) throw new Error('Inconsistent asteroid stock');
      this.emitFragment(
        target.id,
        ordinal,
        progressive
          ? {
            x: target.position.x + Math.cos(bearing) * (target.radius + 4),
            y: target.position.y + Math.sin(bearing) * (target.radius + 4),
          }
          : { ...target.position },
        {
          x: Math.cos(angle) * speed,
          y: Math.sin(angle) * speed,
        },
      );
    }
    if (remainingHealth > 0) this.damage.set(target.id, remainingHealth);
    else this.damage.delete(target.id);
    if (quantity > 0) this.emitted.set(target.id, emitted + quantity);
  }

  private advanceShot(shot: Projectile, dt: number): Projectile | null {
    const distance = Math.min(shot.remainingRange, projectileSpeed * dt);
    const start = shot.position;
    const end = {
      x: start.x + (shot.velocity.x * distance) / projectileSpeed,
      y: start.y + (shot.velocity.y * distance) / projectileSpeed,
    };
    const candidates = this.universe.inBounds({
      x: Math.min(start.x, end.x),
      y: Math.min(start.y, end.y),
      width: Math.abs(end.x - start.x),
      height: Math.abs(end.y - start.y),
    });
    let closest: SpaceTarget | undefined;
    let contact = Infinity;
    for (const target of candidates) {
      const fraction = projectileContact(start, end, target.position, target.radius);
      if (
        fraction <= 1 &&
        (fraction < contact || (fraction === contact && closest && target.id < closest.id))
      ) {
        closest = target;
        contact = fraction;
      }
    }
    if (closest) {
      const impact = {
        x: start.x + (end.x - start.x) * contact,
        y: start.y + (end.y - start.y) * contact,
      };
      this.hit(closest, shot, impact);
      if (this.canHit(closest)) {
        const effect: MiningImpact = {
          id: shot.id,
          targetId: closest.id,
          position: impact,
          age: 0,
          shattered: this.targetHealth(closest) === 0,
          ...(closest.kind === 'comet' ? { ice: true } : {}),
        };
        this.visibleImpacts.push(effect);
        this.onImpact?.(effect);
      }
      return null;
    }
    const remainingRange = shot.remainingRange - distance;
    return remainingRange <= epsilon ? null : { ...shot, position: end, remainingRange };
  }

  private advanceFragments(dt: number, capture?: CannonContext['capture']): string[] {
    const decay = Math.exp(-fragmentDrag * dt);
    const travel = (1 - decay) / fragmentDrag;
    const captured: string[] = [];
    const selected = new Set(capture?.ids);
    this.debris = this.debris.flatMap((fragment) => {
      const { captureAnchor, ...freeFragment } = fragment;
      if (capture && selected.has(fragment.id)) {
        const receiver = capture.routes?.[fragment.id] ?? capture;
        // Keep an engaged pull in the ship's moving frame, as ambient scrap does.
        const position =
          capture.anchor && captureAnchor
            ? {
              x: fragment.position.x + capture.anchor.x - captureAnchor.x,
              y: fragment.position.y + capture.anchor.y - captureAnchor.y,
            }
            : fragment.position;
        const dx = receiver.intake.x - position.x;
        const dy = receiver.intake.y - position.y;
        const distance = Math.hypot(dx, dy);
        const current = Math.hypot(fragment.velocity.x, fragment.velocity.y);
        const speed = Math.min(receiver.speed, current + dt * 24);
        if (distance <= speed * dt + epsilon) {
          captured.push(fragment.id);
          this.collected.add(fragment.id);
          return [];
        }
        const velocity = { x: (dx / distance) * speed, y: (dy / distance) * speed };
        return [
          {
            ...freeFragment,
            ...(capture.anchor ? { captureAnchor: { ...capture.anchor } } : {}),
            position: {
              x: position.x + velocity.x * dt,
              y: position.y + velocity.y * dt,
            },
            velocity,
          },
        ];
      }
      return [
        {
          ...freeFragment,
          position: {
            x: fragment.position.x + fragment.velocity.x * travel,
            y: fragment.position.y + fragment.velocity.y * travel,
          },
          velocity: { x: fragment.velocity.x * decay, y: fragment.velocity.y * decay },
        },
      ];
    });
    return captured;
  }

  tick(dt: number, context: CannonContext): string[] {
    if (!Number.isFinite(dt) || dt <= 0 || dt > fixedStep + epsilon)
      throw new Error('Cannon requires a fixed simulation step');
    this.beamSegments = [];
    const settings = { ...this.settings, ...context.tuning };
    const captured = this.advanceFragments(dt, context.capture);
    this.visibleImpacts = this.visibleImpacts.flatMap((impact) => {
      const age = impact.age + dt;
      return age < miningImpactLifetime ? [{ ...impact, age }] : [];
    });
    this.shots = this.shots.flatMap((shot) => {
      const next = this.advanceShot(shot, dt);
      return next ? [next] : [];
    });
    if (
      !context.operational ||
      !this.automatic ||
      this.pending ||
      !validPoint(context.muzzle) ||
      !Number.isFinite(context.grantedWatts) ||
      context.grantedWatts < settings.watts
    )
      return captured;
    for (const [id, cooldown] of this.mountCooldowns)
      this.mountCooldowns.set(id, Math.max(0, cooldown - dt));
    if (context.mountId && !settings.beam) {
      if ((this.mountCooldowns.get(context.mountId) ?? 0) > epsilon) {
        this.cooldown = Math.min(
          this.settings.cooldownSeconds,
          Math.max(0, ...this.mountCooldowns.values()),
        );
        return captured;
      }
    } else if (!settings.beam) {
      this.cooldown = Math.max(0, this.cooldown - dt);
      if (this.cooldown > epsilon) return captured;
    }
    const facing =
      context.forward ?? (context.eastFacing ? 'east' : context.southFacing ? 'south' : null);
    const target = this.nearest(
      context.muzzle,
      facing,
      context.clearShot,
      settings.range,
      settings,
    );
    if (target && this.nextShotId < Number.MAX_SAFE_INTEGER) {
      if (settings.beam) {
        const to = this.shotEnd(context.muzzle, target.position, target);
        const shot = {
          id: this.nextShotId++,
          targetId: target.id,
          position: context.muzzle,
          velocity: { x: 0, y: 0 },
          remainingRange: settings.range,
          damage: settings.damage * dt,
        };
        this.hit(target, shot, to);
        this.beamSegments.push({ from: context.muzzle, to, pulse: false });
        if (context.mountId) this.onBeam(context.mountId, dt);
      } else this.fire(context.muzzle, target, facing, context.clearShot, settings);
      if (context.mountId) this.mountCooldowns.set(context.mountId, settings.cooldownSeconds);
      if (context.mountId && !settings.beam) this.onMountShot(context.mountId);
    }
    if (context.mountId)
      this.cooldown = Math.min(
        this.settings.cooldownSeconds,
        Math.max(0, ...this.mountCooldowns.values()),
      );
    return captured;
  }

  /** Legacy jobs reserve for a worker; compact purchases can apply immediately. */
  requestUpgrade(operational: boolean, instant = false): boolean {
    const next = this.nextUpgrade;
    if (!operational || this.pending || !next) return false;
    if (!this.inventory.reserve(reservationId(next.level), next.upgradeMaterial, next.upgradeBars))
      return false;
    if (instant) {
      if (
        !this.inventory.withdraw(reservationId(next.level), next.upgradeMaterial, next.upgradeBars)
      )
        return false;
      this.currentLevel = next.level;
      this.cooldown = Math.min(this.cooldown, next.cooldownSeconds);
      return true;
    }
    this.pending = { targetLevel: next.level, stage: 'reserved', progressSeconds: 0 };
    return true;
  }

  cancelUpgrade(): boolean {
    if (this.pending?.stage !== 'reserved') return false;
    this.inventory.release(reservationId(this.pending.targetLevel));
    this.pending = null;
    return true;
  }

  /** Called at the actual storage pickup, never at order creation. */
  pickupUpgrade(): boolean {
    const upgrade = this.pending;
    if (upgrade?.stage !== 'reserved') return false;
    const next = cannonLevel(upgrade.targetLevel, this.expanded);
    if (!this.inventory.withdraw(reservationId(next.level), next.upgradeMaterial, next.upgradeBars))
      return false;
    this.pending = { ...upgrade, stage: 'carrying' };
    return true;
  }

  /** Called only after the same carrier reaches the upgrade station. */
  deliverUpgrade(): boolean {
    if (this.pending?.stage !== 'carrying') return false;
    this.pending = { ...this.pending, stage: 'working' };
    return true;
  }

  /** The work scheduler supplies time spent working at the station, not wall time. */
  workUpgrade(dt: number): boolean {
    if (this.pending?.stage !== 'working' || !Number.isFinite(dt) || dt <= 0) return false;
    const next = cannonLevel(this.pending.targetLevel, this.expanded);
    const progressSeconds = this.pending.progressSeconds + dt;
    if (progressSeconds + epsilon < next.upgradeSeconds) {
      this.pending = { ...this.pending, progressSeconds };
      return false;
    }
    this.currentLevel = next.level;
    this.cooldown = Math.min(this.cooldown, next.cooldownSeconds);
    this.pending = null;
    return true;
  }

  snapshot(): CannonSnapshot {
    return {
      version: this.expanded ? 4 : 2,
      level: this.level,
      automatic: this.automatic,
      cooldown: this.cooldown,
      nextShotId: this.nextShotId,
      damage: [...this.damage.entries()]
        .filter(([id]) => this.universe.remaining(id) > 0)
        .sort(([a], [b]) => compareId(a, b)),
      emitted: [...this.emitted.entries()].sort(([a], [b]) => compareId(a, b)),
      retired: [...this.retired.entries()].sort(([a], [b]) => compareId(a, b)),
      projectiles: this.projectiles,
      fragments: this.fragments,
      collected: this.collectedIds,
      upgrade: this.upgrade,
      ...(this.mountCooldowns.size ? { mountCooldowns: [...this.mountCooldowns] } : {}),
    };
  }

  /** Restore into a detached session after Universe and Inventory have been restored. */
  static fromSnapshot(
    universe: Universe,
    inventory: Inventory,
    saved: CannonSnapshot,
    expanded = false,
  ) {
    const cannon = new MiningCannon(universe, inventory, expanded);
    const settings = cannonLevel(saved.level, expanded);
    const cooldownLimit =
      expanded && saved.version < 3
        ? (cannonLevels[saved.level - 1]?.cooldownSeconds ??
          2 + 1 / (1 + (saved.level - cannonLevels.length) * 0.12))
        : settings.cooldownSeconds;
    if (
      (saved.version !== 1 &&
        saved.version !== 2 &&
        (!expanded || (saved.version !== 3 && saved.version !== 4))) ||
      (saved.version === 1 && saved.retired !== undefined) ||
      (saved.version !== 1 && !Array.isArray(saved.retired)) ||
      (saved.retired?.length ?? 0) > 100_000 ||
      typeof saved.automatic !== 'boolean' ||
      !Number.isFinite(saved.cooldown) ||
      saved.cooldown < 0 ||
      saved.cooldown > cooldownLimit ||
      !Number.isSafeInteger(saved.nextShotId) ||
      saved.nextShotId < 1 ||
      !Array.isArray(saved.damage) ||
      !Array.isArray(saved.emitted) ||
      !Array.isArray(saved.projectiles) ||
      !Array.isArray(saved.fragments) ||
      !Array.isArray(saved.collected) ||
      saved.fragments.length + saved.collected.length > maxFragments ||
      saved.emitted.length > maxFragments ||
      saved.damage.length > 100_000 ||
      saved.projectiles.length > (expanded ? maxProjectiles : 8)
    )
      throw new Error('Invalid cannon save');
    for (const [id, health] of saved.damage) {
      const target = universe.target(id);
      if (
        !cannon.canHit(target) ||
        universe.remaining(id) <= 0 ||
        cannon.damage.has(id) ||
        !Number.isFinite(health) ||
        health <= 0 ||
        health >= maximumHealth(target, expanded)
      )
        throw new Error('Invalid mining target health');
      cannon.damage.set(id, health);
    }
    const validEmission = (id: SpaceTargetId, quantity: number): boolean => {
      const target = universe.target(id);
      if (
        !target ||
        !cannon.yieldsFragments(target) ||
        !Number.isSafeInteger(quantity) ||
        quantity <= 0 ||
        quantity > fragmentYield(target)
      )
        return false;
      const remaining = universe.remaining(id);
      if (remaining === 0) return true;
      return (
        saved.version === 4 &&
        expanded &&
        target.kind === 'asteroid' &&
        cannon.damage.has(id) &&
        quantity + remaining <= target.stock &&
        quantity <=
          Math.floor(
            target.stock * (1 - cannon.targetHealth(target) / maximumHealth(target, expanded)) +
              epsilon,
          )
      );
    };
    for (const [id, quantity] of saved.retired ?? []) {
      if (!validEmission(id, quantity) || cannon.retired.has(id))
        throw new Error('Invalid retired fragments');
      cannon.retired.set(id, quantity);
      cannon.retiredTotal += quantity;
    }
    let total = 0;
    for (const [id, quantity] of saved.emitted) {
      const target = universe.target(id);
      const retired = cannon.retired.get(id) ?? 0;
      if (
        !validEmission(id, quantity) ||
        cannon.emitted.has(id) ||
        (retired > 0 && (saved.version !== 4 || target?.kind !== 'asteroid')) ||
        quantity <= retired
      )
        throw new Error('Invalid emitted ore');
      cannon.emitted.set(id, quantity);
      total += quantity - retired;
    }
    const fragmentIds = new Set<string>();
    for (const fragment of saved.fragments) {
      if (
        fragment.quantity !== 1 ||
        !Number.isSafeInteger(fragment.ordinal) ||
        fragment.ordinal < (cannon.retired.get(fragment.parentId) ?? 0) ||
        fragment.ordinal >= (cannon.emitted.get(fragment.parentId) ?? 0) ||
        fragment.id !== fragmentId(fragment.parentId, fragment.ordinal) ||
        fragmentIds.has(fragment.id) ||
        !validPoint(fragment.position) ||
        (fragment.captureAnchor !== undefined && !validPoint(fragment.captureAnchor)) ||
        !validPoint(fragment.velocity) ||
        Math.hypot(fragment.velocity.x, fragment.velocity.y) > 90 + epsilon
      )
        throw new Error('Invalid fragment');
      fragmentIds.add(fragment.id);
    }
    for (const id of saved.collected) {
      const match = /^fragment:(.+):(\d+)$/.exec(id);
      const parentId = match?.[1] ?? '';
      const ordinal = Number(match?.[2]);
      if (
        !Number.isSafeInteger(ordinal) ||
        ordinal < (cannon.retired.get(parentId) ?? 0) ||
        ordinal >= (cannon.emitted.get(parentId) ?? 0) ||
        id !== fragmentId(parentId, ordinal) ||
        fragmentIds.has(id)
      )
        throw new Error('Invalid collected fragment');
      fragmentIds.add(id);
      cannon.collected.add(id);
    }
    if (total !== fragmentIds.size) throw new Error('Missing fragments');
    let previousId = 0;
    for (const shot of saved.projectiles) {
      if (
        !Number.isSafeInteger(shot.id) ||
        shot.id <= previousId ||
        shot.id >= saved.nextShotId ||
        !cannon.canHit(universe.target(shot.targetId)) ||
        !validPoint(shot.position) ||
        !validPoint(shot.velocity) ||
        Math.abs(Math.hypot(shot.velocity.x, shot.velocity.y) - projectileSpeed) > epsilon ||
        !Number.isFinite(shot.remainingRange) ||
        shot.remainingRange <= 0 ||
        shot.remainingRange > settings.range ||
        !Number.isSafeInteger(shot.damage) ||
        shot.damage < 1 ||
        shot.damage > settings.damage
      )
        throw new Error('Invalid projectile');
      previousId = shot.id;
    }
    if (saved.upgrade !== null) {
      const upgrade = saved.upgrade;
      const next = saved.level < cannon.maxLevel ? cannonLevel(saved.level + 1, expanded) : null;
      if (
        !next ||
        upgrade.targetLevel !== next.level ||
        !['reserved', 'carrying', 'working'].includes(upgrade.stage) ||
        !Number.isFinite(upgrade.progressSeconds) ||
        upgrade.progressSeconds < 0 ||
        upgrade.progressSeconds >= next.upgradeSeconds ||
        (upgrade.stage !== 'working' && upgrade.progressSeconds !== 0)
      )
        throw new Error('Invalid cannon upgrade');
      if (
        upgrade.stage === 'reserved' &&
        !inventory.reserve(reservationId(next.level), next.upgradeMaterial, next.upgradeBars)
      )
        throw new Error('Missing reserved upgrade material');
      cannon.pending = { ...upgrade };
    }
    cannon.currentLevel = saved.level;
    cannon.automatic = saved.automatic;
    cannon.cooldown =
      cooldownLimit === settings.cooldownSeconds
        ? saved.cooldown
        : settings.cooldownSeconds * (saved.cooldown / cooldownLimit);
    if (saved.mountCooldowns !== undefined) {
      if (!expanded || !Array.isArray(saved.mountCooldowns) || saved.mountCooldowns.length > 128)
        throw new Error('Invalid cannon mount cooldowns');
      for (const [id, cooldown] of saved.mountCooldowns) {
        if (
          typeof id !== 'string' ||
          !id.trim() ||
          cannon.mountCooldowns.has(id) ||
          !Number.isFinite(cooldown) ||
          cooldown < 0 ||
          cooldown > 60
        )
          throw new Error('Invalid cannon mount cooldown');
        cannon.mountCooldowns.set(id, cooldown);
      }
    }
    cannon.nextShotId = saved.nextShotId;
    cannon.shots = saved.projectiles.map(copyMotion);
    cannon.debris = saved.fragments.map(copyMotion);
    return cannon;
  }
}
