import {
  stationFor,
} from '../content/home.ts';
import {
  isAutonomousRecipe,
  isInstallationRecipe,
  recipeFor,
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
import {
  isWorkFocus,
  sortWorkForFocus,
  type WorkFocus,
} from './workFocus.ts';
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
type Robot = {
  bot: TransportBot;
  role: RobotRole;
  workId: string | null;
  lastWorkTag?: string;
  focus?: WorkFocus;
};
export type IndustryRobotSave = readonly {
  id: string;
  state: ReturnType<TransportBot['snapshot']>;
  workId: string | null;
  lastWorkTag?: string;
  focus?: WorkFocus;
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
  setWorkFocus(id: string, focus: WorkFocus): boolean {
    const robot = this.robots.get(id);
    if (!robot || robot.role !== 'utilityBot' || !isWorkFocus(focus)) return false;
    robot.focus = focus;
    return true;
  }

  get readout() {
    return [...this.robots].map(([id, { bot, role, workId, focus }]) => ({
      focus: focus ?? 'balanced',
      id,
      role,
      kind: this.industry.machine(id)?.kind ?? 'Hauler Bot',
      name:
        this.industry.items.find((find) => find.id === this.industry.machine(id)?.originalFindId)
          ?.name ??
        this.industry.machine(id)?.kind ??
        id,
      identity: this.industry.items.find(
        (find) => find.id === this.industry.machine(id)?.originalFindId,
      )?.definitionId,
      workId,
      status: workId ? 'Working · ' + workId : bot.status,
      position: { ...bot.travel.position },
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
    if (role === 'researchBot') return order.recipeId.startsWith('T') || order.recipeId === 'Z9';
    if (role === 'repairBot') return order.recipeId === 'Z1';
    if (role === 'buildBot')
      return isInstallationRecipe(order.recipeId) && !order.recipeId.startsWith('T');
    return role === 'utilityBot';
  }
  energyTechnician: () => boolean = () => false;
  coordinator: () => boolean = () => false;
  energyTier: () => number = () => 0;
  coordinatorTier: () => number = () => 0;
  routerTier: () => number = () => 0;
  tick(seconds: number, power: number): number {
    this.sync();
    let used = 0;
    const units = [...this.robots];
    if (this.coordinator())
      units.sort((a, b) => Number(a[1].role === 'utilityBot') - Number(b[1].role === 'utilityBot'));
    if (this.energyTier() >= 3) units.sort((a, b) => b[1].bot.chargeRatio - a[1].bot.chargeRatio);
    for (const [id, robot] of units) {
      const { bot, role } = robot;
      bot.chargeThreshold = () => (this.energyTier() >= 3 || this.coordinatorTier() >= 3 ? 60 : 40);
      bot.deferCharging = () =>
        this.energyTier() >= 2 &&
        bot.chargeRatio > 0.15 &&
        units.some(([, other]) => other !== robot && other.bot.charging);
      if (this.routerTier() && bot.travel.waitingForTraffic)
        this.actors.rerouteAvailable(id, this.routerTier() >= 3);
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
        if (work?.status === 'completed')
          robot.lastWorkTag = recipeFor(work.recipeId).machine ?? work.recipeId;
        this.production.releaseWork(id);
        robot.workId = null;
        work = undefined;
      }
      if (!work && !holding && !bot.currentTask && bot.canTakeLoad) {
        const options = [...this.production.activeOrders];
        if (this.coordinatorTier() >= 2 && robot.lastWorkTag)
          options.sort(
            (a, b) =>
              Number((recipeFor(b.recipeId).machine ?? b.recipeId) === robot.lastWorkTag) -
              Number((recipeFor(a.recipeId).machine ?? a.recipeId) === robot.lastWorkTag),
          );
        work = sortWorkForFocus(options, robot.focus ?? 'balanced').find(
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
      ...(robot.lastWorkTag ? { lastWorkTag: robot.lastWorkTag } : {}),
      ...(robot.focus && robot.focus !== 'balanced' ? { focus: robot.focus } : {}),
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
        (entry.lastWorkTag !== undefined &&
          (typeof entry.lastWorkTag !== 'string' || !entry.lastWorkTag.trim())) ||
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
      if (entry.lastWorkTag) robot.lastWorkTag = entry.lastWorkTag;
      if (entry.focus !== undefined && !this.setWorkFocus(entry.id, entry.focus))
        throw new Error('Invalid robot work focus');
    }
    for (const order of this.production.pending)
      if (order.carrierId && !seen.has(order.carrierId))
        throw new Error('Robot cargo has no physical carrier');
  }
}
