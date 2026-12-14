import {
  createHome,
} from '../content/home.ts';
import {
  simulationStep,
} from './clock.ts';
import {
  canOccupy,
  dockingGap,
  firstContact,
  hullRadius,
  inInteractionRange,
  nearestSafePosition,
  planFlight,
  safeFlight,
  targetGap,
} from './exploration.ts';
import {
  FluidFeed,
  type FluidFeedSave,
  fluidTankCapacity,
} from './fluidFeed.ts';
import {
  economicalRoutes,
  type NavigationEstimate,
  precisionApproach,
  solarExposure,
} from './navigationMethods.ts';
import type {
  FloorTile,
  Rectangle,
  Ship,
} from './ship.ts';
import {
  collisionParts,
  isShipTurn,
  miningMounts,
  orientedHull,
  rotateShipPoint,
  type ShipTurn,
} from './shipGeometry.ts';
import {
  type SpaceTarget,
  type SpaceTargetId,
  Universe,
} from './universe.ts';

const flightKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD'] as const;
const steeringKeys = ['KeyQ', 'KeyE'] as const;
export const acceleration = 32;
export const maximumSpeed = 96;
export const brakingAcceleration = 48;
const compactFlightMultiplier = 2;
const epsilon = 1e-7;
const solarArrayWatts = 100;
const starterBatteryCapacity = 2400;
const starterBatteryRate = 40;
const orbitSpeed = 86;
const orbitClearance = 70;
const orbitApproach = 300;
const cruiseDistance = 1150;
const cruiseClearance = 28;
const dockingClearance = 48;
const damagingContactSpeed = 23;
const turnClearance = 36;
const boostElectricSpeed = maximumSpeed * 1.4;
const boostedSpeed = maximumSpeed * 2.1;
const boostFuelPerSecond = 1 / 30;
const boostThrustBonus = 0.5;

type DriveStep = {
  readonly acceleration: number;
  readonly maximumSpeed: number;
  readonly fuel: number;
};

type PropulsionSave = {
  readonly auxiliaryElectricDrive?: boolean;
  readonly boostRequested?: boolean;
  readonly driveFuel?: FluidFeedSave;
  readonly fuelTankInstalled?: boolean;
  readonly fuelPipeInstalled?: boolean;
};

export type CruiseCourse = {
  heading: number;
  speed: number;
  obstacles: 'avoid' | 'stop';
  waypoint?: FloorTile;
};

function validCruise(course: CruiseCourse, speedLimit: number): boolean {
  return (
    !!course &&
    Number.isFinite(course.heading) &&
    course.heading >= 0 &&
    course.heading < 360 &&
    Number.isFinite(course.speed) &&
    course.speed >= 1 &&
    course.speed <= speedLimit &&
    (course.obstacles === 'avoid' || course.obstacles === 'stop') &&
    (course.waypoint === undefined || (course.obstacles === 'avoid' && pointValid(course.waypoint)))
  );
}
const zero = (): FloorTile => ({ x: 0, y: 0 });
const length = (point: FloorTile): number => Math.hypot(point.x, point.y);
const difference = (a: FloorTile, b: FloorTile): FloorTile => ({ x: a.x - b.x, y: a.y - b.y });
const scaled = (point: FloorTile, scale: number): FloorTile => ({
  x: point.x * scale,
  y: point.y * scale,
});
const plus = (a: FloorTile, b: FloorTile): FloorTile => ({ x: a.x + b.x, y: a.y + b.y });

function pointValid(point: FloorTile): boolean {
  return (
    !!point &&
    Number.isFinite(point.x) &&
    Number.isFinite(point.y) &&
    Math.abs(point.x) <= 4_000_000_000 &&
    Math.abs(point.y) <= 4_000_000_000
  );
}

function segmentBounds(start: FloorTile, end: FloorTile, radius: number): Rectangle {
  return {
    x: Math.min(start.x, end.x) - radius,
    y: Math.min(start.y, end.y) - radius,
    width: Math.abs(start.x - end.x) + radius * 2,
    height: Math.abs(start.y - end.y) + radius * 2,
  };
}

function segmentDistance(point: FloorTile, start: FloorTile, end: FloorTile): number {
  const delta = difference(end, start);
  const squared = delta.x ** 2 + delta.y ** 2;
  const relative = difference(point, start);
  const t = squared
    ? Math.max(0, Math.min(1, (relative.x * delta.x + relative.y * delta.y) / squared))
    : 0;
  return length(difference(point, plus(start, scaled(delta, t))));
}

export class ShipSystems {
  onArrival: ((name: string) => void) | null = null;
  solarEnabled = true;
  private manualControl = false;
  private autoDestination: SpaceTargetId | null = null;
  private orbitDestination: SpaceTargetId | null = null;
  private evaHold = false;
  private evaSolarDamaged = false;
  readonly universe: Universe;
  private autoRoute: FloorTile[] = [];
  private nextCourseCheck = 0;
  private turn: ShipTurn = 0;
  private angularVelocity = 0;
  private turnGoal: ShipTurn | null = null;
  private course: CruiseCourse | null = null;
  private courseStopsAtEnd = false;
  private location: FloorTile = zero();
  private motion: FloorTile = zero();
  private force: FloorTile = zero();
  private braking = false;
  private damaged = false;
  private repairSeconds = 0;
  private collisionCount = 0;
  private readonly pressed = new Set<string>();
  private geometry: Ship['rooms'];
  private readonly ship: Ship;
  private batteryCharge: number | null;
  private batteryWatts = 0;
  private batteryLoadWatts = 0;
  private auxiliaryElectricDrive = false;
  private boostRequested = false;
  private boostFuel: FluidFeed | null = null;
  private fuelTankInstalled = false;
  private fuelPipeInstalled = false;
  private readonly referenceHullMass: number;
  private readonly cargoMass: () => number;

  private readonly physicalMining: boolean;
  private readonly activeBow: () => FloorTile | undefined;

  constructor(
    ship: Ship = createHome(),
    physicalMining = false,
    cargoMass: () => number = () => 0,
    activeBow: () => FloorTile | undefined = () => miningMounts(ship)?.bow[0]?.muzzle,
  ) {
    this.universe = new Universe(ship.starterDeck === true);
    this.physicalMining = physicalMining;
    this.activeBow = activeBow;
    this.ship = ship;
    this.geometry = ship.rooms;
    this.referenceHullMass = Math.max(1, ship.floorTiles.length);
    this.cargoMass = cargoMass;
    this.batteryCharge = ship.starterDeck ? starterBatteryCapacity : null;
  }

  get manualRequested(): boolean {
    return this.manualControl;
  }

  set manualRequested(requested: boolean) {
    if (requested && (this.orbitDestination || this.course)) this.brake();
    this.manualControl = !this.evaHold && requested;
    if (!this.manualControl) this.releaseKeys();
  }

  get autoTarget(): SpaceTargetId | null {
    return this.autoDestination;
  }

  set autoTarget(target: SpaceTargetId | null) {
    this.autoDestination = this.evaHold ? null : target;
  }

  get cruiseCourse(): CruiseCourse | null {
    const course = this.course;
    if (!course) return null;
    return course.waypoint ? { ...course, waypoint: { ...course.waypoint } } : { ...course };
  }

  get evaLocked(): boolean {
    return this.evaHold;
  }

  canHoldForEva(allowOrbit = false): boolean {
    return (
      !this.manualRequested && (this.stopped || (allowOrbit && this.orbitDestination !== null))
    );
  }

  lockEva(allowOrbit = false): boolean {
    if (!this.canHoldForEva(allowOrbit)) return false;
    if (!this.orbitDestination) this.brake();
    this.evaHold = true;
    return true;
  }

  /** Reserve exclusive flight control while the normal drive brakes to a stop. */
  reserveEvaBraking(): boolean {
    if (this.evaHold || this.orbitDestination) return false;
    this.manualRequested = false;
    this.brake();
    this.evaHold = true;
    return true;
  }

  restoreEvaBraking(): boolean {
    if (this.manualRequested || this.autoTarget || this.orbitDestination || this.course)
      return false;
    if (!this.stopped && !this.braking) return false;
    return this.reserveEvaBraking();
  }

  unlockEva(): void {
    this.evaHold = false;
  }

  setEvaSolarDamage(damaged: boolean): void {
    this.evaSolarDamaged = damaged;
  }

  get position(): FloorTile {
    return { ...this.location };
  }
  get velocity(): FloorTile {
    return { ...this.motion };
  }
  get thrust(): FloorTile {
    return { ...this.force };
  }
  get speed(): number {
    return length(this.motion);
  }
  private get flightScale(): number {
    return this.ship.starterDeck ? compactFlightMultiplier : 1;
  }
  private get baseMaximumSpeed(): number {
    return maximumSpeed * this.flightScale;
  }
  private get brakingRate(): number {
    return brakingAcceleration * this.flightScale;
  }
  get enginesOn(): boolean {
    return length(this.force) > epsilon;
  }

  private get mass(): number {
    if (!this.ship.starterDeck) return this.referenceHullMass;
    // One floor tile and one carried inventory unit each add one normalized mass unit.
    return (
      Math.max(1, this.ship.floorTiles.length) +
      this.cargoMass() +
      (this.ship.exteriorEquipment ?? []).reduce(
        (mass, equipment) => mass + (equipment.width * equipment.height) / 256,
        0,
      )
    );
  }

  extraElectricDrives: () => number = () => 0;
  precisionPilot: () => number = () => 0;
  economicalPilot: () => number = () => 0;
  turningSpeed: () => number = () => 1;
  private nextTurn = 0;
  private chargingStop = false;
  private stationKeepTarget: SpaceTargetId | null = null;
  private routeEstimates: readonly NavigationEstimate[] = [];
  debrisWaypoint: (id: SpaceTargetId) => FloorTile | undefined = () => undefined;
  private sunlightSample: { time: number; x: number; y: number; value: number } | null = null;
  get navigation() {
    return { choices: this.routeEstimates, charging: this.chargingStop, sunlight: this.sunlight };
  }
  private get sunlight(): number {
    if (!this.ship.starterDeck) return 1;
    const sample = this.sunlightSample;
    if (
      sample &&
      sample.time === this.universe.time &&
      sample.x === this.location.x &&
      sample.y === this.location.y
    )
      return sample.value;
    const value = solarExposure(this.location, this.universe.around(this.location, 600));
    this.sunlightSample = {
      time: this.universe.time,
      x: this.location.x,
      y: this.location.y,
      value,
    };
    return value;
  }
  engineSpeed: () => { electric: number; boost: number } = () => ({ electric: 1, boost: 1 });
  burnExtraDrive: (seconds: number) => void = () => undefined;
  pilotEfficiency: () => number = () => 1;
  extraBoostDrives: () => number = () => 0;
  burnExtraBoost: (seconds: number) => void = () => undefined;
  private get electricDrives(): number {
    return (this.auxiliaryElectricDrive || this.boostFuel ? 2 : 1) + this.extraElectricDrives();
  }

  private get canInstallAuxiliaryDrive(): boolean {
    return (
      this.ship.starterDeck === true && !this.evaHold && this.stopped && this.electricDrives === 1
    );
  }

  get propulsion() {
    const mass = this.mass;
    const drive = this.driveStep(simulationStep, mass);
    return {
      electricDrives: this.electricDrives,
      mass,
      acceleration: drive.acceleration,
      maximumSpeed: drive.maximumSpeed,
      brakingAcceleration: this.brakingRate,
    };
  }

  installAuxiliaryElectricDrive(): boolean {
    if (!this.canInstallAuxiliaryDrive) return false;
    this.auxiliaryElectricDrive = true;
    return true;
  }

  installAuxiliaryBoostDrive(): boolean {
    if (!this.ship.starterDeck || this.evaHold || !this.stopped || this.boostFuel) return false;
    this.auxiliaryElectricDrive = false;
    this.boostFuel = new FluidFeed('driveFuel', 1, boostFuelPerSecond);
    return true;
  }

  get driveFuelFeed(): FluidFeed | null {
    return this.boostFuel;
  }

  get basicPropulsion() {
    const feed = this.boostFuel?.snapshot();
    return {
      auxiliary: this.boostFuel ? 'boost' : this.auxiliaryElectricDrive ? 'electric' : 'empty',
      tankInstalled: this.fuelTankInstalled,
      pipeInstalled: this.fuelPipeInstalled,
      pipeConnected: this.fuelPipeInstalled && !!feed?.connected,
      fuel: (feed?.tank ?? 0) + (feed?.machine ?? 0),
      canRefine: this.fuelTankInstalled && !!feed && feed.tank <= fluidTankCapacity - 1,
      boostRequested: this.boostRequested,
    };
  }

  installBasicFuelTank(): boolean {
    if (!this.boostFuel || this.evaHold || !this.stopped || this.fuelTankInstalled) return false;
    this.fuelTankInstalled = true;
    return true;
  }

  installBasicFuelPipe(): boolean {
    if (!this.fuelTankInstalled || this.evaHold || !this.stopped || this.fuelPipeInstalled)
      return false;
    this.fuelPipeInstalled = true;
    this.boostFuel?.setConnected(true);
    return true;
  }

  toggleDrivePipe(): boolean {
    if (!this.boostFuel || !this.fuelPipeInstalled || this.evaHold) return false;
    this.boostFuel.setConnected(!this.boostFuel.snapshot().connected);
    return true;
  }

  refineBasicDriveFuel(): boolean {
    if (!this.basicPropulsion.canRefine || this.evaHold) return false;
    return this.boostFuel?.fill('driveFuel', 1) === 1;
  }

  requestBoost(requested: boolean): boolean {
    if (!this.boostFuel || this.evaHold) return false;
    this.boostRequested = requested;
    return true;
  }

  private driveStep(dt: number, mass = this.mass): DriveStep {
    const engineAcceleration = (acceleration * this.flightScale * this.referenceHullMass) / mass;
    const baseSpeed = this.baseMaximumSpeed;
    const electricAcceleration =
      engineAcceleration * (this.electricDrives + this.extraBoostDrives() * boostThrustBonus);
    const requestedFuel = dt * boostFuelPerSecond * this.pilotEfficiency();
    const fuel = this.boostRequested
      ? Math.min(requestedFuel, this.boostFuel?.snapshot().machine ?? 0)
      : 0;
    if (fuel <= epsilon || !this.boostFuel?.canConsume(fuel)) {
      return {
        acceleration: electricAcceleration,
        maximumSpeed:
          this.extraBoostDrives() > 0
            ? Math.max(boostedSpeed * this.flightScale, baseSpeed * this.engineSpeed().boost)
            : this.boostFuel
              ? boostElectricSpeed * this.flightScale
              : Math.max(baseSpeed, baseSpeed * this.engineSpeed().electric),
        fuel: 0,
      };
    }
    return {
      acceleration:
        electricAcceleration + (engineAcceleration * boostThrustBonus * fuel) / requestedFuel,
      maximumSpeed: Math.max(boostedSpeed * this.flightScale, baseSpeed * this.engineSpeed().boost),
      fuel,
    };
  }

  private burnFuel(drive: DriveStep, velocityChange: number, dt: number): void {
    if (velocityChange > epsilon)
      this.burnExtraDrive(
        dt * this.pilotEfficiency() * Math.min(1, velocityChange / (drive.acceleration * dt)),
      );
    if (velocityChange > epsilon && this.extraBoostDrives() > 0)
      this.burnExtraBoost(
        dt * this.pilotEfficiency() * Math.min(1, velocityChange / (drive.acceleration * dt)),
      );
    if (drive.fuel > 0 && velocityChange > epsilon) {
      this.boostFuel?.consume(drive.fuel * Math.min(1, velocityChange / (drive.acceleration * dt)));
    }
  }

  extraSolarGeneration: () => number = () => 0;
  extraGeneration: () => number = () => 0;
  extraReserve: () => number = () => 0;
  settleExtra: (seconds: number, net: number) => void = () => undefined;
  get generation(): number {
    return (
      ((this.solarEnabled && !this.evaSolarDamaged ? solarArrayWatts : 0) +
        this.extraSolarGeneration()) *
        this.sunlight +
      this.extraGeneration() -
      this.extraSolarGeneration()
    );
  }
  get solarCapacity(): number {
    return solarArrayWatts + this.extraGeneration();
  }
  get electricalCapacity(): number {
    return this.solarCapacity + (this.batteryCharge === null ? 0 : starterBatteryRate);
  }
  get availablePower(): number {
    const reserve = Math.min(starterBatteryRate, (this.batteryCharge ?? 0) / simulationStep);
    return this.generation + reserve + this.extraReserve();
  }
  get battery() {
    if (this.batteryCharge === null) return null;
    return {
      percent: Math.round((this.batteryCharge * 100) / starterBatteryCapacity),
      watts: Math.round(this.batteryWatts),
    };
  }
  get batteryGauges() {
    if (this.batteryCharge === null) return null;
    const scale = this.electricalCapacity;
    return {
      generation: this.generation / scale,
      usage: this.batteryLoadWatts / scale,
      stored: this.batteryCharge / starterBatteryCapacity,
    };
  }
  settleBattery(seconds: number, solar: number, supplied: number): void {
    if (this.batteryCharge === null || !Number.isFinite(seconds) || seconds <= 0) return;
    const net = Math.max(-starterBatteryRate, Math.min(starterBatteryRate, solar - supplied));
    const next = Math.max(0, Math.min(starterBatteryCapacity, this.batteryCharge + net * seconds));
    this.batteryWatts = (next - this.batteryCharge) / seconds;
    this.batteryLoadWatts = supplied;
    this.batteryCharge = next;
    this.settleExtra(seconds, solar - supplied - this.batteryWatts);
  }
  get furnaceDamaged(): boolean {
    return this.damaged;
  }
  get furnacePowered(): boolean {
    return this.generation >= 60 && !this.damaged;
  }
  get repairProgress(): number {
    return this.repairSeconds / 8;
  }
  get collisions(): number {
    return this.collisionCount;
  }
  get stopped(): boolean {
    return (
      this.speed <= epsilon &&
      Math.abs(this.angularVelocity) <= epsilon &&
      this.turnGoal === null &&
      !this.autoTarget &&
      !this.stationKeepTarget &&
      !this.orbitDestination &&
      !this.course &&
      !this.braking &&
      (!this.manualRequested || this.pressed.size === 0)
    );
  }
  get hull() {
    return orientedHull(this.ship, this.turn);
  }

  get heading(): ShipTurn {
    return this.turn;
  }

  get waypoints(): readonly FloorTile[] {
    return this.autoRoute;
  }

  worldPoint(relative: FloorTile): FloorTile {
    return plus(this.location, rotateShipPoint(relative, this.turn));
  }

  turnShip(direction: -1 | 1): boolean {
    if (
      !this.ship.starterDeck ||
      !this.manualRequested ||
      this.evaHold ||
      this.universe.time < this.nextTurn
    )
      return false;
    if (!this.turningClear()) return false;
    this.turnGoal = (this.turn + direction + 4) % 4;
    this.nextTurn = this.universe.time + 0.3 / this.turningSpeed();
    return true;
  }

  private turningClear(): boolean {
    // Reserve the entire rotation sweep, including drift during the next step.
    const extent = hullRadius(collisionParts(this.ship)) + 2 + turnClearance + this.speed * 0.35;
    const nearby = this.universe.around(this.location, extent);
    if (
      nearby.some(
        (target) => length(difference(target.position, this.location)) <= extent + target.radius,
      )
    )
      return false;
    return true;
  }

  private steer(dt: number): void {
    const direction =
      Number(this.pressed.has('KeyD') || this.pressed.has('KeyE')) -
      Number(this.pressed.has('KeyA') || this.pressed.has('KeyQ'));
    if (direction) this.turnGoal = null;
    if (!direction && this.turnGoal === null && Math.abs(this.angularVelocity) <= epsilon) {
      this.angularVelocity = 0;
      return;
    }
    if (!this.turningClear()) {
      this.angularVelocity = 0;
      this.turnGoal = null;
      return;
    }
    const handling = Math.min(
      2,
      this.turningSpeed() * Math.sqrt(this.referenceHullMass / this.mass),
    );
    const rate = 0.5 * handling;
    const acceleration = handling;
    const distance = this.turnGoal === null ? 0 : ((this.turnGoal - this.turn + 6) % 4) - 2;
    const desired = direction
      ? direction * rate
      : Math.sign(distance) * Math.min(rate, Math.sqrt(2 * acceleration * Math.abs(distance)));
    const before = this.angularVelocity;
    this.angularVelocity += Math.max(
      -acceleration * dt,
      Math.min(acceleration * dt, desired - before),
    );
    const change = ((before + this.angularVelocity) * dt) / 2;
    if (this.turnGoal !== null && Math.abs(distance) <= Math.abs(change) + epsilon) {
      this.turn = this.turnGoal;
      this.angularVelocity = 0;
      this.turnGoal = null;
    } else this.turn = (this.turn + change + 4) % 4;
  }

  get orbitTarget(): SpaceTargetId | null {
    return this.orbitDestination;
  }

  get orbitPath(): { id: SpaceTargetId; radius: number } | null {
    const planet = this.orbitDestination ? this.target(this.orbitDestination) : undefined;
    return planet ? { id: planet.id, radius: this.orbitRadius(planet) } : null;
  }

  private orbitRadius(planet: SpaceTarget): number {
    return planet.radius + hullRadius(this.hull) + orbitClearance;
  }

  orbitRequirement(id: SpaceTargetId): string | null {
    const planet = this.target(id);
    if (planet?.kind !== 'planet' || !this.universe.isKnown(id)) return 'Discover a planet first.';
    if (this.evaHold) return 'Wait until Callum is back aboard.';
    if (
      length(difference(this.location, planet.position)) >
      this.orbitRadius(planet) + orbitApproach
    )
      return 'Approach the planet to enter orbit.';
    const manualCapture = this.ship.starterDeck && this.manualRequested && !this.autoTarget;
    return this.stopped || manualCapture ? null : 'Stop the ship to enter orbit.';
  }

  enterOrbit(id: SpaceTargetId): boolean {
    if (this.orbitRequirement(id)) return false;
    this.manualRequested = false;
    this.braking = false;
    this.releaseKeys();
    this.orbitDestination = id;
    return true;
  }

  target(id: SpaceTargetId): SpaceTarget | undefined {
    return this.universe.target(id);
  }
  gapTo(id: SpaceTargetId): number {
    const target = this.target(id);
    return target ? targetGap(this.location, id, this.hull, [target]) : Infinity;
  }
  private miningDock(target: SpaceTarget): FloorTile | undefined {
    if (!this.physicalMining || target.kind !== 'asteroid') return undefined;
    const mounts = miningMounts(this.ship);
    if (!mounts) return undefined;
    const muzzle = this.activeBow() ?? mounts.bow[0]?.muzzle;
    if (muzzle) {
      const relative = this.universe.remaining(target.id)
        ? {
          x: muzzle.x + target.radius + 80,
          y: muzzle.y,
        }
        : {
          x: mounts.collector.x,
          y: mounts.collector.y - target.radius - 44,
        };
      return difference(target.position, rotateShipPoint(relative, this.turn));
    }
    return {
      x: target.position.x - mounts.cannon.x,
      y: target.position.y - mounts.cannon.y - target.radius - 80,
    };
  }

  private cometDock(target: SpaceTarget, hull: readonly Rectangle[]): FloorTile | undefined {
    const muzzle = this.physicalMining ? this.activeBow() : undefined;
    if (!muzzle || !this.universe.remaining(target.id)) return undefined;

    const near = difference(target.position, rotateShipPoint({ x: 0, y: muzzle.y }, this.turn));
    const approach = rotateShipPoint(
      { x: hullRadius(hull) + target.radius + dockingGap + 1, y: 0 },
      this.turn,
    );
    const far = difference(near, approach);
    const arrival = firstContact(far, near, hull, [target], dockingGap);
    return arrival <= 1 ? plus(far, scaled(approach, arrival)) : undefined;
  }

  private navigationReady(position: FloorTile, id: SpaceTargetId): boolean {
    const target = this.target(id);
    if (!target) return false;
    if (this.ship.starterDeck && target.kind === 'planet')
      return (
        length(difference(position, target.position)) <= this.orbitRadius(target) + orbitApproach
      );
    const dock = this.miningDock(target);
    return dock
      ? length(difference(position, dock)) < 1e-7
      : inInteractionRange(position, id, this.hull, [target]);
  }

  withinRange(id: SpaceTargetId): boolean {
    return this.navigationReady(this.location, id);
  }
  canInstall(ship: Ship): boolean {
    if (this.evaHold) return false;
    const parts = orientedHull(ship, this.turn);
    return canOccupy(
      this.location,
      parts,
      this.universe.around(this.location, hullRadius(parts) + 350),
    );
  }

  setKey(code: string, down: boolean): boolean {
    const flightKey =
      flightKeys.some((key) => key === code) ||
      (this.ship.starterDeck === true && steeringKeys.some((key) => key === code));
    if (this.evaHold) return flightKey || code === 'Space';
    if (
      code === 'Space' &&
      down &&
      (this.manualRequested ||
        this.autoTarget ||
        this.orbitDestination ||
        this.course ||
        this.speed > epsilon)
    ) {
      this.brake();
      return true;
    }
    if (!flightKey) return false;
    if (down && this.manualRequested) {
      this.pressed.add(code);
      this.braking = false;
    } else this.pressed.delete(code);
    return this.manualRequested;
  }

  releaseKeys(): void {
    this.pressed.clear();
    this.angularVelocity = 0;
    this.turnGoal = null;
    if (!this.autoTarget && !this.course && !this.braking) this.force = zero();
  }

  brake(): void {
    this.stationKeepTarget = null;
    this.chargingStop = false;
    this.routeEstimates = [];
    if (this.evaHold) return;
    this.orbitDestination = null;
    this.course = null;
    this.courseStopsAtEnd = false;
    this.autoTarget = null;
    this.autoRoute = [];
    this.braking = this.speed > epsilon;
    this.releaseKeys();
    if (!this.braking) this.force = zero();
  }

  private plan(target: SpaceTargetId): FloorTile[] {
    const destination = this.target(target);
    if (!destination) return [];
    const debris =
      destination.kind === 'asteroid' &&
      this.universe.remaining(target) === 0 &&
      this.withinRange(target)
        ? this.debrisWaypoint(target)
        : undefined;
    if (!debris && this.withinRange(target)) return [];
    const hull = this.hull;
    const extent = hullRadius(hull);
    const direct = difference(destination.position, this.location);
    const distance = length(direct);
    if (distance > 100_000) return [];
    const candidates = (padding: number) =>
      this.universe
        .inBounds(segmentBounds(this.location, destination.position, extent + padding))
        .filter(
          (item) =>
            segmentDistance(item.position, this.location, destination.position) <=
            extent + item.radius + padding,
        );
    const corridor = candidates(1000);
    let dock = debris ?? this.miningDock(destination);
    if (!this.ship.starterDeck) {
      if (!dock && !corridor.some((item) => item.id === target)) return [];
      return planFlight(this.location, target, hull, corridor, dock);
    }
    let width = 1000;
    for (const body of corridor) {
      if (body.id !== target) width = Math.max(width, body.radius + extent + 180);
    }
    const nearby = width > 1000 ? candidates(width) : corridor;
    // Cross a planet's orbital approach envelope, leaving room for its drift while braking.
    if (destination.kind === 'planet')
      dock = plus(
        destination.position,
        scaled(direct, -(this.orbitRadius(destination) + 108) / distance),
      );
    // A moving comet is targeted where it will be when we reach it.
    const intercept =
      destination.kind === 'comet'
        ? (this.universe.target(
          target,
          this.universe.time + Math.max(0, (distance - extent) / this.propulsion.maximumSpeed),
        ) ?? destination)
        : destination;
    const obstacles = nearby
      .filter((body) => body.id !== target)
      .map((body) => {
        const gap = targetGap(this.location, body.id, hull, [body]);
        const buffer = Math.min(
          body.orbit ? 2 * body.orbit.radius + dockingClearance : dockingClearance,
          Math.max(0, gap - 2),
        );
        return { ...body, radius: body.radius + buffer };
      });
    const cometDock = intercept.kind === 'comet' ? this.cometDock(intercept, hull) : undefined;
    if (cometDock) {
      // Leave room for the comet's drift while turning around its current position.
      const clearance = Math.max(
        0,
        Math.min(
          length(difference(intercept.position, destination.position)),
          targetGap(this.location, target, hull, [destination]) - 2,
          targetGap(cometDock, target, hull, [destination]) - 2,
        ),
      );
      const liveComet = { ...destination, radius: destination.radius + clearance };
      const preferred = this.safeRoute(
        planFlight(this.location, target, hull, [...obstacles, liveComet], cometDock),
      );
      if (preferred.length) return preferred;
    }
    if (!dock || nearby.some((body) => body.id === target))
      obstacles.push(
        destination.kind === 'planet'
          ? { ...destination, radius: destination.radius + dockingClearance }
          : intercept,
      );
    const precise =
      !debris &&
      this.precisionPilot() &&
      destination.kind !== 'planet' &&
      destination.kind !== 'comet'
        ? precisionApproach(this.location, destination, hull, obstacles)
        : [];
    const shortest = precise.length
      ? this.safeRoute(precise)
      : this.safeRoute(planFlight(this.location, target, hull, obstacles, dock));
    const tier = this.economicalPilot();
    if (!tier) return shortest;
    this.routeEstimates = economicalRoutes(
      this.location,
      shortest,
      hull,
      nearby,
      tier,
      this.batteryCharge ?? starterBatteryCapacity,
    );
    return this.routeEstimates[0]?.route ?? shortest;
  }

  private safeRoute(route: FloorTile[]): FloorTile[] {
    const hull = this.hull;
    const extent = hullRadius(hull);
    let start = this.location;
    for (const end of route) {
      const hazards = this.universe.inBounds(segmentBounds(start, end, extent + 340));
      if (firstContact(start, end, hull, hazards) <= 1) return [];
      start = end;
    }
    return route;
  }

  setAuto(target: SpaceTargetId | null): boolean {
    if (this.evaHold) return false;
    if (target === null) {
      this.brake();
      return true;
    }
    if (!this.target(target)) return false;
    const body = this.target(target);
    const debris =
      body?.kind === 'asteroid' && this.universe.remaining(target) === 0 && this.withinRange(target)
        ? this.debrisWaypoint(target)
        : undefined;
    const inRange = debris
      ? length(difference(this.location, debris)) < 8
      : this.withinRange(target);
    const moving = this.speed > epsilon;
    const route = moving || inRange ? [] : this.plan(target);
    if (!moving && !inRange && !route.length) return false;
    this.orbitDestination = null;
    this.course = null;
    this.courseStopsAtEnd = false;
    this.manualRequested = false;
    this.releaseKeys();
    this.stationKeepTarget = null;
    this.autoTarget = moving || route.length ? target : null;
    this.autoRoute = route;
    this.nextCourseCheck = 0;
    // Before changing heading, brake any existing manual or automatic momentum.
    this.braking = moving;
    return true;
  }

  private configuredSpeedLimit(legacyBoost = this.boostFuel !== null): number {
    return (this.ship.exteriorEquipment ?? []).reduce(
      (limit, unit) => {
        if (unit.installed === false) return limit;
        const level = unit.level ?? 1;
        if (unit.kind === 'Boost Engine')
          return Math.max(
            limit,
            this.baseMaximumSpeed * ([1, 1.2, 2.1, 2.5, 3][level - 1] ?? 1),
            boostedSpeed * this.flightScale,
          );
        if (unit.kind === 'Electric Engine')
          return Math.max(
            limit,
            this.baseMaximumSpeed * ([1, 1.2, 1.4, 1.65, 1.9][level - 1] ?? 1),
          );
        return limit;
      },
      legacyBoost ? boostedSpeed * this.flightScale : this.baseMaximumSpeed,
    );
  }

  setCruise(course: CruiseCourse): boolean {
    const speedLimit = this.configuredSpeedLimit();
    if (!this.ship.starterDeck || this.evaHold || !validCruise(course, speedLimit)) return false;
    this.orbitDestination = null;
    this.manualRequested = false;
    this.autoTarget = null;
    this.autoRoute = [];
    this.course = course.waypoint ? { ...course, waypoint: { ...course.waypoint } } : { ...course };
    this.courseStopsAtEnd = false;
    this.braking = this.speed > epsilon;
    this.releaseKeys();
    return true;
  }

  /** A mapped jump still uses the ship's actual hull and destination collision geometry. */
  warpTo(id: SpaceTargetId): boolean {
    const target = this.universe.target(id);
    if (
      !this.ship.starterDeck ||
      this.evaHold ||
      !this.stopped ||
      !target ||
      !this.universe.isKnown(id)
    )
      return false;
    const destination = {
      x: target.position.x - target.radius - hullRadius(this.hull) - 220,
      y: target.position.y,
    };
    const nearby = this.universe.around(destination, hullRadius(this.hull) + 1200);
    const safe = nearestSafePosition(destination, this.hull, nearby);
    if (!canOccupy(safe, this.hull, nearby)) return false;
    this.brake();
    this.orbitDestination = null;
    this.location = safe;
    this.motion = zero();
    this.force = zero();
    return true;
  }

  setWaypoint(point: FloorTile): boolean {
    if (!pointValid(point) || this.evaHold) return false;
    const hull = this.hull;
    const nearby = this.universe.around(point, hullRadius(hull) + 350);
    if (!canOccupy(point, hull, nearby)) return false;
    const { x, y } = difference(point, this.location);
    const heading = ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
    return this.setCruise({
      heading,
      speed: this.baseMaximumSpeed,
      obstacles: 'avoid',
      waypoint: point,
    });
  }

  private planCruise(course: CruiseCourse): FloorTile[] {
    const radians = (course.heading * Math.PI) / 180;
    const delta = course.waypoint ? difference(course.waypoint, this.location) : null;
    const distance = delta ? length(delta) : Infinity;
    if (distance <= epsilon) {
      this.courseStopsAtEnd = true;
      return [];
    }
    const bearing = delta
      ? scaled(delta, 1 / distance)
      : { x: Math.sin(radians), y: -Math.cos(radians) };
    const step = Math.min(cruiseDistance, distance);
    const end =
      course.waypoint && distance <= step
        ? course.waypoint
        : plus(this.location, scaled(bearing, step));
    if (!pointValid(end)) return [];
    const hull = this.hull;
    const reach = hullRadius(hull);
    const obstacles = this.universe
      .inBounds(segmentBounds(this.location, end, reach + 420))
      .filter(
        (target) =>
          segmentDistance(target.position, this.location, end) <= reach + target.radius + 250,
      );
    const contact = firstContact(this.location, end, hull, obstacles, cruiseClearance);
    this.courseStopsAtEnd = !!course.waypoint && distance <= step;
    if (contact > 1) return [end];
    if (course.obstacles === 'stop') {
      const distance = contact * cruiseDistance;
      this.courseStopsAtEnd = true;
      return distance > 1 ? [plus(this.location, scaled(bearing, distance))] : [];
    }

    // Plan against inflated obstacles so orbital drift does not erase the detour clearance.
    for (const lookAhead of new Set([
      step,
      Math.min(distance, step + 550),
      Math.min(distance, step + 1100),
    ])) {
      const rejoin =
        course.waypoint && distance <= lookAhead
          ? course.waypoint
          : plus(this.location, scaled(bearing, lookAhead));
      if (!pointValid(rejoin)) break;
      const local = this.universe.inBounds(segmentBounds(this.location, rejoin, reach + 420));
      const spaced = local
        .filter(
          (target) =>
            segmentDistance(target.position, this.location, rejoin) <= reach + target.radius + 250,
        )
        .map((target) => {
          const gap = targetGap(this.location, target.id, hull, [target]);
          return { ...target, radius: target.radius + Math.max(0, Math.min(10, gap - 1)) };
        });
      const detour = planFlight(this.location, '', hull, spaced, rejoin);
      if (detour.length) {
        this.courseStopsAtEnd = !!course.waypoint && distance <= lookAhead;
        return detour;
      }
    }
    return [];
  }

  private cruiseStep(dt: number, drive: DriveStep): void {
    const course = this.course;
    if (!course) return;
    if (!this.autoRoute.length) this.autoRoute = this.planCruise(course);
    const point = this.autoRoute[0];
    if (!point) {
      this.brake();
      if (this.braking) this.decelerate(dt);
      return;
    }
    const delta = difference(point, this.location);
    const distance = length(delta);
    const halt = this.courseStopsAtEnd || this.autoRoute.length > 1;
    const direction = distance > epsilon ? scaled(delta, 1 / distance) : zero();
    const before = this.speed;
    const courseSpeed = Math.min(course.speed, drive.maximumSpeed);
    const desired = halt
      ? Math.min(courseSpeed, Math.sqrt(2 * this.brakingRate * distance))
      : courseSpeed;
    const speed = Math.max(
      0,
      Math.min(before + drive.acceleration * dt, Math.max(before - this.brakingRate * dt, desired)),
    );
    const travel = ((before + speed) * dt) / 2;
    this.burnFuel(drive, speed - before, dt);
    this.force = scaled(direction, (speed - before) / dt);
    this.motion = scaled(direction, speed);
    if (travel < distance - epsilon) {
      this.move(plus(this.location, scaled(direction, travel)), dt);
      return;
    }
    if (!this.move(point, dt)) return;
    this.autoRoute.shift();
    if (halt) {
      this.motion = zero();
      this.force = zero();
    }
    if (!this.autoRoute.length && this.courseStopsAtEnd) this.brake();
  }

  repairFurnace(dt: number): boolean {
    if (!this.damaged || !Number.isFinite(dt) || dt <= 0) return false;
    this.repairSeconds = Math.min(8, this.repairSeconds + dt);
    if (this.repairSeconds < 8 - 1e-8) return false;
    this.repairSeconds = 0;
    this.damaged = false;
    return true;
  }

  private impact(damaging = true): void {
    this.collisionCount++;
    if (damaging) {
      this.damaged = true;
      this.repairSeconds = 0;
    }
    this.motion = zero();
    this.force = zero();
    this.autoRoute = [];
    this.autoTarget = null;
    this.orbitDestination = null;
    this.course = null;
    this.courseStopsAtEnd = false;
    this.braking = false;
    this.releaseKeys();
  }

  private move(end: FloorTile, dt: number): boolean {
    const start = this.location;
    const delta = difference(end, start);
    const extent = hullRadius(this.hull);
    const candidates = this.universe.inBounds(segmentBounds(start, end, extent + 360));
    let fraction = Infinity;
    let damaging = false;
    const hull = this.hull;
    // A moving body is swept relative to the moving ship over the same fixed step.
    for (const target of candidates) {
      const later = target.orbit
        ? this.universe.target(target.id, this.universe.time + dt)
        : target;
      const drift = later ? difference(later.position, target.position) : zero();
      const relativeEnd = difference(end, drift);
      if (length(difference(relativeEnd, start)) <= epsilon) continue;
      const contact = firstContact(start, relativeEnd, hull, [target]);
      if (contact >= fraction || contact > 1) continue;
      if (!this.ship.starterDeck) {
        fraction = contact;
        damaging = true;
        continue;
      }
      const initialGap = targetGap(start, target.id, hull, [target]);
      const closingSpeed = (initialGap - targetGap(relativeEnd, target.id, hull, [target])) / dt;
      if (contact <= epsilon && closingSpeed <= epsilon && initialGap >= -epsilon) continue;
      fraction = contact;
      damaging = closingSpeed >= damagingContactSpeed;
    }
    if (fraction > 1) {
      this.location = end;
      return true;
    }
    this.location = plus(
      start,
      scaled(delta, Math.max(0, fraction - 1e-5 / Math.max(length(delta), 1e-5))),
    );
    this.impact(damaging);
    return false;
  }

  private decelerate(dt: number): void {
    const before = this.motion;
    const speed = length(before);
    if (speed <= epsilon) {
      this.motion = zero();
      this.braking = false;
      this.force = zero();
      this.move(this.location, dt);
      return;
    }
    const active = Math.min(dt, speed / this.brakingRate);
    const direction = scaled(before, 1 / speed);
    this.force = scaled(direction, -this.brakingRate);
    this.motion = scaled(direction, Math.max(0, speed - this.brakingRate * active));
    this.move(
      plus(this.location, scaled(direction, speed * active - 0.5 * this.brakingRate * active ** 2)),
      dt,
    );
    if (this.speed <= epsilon) {
      this.motion = zero();
      this.braking = false;
      this.force = zero();
    }
  }

  private autoStep(dt: number, drive: DriveStep): void {
    const destination = this.autoTarget;
    if (!destination) return;
    const debrisTarget =
      this.physicalMining &&
      this.target(destination)?.kind === 'asteroid' &&
      this.universe.remaining(destination) === 0;
    if (!this.autoRoute.length) this.autoRoute = this.plan(destination);
    const point = this.autoRoute[0];
    if (!point) {
      this.autoTarget = null;
      this.motion = zero();
      this.force = zero();
      this.move(this.location, dt);
      return;
    }
    const delta = difference(point, this.location);
    const distance = length(delta);
    if (distance <= epsilon) {
      this.motion = zero();
      this.autoRoute.shift();
      this.force = zero();
      if (!this.autoRoute.length && (debrisTarget || this.withinRange(destination))) {
        this.autoTarget = null;
        this.onArrival?.(this.target(destination)?.name ?? 'Destination');
        const moving = this.target(destination);
        if (
          this.precisionPilot() >= 3 &&
          (moving?.kind === 'comet' || (moving?.kind === 'wreck' && moving.orbit))
        )
          this.stationKeepTarget = destination;
      }
      this.move(this.location, dt);
      return;
    }
    const direction = scaled(delta, 1 / distance);
    const before = this.speed;
    if (this.ship.starterDeck && this.universe.time >= this.nextCourseCheck) {
      this.nextCourseCheck = this.universe.time + 0.75;
      const horizon = Math.min(distance, before ** 2 / (2 * this.brakingRate) + 115);
      const ahead = plus(this.location, scaled(direction, horizon));
      const hull = this.hull;
      const hazards = this.universe.inBounds(
        segmentBounds(this.location, ahead, hullRadius(hull) + 340),
      );
      if (firstContact(this.location, ahead, hull, hazards) <= 1) {
        this.autoRoute = [];
        this.braking = before > epsilon;
        return;
      }
    }
    // Bounded acceleration and a conservative stopping-distance speed envelope.
    const precision = this.precisionPilot();
    const economy = this.economicalPilot();
    if (economy >= 2 && this.solarEnabled && this.generation > 0 && this.batteryCharge !== null) {
      if (this.batteryCharge < starterBatteryCapacity * 0.15) this.chargingStop = true;
      if (this.batteryCharge >= starterBatteryCapacity * 0.8) this.chargingStop = false;
      if (this.chargingStop) {
        this.decelerate(dt);
        return;
      }
    }
    const approachBrake =
      this.brakingRate * (precision >= 2 ? Math.min(1, this.referenceHullMass / this.mass) : 1);
    const cruiseLimit = economy ? drive.maximumSpeed * 0.85 : drive.maximumSpeed;
    const precisionLimit =
      precision && distance < 400
        ? this.baseMaximumSpeed * (precision >= 3 ? 0.45 : 0.6)
        : Infinity;
    const desired = Math.min(cruiseLimit, precisionLimit, Math.sqrt(2 * approachBrake * distance));
    const speed = Math.max(
      0,
      Math.min(before + drive.acceleration * dt, Math.max(before - this.brakingRate * dt, desired)),
    );
    const travel = ((before + speed) * dt) / 2;
    this.burnFuel(drive, speed - before, dt);
    this.force = scaled(direction, (speed - before) / dt);
    this.motion = scaled(direction, speed);
    if (travel >= distance - epsilon) {
      if (this.move(point, dt)) {
        this.autoRoute.shift();
        this.motion = zero();
        this.force = zero();
        // Moving destinations are replanned if they have drifted out of range.
        if (!this.autoRoute.length && (debrisTarget || this.withinRange(destination))) {
          this.autoTarget = null;
          this.onArrival?.(this.target(destination)?.name ?? 'Destination');
          const moving = this.target(destination);
          if (
            this.precisionPilot() >= 3 &&
            (moving?.kind === 'comet' || (moving?.kind === 'wreck' && moving.orbit))
          )
            this.stationKeepTarget = destination;
        }
      }
      return;
    }
    this.move(plus(this.location, scaled(direction, travel)), dt);
  }

  private orbitStep(id: SpaceTargetId, dt: number): void {
    const planet = this.target(id);
    const nextPlanet = this.universe.target(id, this.universe.time + dt);
    if (!planet || !nextPlanet) {
      this.brake();
      return;
    }
    const offset = difference(this.location, planet.position);
    const radius = length(offset);
    const electricAcceleration =
      (acceleration * this.flightScale * this.electricDrives * this.referenceHullMass) / this.mass;
    const orbitalLimit = orbitSpeed * this.flightScale;
    const speed = Math.min(orbitalLimit, this.speed + electricAcceleration * dt);
    const travel = speed * dt;
    const radiusChange = Math.max(-travel, Math.min(travel, this.orbitRadius(planet) - radius));
    const nextRadius = radius + radiusChange;
    const angularStep = Math.sqrt(Math.max(0, travel ** 2 - radiusChange ** 2)) / nextRadius;
    const angle = Math.atan2(offset.y, offset.x) + angularStep;
    const next = plus(nextPlanet.position, {
      x: nextRadius * Math.cos(angle),
      y: nextRadius * Math.sin(angle),
    });
    const motion = scaled(difference(next, this.location), 1 / dt);
    if (!this.move(next, dt)) return;
    if (speed < orbitalLimit) this.force = scaled(difference(motion, this.motion), 1 / dt);
    this.motion = motion;
  }

  private advance(dt: number, atPilot: boolean): void {
    this.boostFuel?.tick(dt);
    if (this.stationKeepTarget && this.precisionPilot() < 3) this.stationKeepTarget = null;
    if (
      this.stationKeepTarget &&
      !this.evaHold &&
      !this.autoTarget &&
      !this.withinRange(this.stationKeepTarget)
    ) {
      this.autoTarget = this.stationKeepTarget;
      this.autoRoute = [];
    }
    if (this.evaHold && !this.orbitDestination) {
      if (this.braking) {
        this.decelerate(dt);
        this.advanceUniverse(dt);
        return;
      }
      this.force = zero();
      this.universe.advance(dt, this.location);
      return;
    }
    if (this.geometry !== this.ship.rooms) {
      this.geometry = this.ship.rooms;
      if (this.autoTarget) this.setAuto(this.autoTarget);
      else if (this.course) this.setCruise(this.course);
    }
    this.force = zero();
    if (this.braking) {
      this.decelerate(dt);
    } else if (this.orbitDestination) {
      this.orbitStep(this.orbitDestination, dt);
    } else if (this.autoTarget && !this.manualRequested) {
      this.autoStep(dt, this.driveStep(dt));
    } else if (this.course && !this.manualRequested) {
      this.cruiseStep(dt, this.driveStep(dt));
    } else {
      const before = this.motion;
      const drive = this.driveStep(dt);
      const limit = Math.max(drive.maximumSpeed, length(before) - this.brakingRate * dt);
      if (this.manualRequested && atPilot) {
        if (this.ship.starterDeck) this.steer(dt);
        const throttle = Number(this.pressed.has('KeyW')) - Number(this.pressed.has('KeyS'));
        const direction = this.ship.starterDeck
          ? rotateShipPoint({ x: throttle, y: 0 }, this.turn)
          : {
            x: Number(this.pressed.has('KeyD')) - Number(this.pressed.has('KeyA')),
            y: -throttle,
          };
        const magnitude = length(direction);
        if (magnitude) {
          this.motion = plus(before, scaled(direction, (drive.acceleration * dt) / magnitude));
        }
      } else if (this.manualRequested && !atPilot && this.speed > epsilon) {
        this.braking = true;
        this.releaseKeys();
        this.decelerate(dt);
        this.advanceUniverse(dt);
        return;
      } else if (this.manualRequested && !atPilot) {
        this.angularVelocity = 0;
        this.turnGoal = null;
      }
      const speed = length(this.motion);
      const thrustApplied = length(difference(this.motion, before)) > epsilon;
      if (speed > limit) this.motion = scaled(this.motion, limit / speed);
      const velocityChange = difference(this.motion, before);
      if (thrustApplied) this.burnFuel(drive, length(velocityChange), dt);
      this.force = scaled(velocityChange, 1 / dt);
      // No control input means coasting; no implicit drag and no engine flame.
      this.move(plus(this.location, scaled(plus(before, this.motion), dt / 2)), dt);
    }
    this.advanceUniverse(dt);
  }

  private advanceUniverse(dt: number): void {
    this.universe.advance(dt, this.location);
    const nearby = this.universe.around(this.location, hullRadius(this.hull) + 350);
    if (!canOccupy(this.location, this.hull, nearby)) {
      this.location = nearestSafePosition(this.location, this.hull, nearby);
      if (this.ship.starterDeck) this.impact(false);
      else if (!this.damaged) this.impact();
    }
  }

  tick(dt: number, atPilot: boolean): void {
    if (!Number.isFinite(dt) || dt <= 0) return;
    let remaining = dt;
    while (remaining > 1e-9) {
      const step = Math.min(1 / 30, remaining);
      this.advance(step, atPilot);
      remaining -= step;
    }
  }

  snapshot() {
    const propulsion: PropulsionSave | undefined = this.boostFuel
      ? {
        boostRequested: this.boostRequested,
        driveFuel: this.boostFuel.snapshot(),
        ...(this.fuelTankInstalled ? { fuelTankInstalled: true } : {}),
        ...(this.fuelPipeInstalled ? { fuelPipeInstalled: true } : {}),
      }
      : this.auxiliaryElectricDrive
        ? { auxiliaryElectricDrive: true }
        : undefined;
    return {
      ...(this.ship.starterDeck ? { flightTuning: compactFlightMultiplier } : {}),
      ...(this.stationKeepTarget ? { stationKeepTarget: this.stationKeepTarget } : {}),
      ...(this.chargingStop ? { chargingStop: true as const } : {}),
      ...(this.nextTurn > this.universe.time
        ? { turnCooldown: this.nextTurn - this.universe.time }
        : {}),
      solarEnabled: this.solarEnabled,
      manualRequested: this.manualRequested,
      ...(this.turn ? { heading: this.turn } : {}),
      ...(this.angularVelocity || this.turnGoal !== null
        ? {
          steering: {
            velocity: this.angularVelocity,
            ...(this.turnGoal === null ? {} : { target: this.turnGoal }),
          },
        }
        : {}),
      position: this.position,
      velocity: this.velocity,
      braking: this.braking,
      autoTarget: this.autoTarget,
      ...(this.orbitDestination ? { orbitTarget: this.orbitDestination } : {}),
      autoRoute: this.autoRoute.map((point) => ({ ...point })),
      ...(this.course
        ? { cruiseCourse: this.cruiseCourse, cruiseStop: this.courseStopsAtEnd }
        : {}),
      universe: this.universe.snapshot(),
      damage: {
        furnace: this.damaged,
        repairSeconds: this.repairSeconds,
        collisions: this.collisionCount,
      },
      ...(this.batteryCharge === null ? {} : { batteryCharge: this.batteryCharge }),
      ...(propulsion ? { propulsion } : {}),
    };
  }

  restore(
    saved: ReturnType<ShipSystems['snapshot']> | undefined,
    referenced: readonly SpaceTargetId[] = [],
  ): void {
    this.sunlightSample = null;
    if (
      saved &&
      (typeof saved.solarEnabled !== 'boolean' ||
        typeof saved.manualRequested !== 'boolean' ||
        !pointValid(saved.position))
    )
      throw new Error('Invalid ship systems');
    if (
      saved?.stationKeepTarget !== undefined &&
      (typeof saved.stationKeepTarget !== 'string' || saved.manualRequested)
    )
      throw new Error('Invalid station keeping');
    if (
      saved?.chargingStop !== undefined &&
      (saved.chargingStop !== true || !saved.autoTarget || saved.manualRequested)
    )
      throw new Error('Invalid charging stop');
    if (
      saved?.turnCooldown !== undefined &&
      (!Number.isFinite(saved.turnCooldown) || saved.turnCooldown < 0 || saved.turnCooldown > 0.3)
    )
      throw new Error('Invalid turn cooldown');
    const velocity = saved?.velocity ?? zero();
    const damage = saved?.damage;
    const battery = saved?.batteryCharge;
    const propulsion = saved?.propulsion;
    let boost: FluidFeed | null = null;
    let boostRequested = false;
    let auxiliaryElectricDrive = false;
    let fuelTankInstalled = false;
    let fuelPipeInstalled = false;
    if (propulsion !== undefined) {
      if (!this.ship.starterDeck || !propulsion)
        throw new Error('Invalid propulsion configuration');
      if (
        propulsion.driveFuel &&
        typeof propulsion.boostRequested === 'boolean' &&
        propulsion.auxiliaryElectricDrive === undefined
      ) {
        if (
          (propulsion.fuelTankInstalled !== undefined && propulsion.fuelTankInstalled !== true) ||
          (propulsion.fuelPipeInstalled !== undefined &&
            (propulsion.fuelPipeInstalled !== true || !propulsion.fuelTankInstalled))
        )
          throw new Error('Invalid fuel hardware configuration');
        boost = new FluidFeed('driveFuel', 1, boostFuelPerSecond);
        boost.restore(propulsion.driveFuel);
        boostRequested = propulsion.boostRequested;
        fuelTankInstalled = propulsion.fuelTankInstalled === true;
        fuelPipeInstalled = propulsion.fuelPipeInstalled === true;
      } else if (
        propulsion.auxiliaryElectricDrive === true &&
        propulsion.driveFuel === undefined &&
        propulsion.boostRequested === undefined &&
        propulsion.fuelTankInstalled === undefined &&
        propulsion.fuelPipeInstalled === undefined
      ) {
        auxiliaryElectricDrive = true;
      } else throw new Error('Invalid propulsion configuration');
    }
    if (
      battery !== undefined &&
      (!this.ship.starterDeck ||
        !Number.isFinite(battery) ||
        battery < 0 ||
        battery > starterBatteryCapacity)
    )
      throw new Error('Invalid battery charge');
    if (
      saved?.flightTuning !== undefined &&
      (!this.ship.starterDeck || saved.flightTuning !== compactFlightMultiplier)
    )
      throw new Error('Invalid flight tuning');
    const speedLimit = this.configuredSpeedLimit(boost !== null);
    // The short-lived 24 m/s release had no tuning marker. Accept its bounded
    // velocities/courses, then bring them within the current installed drive cap.
    const savedSpeedLimit =
      this.ship.starterDeck && saved?.flightTuning === undefined ? speedLimit * 2 : speedLimit;
    if (
      !pointValid(velocity) ||
      length(velocity) > savedSpeedLimit + epsilon ||
      (saved?.braking !== undefined && typeof saved.braking !== 'boolean') ||
      (damage &&
        (typeof damage.furnace !== 'boolean' ||
          !Number.isSafeInteger(damage.collisions) ||
          damage.collisions < 0 ||
          !Number.isFinite(damage.repairSeconds) ||
          damage.repairSeconds < 0 ||
          damage.repairSeconds >= 8 ||
          (!damage.furnace && damage.repairSeconds !== 0)))
    )
      throw new Error('Invalid velocity or damage');
    const heading = saved?.heading ?? 0;
    if (!isShipTurn(heading) || (heading !== 0 && !this.ship.starterDeck))
      throw new Error('Invalid ship heading');
    const steering = saved?.steering;
    if (
      steering !== undefined &&
      (!this.ship.starterDeck ||
        !saved?.manualRequested ||
        saved.braking ||
        !Number.isFinite(steering?.velocity) ||
        Math.abs(steering.velocity) > 1 ||
        (steering.target !== undefined && !isShipTurn(steering.target)))
    )
      throw new Error('Invalid ship steering');
    this.turn = heading;
    this.nextCourseCheck = 0;
    this.evaHold = false;
    this.evaSolarDamaged = false;
    this.auxiliaryElectricDrive = auxiliaryElectricDrive;
    this.boostFuel = boost;
    this.boostRequested = boostRequested;
    this.fuelTankInstalled = fuelTankInstalled;
    this.fuelPipeInstalled = fuelPipeInstalled;
    this.batteryCharge = this.ship.starterDeck ? (battery ?? starterBatteryCapacity) : null;
    this.batteryWatts = 0;
    this.batteryLoadWatts = 0;
    this.orbitDestination = null;
    this.course = null;
    this.universe.restore(
      saved?.universe,
      saved?.autoTarget ? [...referenced, saved.autoTarget] : referenced,
      saved?.position,
    );
    this.stationKeepTarget = saved?.stationKeepTarget ?? null;
    if (this.stationKeepTarget && !this.universe.isKnown(this.stationKeepTarget))
      throw new Error('Unknown station keeping target');
    this.chargingStop = saved?.chargingStop ?? false;
    this.nextTurn = this.universe.time + (saved?.turnCooldown ?? 0);
    this.routeEstimates = [];
    this.solarEnabled = saved?.solarEnabled ?? true;
    this.manualRequested = saved?.manualRequested ?? false;
    this.geometry = this.ship.rooms;
    const position = saved?.position ?? zero();
    this.location = nearestSafePosition(
      position,
      this.hull,
      this.universe.around(position, hullRadius(this.hull) + 350),
    );
    const savedSpeed = length(velocity);
    this.motion = savedSpeed > speedLimit ? scaled(velocity, speedLimit / savedSpeed) : velocity;
    this.force = zero();
    this.braking = saved?.braking ?? false;
    this.damaged = damage?.furnace ?? false;
    this.repairSeconds = damage?.repairSeconds ?? 0;
    this.collisionCount = damage?.collisions ?? 0;
    const target = saved?.autoTarget ?? null;
    if (target !== null && (!this.target(target) || this.manualRequested))
      throw new Error('Invalid autopilot state');
    const orbit = saved?.orbitTarget;
    if (orbit !== undefined) {
      const planet = this.target(orbit);
      if (
        planet?.kind !== 'planet' ||
        !this.universe.isKnown(orbit) ||
        this.manualRequested ||
        this.braking ||
        target ||
        length(difference(this.location, planet.position)) >
          this.orbitRadius(planet) + orbitApproach
      )
        throw new Error('Invalid orbit state');
      this.orbitDestination = orbit;
    }
    const course = saved?.cruiseCourse;
    if (
      course &&
      (!this.ship.starterDeck ||
        target ||
        orbit !== undefined ||
        this.manualRequested ||
        !validCruise(course, savedSpeedLimit) ||
        typeof saved?.cruiseStop !== 'boolean' ||
        (saved.cruiseStop && course.obstacles !== 'stop' && !course.waypoint))
    )
      throw new Error('Invalid cruise course');
    if (!course && saved?.cruiseStop !== undefined) throw new Error('Invalid cruise stop state');
    this.course = course ? { ...course, speed: Math.min(course.speed, speedLimit) } : null;
    this.courseStopsAtEnd = course ? (saved?.cruiseStop ?? false) : false;
    const route = saved?.autoRoute ?? [];
    if (
      !Array.isArray(route) ||
      route.length > 256 ||
      (!target && !course && route.length > 0) ||
      route.some((point) => !pointValid(point))
    )
      throw new Error('Invalid flight route');
    this.autoRoute = route.map((point) => ({ ...point }));
    this.autoTarget = target;
    this.releaseKeys();
    this.angularVelocity = steering?.velocity ?? 0;
    this.turnGoal = steering?.target ?? null;
    // Legacy center-based route endpoints and untrusted waypoints are revalidated.
    let previous = this.location;
    let valid = true;
    for (const point of route) {
      if (length(difference(point, previous)) > 100_000) throw new Error('Invalid flight distance');
      const obstacles = this.universe.inBounds(
        segmentBounds(previous, point, hullRadius(this.hull) + 350),
      );
      const end = safeFlight(previous, point, this.hull, obstacles);
      if (length(difference(end, point)) > 1e-6) valid = false;
      previous = point;
    }
    if (
      course?.waypoint &&
      this.courseStopsAtEnd &&
      length(difference(route.at(-1) ?? this.location, course.waypoint)) > epsilon
    )
      valid = false;
    if (course && !valid) {
      this.autoRoute = [];
      this.courseStopsAtEnd = false;
    }
    const destination = target ? this.target(target) : undefined;
    const debrisReturn =
      this.physicalMining &&
      destination?.kind === 'asteroid' &&
      this.universe.remaining(destination.id) === 0;
    if (
      target &&
      !this.braking &&
      (!route.length ||
        !valid ||
        (!debrisReturn && !destination?.orbit && !this.navigationReady(previous, target)))
    ) {
      if (!this.setAuto(target)) this.brake();
    }
  }
}
