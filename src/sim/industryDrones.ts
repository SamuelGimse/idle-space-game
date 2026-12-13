import {
  droneDockExterior,
} from './droneDock.ts';
import type {
  ShipSystems,
} from './flight.ts';
import type {
  Industry,
  Machine,
} from './industry.ts';
import {
  MiningDrone,
  type MiningDroneSave,
} from './miningDrone.ts';
import type {
  ProductionOrders,
} from './production.ts';
import type {
  RobotProcessor,
  RobotRole,
} from './robotProcessor.ts';
import type {
  SpaceTarget,
} from './universe.ts';
import type {
  GameState,
} from './world.ts';

export const industryDroneRoles: Readonly<Record<string, RobotRole>> = {
  'Mining Drone': 'miningDrone',
  'Salvage Drone': 'salvageDrone',
  'Mining/Salvage Drone': 'miningDrone',
  'Survey Drone': 'researchBot',
};
export type IndustryDroneSave = readonly {
  id: string;
  state: MiningDroneSave;
  automatic: string | null;
}[];
export function industryDroneRole(machine: Machine | undefined): RobotRole | undefined {
  return machine?.kind === 'Restored Bot' &&
    (machine.robotRole === 'miningDrone' || machine.robotRole === 'salvageDrone')
    ? machine.robotRole
    : industryDroneRoles[machine?.kind ?? ''];
}
type Unit = { drone: MiningDrone; automatic: string | null };

/** Every manufactured airframe owns its mission, processor request and extracted cargo. */
export class IndustryDrones {
  private units = new Map<string, Unit>();
  private world: GameState;
  private industry: Industry;
  private systems: ShipSystems;
  private production: ProductionOrders;
  private processor: RobotProcessor;
  private canLaunch: () => boolean;
  onRecovery: () => void = () => undefined;
  canAutomate: () => boolean = () => true;
  targetPreference: (target: SpaceTarget) => number = () => 0;
  constructor(
    world: GameState,
    industry: Industry,
    systems: ShipSystems,
    production: ProductionOrders,
    processor: RobotProcessor,
    canLaunch: () => boolean,
  ) {
    this.world = world;
    this.industry = industry;
    this.systems = systems;
    this.production = production;
    this.processor = processor;
    this.canLaunch = canLaunch;
  }
  sync(): void {
    for (const machine of this.industry.installed) {
      if (!industryDroneRole(machine) || this.units.has(machine.id)) continue;
      const home = () => {
        const dock =
          this.industry.installed.find(
            (unit) => unit.kind === 'Drone Dock' && unit.roomId === machine.roomId,
          ) ?? this.industry.installed.find((unit) => unit.kind === 'Drone Dock');
        const room = this.world.rooms.find(
          (entry) => entry.id === (dock?.roomId ?? machine.roomId),
        );
        return (
          droneDockExterior(
            this.world,
            this.systems.position,
            this.systems.heading,
            room &&
              (dock ||
                room.moduleKind === 'industry-drone-hangar' ||
                room.moduleKind === 'droneDock')
              ? room.id
              : undefined,
          )?.position ?? null
        );
      };
      const drone = new MiningDrone(
        this.systems.universe,
        machine.id,
        {
          position: home,
          space: () => ({
            ship: this.world,
            shipPosition: this.systems.position,
            heading: this.systems.heading,
            targets: this.systems.universe.around(this.systems.position, 1720),
          }),
          canReceive: () => true,
          receive: (material) => {
            this.production.receiveMaterial(material, 1);
            this.onRecovery();
            if (machine.kind === 'Salvage Drone' || machine.kind === 'Mining/Salvage Drone')
              this.industry.salvage(drone.readout.targetId ?? machine.id);
            return true;
          },
          survey: (id) => {
            const target = this.systems.target(id);
            if (!target) return false;
            this.systems.universe.scan(target.position);
            this.industry.recordSurvey(id);
            return true;
          },
        },
        {
          speed: 80,
          range: 1000,
          clearance: 3,
          miningSeconds: 10,
          targetKind:
            industryDroneRole(machine) === 'salvageDrone'
              ? 'wreck'
              : machine.kind === 'Mining/Salvage Drone'
                ? 'both'
                : 'asteroid',
          survey: machine.kind === 'Survey Drone',
        },
      );
      this.units.set(machine.id, { drone, automatic: null });
    }
  }
  get active(): boolean {
    return [...this.units.values()].some((unit) => unit.drone.active);
  }
  get present(): boolean {
    return this.units.size > 0;
  }
  get readout() {
    this.sync();
    return [...this.units].map(([id, unit]) => ({
      id,
      kind:
        this.industry.machine(id)?.kind === 'Restored Bot'
          ? industryDroneRole(this.industry.machine(id)) === 'salvageDrone'
            ? 'Salvage Drone'
            : 'Mining Drone'
          : (this.industry.machine(id)?.kind ?? 'Mining Drone'),
      identity: this.industry.items.find(
        (find) => find.id === this.industry.machine(id)?.originalFindId,
      )?.definitionId,
      charge: this.industry.machine(id)?.charge ?? 0,
      automatic: unit.automatic,
      slot: this.processor.status(id),
      ...unit.drone.readout,
    }));
  }
  request(id: string, target: string): boolean {
    this.sync();
    const unit = this.units.get(id);
    const machine = this.industry.machine(id);
    const role = industryDroneRole(machine);
    if (
      !unit ||
      unit.drone.active ||
      !machine ||
      !role ||
      !machine.enabled ||
      machine.health <= 0 ||
      machine.charge < 120 ||
      !this.canLaunch() ||
      !this.systems.stopped ||
      this.systems.manualRequested
    )
      return false;
    if (this.processor.reserve(id, role) !== 'active') {
      this.processor.release(id);
      return false;
    }
    if (!this.systems.lockEva() || !unit.drone.request(target)) {
      if (!this.active) this.systems.unlockEva();
      this.processor.release(id);
      return false;
    }
    return true;
  }
  recall(id: string): boolean {
    return this.units.get(id)?.drone.recall() ?? false;
  }
  setAutomatic(id: string, target: string | null): boolean {
    this.sync();
    const unit = this.units.get(id);
    if (!unit || (target !== null && target !== '*' && !this.systems.universe.isKnown(target)))
      return false;
    unit.automatic = target;
    return true;
  }
  tick(seconds: number, available: number): number {
    this.sync();
    let watts = 0;
    for (const [id, unit] of this.units) {
      const machine = this.industry.machine(id);
      if (!machine) continue;
      if (unit.drone.active) {
        if (!machine.enabled || machine.health <= 0 || machine.charge < 30) unit.drone.recall();
        machine.charge = Math.max(
          0,
          machine.charge - seconds * 2 * (1 - (machine.calibration ?? 0)),
        );
        unit.drone.tick(seconds);
        if (!unit.drone.active) this.processor.release(id);
      } else {
        if (
          machine.enabled &&
          machine.health > 0 &&
          machine.charge < 3600 &&
          available - watts >= 15
        ) {
          watts += 15;
          machine.charge = Math.min(3600, machine.charge + 15 * seconds);
        }
        if (unit.automatic && this.production.manualPendingCount === 0 && this.canAutomate()) {
          const target =
            unit.automatic === '*'
              ? this.systems.universe.knownIds
                .map((key) => this.systems.target(key))
                .filter(
                  (target): target is SpaceTarget =>
                    !!target &&
                      (machine.kind === 'Survey Drone'
                        ? !this.industry.surveyed(target.id)
                        : industryDroneRole(machine) === 'salvageDrone'
                          ? target.kind === 'wreck' &&
                            this.systems.universe.available(target.id) > 0
                          : target.kind === 'asteroid' &&
                            this.systems.universe.available(target.id) > 0),
                )
                .sort(
                  (a, b) =>
                    this.targetPreference(a) - this.targetPreference(b) ||
                      Math.hypot(
                        a.position.x - this.systems.position.x,
                        a.position.y - this.systems.position.y,
                      ) -
                        Math.hypot(
                          b.position.x - this.systems.position.x,
                          b.position.y - this.systems.position.y,
                        ),
                )[0]?.id
              : unit.automatic;
          if (target) this.request(id, target);
        }
      }
    }
    return watts;
  }
  snapshot(): IndustryDroneSave {
    return [...this.units].map(([id, unit]) => ({
      id,
      state: unit.drone.snapshot(),
      automatic: unit.automatic,
    }));
  }
  clear(): void {
    this.units.clear();
  }
  restore(saved?: IndustryDroneSave): void {
    this.clear();
    this.sync();
    const seen = new Set<string>();
    for (const entry of saved ?? []) {
      const unit = this.units.get(entry.id);
      if (
        !unit ||
        seen.has(entry.id) ||
        (entry.automatic !== null &&
          entry.automatic !== '*' &&
          !this.systems.universe.isKnown(entry.automatic))
      )
        throw new Error('Invalid manufactured drone');
      seen.add(entry.id);
      unit.drone.restore(entry.state);
      unit.automatic = entry.automatic;
      if (
        unit.drone.active &&
        (this.processor.status(entry.id) !== 'active' || !this.systems.lockEva())
      )
        throw new Error('Drone mission cannot resume');
    }
    for (const claim of this.systems.universe.snapshot().extractionClaims ?? [])
      if (this.units.has(claim.owner) && !seen.has(claim.owner))
        throw new Error('Drone cargo has no physical carrier');
  }
}
