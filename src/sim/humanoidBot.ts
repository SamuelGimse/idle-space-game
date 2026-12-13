import {
  stationFor,
} from '../content/home.ts';
import type {
  ShipSystems,
} from './flight.ts';
import {
  Journey,
} from './journey.ts';
import {
  tileKey,
} from './ship.ts';
import type {
  GameState,
} from './world.ts';

const inspectionStations = ['batteryBank', 'reactor', 'warpFuelTank', 'humanoidDock'] as const;

/** A separate service robot; Pip keeps ownership of all hauling jobs. */
export class HumanoidBot {
  readonly travel: Journey;
  private idleSeconds = 0;
  private inspection = 0;
  private readonly world: GameState;
  private readonly systems: ShipSystems;

  constructor(world: GameState, systems: ShipSystems) {
    const dock = world.fixtures.find((fixture) => fixture.id === 'humanoidDock');
    if (!dock) throw new Error('Missing humanoid berth');
    this.world = world;
    this.systems = systems;
    this.travel = new Journey(world, {
      id: 'humanoid',
      name: 'Humanoid bot',
      speed: 1.5,
      position: { x: dock.x, y: dock.y },
    });
  }

  get canRepair(): boolean {
    const furnace = stationFor('furnace', this.world);
    return this.systems.furnaceDamaged && !!furnace && this.travel.canReach(furnace);
  }

  get welding(): boolean {
    return (
      this.systems.furnaceDamaged &&
      this.travel.active?.id === 'humanoid:repair' &&
      this.travel.state === 'arrived' &&
      !this.travel.yielded &&
      (stationFor('furnace', this.world)?.tiles.some(
        (tile) => tileKey(tile) === tileKey(this.travel.position),
      ) ??
        false)
    );
  }

  get status(): string {
    if (this.travel.active?.id === 'humanoid:repair')
      return this.welding ? 'Repairing smelter' : 'Going to smelter';
    return this.travel.state === 'walking' ? 'Inspecting systems' : 'Standby';
  }

  tick(dt: number, onRepair: (work: number) => void): void {
    const furnace = this.canRepair ? stationFor('furnace', this.world) : undefined;
    if (furnace) {
      if (this.travel.active?.id !== 'humanoid:repair')
        this.travel.go({ ...furnace, id: 'humanoid:repair' });
    } else if (this.travel.active?.id === 'humanoid:repair') this.travel.cancel();
    if (!this.travel.active && this.idleSeconds >= 8) {
      const id = inspectionStations[this.inspection % inspectionStations.length];
      const target = id ? stationFor(id, this.world) : undefined;
      this.inspection = (this.inspection + 1) % inspectionStations.length;
      this.idleSeconds = 0;
      if (target && this.travel.canReach(target))
        this.travel.go({ ...target, id: 'humanoid:inspect:' + id });
    }
    this.travel.tick(dt);
    if (this.travel.state === 'arrived' && !this.travel.yielded) {
      if (this.travel.active?.id === 'humanoid:repair') {
        const before = this.systems.repairProgress;
        const complete = this.systems.repairFurnace(dt);
        onRepair(Math.min(dt, (1 - before) * 8));
        if (complete) this.travel.cancel();
      } else {
        this.travel.cancel();
        this.idleSeconds = 0;
      }
    } else if (!this.travel.active) this.idleSeconds = Math.min(8, this.idleSeconds + dt);
  }

  snapshot() {
    return {
      travel: this.travel.snapshot(),
      idleSeconds: this.idleSeconds,
      inspection: this.inspection,
    };
  }

  restore(saved: ReturnType<HumanoidBot['snapshot']> | undefined, installed: boolean): void {
    const dock = this.world.fixtures.find((fixture) => fixture.id === 'humanoidDock');
    if (!dock) throw new Error('Missing humanoid berth');
    const initial = {
      position: { x: dock.x, y: dock.y },
      order: null,
      stepEnd: null,
      progress: 0,
      facing: 'south' as const,
      leg: 1,
    };
    if (!saved) saved = { travel: initial, idleSeconds: 0, inspection: 0 };
    if (
      !Number.isFinite(saved.idleSeconds) ||
      saved.idleSeconds < 0 ||
      saved.idleSeconds > 8 ||
      !Number.isSafeInteger(saved.inspection) ||
      saved.inspection < 0 ||
      saved.inspection >= inspectionStations.length ||
      (!installed &&
        (tileKey(saved.travel.position) !== tileKey(dock) ||
          saved.travel.order ||
          saved.travel.stepEnd ||
          saved.idleSeconds ||
          saved.inspection))
    )
      throw new Error('Invalid humanoid state');
    const order = saved.travel.order;
    if (order) {
      const station =
        order.id === 'humanoid:repair'
          ? stationFor('furnace', this.world)
          : inspectionStations.flatMap((id) =>
            order.id === 'humanoid:inspect:' + id ? [stationFor(id, this.world)] : [])[0];
      if (
        !station ||
        JSON.stringify(order.tiles) !== JSON.stringify(station.tiles) ||
        order.facing !== station.facing
      )
        throw new Error('Invalid humanoid destination');
    }
    this.travel.restore(saved.travel);
    this.idleSeconds = saved.idleSeconds;
    this.inspection = saved.inspection;
  }
}
