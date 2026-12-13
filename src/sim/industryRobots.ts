import {
  stationFor,
} from '../content/home.ts';
import {
  isAutonomousRecipe,
  isInstallationRecipe,
  type RecipeId,
} from '../content/recipes.ts';
import type {
  ActorGroup,
} from './actorGroup.ts';
import type {
  Industry,
} from './industry.ts';
import type {
  ProductionOrder,
  ProductionOrders,
} from './production.ts';
import type {
  RobotProcessor,
  RobotRole,
} from './robotProcessor.ts';
import {
  TransportBot,
} from './transportBot.ts';
import type {
  GameState,
} from './world.ts';

export const manufacturedRobotRoles: Readonly<Record<string, RobotRole>> = {
  'Hauler Bot': 'haulBot',
  'Builder Bot': 'buildBot',
  'Repair Bot': 'repairBot',
  'Research Bot': 'researchBot',
  'Universal Bot': 'utilityBot',
  'Restored Bot': 'haulBot',
};
type Robot = { bot: TransportBot; role: RobotRole; workId: string | null };
export type IndustryRobotSave = readonly {
  id: string;
  state: ReturnType<TransportBot['snapshot']>;
  workId: string | null;
}[];

/** Each manufactured unit reuses the physical route, traffic, transport and charging systems. */
export class IndustryRobots {
  private readonly robots = new Map<string, Robot>();
  private readonly world: GameState;
  private readonly industry: Industry;
  private readonly production: ProductionOrders;
  private readonly actors: ActorGroup;
  private readonly processor: RobotProcessor;
  private readonly install: (id: RecipeId, order: ProductionOrder) => boolean;
  constructor(
    world: GameState,
    industry: Industry,
    production: ProductionOrders,
    actors: ActorGroup,
    processor: RobotProcessor,
    install: (id: RecipeId, order: ProductionOrder) => boolean,
  ) {
    this.world = world;
    this.industry = industry;
    this.production = production;
    this.actors = actors;
    this.processor = processor;
    this.install = install;
  }

  clear(): void {
    for (const [id] of this.robots) {
      this.actors.remove(id);
      this.production.releaseTransport(id);
      this.production.releaseWork(id);
    }
    this.robots.clear();
  }
  sync(): void {
    for (const machine of this.industry.installed) {
      const role =
        machine.kind === 'Restored Bot'
          ? (machine.robotRole ?? 'haulBot')
          : manufacturedRobotRoles[machine.kind];
      if (!role || role === 'miningDrone' || role === 'salvageDrone' || this.robots.has(machine.id))
        continue;
      const bot = new TransportBot(
        this.world,
        this.production,
        () => false,
        machine.id,
        machine.originalFindId ?? machine.kind,
      );
      const creation = [...this.production.snapshot().orders]
        .reverse()
        .find((order) => order.subjectId === machine.id);
      bot.commission(
        (creation ? stationFor(creation.stationId, this.world)?.tiles[0] : undefined) ??
          machine.approach,
      );
      bot.efficiency = () => 1 - (machine.calibration ?? 0);
      const robot = { bot, role, workId: null };
      this.robots.set(machine.id, robot);
      this.actors.add(
        bot.travel,
        () => (this.production.carriedMaterialFor(machine.id) ? 3 : 1),
        'bot',
      );
    }
  }
  get active(): boolean {
    return this.robots.size > 0;
  }
  refresh(): void {
    for (const robot of this.robots.values()) robot.bot.refresh();
  }
  get readout() {
    return [...this.robots].map(([id, { bot, role, workId }]) => ({
      id,
      role,
      kind: this.industry.machine(id)?.kind ?? 'Hauler Bot',
      name:
        this.industry.items.find((find) => find.id === this.industry.machine(id)?.originalFindId)
          ?.name ??
        this.industry.machine(id)?.kind ??
        id,
      workId,
      status: workId ? 'Working · ' + workId : bot.status,
      feet: bot.travel.feet,
      direction: bot.travel.direction,
      pose: bot.pose,
      cargo: this.production.carriedMaterialFor(id),
      charging: bot.charging,
      slot: this.processor.status(id),
    }));
  }

  private accepts(role: RobotRole, order: ProductionOrder): boolean {
    if (isAutonomousRecipe(order.recipeId)) return false;
    if (role === 'researchBot') return order.recipeId.startsWith('T');
    if (role === 'repairBot') return order.recipeId === 'Z1';
    if (role === 'buildBot')
      return isInstallationRecipe(order.recipeId) && !order.recipeId.startsWith('T');
    return role === 'utilityBot';
  }
  energyTechnician: () => boolean = () => false;
  coordinator: () => boolean = () => false;
  tick(seconds: number, power: number): number {
    this.sync();
    let used = 0;
    const units = [...this.robots];
    if (this.coordinator())
      units.sort((a, b) => Number(a[1].role === 'utilityBot') - Number(b[1].role === 'utilityBot'));
    for (const [id, robot] of units) {
      const { bot, role } = robot;
      bot.chargerPenalty = (tile) =>
        this.energyTechnician()
          ? [...this.robots.values()].filter(
            (other) =>
              other !== robot &&
                other.bot.travel.active?.tiles.some(
                  (point) => point.x === tile.x && point.y === tile.y,
                ),
          ).length * 15
          : 0;
      const enabled = this.industry.machine(id)?.enabled === true;
      const holding = !!this.production.carriedMaterialFor(id);
      if (enabled || holding) this.processor.reserve(id, role);
      else this.processor.release(id);
      const active = this.processor.status(id) === 'active' && (enabled || holding);
      const hauling = role === 'haulBot' || role === 'utilityBot';
      if (!holding && bot.enabled !== (active && hauling)) bot.setEnabled(active && hauling);
      if (!active && !holding) {
        this.production.releaseWork(id);
        robot.workId = null;
        continue;
      }
      let work = robot.workId ? this.production.get(robot.workId) : undefined;
      if (
        !bot.canTakeLoad ||
        !work ||
        !this.production.crewWorkAllowed(work) ||
        work.status !== 'smelting' ||
        work.paused ||
        !this.accepts(role, work) ||
        !this.production.backgroundServiceAllowed(work)
      ) {
        this.production.releaseWork(id);
        robot.workId = null;
        work = undefined;
      }
      if (!work && !holding && !bot.currentTask && bot.canTakeLoad) {
        work = this.production.activeOrders.find(
          (order) =>
            order.status === 'smelting' &&
            this.production.crewWorkAllowed(order) &&
            !order.paused &&
            this.production.backgroundServiceAllowed(order) &&
            this.accepts(role, order) &&
            !this.production.workOwner(order.id) &&
            (this.production.poweredFor?.(order) ?? true),
        );
        if (work && this.production.claimWork(work.id, id)) robot.workId = work.id;
        else work = undefined;
      }
      const station = work ? stationFor(work.stationId, this.world) : undefined;
      const order = work;
      const external =
        order && station && bot.travel.canReach(station)
          ? {
            destination: { ...station, id: 'robot-work:' + order.id },
            holding: false,
            arrive: () =>
              this.production.workCraft(
                order.id,
                seconds,
                this.production.poweredFor?.(order) ?? true,
                this.install,
                id,
              ),
          }
          : undefined;
      bot.tick(seconds, external);
      used += bot.receiveCharge(seconds, Math.max(0, power - used));
    }
    return used;
  }
  snapshot(): IndustryRobotSave {
    return [...this.robots].map(([id, robot]) => ({
      id,
      state: robot.bot.snapshot(),
      workId: robot.workId,
    }));
  }
  restore(saved?: IndustryRobotSave): void {
    this.clear();
    this.sync();
    const seen = new Set<string>();
    for (const entry of saved ?? []) {
      const robot = this.robots.get(entry.id);
      if (
        !robot ||
        seen.has(entry.id) ||
        (entry.workId !== null && typeof entry.workId !== 'string')
      )
        throw new Error('Invalid manufactured robot save');
      seen.add(entry.id);
      robot.bot.restore(entry.state);
      if (entry.workId !== null) {
        const order = this.production.get(entry.workId);
        if (
          !order ||
          !this.accepts(robot.role, order) ||
          !this.production.claimWork(entry.workId, entry.id)
        )
          throw new Error('Invalid robot work reservation');
      }
      robot.workId = entry.workId;
    }
    for (const order of this.production.pending)
      if (order.carrierId && !seen.has(order.carrierId))
        throw new Error('Robot cargo has no physical carrier');
  }
}
