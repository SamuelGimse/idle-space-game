import {
  equipmentBatch,
  equipmentMaxLevel,
  equipmentSpeed,
  equipmentTier,
  type StationEquipmentId,
  stationEquipmentIds,
  validEquipmentLevel,
} from '../content/equipmentProgression.ts';
import {
  isExpansionRoomKind,
} from '../content/expansionEquipment.ts';
import {
  createHome,
  createHomeLike,
  createStarterHome,
  expansionPorts,
  roomNameFor,
  type Station,
  stationFor,
  stationsFor,
} from '../content/home.ts';
import {
  industryRecipes,
  isIndustryRecipe,
  technologies,
} from '../content/industryCatalog.ts';
import {
  industryRooms,
  isIndustryRoomKind,
} from '../content/industryRooms.ts';
import {
  fluidMaterials,
  materialIds,
} from '../content/materials.ts';
import {
  type AutomaticSmeltingMaterial,
  automaticSmeltingRecipes,
  type CraftRecipeId,
  craftRecipes,
  craftStationNames,
  equipmentForRecipe,
  equipmentRecipe,
  equipmentRecipes,
  type FurnaceRecipeId,
  type InstallationKind,
  installationRecipes,
  isAutonomousRecipe,
  isFurnaceRecipe,
  isInstallationRecipe,
  isSmeltingRecipe,
  isUpgradeRecipe,
  recipeFor,
  type RecipeId,
  recipeInputs,
  type SmeltingRecipeId,
  smeltingRecipes,
  smeltIron,
  starterCraftRecipes,
} from '../content/recipes.ts';
import {
  isSpecializedSkill,
  skillTrees,
  specializationTier,
  type SpecializedSkill,
} from '../content/skillTrees.ts';
import {
  starterDeckRevision,
  starterRoomStations,
} from '../content/starterDeck.ts';
import type {
  SvaleLogEntry,
} from '../content/svaleLog.ts';
import {
  cannonBenefits,
  change,
  collectorBenefits,
  equipmentBenefits,
  type UpgradeEffect,
} from '../content/upgradeBenefits.ts';
import {
  workDefinition,
} from '../content/workCatalog.ts';
import {
  ActorGroup,
} from './actorGroup.ts';
import {
  AlienResearch,
  sampleStat,
  specimenBonus,
} from './alienResearch.ts';
import {
  starterRingPlanetReferences,
} from './ambientDebris.ts';
import {
  buildCatalog,
  type BuildFinish,
  buildInputs,
  type BuildKind,
  buildMaterial,
  buildQuantity,
  BuildQueue,
  buildSeconds,
  roomRecipeIds,
} from './buildQueue.ts';
import {
  simulationStep,
  startSimulation,
} from './clock.ts';
import {
  type BlueprintPlacement,
  blueprintRoom,
  compactRoomCount,
  type ConstructionPlan,
  isCorridorKind,
  planConstruction,
} from './constructionLayout.ts';
import {
  type CraftPlan,
  type CraftStep,
  planCraft,
} from './craftPlan.ts';
import {
  CrewDirector,
  crewPhase,
  type OrderPriority,
} from './crewDirector.ts';
import {
  type CrewSkill,
  crewSkills,
  type EngineeringBranch,
  engineeringBranchLevel,
  experienceLevel,
  isEngineeringBranch,
  rankProgress,
  restoreCrewExperience,
  type SavedCrewExperience,
  workSpeed,
} from './crewProgression.ts';
import {
  DeepSpaceExpedition,
} from './deepSpaceExpedition.ts';
import {
  cultureWatts,
  DomesticFood,
} from './domesticFood.ts';
import {
  droneDockExterior,
  starterDroneSettings,
} from './droneDock.ts';
import {
  EllieRoutine,
} from './ellieRoutine.ts';
import {
  computer,
  computerCapacity,
  terminalAvailable,
} from './equipment.ts';
import {
  EvaMission,
  evaSalvageRange,
} from './evaMission.ts';
import {
  Exploration,
  type SpaceTargetId,
  wreckOre,
} from './exploration.ts';
import {
  type CruiseCourse,
  ShipSystems,
} from './flight.ts';
import {
  GameFeedback,
} from './gameFeedback.ts';
import {
  type HomeLayout,
  migrateHomeJourneys,
} from './homeMigration.ts';
import {
  HumanoidBot,
} from './humanoidBot.ts';
import {
  type CannonSide,
  Industry,
  type MachineAutomaticRecipe,
} from './industry.ts';
import {
  industryDroneRole,
  industryDroneRoles,
  IndustryDrones,
} from './industryDrones.ts';
import {
  IndustryRobots,
  manufacturedRobotRoles,
} from './industryRobots.ts';
import {
  Inventory,
  type MaterialId,
} from './inventory.ts';
import {
  materialNames,
} from './inventoryGrid.ts';
import {
  Journey,
} from './journey.ts';
import {
  type MaterialCost,
  materialCost,
} from './materialCost.ts';
import {
  MaterialYield,
} from './materialYield.ts';
import {
  MiningDrone,
} from './miningDrone.ts';
import {
  MiningProbe,
} from './miningProbe.ts';
import {
  nextOrderPriority,
  priorityOf,
} from './orderPriority.ts';
import {
  type CollectedMaterial,
  PhysicalMining,
} from './physicalMining.ts';
import {
  PilotingExperience,
} from './pilotingExperience.ts';
import {
  automaticOrderId,
  canCancelProduction,
  isAutomaticOrder,
  isMachineAutomaticOrder,
  machinePriorities,
  type MachinePriority,
  type ProductionOrder,
  ProductionOrders,
  productionRecipe,
  productionStatusLabel,
  transportLabel,
} from './production.ts';
import {
  RobotProcessor,
} from './robotProcessor.ts';
import {
  RoomRestoration,
} from './roomRestoration.ts';
import {
  feedbackPoint,
  sessionFeedbackFacts,
} from './sessionFeedback.ts';
import {
  contains,
  type Door,
  type FloorTile,
  isWalkable,
} from './ship.ts';
import {
  type BowCannonId,
  isBowCannonId,
} from './shipGeometry.ts';
import {
  migrateStarterPassages,
} from './starterPassageMigration.ts';
import {
  TransportBot,
} from './transportBot.ts';
import {
  chooseTransportWorker,
  isTransportMode,
  type TransportMode,
  transportModeLabels,
  type TransportWorker,
} from './transportPolicy.ts';
import {
  cometContainsSeeds,
  radarRanges,
} from './universe.ts';
import {
  type WorkCapabilities,
  workCapabilities,
  workCapabilityContext,
} from './workCapabilities.ts';
import {
  isWorkFocus,
  type WorkFocus,
} from './workFocus.ts';

type Home = ReturnType<typeof createHome>;
type PowerPriority = 'production' | 'mining';

export type UpgradeKind = InstallationKind | 'cannon' | StationEquipmentId;
const basicDriveWork = [
  'electricDrive',
  'boostDrive',
  'driveTank',
  'drivePipe',
  'basicFuel',
] as const satisfies readonly InstallationKind[];
export type CometSearchResult = 'seeds' | 'empty';
type UpgradeOption = {
  readonly id: UpgradeKind;
  readonly label: string;
  readonly level: number;
  readonly maximum: number;
  readonly detail: string;
  readonly cost: MaterialCost | null;
  readonly canOrder: boolean;
  readonly effects: readonly UpgradeEffect[];
  readonly requirement: string;
};

type EquipmentOption = UpgradeOption & {
  readonly benefit: string;
  readonly nextEvolution: number;
  readonly requirement: string;
};

const initialEquipmentLevels: Record<StationEquipmentId, number> = {
  smelter: 1,
  greenhouse: 1,
  workshop: 1,
  probe: 1,
};

export type QueueRow = {
  id: number;
  label: string;
  priority: OrderPriority;
  status: string;
  progress: number;
  capabilities: WorkCapabilities;
};

export type BuildRow = {
  readonly id: string;
  readonly kind: BuildKind;
  readonly cost: MaterialCost;
  readonly label: string;
  readonly status: string;
  readonly progress: number | null;
  readonly reserved: boolean;
  readonly placed: boolean;
  readonly worker: string;
  readonly locked: boolean;
  readonly capabilities: WorkCapabilities;
};

export type ProductionRow = {
  readonly id: string;
  readonly label: string;
  readonly status: string;
  readonly canCancel: boolean;
  readonly progress: number | null;
  readonly assignment: TransportMode | 'default';
  readonly worker: string;
  readonly priority: OrderPriority;
  readonly locked: boolean;
  readonly capabilities: WorkCapabilities;
};

export { stationPanelFor } from './panels.ts';

const starterDroneId = 'mining-drone';

export const doorNames = ['Engine', 'Smelter', 'Workshop', 'Cockpit', 'Cabin', 'Galley'] as const;
export const demoTimes = [
  { minute: 750, label: '12:30 Play' },
  { minute: 1050, label: '17:30 Help Ellie' },
  { minute: 1080, label: '18:00 Bedtime' },
  { minute: 0, label: '00:00 Sleep' },
  { minute: 420, label: '07:00 Work' },
] as const;

const idleElectricalDraw = {
  smelter: 0,
  workshop: 0,
  cultivator: 0,
  cannons: 0,
  collector: 0,
  pipCharger: 0,
  extraction: 0,
};

export class CrewSession {
  readonly feedback = new GameFeedback(false);
  private nextFeedbackSample = 0;
  private pendingKeepsakeVisit: string | null = null;
  private collectorTransferRequested = false;
  readonly travel: Journey;
  readonly director: CrewDirector;
  readonly ellie: EllieRoutine;
  readonly actors: ActorGroup;
  private readonly world: Home;
  private readonly inventory: Inventory;
  private readonly production: ProductionOrders;
  readonly industry: Industry;
  readonly industryRobots: IndustryRobots;
  readonly industryDrones: IndustryDrones;
  private readonly construction: BuildQueue;
  private readonly robotProcessor = new RobotProcessor();
  readonly bot: TransportBot;
  readonly humanoid: HumanoidBot | null;
  private humanoidRegistered = false;
  readonly systems: ShipSystems;
  readonly restoration: RoomRestoration;
  readonly food: DomesticFood;
  readonly exploration: Exploration;
  readonly mining: PhysicalMining | null;
  readonly eva: EvaMission | null;
  readonly probe: MiningProbe | null;
  readonly deepSpace: DeepSpaceExpedition | null;
  private readonly drone: MiningDrone | null;
  private queuedDrone: SpaceTargetId | null = null;
  private nextProductionId = 1;
  private crewXp = restoreCrewExperience();
  private engineeringBranch: EngineeringBranch | null = null;
  private readonly miningYield = new MaterialYield();
  private readonly pilotingRoutes = new PilotingExperience();
  private readonly alienResearch = new AlienResearch();
  private equipmentLevels = { ...initialEquipmentLevels };
  private automaticSmeltingMaterial: AutomaticSmeltingMaterial = smeltIron.id;
  private completingComputerInstallation = false;
  private powerPriority: PowerPriority = 'production';
  private electricalDraw = idleElectricalDraw;
  private builderTool: 'installed' | 'assigned' | null = null;
  private policy: TransportMode = 'callum';
  private readonly assignments = new Map<string, TransportMode>();

  constructor(
    world: Home,
    travel = new Journey(world),
    starterOre = 1,
    mealsEnabled = false,
    miningEnabled = false,
    evaEnabled = false,
  ) {
    this.inventory = new Inventory({
      ironOre: world.layoutId === 'home-v4' && world.lockedRooms?.size ? 0 : starterOre,
      ironBar: 0,
    });
    this.restoration = new RoomRestoration(world, this.inventory);
    this.food = new DomesticFood(
      world,
      mealsEnabled || world.starterDeck === true,
      () => this.equipmentLevels.greenhouse,
      (work) => this.creditCrewWork('farming', work, true),
    );
    this.production = new ProductionOrders(undefined, this.inventory, (recipe, work, automated) =>
      recipe === 'Z6'
        ? undefined
        : this.creditCrewWork(
          this.productionSkill(recipe),
          work,
          isAutonomousRecipe(recipe) || automated === true,
        ));
    this.industry = new Industry(world, this.inventory, this.production);
    this.industry.instantUpgrades = world.starterDeck === true;
    this.industry.installUpgrade = (id, order) => this.completeInstallation(id, order);
    this.industry.calibrationBonus = () => workSpeed(this.crewXp.robotics, 0.25) - 1;
    this.industry.onSurvey = () => this.creditCrewWork('exploration', 20);
    this.industry.canModify = (id) => {
      const machine = this.industry.machine(id);
      return (
        this.ellie?.homeFurniture !== id &&
        !(machine?.kind === 'Airlock Chamber' && this.eva?.airlockRoomId === machine.roomId) &&
        !(machine?.kind === 'Drone Dock' && (this.drone?.active || this.industryDrones?.active))
      );
    };
    this.industry.requireExteriorConstruction = world.starterDeck === true;
    this.production.crewWorkAllowed = (order) => !this.industry.isExteriorOrder(order);
    this.industry.sync();
    this.production.orderPreference = (order) => this.skillOrderPreference(order);
    this.production.outputBonus = (order, worker, quantity) => {
      const recipe = recipeFor(order.recipeId);
      if (recipe.machine !== 'Extraction' || !recipe.output) return 0;
      const bonus =
        worker === 'primary'
          ? this.miningYield.collect(
            recipe.output.material,
            quantity,
            workSpeed(this.crewXp.mining, 0.25) - 1,
          ) - quantity
          : 0;
      this.creditCrewWork('mining', quantity, worker !== 'primary');
      return bonus;
    };
    this.production.transportPreference = (worker, order) => {
      const position =
        worker === 'primary'
          ? this.travel.position
          : worker === 'pip'
            ? this.bot.travel.position
            : this.industryRobots?.readout.find((unit) => unit.id === worker)?.position;
      const station = stationFor(order.stationId, this.world);
      const point = station?.tiles[0];
      if (!position || !point) return 0;
      const distance = Math.abs(position.x - point.x) + Math.abs(position.y - point.y);
      const room = this.world.rooms.find((room) => contains(room, position));
      const sameRoom = !!room && contains(room, point);
      if (this.skillBranch('logistics', 'a'))
        return (
          (sameRoom ? -50 : 0) +
          (this.skillBranch('logistics', 'a') >= 2 && order.status === 'ready-output' && sameRoom
            ? -50
            : 0)
        );
      if (this.skillBranch('logistics', 'b'))
        return distance + (this.skillBranch('logistics', 'b') >= 2 && sameRoom ? -10 : 0);
      return 0;
    };
    this.production.carryCapacity = (worker) => this.carryingCapacity(worker);
    this.production.preferPrecision = (order) =>
      this.skillBranch('crafting', 'a') > 0 &&
      (this.skillBranch('crafting', 'a') < 3 ||
        order.recipeId.startsWith('U') ||
        /Circuit|Lens|Glass|Optic/.test(recipeFor(order.recipeId).label));
    this.production.precisionChance = (_order, automated) =>
      this.starterDeck ? 0.05 + (automated ? 0 : workSpeed(this.crewXp.crafting, 0.2) - 1) : 0;
    this.production.efficiencyFor = (order) => {
      const quality = 1 + ((this.industry.machine(order.stationId)?.quality ?? 0.5) - 0.5) * 0.2;
      const research =
        order.recipeId.startsWith('T') || order.recipeId === 'Z7' || order.recipeId === 'Z9';
      const technology = technologies.find((entry) => entry.id === order.recipeId);
      const related = (id: string) => {
        const other = technologies.find((entry) => entry.id === id);
        return (
          !!technology &&
          !!other &&
          id !== technology.id &&
          other.requires.some((parent) => technology.requires.includes(parent))
        );
      };
      const shared =
        research && this.skillBranch('research', 'a') >= 2
          ? Math.min(
            0.1,
            this.industry.learned.filter(related).length * 0.02 +
                (this.skillBranch('research', 'a') >= 3
                  ? this.production.activeOrders.filter(
                    (other) => other.stationId !== order.stationId && related(other.recipeId),
                  ).length * 0.05
                  : 0),
          )
          : 0;
      return quality * (1 + shared);
    };
    this.industry.wreckReader = () => this.skillBranch('exploration', 'b');
    this.industry.recyclerTier = () => this.skillBranch('crafting', 'b');
    this.industry.shareResearchData = () => this.skillBranch('research', 'a') >= 3;
    this.industry.miningPreference = (material) =>
      this.skillBranch('mining', 'b')
        ? -materialIds.indexOf(material)
        : this.skillBranch('mining', 'a') &&
            this.production.pending.some((order) =>
              recipeInputs(recipeFor(order.recipeId)).some((input) => input.material === material))
          ? -100
          : 0;
    this.industry.preserveQuality = () => this.skillBranch('crafting', 'a') >= 2;
    this.industry.precisionBonus = () => workSpeed(this.crewXp.crafting, 0.2) - 1;
    this.industry.discoveryBonus = () => workSpeed(this.crewXp.exploration, 0.4) - 1;
    this.industry.fieldRepair = () =>
      this.skillBranch('mechanics', 'a') >= 3
        ? 0.75
        : this.skillBranch('mechanics', 'a') >= 2
          ? 0.5
          : 0;
    this.production.canServiceBackground = () => this.usedCapacity === 0;
    this.production.poweredFor = (order) => this.poweredProductionIds.has(order.id);
    this.production.canReceive = (order) => this.industry.canReceive(order);
    this.production.canFeed = (order) => this.industry.feedAvailable(order);
    this.production.onServiceDelivery = (order) => this.industry.complete(order.recipeId, order);
    this.production.onDelivery = (units, workerId) => {
      const automated = workerId !== 'primary' || this.bot.enabled;
      this.creditCrewWork('logistics', units, automated);
      if (automated) {
        this.industry.discover('robot-delivery');
        const robot = this.industryRobots.readout.find((unit) => unit.id === workerId);
        const name = workerId === 'primary' ? 'Pip' : (robot?.name ?? workerId);
        const firstDelivery =
          !this.industry.hasDiscovery('automation-delivered:' + workerId) &&
          !this.feedback.remembered('first-delivery:' + workerId);
        if (!this.industry.hasDiscovery('automation-delivered:' + workerId)) {
          this.industry.discover('automation-keepsake:' + JSON.stringify([workerId, name]));
          this.industry.discover('automation-delivered:' + workerId);
        }
        const position = workerId === 'primary' ? this.bot.travel.feet : robot?.feet;
        if (firstDelivery)
          this.feedback.once('first-delivery:' + workerId, {
            kind: 'automation',
            title: name + ' · first delivery',
            major: false,
            ...(position ? { position } : {}),
            source: workerId,
            lines: [
              {
                label: name + ' delivered the first cargo',
                value: String(units),
                detail: 'Physically delivered · your automation is working',
              },
            ],
          });
      }
    };
    this.construction = new BuildQueue(
      this.inventory,
      world,
      (kind) =>
        this.engineeringBranch === 'shipwright'
          ? isCorridorKind(kind)
          : this.engineeringBranch === 'installer' && isExpansionRoomKind(kind),
      (kind) => this.buildFinishMethod(kind),
      () => this.industry.roomCapacity,
    );
    this.world = world;
    const physicalMining =
      (miningEnabled || evaEnabled || world.starterDeck === true) && world.layoutId === 'home-v4';
    this.systems = new ShipSystems(
      world,
      physicalMining,
      () =>
        this.inventory.totalUnits +
        this.production.inFlightUnits +
        (this.mining?.bufferedCount ?? 0) +
        (this.mining?.storageReserved ?? 0),
      () => this.mining?.activeBowMuzzle,
    );
    this.systems.universe.extraRadarRange = () => this.industry.radarRange;
    this.systems.precisionPilot = () => this.skillBranch('piloting', 'a');
    this.systems.economicalPilot = () => this.skillBranch('piloting', 'b');
    this.systems.turningSpeed = () => workSpeed(this.crewXp.piloting, 0.2);
    this.systems.extraSolarGeneration = () => this.industry.solarGeneration;
    this.systems.extraGeneration = () => this.industry.generation;
    this.systems.extraElectricDrives = () => this.industry.electricDriveStrength;
    this.systems.burnExtraDrive = (seconds) => this.industry.burnDrive(seconds);
    this.systems.engineSpeed = () => this.industry.engineSpeed;
    this.systems.pilotEfficiency = () => 2 - workSpeed(this.crewXp.piloting, 0.15);
    this.systems.extraBoostDrives = () => this.industry.extraBoostDrives;
    this.systems.burnExtraBoost = (seconds) => this.industry.burnBoost(seconds);
    this.systems.extraReserve = () => this.industry.reservePower;
    this.systems.settleExtra = (seconds, net) => this.industry.settlePower(seconds, net);
    this.mining = physicalMining
      ? new PhysicalMining(world, this.systems.universe, this.inventory, () => this.systems.heading)
      : null;
    if (this.mining) {
      this.mining.cannon.targetPreference = (target) => {
        const material =
          target.kind === 'comet' ? 'waterIce' : (target.mineral ?? target.ore ?? 'ironOre');
        if (this.skillBranch('mining', 'b'))
          return -[
            'ironOre',
            'waterIce',
            'silicates',
            'copperOre',
            'titaniumOre',
            'coreMineral',
            'prismDust',
          ].indexOf(material);
        if (this.skillBranch('mining', 'a')) {
          const needed = this.production.pending.some((order) =>
            recipeInputs(recipeFor(order.recipeId)).some((input) => input.material === material));
          return (
            (needed ? -10000 : 0) -
            (this.skillBranch('mining', 'a') >= 2 ? this.systems.universe.remaining(target.id) : 0)
          );
        }
        return 0;
      };
      this.mining.cannon.onBeam = (id, seconds) => this.industry.heatMount(id, seconds);
      this.mining.cannon.onMountShot = (id) => this.industry.heatMount(id, 1);
      this.mining.additionalCannons = () => this.industry.cannonMounts;
      this.mining.collectorMounts = () => this.industry.collectorMounts;
      this.mining.additionalCollectors = () => this.industry.extraCollectors;
      this.systems.debrisWaypoint = (id) => this.mining?.debrisWaypoint(id, this.systems.position);
    }
    this.humanoid = world.starterDeck ? new HumanoidBot(world, this.systems) : null;
    this.exploration = new Exploration(world, this.systems.universe);
    this.deepSpace = world.starterDeck
      ? new DeepSpaceExpedition(this.systems, () => this.eva?.sampling)
      : null;
    if (this.deepSpace) {
      this.deepSpace.archive.signalHunter = () => this.skillBranch('exploration', 'a');
      this.deepSpace.archive.wreckReader = () => this.skillBranch('exploration', 'b');
    }
    if (world.layoutId === 'home-v4' && world.lockedRooms?.size) {
      if (world.starterDeck) this.systems.universe.beginQuietStart();
      this.exploration.begin(world.starterDeck === true);
    }
    this.actors = new ActorGroup(world);
    this.travel = travel;
    travel.speedMultiplier = () => (this.callumCargo ? workSpeed(this.crewXp.logistics, 0.2) : 1);
    this.travel.setRestorationAccess(() => this.restoration.accessRoom);
    this.ellie = new EllieRoutine(world, world.daughter);
    this.bot = new TransportBot(
      world,
      this.production,
      () => !!this.mining?.pipCargo || !!this.builderCargo,
    );
    this.director = new CrewDirector(
      travel,
      this.ellie,
      () =>
        this.production.manualPendingCount +
        this.construction.rows.length +
        this.restoration.rows.length +
        (this.mining?.pendingCount ?? 0) +
        Number(
          this.crewExteriorWork &&
            !(
              this.eva?.readout.kind === 'repair' &&
              !!this.industry.machine(this.eva.readout.targetId ?? '')?.exteriorOrderId
            ),
        ) +
        Number(this.alienResearch.current !== null),
      this.production,
      () =>
        !this.bot.enabled &&
        !this.callumConstructionCargo &&
        !this.restoration.cargo &&
        !this.mining?.callumCargo &&
        !this.food.carryingHarvest,
      () => this.externalDestination(),
      (dt) => this.workExternal(dt),
      () => this.furnaceHasPower,
      () =>
        this.systems.manualRequested ||
        (this.builderTool !== 'assigned' && this.construction.active) ||
        this.systems.furnaceDamaged ||
        this.restoration.active ||
        !!this.alienResearch.current ||
        !!this.mining?.callumCargo ||
        (!!this.production.craftingOrder && this.craftPowered) ||
        this.food.carryingHarvest,
      () => this.food.canHarvest && (!this.food.active || !this.callumCargo),
      (stationId) => {
        if (stationId !== 'garden' && !this.industry.readyGardens.includes(stationId)) return false;
        if (!this.food.harvest()) return false;
        if (stationId !== 'garden') this.industry.harvestBed(stationId);
        this.creditCrewWork(
          'farming',
          workDefinition('garden').duration * this.food.readout(true).harvestQuantity,
        );
        return true;
      },
      this.food.meals,
      () => !this.callumCargo && !this.food.carryingHarvest && !this.systems.manualRequested,
      () => this.layoutId !== 'home-v4' || this.completingComputerInstallation,
      () => this.crewExteriorWork,
      () => equipmentSpeed(this.equipmentLevels.smelter),
      () => 120 / (equipmentSpeed(this.equipmentLevels.greenhouse) + this.farmingSpeed - 1),
      () => this.starterDeck && this.systems.manualRequested,
    );
    this.director.additionalChildActivities = () =>
      this.industry.installed
        .filter(
          (machine) =>
            machine.enabled &&
            machine.health > 0 &&
            ['Toy Shelf', 'Family Picture', 'Sofa', 'Telescope', 'Wall Screen'].includes(
              machine.kind,
            ),
        )
        .map((machine) => machine.id);
    this.director.additionalGardens = () => this.industry.readyGardens;
    this.director.additionalLeisure = () =>
      this.industry.installed
        .filter(
          (machine) =>
            machine.enabled &&
            machine.health > 0 &&
            [
              'Sofa',
              'Shower',
              'Telescope',
              'Recovery Bed',
              'Toy Shelf',
              'Family Picture',
              'Coffee Maker',
              'Wall Screen',
            ].includes(machine.kind),
        )
        .map((machine) => machine.id);
    this.actors.add(travel, () =>
      this.callumCargo || this.food.carryingHarvest ? 3 : this.director.transport ? 2 : 1);
    this.actors.add(this.ellie.travel, () => 1);
    this.actors.add(
      this.bot.travel,
      () => (this.botCargo ? 3 : this.bot.currentTask ? 2 : 0),
      'bot',
    );
    this.eva =
      (evaEnabled || world.starterDeck === true) && physicalMining
        ? new EvaMission(
          world,
          this.systems,
          travel,
          this.actors,
          [this.ellie.travel, this.bot.travel],
          {
            available: (work) => {
              if (work.kind === 'survey') return !!this.deepSpace?.evaSite(work.targetId);
              if (work.kind === 'sample') return !!this.deepSpace?.sampleSite(work);
              if (work.kind === 'repair')
                return (
                  work.damageVersion === 0 &&
                    ((isBowCannonId(work.targetId) &&
                      (this.mining?.cannonNeedsRepair(work.targetId) ?? false)) ||
                      !!this.industryExteriorWorkFor(work.targetId))
                );
              return this.cargoRestored && this.evaWreckAvailable(work.targetId);
            },
            deliver: (work) => {
              if (work.kind === 'survey')
                return this.deepSpace?.recordEva(work.targetId) ?? false;
              if (work.kind === 'sample')
                return this.deepSpace?.archive.recordSample(work.targetId) ?? false;
              if (
                work.kind === 'repair' &&
                  this.industry.machine(work.targetId)?.exteriorOrderId
              ) {
                const order = this.industryExteriorWorkFor(work.targetId);
                return (
                  !!order &&
                    this.production.workCraft(
                      order.id,
                      recipeFor(order.recipeId).durationSeconds,
                      true,
                      (id, current) => this.industry.complete(id, current, true),
                    )
                );
              }
              if (work.kind === 'repair')
                return (
                  isBowCannonId(work.targetId) &&
                    (this.mining?.repairCannon(work.targetId) ?? false)
                );
              return (
                this.exploration.salvage(
                  this.systems.position,
                  () => {
                    this.production.receiveOre(wreckOre);
                    this.feedback.emit({
                      kind: 'salvage',
                      title: 'Salvage complete',
                      source: this.systems.target(work.targetId)?.name ?? 'Wreck',
                      lines: [
                        {
                          label: materialNames.ironOre,
                          value: '+' + wreckOre,
                          material: 'ironOre',
                          quantity: wreckOre,
                          detail: 'Delivered to storage',
                        },
                      ],
                    });
                    if (this.starterDeck) this.industry.salvage(work.targetId);
                  },
                  work.targetId,
                  this.systems.hull,
                  evaSalvageRange,
                ) !== null
              );
            },
            surveySite: (id) => this.deepSpace?.evaSite(id),
            salvageCargo: (id) =>
              id === 'wreck' && !this.exploration.coffinFound ? 'coffin' : 'ore',
            sampleSite: (work) => this.deepSpace?.sampleSite(work),
            repairPoint: (id) =>
              isBowCannonId(id)
                ? this.mining?.cannonRepairPoint(id)
                : this.industry.exteriorPoint(id),
          },
        )
        : null;
    this.probe = world.starterDeck
      ? new MiningProbe(
        world,
        this.systems,
        travel,
        this.actors,
        [this.ellie.travel, this.bot.travel],
        {
          canReceive: (quantity) =>
            this.cargoRestored &&
              (this.exploration.coffinFound || this.temporaryUsed + quantity <= 8),
          deposit: (quantity) => this.production.receiveOre(quantity),
        },
        () => this.equipmentLevels.probe,
        {
          site: (id) => this.deepSpace?.probeSite(id),
          deliver: (id) => this.deepSpace?.recordProbe(id) ?? false,
        },
      )
      : null;
    this.drone = this.starterDeck
      ? new MiningDrone(
        this.systems.universe,
        starterDroneId,
        {
          position: () =>
            droneDockExterior(this.world, this.systems.position, this.systems.heading)
              ?.position ?? null,
          space: () => ({
            ship: this.world,
            shipPosition: this.systems.position,
            heading: this.systems.heading,
            targets: this.systems.universe.around(
              this.systems.position,
              starterDroneSettings.range + 720,
            ),
          }),
          canReceive: () => this.exploration.coffinFound,
          receive: (ore) => {
            this.production.receiveMaterial(ore, 1);
            return true;
          },
        },
        starterDroneSettings,
      )
      : null;
    this.industryDrones = new IndustryDrones(
      world,
      this.industry,
      this.systems,
      this.production,
      this.robotProcessor,
      () => !this.crewExteriorWork && !this.drone?.active && this.exploration.coffinFound,
    );
    this.industryDrones.onRecovery = () => this.creditCrewWork('mining', 1, true);
    this.industryDrones.canAutomate = () => this.usedCapacity === 0;
    this.industryDrones.targetPreference = (target) =>
      this.skillBranch('exploration', 'b')
        ? Number(target.kind !== 'wreck')
        : this.skillBranch('mining', 'b')
          ? -[
            'ironOre',
            'waterIce',
            'silicates',
            'copperOre',
            'titaniumOre',
            'coreMineral',
            'prismDust',
          ].indexOf(target.mineral ?? target.ore ?? 'ironOre')
          : 0;
    this.industryRobots = new IndustryRobots(
      world,
      this.industry,
      this.production,
      this.actors,
      this.robotProcessor,
      (id, order) => this.completeInstallation(id, order),
    );
    this.industryRobots.energyTier = () => this.skillBranch('robotics', 'a');
    this.industryRobots.coordinatorTier = () => this.skillBranch('robotics', 'b');
    this.industryRobots.routerTier = () => this.skillBranch('logistics', 'b');
    this.industryRobots.energyTechnician = () => this.skillBranch('robotics', 'a') > 0;
    this.industryRobots.coordinator = () => this.skillBranch('robotics', 'b') > 0;
    this.systems.onArrival = (name) =>
      this.feedback.emit({
        kind: 'navigation',
        title: 'Arrived',
        source: name,
        lines: [{ label: name, value: 'Course complete' }],
      });
    this.inventory.onDeposit = (material, quantity, precision) =>
      this.feedback.deposit(material, materialNames[material], quantity, precision);
    this.industry.onFeedback = (event) =>
      this.feedback.emit({
        ...event,
        source: this.systems.target(event.source)?.name ?? event.source,
      });
    const onFluidConsumption = this.production.onFluidsConsumed;
    this.production.onFluidsConsumed = (order) => {
      onFluidConsumption?.(order);
      this.feedback.once('fluid-flow:' + order.stationId, {
        kind: 'connection',
        title: 'Production line flowing',
        source: order.stationId,
        lines: [
          {
            label: 'Fluid delivered',
            value: 'Connected',
            detail: 'Tank feed supplied this production order',
          },
        ],
      });
    };
    if (this.mining) {
      this.mining.cannon.onImpact = (impact) =>
        this.feedback.emit({
          kind: impact.shattered ? 'shatter' : 'hit',
          title: impact.shattered ? 'Asteroid shattered' : 'Hit',
          source: impact.targetId,
          lines: [],
          position: impact.position,
          exterior: true,
        });
      this.mining.onCapture = (id, point) => {
        if (!this.feedback.enabled) return;
        const material = this.mining?.fragmentMaterial(id) ?? 'ironOre';
        this.feedback.emit({
          kind: 'capture',
          title: 'Captured',
          source: id,
          exterior: true,
          position: point,
          lines: [
            {
              label: materialNames[material],
              value: '+1',
              material,
              quantity: 1,
              detail: 'Collector buffer',
            },
          ],
        });
      };
    }
    if (this.deepSpace)
      this.deepSpace.archive.onFinding = (entry, evidence) => {
        if (entry.kind === 'sample' && this.feedback.enabled && this.feedback.presenting)
          this.pendingKeepsakeVisit = entry.name;
        this.feedback.emit({
          kind:
            entry.kind === 'sample' ? 'sample' : entry.kind === 'history' ? 'history' : 'discovery',
          title:
            entry.kind === 'sample'
              ? 'New specimen aboard'
              : entry.kind === 'history'
                ? 'New archive entry'
                : 'Discovery recorded',
          source: entry.name,
          lines: [{ label: entry.name, value: evidence.method, detail: evidence.detail }],
        });
      };
    this.food.onHarvest = (quantity, delivered) =>
      this.feedback.emit({
        kind: 'harvest',
        title: delivered ? 'Harvest delivered' : 'Fresh harvest',
        source: 'garden',
        position: feedbackPoint(world, delivered ? 'foodFridge' : 'garden') ?? travel.feet,
        lines: [
          {
            label: 'Tomatoes',
            value: '+' + quantity,
            detail: delivered ? 'Stored in the refrigerator' : 'Carrying to the refrigerator',
          },
        ],
      });
  }

  enableFeedback(): void {
    this.feedback.enabled = true;
    this.baselineFeedback();
  }

  private baselineFeedback(): void {
    for (const record of this.svaleLog ?? [])
      if (record.read) this.feedback.remember('svale:' + record.id);
    for (const id of materialIds)
      if (this.inventory.view(id).total > 0) this.feedback.remember('material:' + id);
    this.feedback.observe(sessionFeedbackFacts(this, this.world));
  }

  carryingCapacity(worker = 'primary'): number {
    return worker === 'primary' ? Math.round(4 * workSpeed(this.crewXp.logistics, 0.5)) : 4;
  }

  setCallumWorkFocus(focus: WorkFocus): boolean {
    if (!isWorkFocus(focus)) return false;
    this.production.primaryWorkFocus = focus;
    return true;
  }

  get crewProgress() {
    const total = crewSkills.reduce((sum, skill) => sum + this.crewXp[skill], 0);
    return {
      workFocus: this.production.primaryWorkFocus,
      overall: rankProgress(total),
      engineering: {
        branch: this.engineeringBranch,
        unlocked: this.canChooseEngineeringBranch,
        requiredLevel: engineeringBranchLevel,
        level: experienceLevel(this.crewXp.engineering),
      },
      skills: crewSkills.map((skill) => ({
        skill,
        ...rankProgress(this.crewXp[skill]),
        bonus:
          skill === 'crafting'
            ? `+${((workSpeed(this.crewXp.crafting, 0.2) - 1) * 100).toFixed(1)} pp precision`
            : skill === 'mining'
              ? `+${((workSpeed(this.crewXp.mining, 0.25) - 1) * 100).toFixed(1)}% yield`
              : skill === 'logistics'
                ? `${Math.round(4 * workSpeed(this.crewXp.logistics, 0.5))} cargo · +${((workSpeed(this.crewXp.logistics, 0.2) - 1) * 100).toFixed(1)}% loaded speed`
                : skill === 'exploration'
                  ? `+${((workSpeed(this.crewXp.exploration, 0.4) - 1) * 100).toFixed(1)}% discovery chance`
                  : skill === 'robotics'
                    ? `${((workSpeed(this.crewXp.robotics, 0.25) - 1) * 100).toFixed(1)}% calibration saving`
                    : skill === 'piloting'
                      ? `+${((workSpeed(this.crewXp.piloting, 0.2) - 1) * 100).toFixed(1)}% turn rate · ${((workSpeed(this.crewXp.piloting, 0.15) - 1) * 100).toFixed(1)}% fuel saving`
                      : '',
        choices: isSpecializedSkill(skill) ? skillTrees[skill] : null,
        branch: this.industry.skillBranches[skill] ?? null,
        tier: specializationTier(experienceLevel(this.crewXp[skill])),
        speed:
          skill === 'engineering'
            ? this.engineeringSpeed
            : skill === 'mechanics'
              ? this.mechanicsSpeed
              : skill === 'farming'
                ? this.farmingSpeed
                : 1,
      })),
    };
  }

  chooseSkillBranch(skill: SpecializedSkill, branch: 'a' | 'b' | null): boolean {
    return (
      this.starterDeck &&
      isSpecializedSkill(skill) &&
      (branch === null || experienceLevel(this.crewXp[skill]) >= 3) &&
      this.industry.chooseBranch(skill, branch)
    );
  }
  private skillBranch(skill: SpecializedSkill, branch: 'a' | 'b'): number {
    return this.industry.skillBranches[skill] === branch
      ? specializationTier(experienceLevel(this.crewXp[skill]))
      : 0;
  }
  private skillOrderPreference(order: ProductionOrder): number {
    const recipe = recipeFor(order.recipeId);
    const machine = this.industry.machine(order.stationId);
    if (order.recipeId === 'Z1')
      return (
        -1000 +
        (this.skillBranch('mechanics', 'a') && machine?.health === 0
          ? -100
          : (machine?.health ?? 1) * 100) +
        (this.skillBranch('mechanics', 'b') >= 2 && machine
          ? Math.min(
            10,
            Math.abs(machine.approach.x - this.travel.position.x) +
                Math.abs(machine.approach.y - this.travel.position.y),
          )
          : 0)
      );
    if (this.skillBranch('crafting', 'b') && recipe.machine === 'Recycler')
      return (
        -30 -
        (this.skillBranch('crafting', 'b') >= 2 &&
        recipeInputs(recipe).some(
          (input) => input.material === 'brokenBoard' || input.material === 'robotParts',
        )
          ? 5
          : 0)
      );
    if (this.skillBranch('crafting', 'a') && /Circuit|Lens|Glass|Optic/.test(recipe.label))
      return -20;
    if (this.skillBranch('research', 'a') && order.recipeId.startsWith('T')) {
      const technology = technologies.find((entry) => entry.id === order.recipeId);
      return (
        -10 -
        this.industry.learned.filter((id) => {
          const known = technologies.find((entry) => entry.id === id);
          return known?.requires.some((parent) => technology?.requires.includes(parent));
        }).length
      );
    }
    if (this.skillBranch('research', 'b') && (order.recipeId === 'Z9' || order.recipeId === 'Z7')) {
      const find = this.industry.items.find((find) => find.id === order.subjectId);
      const linked =
        find &&
        this.industry.items.some(
          (other) => other.id !== find.id && other.origin === find.origin && other.analyzed,
        );
      return (
        -20 -
        (this.skillBranch('research', 'b') >= 2 && linked ? 10 : 0) -
        (this.skillBranch('research', 'b') >= 3 && find
          ? this.industry.researchQuestions(find.id).length * 5
          : 0)
      );
    }

    return 0;
  }
  private get canChooseEngineeringBranch(): boolean {
    return (
      this.starterDeck &&
      this.constructionAvailable &&
      experienceLevel(this.crewXp.engineering) >= engineeringBranchLevel
    );
  }

  chooseEngineeringBranch(branch: EngineeringBranch | null): boolean {
    if (branch !== null && (!isEngineeringBranch(branch) || !this.canChooseEngineeringBranch))
      return false;
    if (branch === this.engineeringBranch) return false;
    this.engineeringBranch = branch;
    return true;
  }

  private get alienSamples() {
    return this.deepSpace?.archive.entries.filter((entry) => entry.kind === 'sample') ?? [];
  }

  private get alienSlots(): number {
    return 1 + Math.floor((experienceLevel(this.crewXp.alienResearch) - 1) / 7);
  }

  get alienReadout() {
    const saved = this.alienResearch.snapshot();
    return {
      labBuilt: !!stationFor('alienResearchBench', this.world),
      slots: this.alienSlots,
      nextSlotLevel: this.alienSlots * 7 + 1,
      used: saved.active.length,
      current: saved.order,
      samples: this.alienSamples.map((sample) => ({
        id: sample.id,
        name: sample.name,
        stat: sampleStat(sample.id),
        bonus: specimenBonus * 100,
        analyzed: saved.analyzed.includes(sample.id),
        active: saved.active.includes(sample.id),
      })),
    };
  }

  researchAlienSample(id: string): boolean {
    const station = stationFor('alienResearchBench', this.world);
    if (!station || !this.canOrder || !this.travel.canReach(station)) return false;
    return this.alienResearch.request(id, this.alienSamples);
  }

  toggleAlienSample(id: string): boolean {
    return this.alienResearch.toggle(id, this.alienSlots);
  }

  private buildFinishMethod(kind: BuildKind): BuildFinish {
    const level = experienceLevel(this.crewXp.engineering);
    const hull = isCorridorKind(kind) || kind === 'hullRoom';
    const relevant =
      this.engineeringBranch === 'shipwright'
        ? hull
        : this.engineeringBranch === 'installer' && isExpansionRoomKind(kind);
    if (!relevant || level < 8) return 'inspect';
    if (level >= 15) return 'onsite';
    return this.engineeringBranch === 'shipwright' ? 'repeat' : 'modules';
  }

  private get farmingSpeed(): number {
    return workSpeed(this.crewXp.farming, 0.3) + this.alienResearch.bonus('farming');
  }

  private get engineeringSpeed(): number {
    return workSpeed(this.crewXp.engineering, 0.3) + this.alienResearch.bonus('engineering');
  }

  private get mechanicsSpeed(): number {
    return workSpeed(this.crewXp.mechanics, 0.35) + this.alienResearch.bonus('mechanics');
  }

  private creditCrewWork(skill: CrewSkill, work: number, automated = false): void {
    if (!this.starterDeck || work <= 0) return;
    const beforeSkill = experienceLevel(this.crewXp[skill]);
    const beforeTotal = this.feedback.enabled
      ? crewSkills.reduce((sum, id) => sum + this.crewXp[id], 0)
      : 0;
    const gain = work * (automated ? 0.1 : 1);
    this.crewXp[skill] += gain;
    if (
      this.feedback.enabled &&
      (experienceLevel(this.crewXp[skill]) !== beforeSkill ||
        experienceLevel(beforeTotal + gain) !== experienceLevel(beforeTotal))
    )
      this.nextFeedbackSample = 0;
  }

  private productionSkill(recipe: RecipeId): CrewSkill {
    if (recipeFor(recipe).machine === 'Extraction') return 'mining';
    if (recipe === 'Z1') return 'mechanics';
    if (recipe === 'Z5') return 'robotics';
    if (recipe === 'Z7' || recipe === 'Z9') return 'research';
    if (recipe.startsWith('T')) return 'research';
    if (recipeFor(recipe).machine === 'Robot Bay') return 'robotics';
    if (recipe === 'installPipBuilderTool' || recipe === 'installBasicProcessor') return 'robotics';
    if (isInstallationRecipe(recipe) && recipe !== 'refineBasicFuel') return 'engineering';
    return 'crafting';
  }

  snapshot() {
    const processor = this.robotProcessor.snapshot();
    const data = {
      version: 1 as const,
      ...(this.production.primaryWorkFocus !== 'balanced'
        ? { callumWorkFocus: this.production.primaryWorkFocus }
        : {}),
      ...(this.feedback.snapshot().length ? { feedbackHistory: this.feedback.snapshot() } : {}),
      ...(this.starterDeck ? { industry: this.industry.snapshot() } : {}),
      ...(this.industryDrones.present ? { industryDrones: this.industryDrones.snapshot() } : {}),
      ...(this.industryRobots.active ? { industryRobots: this.industryRobots.snapshot() } : {}),
      ...(this.starterDeck
        ? {
          humanoid: this.humanoid?.snapshot(),
          crewXp: { ...this.crewXp } as SavedCrewExperience,
          pilotingRoutes: this.pilotingRoutes.snapshot(),
          ...(Object.keys(this.miningYield.snapshot()).length
            ? { miningYield: this.miningYield.snapshot() }
            : {}),
          alienResearch: this.alienResearch.snapshot(),
        }
        : {}),
      ...(this.engineeringBranch ? { engineeringBranch: this.engineeringBranch } : {}),
      systems: this.systems.snapshot(),
      exploration: this.exploration.snapshot(),
      ...(this.deepSpace ? { deepSpace: this.deepSpace.archive.snapshot() } : {}),
      ...(this.deepSpace?.lights === false ? { surveyLights: false as const } : {}),
      ...(this.mining ? { mining: this.mining.snapshot() } : {}),
      ...(this.eva ? { eva: this.eva.snapshot() } : {}),
      ...(this.probe ? { probe: this.probe.snapshot() } : {}),
      ...(this.drone && this.droneDockInstalled ? { drone: this.drone.snapshot() } : {}),
      ...(this.starterDeck ? { equipmentLevels: { ...this.equipmentLevels } } : {}),
      ...(this.powerPriority === 'mining'
        ? { powerPriority: this.powerPriority as PowerPriority }
        : {}),
      ...(this.builderTool ? { builderTool: this.builderTool } : {}),
      ...(this.queuedDrone ? { queuedDrone: this.queuedDrone } : {}),
      ...(processor.processors ||
      this.queuedDrone ||
      this.drone?.active ||
      this.industryRobots.active ||
      this.industryDrones.present ||
      this.restoration.humanoidInstalled
        ? { robotProcessor: processor }
        : {}),
      machinePriority: this.machinePriority,
      ...(this.automaticSmeltingMaterial !== smeltIron.id
        ? { automaticSmeltingMaterial: this.automaticSmeltingMaterial as AutomaticSmeltingMaterial }
        : {}),
      layout: (this.world.layoutId ?? 'home-v3') as HomeLayout,
      ...(this.world.layoutId === 'home-v4'
        ? {
          bridgeRevision: this.bridgeRevision,
          restoration: this.restoration.snapshot(),
          food: this.food.snapshot(),
        }
        : {}),
      doors: this.world.doors.map((door) => ({ id: door.id, open: door.open })),
      production: this.production.snapshot(),
      construction: this.construction.snapshot(),
      director: this.director.snapshot(),
      callum: this.travel.snapshot(),
      ellie: this.ellie.snapshot(),
      pip: this.bot.snapshot(),
      nextProductionId: this.nextProductionId,
      transportPolicy: this.policy,
      transportAssignments: [...this.assignments.entries()].filter(([id]) =>
        this.production.pending.some((order) => order.id === id)),
    };
    // Plain detached JSON, including when Vue wraps actor positions in reactive proxies.
    return JSON.parse(JSON.stringify(data)) as typeof data;
  }

  restore(saved: ReturnType<CrewSession['snapshot']>): void {
    // A corrupt save must not partially replace a running game.
    if ((saved.layout === 'home-v4') !== (this.world.layoutId === 'home-v4'))
      throw new Error(
        'Different ship layout. Open the matching Modular or Legacy edition to load this file.',
      );
    if (
      this.world.layoutId === 'home-v4' &&
      (this.starterDeck
        ? ![4, 5].includes(saved.bridgeRevision ?? 0)
        : saved.bridgeRevision !== this.bridgeRevision)
    )
      throw new Error(
        this.starterDeck
          ? 'Different modular deck. Open the matching expedition to load this file.'
          : 'Previous modular bridge layout. Start a new expedition; older saves are preserved.',
      );
    if (!!saved.eva !== this.evaEnabled)
      throw new Error('Different EVA edition. Use the matching game edition.');
    if (!!saved.mining !== this.miningEnabled)
      throw new Error('Different mining edition. Use the matching game edition.');
    const base = this.starterDeck
      ? createStarterHome(true, saved.bridgeRevision as 4 | 5)
      : createHomeLike(this.world);
    const validate = (base: ReturnType<typeof createHome>) =>
      new CrewSession(base, undefined, 1, this.mealsEnabled, this.miningEnabled, this.evaEnabled);
    let detached = JSON.parse(JSON.stringify(saved)) as typeof saved;
    const checked = validate(base);
    checked.applySnapshot(detached);
    if (
      this.starterDeck &&
      saved.bridgeRevision === 4 &&
      !saved.eva?.mission &&
      !saved.probe?.mission &&
      !saved.drone?.mission &&
      !saved.industryDrones?.some((unit) => unit.state.mission)
    ) {
      try {
        const migrated = migrateStarterPassages(detached, base);
        const replacement = createStarterHome();
        validate(replacement).applySnapshot(migrated);
        detached = migrated;
      } catch {
        // A valid older ship stays playable if its extensions cannot move safely.
        // Reattempt at the next load, after exterior work or conflicting builds finish.
      }
    }
    // Only adopt a base after both the previous and destination snapshots validate.
    // The validator has rebuilt its expansions, so select a fresh bare deck here.
    if (this.starterDeck) {
      this.construction.restoreBase(createStarterHome(true, detached.bridgeRevision as 4 | 5));
      Object.assign(this.world, { starterRevision: detached.bridgeRevision });
    }
    this.applySnapshot(detached);
    this.pendingKeepsakeVisit = null;
    this.feedback.restore(detached.feedbackHistory);
    this.nextFeedbackSample = 0;
    if (this.feedback.enabled) this.baselineFeedback();
  }

  private applySnapshot(saved: ReturnType<CrewSession['snapshot']>): void {
    this.feedback.restore(saved.feedbackHistory);
    if (saved.crewXp !== undefined && !this.starterDeck) throw new Error('Different crew edition');
    this.crewXp = restoreCrewExperience(saved.crewXp);
    if (!this.setCallumWorkFocus(saved.callumWorkFocus ?? 'balanced'))
      throw new Error('Invalid Callum work focus');
    this.miningYield.restore(saved.miningYield);
    if (this.world.layoutId === 'home-v4') {
      if (!saved.restoration) throw new Error('Missing modular restoration state');
      this.restoration.restoreLocks(saved.restoration);
    }
    this.industryRobots.clear();
    this.industryDrones.clear();
    if (
      saved.engineeringBranch !== undefined &&
      (!isEngineeringBranch(saved.engineeringBranch) || !this.canChooseEngineeringBranch)
    )
      throw new Error('Invalid engineering branch');
    this.engineeringBranch = saved.engineeringBranch ?? null;
    this.construction.restoreGeometry(saved.construction);
    if (saved.industry && !this.starterDeck) throw new Error('Different industry edition');
    this.industry.restore(saved.industry);
    if (
      Object.keys(this.industry.skillBranches).some(
        (skill) => isSpecializedSkill(skill) && experienceLevel(this.crewXp[skill]) < 3,
      )
    )
      throw new Error('Skill specialization requires level 3');
    if (saved.deepSpace !== undefined && !this.deepSpace)
      throw new Error('Different exploration edition');
    if (saved.surveyLights !== undefined && (saved.surveyLights !== false || !this.deepSpace))
      throw new Error('Invalid exterior lights setting');
    if (this.deepSpace) {
      this.deepSpace.archive.restore(saved.deepSpace);
      this.deepSpace.lights = saved.surveyLights !== false;
    }
    const mining = saved.mining;
    const cannon = mining?.cannon;
    const surveyedTargets = this.deepSpace
      ? [
        ...this.deepSpace.archive.chartedHabitatRocks,
        ...(cannon?.damage.map(([id]) => id) ?? []),
        ...(cannon?.projectiles.map(({ targetId }) => targetId) ?? []),
        ...(mining?.version === 3
          ? starterRingPlanetReferences(mining.ambient, mining.inbound)
          : []),
      ]
      : [];
    if (saved.alienResearch !== undefined && !this.starterDeck)
      throw new Error('Different alien research edition');
    this.alienResearch.restore(saved.alienResearch, this.alienSamples, this.alienSlots);
    if (this.alienResearch.current && !stationFor('alienResearchBench', this.world))
      throw new Error('Alien research requires a laboratory');
    this.systems.restore(saved.systems, surveyedTargets);
    if (saved.pilotingRoutes !== undefined && !this.starterDeck)
      throw new Error('Different piloting edition');
    this.pilotingRoutes.restore(saved.pilotingRoutes, this.systems.position);
    this.electricalDraw = idleElectricalDraw;
    const queuedDrone = saved.queuedDrone ?? null;
    if (
      queuedDrone !== null &&
      (typeof queuedDrone !== 'string' ||
        this.systems.target(queuedDrone)?.kind !== 'asteroid' ||
        !this.systems.universe.isKnown(queuedDrone) ||
        !this.droneDockInstalled ||
        !saved.drone ||
        saved.drone.mission ||
        !saved.robotProcessor)
    )
      throw new Error('Invalid queued mining drone');
    this.queuedDrone = queuedDrone;
    const extractionClaims = saved.systems?.universe?.extractionClaims ?? [];
    if (
      extractionClaims.some(
        (claim) =>
          claim.owner !== starterDroneId && !industryDroneRole(this.industry.machine(claim.owner)),
      ) ||
      (extractionClaims.some((claim) => claim.owner === starterDroneId) && !saved.drone) ||
      (saved.drone && !this.droneDockInstalled)
    ) {
      throw new Error('Save requires a mining drone installation');
    }
    this.exploration.restore(
      saved.exploration ?? new Exploration(this.world).snapshot(),
      !saved.systems?.universe,
    );
    if (this.exploration.probe && this.exploration.miningTarget !== this.systems.orbitTarget)
      throw new Error('An active probe requires the matching orbit');
    const priority = saved.machinePriority ?? 'off';
    if (!machinePriorities.includes(priority)) throw new Error('Invalid machine priority');
    this.production.automaticPriority = priority;
    const powerPriority = saved.powerPriority ?? 'production';
    if (
      !['production', 'mining'].includes(powerPriority) ||
      (powerPriority === 'mining' && !this.starterDeck)
    )
      throw new Error('Invalid power priority');
    this.powerPriority = powerPriority;
    if (
      saved.version !== 1 ||
      !['home-v1', 'home-v2', 'home-v3', 'home-v4'].includes(saved.layout) ||
      !Number.isSafeInteger(saved.nextProductionId) ||
      saved.nextProductionId < 1 ||
      saved.doors.length !== this.world.doors.length
    )
      throw new Error('Unsupported save');
    const doors = new Map(saved.doors.map((door) => [door.id, door.open]));
    for (const door of this.world.doors) {
      const open = doors.get(door.id);
      if (
        typeof open !== 'boolean' ||
        (door.passage && !open) ||
        (open &&
          door.roomIds.some((id) => this.world.lockedRooms?.has(id)) &&
          !this.restoration.canOpenSavedDoor(door))
      )
        throw new Error('Invalid saved doors');
      door.open = open;
    }
    this.restoration.validateRestorationDoor();
    migrateHomeJourneys(this.world, saved.layout, [
      saved.callum,
      saved.ellie.travel,
      saved.pip.travel,
    ]);
    if (saved.layout !== 'home-v4') saved.layout = 'home-v3';
    this.actors.resetYields();
    this.restoreEquipmentLevels(saved.equipmentLevels);
    const material =
      saved.automaticSmeltingMaterial === undefined
        ? smeltIron.id
        : saved.automaticSmeltingMaterial;
    if (material !== 'auto' && !this.automaticRecipes.some((recipe) => recipe.id === material))
      throw new Error('Invalid automatic smelting material');
    this.automaticSmeltingMaterial = material;
    this.production.restore(saved.production);
    this.industry.tanks.reconcile();
    this.industry.sync(true);
    for (const order of this.production.pending) {
      if (
        order.machineBound &&
        (!this.industry.machine(order.stationId) || !isIndustryRecipe(order.recipeId))
      )
        throw new Error('Invalid machine-bound production');
      if (isIndustryRecipe(order.recipeId) && !order.machineBound)
        throw new Error('Missing machine identity');
    }
    if (
      this.production.pending.some(
        (order) =>
          isAutomaticOrder(order.id) &&
          !isMachineAutomaticOrder(order.id) &&
          !order.id.startsWith('auto-extract-') &&
          !this.automaticRecipes.some((recipe) => recipe.id === order.recipeId),
      )
    )
      throw new Error('Automatic smelting order requires an unlocked recipe');
    if (saved.restoration) this.restoration.restore(saved.restoration);
    if (
      !this.workshopRestored &&
      (saved.production.orders.some((order) => this.requiresWorkshop(order)) ||
        this.components.metalPlate.total ||
        this.components.metalRod.total ||
        this.components.mechanicalPart.total ||
        this.components.servoMotor.total ||
        this.components.controlCore.total)
    )
      throw new Error('Workshop not restored');
    if (this.food.active) {
      this.food.restore(saved.food ?? new DomesticFood(this.world).snapshot());
    }
    if (
      !this.storageReady &&
      (this.ironOre.total ||
        this.ironBars.total ||
        this.advancedMetalUnits ||
        this.components.metalPlate.total ||
        this.components.metalRod.total ||
        this.components.mechanicalPart.total ||
        saved.production.orders.length ||
        this.components.servoMotor.total ||
        this.components.controlCore.total ||
        saved.construction.orders.length)
    )
      throw new Error('Storage not recovered');
    if (
      this.frozenSeeds.total &&
      !this.exploration.coffinFound &&
      (!this.starterDeck || !this.cargoRestored)
    )
      throw new Error('No storage for frozen samples');
    this.construction.restore(saved.construction);
    const builderTool = saved.builderTool ?? null;
    if (
      builderTool !== null &&
      (!['installed', 'assigned'].includes(builderTool) ||
        !this.hasBuilderStation ||
        (builderTool === 'assigned' && saved.pip.enabled))
    ) {
      throw new Error('Invalid saved builder tool');
    }
    this.builderTool = builderTool;
    if (this.mining && saved.mining) {
      if (
        this.exploration.mining &&
        this.systems.target(this.exploration.miningTarget ?? '')?.kind === 'asteroid'
      )
        throw new Error('Prototype and physical asteroid extraction cannot coexist');
      this.mining.restore(saved.mining);
      if (
        (!this.cargoRestored || !this.collectorAvailable) &&
        (saved.mining.cannon.nextShotId !== 1 ||
          this.mining.pendingCount ||
          this.mining.carriedMaterial)
      )
        throw new Error('Mining hardware is not restored');
      if (!this.exploration.coffinFound && this.temporaryUsed > 8)
        throw new Error('Temporary storage capacity exceeded');
    }
    this.nextProductionId = saved.nextProductionId;
    // Older checkpoints used only Pip's enabled flag to identify the transport worker.
    const policy = saved.transportPolicy ?? (saved.pip.enabled ? 'pip' : 'callum');
    if (!isTransportMode(policy)) throw new Error('Invalid transport policy');
    this.policy = policy;
    this.assignments.clear();
    for (const [id, mode] of saved.transportAssignments ?? []) {
      if (
        !isTransportMode(mode) ||
        this.assignments.has(id) ||
        !this.production.pending.some((order) => order.id === id)
      ) {
        throw new Error('Invalid saved transport assignment');
      }
      this.assignments.set(id, mode);
    }
    if (this.builderTool === 'assigned' && !this.builderTransportAvailable) {
      throw new Error('Pip has a conflicting transport assignment');
    }
    const processor = saved.robotProcessor;
    const droneNeedsSlot = !!(saved.drone?.mission || this.queuedDrone);
    this.robotProcessor.restore(processor);
    if (
      processor &&
      (processor.processors >
        1 + this.industry.installed.filter((machine) => machine.kind === 'Processor').length ||
        (processor.processors
          ? !this.hasBuilderStation &&
            !this.industry.installed.some((machine) => machine.kind === 'Processor')
          : !droneNeedsSlot &&
            !this.restoration.humanoidInstalled &&
            !this.industry.installed.some(
              (machine) =>
                !!manufacturedRobotRoles[machine.kind] || !!industryDroneRoles[machine.kind],
            )) ||
        processor.requests.some(({ id, role }) =>
          id === starterDroneId
            ? role !== 'miningDrone' || !droneNeedsSlot
            : id === 'pip'
              ? role !== 'haulBot' || !this.botAvailable
              : id === 'humanoid'
                ? role !== 'repairBot' || !this.restoration.humanoidInstalled
                : (this.industry.machine(id)?.robotRole ??
                    manufacturedRobotRoles[this.industry.machine(id)?.kind ?? ''] ??
                    industryDroneRoles[this.industry.machine(id)?.kind ?? '']) !== role))
    ) {
      throw new Error('Invalid installed processor');
    }
    if (droneNeedsSlot && this.robotProcessor.status(starterDroneId) === null)
      throw new Error('Mining drone is missing its processor request');
    if (this.starterDeck && this.botAvailable) this.robotProcessor.reserve('pip', 'haulBot');
    if (this.restoration.humanoidInstalled) this.robotProcessor.reserve('humanoid', 'repairBot');
    if (saved.humanoid !== undefined && !this.humanoid)
      throw new Error('Different humanoid edition');
    this.humanoid?.restore(saved.humanoid, this.restoration.humanoidInstalled);
    this.syncHumanoid();
    if (!this.botAvailable && saved.pip.enabled)
      throw new Error('Robot unavailable in this starter ship');
    this.bot.restore(saved.pip);
    this.travel.restore(saved.callum);
    this.restoration.validateRestorationTravel(this.travel);
    this.ellie.restore(saved.ellie);
    this.director.restore(saved.director);
    this.validateInstallations(saved.production.orders);
    this.validateEquipmentOrders(saved.production.orders);
    for (const machine of this.industry.snapshot().machines)
      if (machine.exteriorOrderId) {
        const order = this.production.get(machine.exteriorOrderId);
        if (
          !order ||
          order.status !== 'smelting' ||
          (order.subjectId ?? order.stationId) !== machine.id
        )
          throw new Error('Exterior assembly has no funded work order');
      }
    if (this.eva && saved.eva) this.eva.restore(saved.eva);
    this.probe?.restore(saved.probe);
    if (this.drone) {
      this.drone.restore(saved.drone ?? { version: 1, completed: 0, mission: null });
      if (
        this.drone.active &&
        (this.crewExteriorWork ||
          this.robotProcessor.reserve(starterDroneId, 'miningDrone') !== 'active' ||
          (this.drone.holdsShip && !this.systems.lockEva()))
      )
        throw new Error('Drone cannot resume with the saved flight or processor state');
    }
    this.industryRobots.restore(saved.industryRobots);
    this.industryDrones.restore(saved.industryDrones);
    this.food.meals?.validateActors(this.travel, this.ellie, this.director.elapsedMinutes);
    if (
      (this.bot.enabled && this.director.transport) ||
      (this.mining?.pipCargo &&
        (!this.botAvailable || saved.pip.task || (this.bot.enabled && this.carriedMaterial))) ||
      (this.builderCargo && this.mining?.pipCargo) ||
      (this.callumConstructionCargo && this.carriedMaterial && !this.bot.enabled) ||
      (this.mining?.callumCargo &&
        (this.callumConstructionCargo ||
          this.restoration.cargo ||
          (!this.bot.enabled && this.carriedMaterial))) ||
      (this.food.carryingHarvest && this.callumCargo) ||
      (this.food.meals?.active &&
        (this.callumCargo ||
          this.food.carryingHarvest ||
          this.director.transport !== null ||
          saved.director.activeJob !== null)) ||
      (this.eva?.active && this.probe?.active) ||
      this.systems.evaLocked !==
        (!!this.eva?.active ||
          !!this.probe?.holdsShip ||
          !!this.drone?.holdsShip ||
          this.industryDrones.active) ||
      (this.probe?.active && !this.exploration.coffinFound) ||
      (this.crewExteriorWork &&
        (this.callumCargo ||
          this.food.carryingHarvest ||
          this.food.meals?.active ||
          saved.director.activeJob ||
          saved.director.activeTransport ||
          saved.director.family.eventId)) ||
      this.usedCapacity > this.director.capacity
    ) {
      throw new Error('Invalid saved task ownership or queue capacity');
    }
    this.actors.validateReservations();
  }

  get layoutId(): HomeLayout {
    return this.world.layoutId ?? 'home-v3';
  }
  get starterDeck(): boolean {
    return this.world.starterDeck === true;
  }
  private get bridgeRevision(): 2 | 4 | 5 {
    return this.starterDeck ? (this.world.starterRevision ?? starterDeckRevision) : 2;
  }
  get botAvailable(): boolean {
    return this.restoration.robotInstalled;
  }

  private syncHumanoid(): void {
    const installed = this.restoration.humanoidInstalled;
    if (installed && this.humanoid && !this.humanoidRegistered) {
      this.actors.add(this.humanoid.travel, () => (this.humanoid?.canRepair ? 1 : 0), 'bot');
      this.humanoidRegistered = true;
    } else if (!installed && this.humanoidRegistered) {
      this.actors.remove('humanoid');
      this.humanoidRegistered = false;
    }
  }

  private get humanoidWorking(): boolean {
    return (
      this.restoration.humanoidInstalled && this.robotProcessor.status('humanoid') === 'active'
    );
  }

  get humanoidReadout() {
    return {
      ...this.roomReadout('humanoid'),
      installed: this.restoration.humanoidInstalled,
      active: this.humanoidWorking,
      status: !this.restoration.humanoidInstalled
        ? 'Damaged'
        : this.humanoidWorking
          ? (this.humanoid?.status ?? 'Standby')
          : 'Waiting for processor slot',
    };
  }

  get damagedPip() {
    const stage = this.restoration.pipRepair;
    const position = stage === 'carried' ? this.travel.feet : this.restoration.pipRepairPosition;
    return stage && position ? { position, carried: stage === 'carried' } : null;
  }
  get workPcAvailable(): boolean {
    return terminalAvailable(this.world, 'desk');
  }
  get constructionAvailable(): boolean {
    return terminalAvailable(this.world, 'constructionPc');
  }
  get cargoRestored(): boolean {
    return !this.world.lockedRooms?.has('storage');
  }
  get miningEnabled(): boolean {
    return this.mining !== null;
  }

  get evaEnabled(): boolean {
    return this.eva !== null;
  }

  private get crewExteriorWork(): boolean {
    return !!this.eva?.active || !!this.probe?.active;
  }

  get exclusiveExteriorWork(): boolean {
    return this.crewExteriorWork || !!this.drone?.active || this.industryDrones.active;
  }

  private get droneDockInstalled(): boolean {
    return this.starterDeck && !!stationFor('droneDock', this.world);
  }

  get droneReadout() {
    return this.droneDockInstalled && this.drone
      ? { ...this.drone.readout, queued: this.queuedDrone }
      : null;
  }

  private droneRequirement(id: SpaceTargetId): string | null {
    if (this.exclusiveExteriorWork) return 'Finish the current exterior mission first.';
    if (!this.exploration.coffinFound) return 'Recover the Storage Coffin first.';
    if (!this.systems.stopped || this.systems.manualRequested)
      return 'Stop the ship before launch.';
    if (this.systems.universe.available(id) < 1) return 'No unreserved ore remains.';
    if (this.systems.gapTo(id) > starterDroneSettings.range) return 'Approach the asteroid.';
    return null;
  }

  requestMiningDrone(id: SpaceTargetId): boolean {
    if (!this.drone || !this.droneDockInstalled || this.queuedDrone || this.droneRequirement(id))
      return false;
    this.queuedDrone = id;
    if (this.robotProcessor.reserve(starterDroneId, 'miningDrone') === 'waiting') return true;
    const launched = this.launchQueuedDrone();
    if (!launched && this.queuedDrone) this.recallMiningDrone();
    return launched;
  }

  recallMiningDrone(): boolean {
    if (this.queuedDrone) {
      this.queuedDrone = null;
      return this.robotProcessor.release(starterDroneId);
    }
    return this.drone?.recall() ?? false;
  }

  private launchQueuedDrone(): boolean {
    const id = this.queuedDrone;
    if (!id || !this.drone || !this.systems.lockEva()) return false;
    this.queuedDrone = null;
    if (!this.drone.request(id)) {
      this.systems.unlockEva();
      this.robotProcessor.release(starterDroneId);
      return false;
    }
    this.exploration.stopMining();
    return true;
  }

  private tickMiningDrone(dt: number): void {
    if (this.queuedDrone) {
      if (!this.systems.universe.available(this.queuedDrone)) this.recallMiningDrone();
      else if (
        this.robotProcessor.status(starterDroneId) === 'active' &&
        !this.droneRequirement(this.queuedDrone)
      )
        this.launchQueuedDrone();
    }
    if (!this.drone?.active) return;
    this.drone.tick(dt);
    if (!this.drone.active) {
      if (!this.industryDrones.active) this.systems.unlockEva();
      this.robotProcessor.release(starterDroneId);
    }
  }

  get probeReadout() {
    return this.probe?.readout ?? null;
  }

  get probePosition() {
    return this.probe?.position ?? null;
  }

  private industryExteriorWorkFor(id: string): ProductionOrder | undefined {
    const machine = this.industry.machine(id);
    const order = machine?.exteriorOrderId
      ? this.production.get(machine.exteriorOrderId)
      : undefined;
    return order?.status === 'smelting' &&
      !order.paused &&
      (order.subjectId ?? order.stationId) === id
      ? order
      : undefined;
  }
  private canStartEvaWork(allowOrbit = false): boolean {
    return (
      !!this.eva?.ready &&
      !this.exclusiveExteriorWork &&
      this.cargoRestored &&
      this.canOrder &&
      (allowOrbit || !this.systems.orbitTarget) &&
      !this.systems.evaLocked &&
      !this.callumCargo &&
      !this.food.carryingHarvest &&
      this.director.canStartExclusiveWork
    );
  }

  private evaWreckAvailable(id: SpaceTargetId): boolean {
    return (
      this.systems.universe.isKnown(id) &&
      this.exploration.canSalvage(this.systems.position, id, this.systems.hull, evaSalvageRange)
    );
  }

  get canStartEva(): boolean {
    return this.canStartEvaWork();
  }

  get evaReadout() {
    return this.eva
      ? { ...this.eva.readout, canStart: this.canStartEva, canRepair: this.canStartEvaWork(true) }
      : null;
  }

  get evaVisuals() {
    return this.eva?.visuals ?? null;
  }

  requestEvaSalvage(id: SpaceTargetId): boolean {
    if (!this.eva || !this.canStartEva) return false;
    return this.eva.requestSalvage(id, () => {
      this.director.suspendForExclusiveWork();
      this.exploration.stopMining();
    });
  }

  requestSurveyEva(id: string): boolean {
    if (!this.eva || !this.canStartEva || !this.deepSpace?.canStartEva(id)) return false;
    return this.eva.requestSurvey(id, () => {
      this.director.suspendForExclusiveWork();
      this.exploration.stopMining();
    });
  }

  faunaSampleRequirement(id: string): string | null {
    if (!this.deepSpace || !this.eva) return 'Biological survey equipment unavailable';
    if (!this.cargoRestored || !this.eva.ready) return 'Restore Cargo Bay and Airlock first';
    if (this.exclusiveExteriorWork) return 'Finish the current exterior mission first';
    const reason = this.deepSpace.sampleRequirement(id);
    if (reason) return reason;
    return this.canStartEva ? null : 'Wait until Callum is available';
  }

  requestFaunaSample(id: string): boolean {
    if (!this.eva || this.faunaSampleRequirement(id)) return false;
    const work = this.deepSpace?.planSample(id);
    if (!work) return false;
    return this.eva.requestSample(work, () => {
      this.director.suspendForExclusiveWork();
      this.exploration.stopMining();
    });
  }

  surveyProbeRequirement(id: string): string | null {
    if (!this.probe || !this.deepSpace) return 'No survey probe aboard';
    if (this.exclusiveExteriorWork) return 'Finish the current exterior mission first';
    if (this.callumCargo || this.food.carryingHarvest || !this.director.canStartExclusiveWork)
      return 'Wait until Callum is available';
    return this.probe.surveyRequirement(id);
  }

  launchSurveyProbe(id: string): boolean {
    if (!this.probe || this.surveyProbeRequirement(id)) return false;
    return this.probe.requestSurvey(id, () => {
      this.director.suspendForExclusiveWork();
      this.exploration.stopMining();
    });
  }

  requestEvaRepair(): boolean {
    if (!this.eva || !this.canStartEvaWork(true)) return false;
    return this.eva.requestRepair(() => {
      this.director.suspendForExclusiveWork();
      this.exploration.stopMining();
    });
  }

  get cannonRepairRequirement(): string | null {
    if (this.exclusiveExteriorWork) return 'Finish the current exterior mission first.';
    if (!this.eva?.ready) return 'Restore the Airlock first.';
    if (this.callumCargo || this.food.carryingHarvest)
      return 'Callum must deliver the cargo he is carrying.';
    return null;
  }

  requestEvaCannonRepair(id: BowCannonId): boolean {
    if (!this.eva || this.cannonRepairRequirement || !this.mining?.cannonNeedsRepair(id))
      return false;
    const hatch = this.world.doors.find(
      (door) =>
        !door.open && door.roomIds.includes('airlock') && door.roomIds.includes('main-corridor'),
    );
    if (hatch) this.toggleDoor(hatch);
    return this.eva.requestRepair(() => {
      this.director.suspendForExclusiveWork();
      this.exploration.stopMining();
    }, id);
  }

  recallEva(): void {
    const order = this.industryExteriorWorkFor(this.eva?.readout.targetId ?? '');
    if (order) this.production.setPaused(order.id, true);
    this.eva?.recall();
  }

  testEvaSolarFault(): boolean {
    return this.canStartEva && this.systems.stopped && !!this.eva?.testSolarFault();
  }

  get storageReady(): boolean {
    return this.exploration.coffinFound || (this.miningEnabled && this.cargoRestored);
  }

  get storedMaterialUnits(): number {
    return this.inventory.totalUnits;
  }

  private get temporaryUsed(): number {
    return (
      this.inventory.totalUnits +
      this.production.inFlightUnits +
      (this.mining?.storageReserved ?? 0)
    );
  }

  private get miningStorageSlots(): number {
    if (!this.cargoRestored) return 0;
    return this.exploration.coffinFound ? Infinity : Math.max(0, 8 - this.temporaryUsed);
  }

  get miningStorageSpace(): boolean {
    return this.miningStorageSlots > 0;
  }

  get collectorBlocked(): boolean {
    const mining = this.mining;
    if (!mining?.bufferedCount) return false;
    return mining.bufferCapacity === null
      ? !this.miningStorageSpace
      : mining.bufferedCount >= mining.bufferCapacity;
  }

  get miningVisuals() {
    return this.world.starterDeck || this.collectorAvailable ? this.mining : null;
  }

  get miningReadout() {
    const mining = this.mining;
    if (!mining) return null;
    const readout = mining.readout;
    const ready = this.collectorAvailable && this.cargoRestored;
    const canUpgrade =
      this.workshopRestored &&
      (this.starterDeck || this.canOrder) &&
      ready &&
      this.storageReady &&
      !mining.pendingCount;
    const position = this.systems.position;
    const sites = mining.debrisSites.map((site) => ({
      ...site,
      distance: Math.round(Math.hypot(site.position.x - position.x, site.position.y - position.y)),
    }));
    sites.sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id));
    return {
      ...readout,
      ready,
      collectorBlocked: this.collectorBlocked,
      cannonCost: readout.next
        ? materialCost(
          this.inventory,
          readout.next.upgradeMaterial,
          readout.next.upgradeBars,
          !!readout.upgrade,
        )
        : null,
      collectorCost: readout.collectorNext
        ? materialCost(
          this.inventory,
          readout.collectorNext.material,
          readout.collectorNext.bars,
          !!readout.collectorUpgrade,
        )
        : null,
      cannonOperational: ready && mining.canOperateCannon,
      repairRequirement: this.cannonRepairRequirement,
      repairNeedsPark: false,
      moveNeedsPark: !this.systems.evaLocked && !this.systems.canHoldForEva(),
      canMoveCannon: this.canMoveCannon,
      canUpgrade,
      canUpgradeCannon:
        canUpgrade &&
        mining.canOperateCannon &&
        !!readout.next &&
        this.inventory.view(readout.next.upgradeMaterial).available >= readout.next.upgradeBars,
      canUpgradeCollector:
        canUpgrade &&
        !!readout.collectorNext &&
        !mining.carriedMaterial &&
        this.inventory.view(readout.collectorNext.material).available >= readout.collectorNext.bars,
      carrierLabel:
        mining.oreCarrier === 'pip' ? 'Pip' : mining.oreCarrier === 'callum' ? 'Callum' : 'Waiting',
      debrisSites: sites.slice(0, 30),
      omittedDebrisSites: Math.max(0, sites.length - 30),
      storageUsed: this.temporaryUsed,
      storageCapacity: this.exploration.coffinFound ? null : 8,
    };
  }

  private get canMoveCannon(): boolean {
    return (
      this.starterDeck &&
      this.systems.stopped &&
      !this.systems.manualRequested &&
      !this.exclusiveExteriorWork &&
      !this.mining?.cannon.upgrade
    );
  }

  moveCannon(id: BowCannonId): boolean {
    return this.canMoveCannon && !!this.mining?.moveCannon(id);
  }

  requestCannonUpgrade(): boolean {
    return !!this.mining?.requestCannon(
      this.workshopRestored &&
        (this.starterDeck || this.canOrder) &&
        this.collectorAvailable &&
        this.storageReady,
      this.starterDeck,
    );
  }

  get furnaceRestored(): boolean {
    return !this.world.lockedRooms?.has('smelter');
  }
  get scrap() {
    return this.inventory.view('scrap');
  }

  get frozenSeeds() {
    return this.inventory.view('frozenSeeds');
  }

  roomReadout(id: string) {
    const readout = this.restoration.readout(id);
    const built = id.startsWith('module-build-')
      ? this.builtSections.find((section) => 'module-' + section.id === id)
      : undefined;
    return {
      ...readout,
      name: built?.label ?? (readout.supported ? readout.name : roomNameFor(this.world, id)),
      seconds:
        id === 'pip' || id === 'humanoid'
          ? readout.seconds
          : Number((readout.seconds / this.mechanicsSpeed).toFixed(1)),
      pipRepair: id === 'pip' ? this.restoration.pipRepair : null,
      queueRequirement: readout.canOrder && !this.canOrder ? this.queueFullReason : null,
    };
  }
  requestRestoration(id: string): boolean {
    const accepted = this.canOrder && this.restoration.request(id);
    if (accepted)
      this.feedback.emit({
        kind: 'order',
        title: 'Restoration queued',
        source: id,
        lines: [{ label: this.roomReadout(id).name, value: 'Queued' }],
      });
    return accepted;
  }
  get restorationRows() {
    if (!this.restoration.rows.length) return [];
    const context = workCapabilityContext(this);
    return this.restoration.rows.map((order) => ({
      ...order,
      capabilities: workCapabilities({ kind: 'restoration', id: order.id }, context),
    }));
  }

  cycleRestorationPriority(id: string): boolean {
    const row = this.restoration.rows.find((order) => order.id === id);
    return !!row && this.restoration.setPriority(id, nextOrderPriority(row.priority));
  }

  moveRestoration(id: string, displacement: number): boolean {
    return this.restoration.moveOrder(id, displacement);
  }

  setRestorationPaused(id: string, paused: boolean): boolean {
    return this.restoration.setPaused(id, paused);
  }

  cancelRestoration(id: string): boolean {
    return this.restoration.cancel(id);
  }
  recoverRoomScrap(): boolean {
    return this.restoration.recoverScrap();
  }

  get buildCosts(): Readonly<Record<BuildKind, MaterialCost>> {
    const kinds = Object.keys(buildCatalog) as BuildKind[];
    return Object.fromEntries(
      kinds.map((kind): [BuildKind, MaterialCost] => [
        kind,
        {
          ...materialCost(
            this.inventory,
            buildInputs(kind)[0]?.material ?? buildMaterial(kind),
            buildInputs(kind)[0]?.quantity ?? buildQuantity(kind),
          ),
          others: buildInputs(kind)
            .slice(1)
            .map((input) => materialCost(this.inventory, input.material, input.quantity)),
        },
      ]),
    ) as Record<BuildKind, MaterialCost>;
  }

  get buildRows(): readonly BuildRow[] {
    if (!this.construction.rows.length) return [];
    const context = workCapabilityContext(this);
    return this.construction.rows.map((order) => {
      const material = materialNames[buildMaterial(order.kind)].toLowerCase();
      const quantity = buildQuantity(order.kind);
      let status =
        quantity === 1 ? 'Waiting for ' + material : `Waiting for ${quantity} × ${material}`;
      if (order.paused) status = 'Paused by player';
      else if (order.stage === 'carrying') status = 'Carrying ' + material;
      else if (order.stage === 'building') status = 'Building';
      else if (order.reserved)
        status = order.placement
          ? 'Reserved · awaiting collection'
          : 'Reserved · awaiting blueprint placement';
      else if (order.placement) status = 'Blueprint placed · waiting for ' + material;
      return {
        capabilities: workCapabilities({ kind: 'construction', id: order.id }, context),
        id: order.id,
        kind: order.kind,
        label: buildCatalog[order.kind],
        cost: {
          ...this.buildCosts[order.kind],
          committed: order.reserved || !!order.stage,
          others:
            this.buildCosts[order.kind].others?.map((cost) => ({
              ...cost,
              committed: order.reserved || !!order.stage,
            })) ?? [],
        },
        status,
        progress:
          order.stage === 'building'
            ? (order.progress ?? 0) / buildSeconds(order.kind, this.starterDeck)
            : null,
        reserved: order.reserved,
        placed: !!order.placement,
        worker: order.paused ? 'None' : this.builderTool === 'assigned' ? 'Pip' : 'Callum',
        locked: !!order.stage,
      };
    });
  }

  get buildingProgress(): number | null {
    if (
      this.director.phase !== 'work' ||
      this.eva?.active ||
      this.travel.state !== 'arrived' ||
      this.travel.yielded
    )
      return null;
    const order = this.construction.rows.find(
      (entry) =>
        !entry.paused &&
        entry.stage === 'building' &&
        this.travel.active?.id === entry.id + ':site',
    );
    return order ? (order.progress ?? 0) / buildSeconds(order.kind, this.starterDeck) : null;
  }

  get restorationWeld() {
    return this.director.phase === 'work' && !this.eva?.active
      ? this.restoration.welding(this.travel)
      : null;
  }

  private get poweredProductionIds(): Set<string> {
    let watts = this.productionPowerAvailable;
    const ids = new Set<string>();
    for (const order of this.production.activeOrders) {
      if (
        order.status !== 'smelting' ||
        order.paused ||
        !this.industry.operational(order) ||
        (order.stationId === 'furnace' &&
          isFurnaceRecipe(order.recipeId) &&
          this.systems.furnaceDamaged)
      )
        continue;
      const demand = productionRecipe(order).powerWatts;
      if (demand > watts) continue;
      ids.add(order.id);
      watts -= demand;
    }
    return ids;
  }
  get craftPowerDemand(): number {
    return this.production.activeOrders
      .filter(
        (order) =>
          order.status === 'smelting' && !order.paused && !isSmeltingRecipe(order.recipeId),
      )
      .reduce((sum, order) => sum + productionRecipe(order).powerWatts, 0);
  }

  get powerPriorityLabel(): string {
    return this.powerPriority === 'mining'
      ? 'Mining equipment first'
      : 'Production equipment first';
  }

  togglePowerPriority(): boolean {
    if (!this.starterDeck) return false;
    this.powerPriority = this.powerPriority === 'mining' ? 'production' : 'mining';
    return true;
  }

  private get miningPowerUsed(): number {
    const allocation = this.mining?.powerAllocation;
    return allocation ? allocation.cannon + allocation.collector : 0;
  }

  private get productionPowerAvailable(): number {
    const mining = this.powerPriority === 'mining' ? this.miningPowerUsed : 0;
    return this.systems.availablePower - mining;
  }

  private get furnaceHasPower(): boolean {
    return this.starterDeck
      ? !this.systems.furnaceDamaged && this.productionPowerAvailable >= 60
      : this.systems.furnacePowered;
  }

  get craftPowered(): boolean {
    const order = this.production.craftingOrder;
    return !order || this.poweredProductionIds.has(order.id);
  }

  get craftPowerSupplied(): number {
    const powered = this.poweredProductionIds;
    return this.production.activeOrders
      .filter((order) => !isSmeltingRecipe(order.recipeId) && powered.has(order.id))
      .reduce((sum, order) => sum + productionRecipe(order).powerWatts, 0);
  }

  get craftPowerSummary(): string {
    return `Workshop power: ${this.craftPowerSupplied}/${this.craftPowerDemand} W`;
  }

  get foodPowered(): boolean {
    const industrial =
      ((this.starterDeck ? this.furnaceWorking : this.production.furnaceWorking) ? 60 : 0) +
      (this.exploration.mining ? 40 : 0);
    const mining = this.mining?.powerAllocation;
    return (
      this.systems.availablePower -
        industrial -
        this.craftPowerSupplied -
        (mining?.cannon ?? 0) -
        (mining?.collector ?? 0) >=
      cultureWatts
    );
  }

  get mealsEnabled(): boolean {
    return this.food.meals !== null;
  }

  get foodReadout() {
    return this.food.readout(this.foodPowered, this.director.elapsedMinutes);
  }

  get powerSummary(): string {
    const power = this.mining?.powerAllocation;
    const mining = power
      ? `${power.cannon + power.collector} W supplied`
      : this.exploration.mining
        ? '40 W demand'
        : 'idle';
    const battery = this.systems.battery;
    const reserve = battery ? ` · Battery: ${battery.percent}%` : '';
    return `Solar: ${this.systems.generation} W${reserve} · Furnace: ${this.systems.furnaceDamaged ? `Damaged · repair ${Math.floor(this.systems.repairProgress * 100)}%` : this.production.furnaceWorking ? '60 W demand' : 'idle'} · Mining: ${mining} · ${this.craftPowerSummary}`;
  }

  get flightReadout() {
    const { systems } = this;
    const propulsion = systems.propulsion;
    const velocity = systems.velocity;
    const thrust = systems.thrust;
    const direction =
      systems.speed > 0.001
        ? `${Math.round(((Math.atan2(velocity.x, -velocity.y) * 180) / Math.PI + 360) % 360) % 360}°`
        : 'Stationary';
    const destination = systems.orbitTarget ?? systems.autoTarget;
    const waypoint = systems.cruiseCourse?.waypoint;
    const target = destination ? systems.target(destination) : undefined;
    const mode = systems.orbitTarget
      ? 'Orbit mode'
      : this.eva?.active
        ? 'EVA lock'
        : systems.autoTarget
          ? systems.navigation.charging
            ? 'Solar charging stop'
            : 'Autopilot'
          : systems.cruiseCourse
            ? waypoint
              ? 'Survey course'
              : 'Cruise control'
            : this.manualFlightReady
              ? 'Manual'
              : systems.manualRequested
                ? 'Awaiting pilot'
                : systems.speed > 0.001
                  ? 'Coasting'
                  : 'Idle';
    return {
      mode,
      direction,
      heading: systems.heading * 90,
      speed: systems.speed,
      maxSpeed: propulsion.maximumSpeed,
      velocity,
      thrust: Math.hypot(thrust.x, thrust.y),
      maxThrust: Math.max(propulsion.acceleration, propulsion.brakingAcceleration),
      propulsion: this.starterDeck ? propulsion : null,
      driveEquipment: this.starterDeck ? systems.basicPropulsion : null,
      enginesOn: systems.enginesOn,
      driveLocked: systems.evaLocked,
      target:
        target?.name ??
        (waypoint
          ? `Waypoint ${Math.round(waypoint.x)}, ${Math.round(waypoint.y)}`
          : systems.cruiseCourse
            ? `Heading ${systems.cruiseCourse.heading}°`
            : 'No destination'),
      course: systems.cruiseCourse,
      distance: target
        ? Math.max(0, systems.gapTo(target.id))
        : waypoint
          ? Math.hypot(waypoint.x - systems.position.x, waypoint.y - systems.position.y)
          : null,
      position: systems.position,
      probe: this.probe?.readout.flight ?? this.exploration.probe,
    };
  }

  toggleDrivePipe(): boolean {
    return !this.exclusiveExteriorWork && this.systems.toggleDrivePipe();
  }

  toggleDriveBoost(): boolean {
    const { boostRequested, pipeConnected, fuel } = this.systems.basicPropulsion;
    return (
      !this.exclusiveExteriorWork &&
      (boostRequested || (pipeConnected && fuel > 0)) &&
      this.systems.requestBoost(!boostRequested)
    );
  }

  get furnaceReadout() {
    const order = this.production.pending.find(
      (entry) =>
        entry.stationId === 'furnace' &&
        isAutonomousRecipe(entry.recipeId) &&
        entry.status === 'smelting',
    );
    const chamber =
      order ??
      this.production.pending.find(
        (entry) =>
          entry.stationId === 'furnace' &&
          isAutonomousRecipe(entry.recipeId) &&
          entry.status === 'ready-output',
      );
    const recipe = chamber ? productionRecipe(chamber) : null;
    const ore = order
      ? recipeInputs(productionRecipe(order)).reduce((sum, input) => sum + input.quantity, 0)
      : 0;
    const bars = chamber?.status === 'ready-output' ? (recipe?.output?.quantity ?? 0) : 0;
    const supplied =
      order && this.poweredProductionIds.has(order.id) ? (recipe?.powerWatts ?? 0) : 0;
    const condition = !this.furnaceRestored
      ? 'Unrestored'
      : this.systems.furnaceDamaged
        ? 'Damaged'
        : 'Operational';
    let state = 'Idle';
    if (order?.paused) state = 'Paused by player';
    else if (this.systems.furnaceDamaged) state = 'Waiting for repair';
    else if (order) state = supplied > 0 ? 'Smelting' : 'Waiting for power';
    else if (bars) state = 'Output ready';
    return {
      condition,
      state,
      automaticMaterial: this.automaticSmeltingMaterial,
      idleAutomatic: this.starterDeck ? this.furnaceAutomaticReadout : null,
      orderRequirement: this.smeltIronRequirement,
      level: this.equipmentLevels.smelter,
      batch: equipmentBatch(this.equipmentLevels.smelter),
      recipes: this.smeltingChoices,
      charge: recipe ? { input: recipe.input.material, output: recipe.output?.material } : null,
      progress: order
        ? order.progressSeconds / productionRecipe(order).durationSeconds
        : bars
          ? 1
          : 0,
      ore,
      bars,
      demand: order && !order.paused ? (recipe?.powerWatts ?? 0) : 0,
      supplied,
      repair: this.systems.repairProgress,
    };
  }

  get solarReadout() {
    const demand =
      this.furnaceReadout.demand +
      (this.exploration.mining ? 40 : 0) +
      this.craftPowerDemand +
      this.foodReadout.demand;
    const mining = this.mining?.powerAllocation;
    const battery = this.systems.battery;
    return {
      generation: this.systems.generation,
      capacity: this.systems.solarCapacity,
      electricalCapacity: this.systems.electricalCapacity,
      draw: this.electricalDraw,
      totalDraw: Object.values(this.electricalDraw).reduce((sum, watts) => sum + watts, 0),
      demand: demand + (mining?.cannon ?? 0) + (mining?.collector ?? 0),
      powerPriority: this.starterDeck ? this.powerPriorityLabel : null,
      battery: battery && {
        percent: battery.percent,
        status:
          battery.watts > 0
            ? `Charging at ${battery.watts} W`
            : battery.watts < 0
              ? `Supplying ${-battery.watts} W`
              : 'Standby',
      },
    };
  }

  get svaleLog() {
    return this.exploration.svaleLog(this.systems.position, this.systems.stopped);
  }

  readSvaleLog(entry: SvaleLogEntry): boolean {
    const accepted = this.exploration.readSvaleLog(
      entry,
      this.systems.position,
      this.systems.stopped,
    );
    const record = this.svaleLog?.find((item) => item.id === entry);
    if (accepted && record)
      this.feedback.once('svale:' + entry, {
        kind: 'history',
        title: 'New archive entry',
        source: 'Svale',
        lines: [{ label: record.title, value: 'Recorded', detail: record.text }],
      });
    return accepted;
  }

  targetReadout(id: SpaceTargetId) {
    const target = this.systems.target(id);
    if (!target || !this.systems.universe.isKnown(id)) return undefined;
    const distance = Math.max(0, this.systems.gapTo(id));
    const canMine = this.canMineTarget(id);
    const remaining = this.systems.universe.remaining(id);
    const svaleLog = id === 'wreck' ? this.svaleLog : null;
    return {
      id,
      svaleLog,
      canSetCourse:
        !this.exclusiveExteriorWork &&
        (remaining > 0 || target.kind === 'planet' || target.kind === 'comet' || svaleLog !== null),
      name: target.name,
      kind: target.kind,
      distance: Math.round(distance),
      remaining,
      inRange:
        this.evaEnabled && target.kind === 'wreck'
          ? distance <= evaSalvageRange
          : this.systems.withinRange(id) || this.systems.orbitTarget === id,
      stopped: this.systems.stopped,
      orbit:
        target.kind === 'planet'
          ? {
            active: this.systems.orbitTarget === id,
            requirement:
              this.systems.orbitTarget === id && !this.systems.evaLocked
                ? null
                : this.exclusiveExteriorWork
                  ? 'Finish the current exterior mission first.'
                  : this.systems.orbitRequirement(id),
            probe: this.exploration.miningTarget === id ? this.exploration.probe : null,
          }
          : null,
      canSalvage: this.evaEnabled
        ? this.canStartEva && this.evaWreckAvailable(id)
        : this.cargoRestored &&
          this.systems.stopped &&
          this.exploration.canSalvage(this.systems.position, id),
      canMine,
      miningRequirement:
        target.kind === 'asteroid' ||
        target.kind === 'planet' ||
        (this.starterDeck && target.kind === 'comet')
          ? this.miningRequirement(id)
          : null,
      cometSearch:
        target.kind === 'comet'
          ? {
            result: remaining === 0 ? this.cometResult(id) : null,
            ...(this.mining?.cannon.hasReleasedSeed(id) ? { released: true } : {}),
            requirement: remaining > 0 ? this.cometSearchRequirement(id) : null,
          }
          : null,
      health: this.mining?.cannon.health(id) ?? null,
      droneRequirement:
        target.kind === 'asteroid' && this.droneDockInstalled ? this.droneRequirement(id) : null,
    };
  }

  get flightSummary(): string {
    const position = this.systems.position;
    const target = this.systems.autoTarget;
    const orbit = this.systems.orbitTarget;
    const mode = orbit
      ? 'Orbit mode · ' + (this.systems.target(orbit)?.name ?? orbit)
      : target
        ? 'Autopilot · ' + (this.systems.target(target)?.name ?? target)
        : this.systems.cruiseCourse
          ? 'Cruise · ' + this.systems.cruiseCourse.heading + '°'
          : this.manualFlightReady
            ? 'WASD controls active'
            : this.systems.manualRequested
              ? 'Waiting for pilot'
              : this.systems.speed > 0.001
                ? 'Coasting'
                : 'Flight idle';
    return `${mode} · X ${Math.round(position.x)} Y ${Math.round(position.y)} · ${this.systems.speed.toFixed(1)} px/s · Engines ${this.systems.enginesOn ? 'on' : 'off'}`;
  }

  get machinePriority(): MachinePriority {
    return this.production.automaticPriority;
  }

  setMachinePriority(priority: MachinePriority): void {
    if (!machinePriorities.includes(priority) || !this.furnaceRestored) return;
    this.production.automaticPriority = priority;
    if (priority === 'off') this.cancelWaitingAutomaticProduction();
    this.refreshProductionDispatch();
  }

  private get automaticRecipes() {
    const level = this.equipmentLevels.smelter;
    return automaticSmeltingRecipes.filter(
      (recipe) => recipe.level <= level && (this.starterDeck || recipe.id === smeltIron.id),
    );
  }

  private get furnaceAutomaticReadout() {
    const machine = this.industry.machine('furnace');
    const legacy = !machine?.autoRecipeId && this.machinePriority !== 'off';
    const selected =
      machine?.autoRecipeId ??
      (legacy
        ? this.automaticSmeltingMaterial === 'auto'
          ? 'available'
          : this.automaticSmeltingMaterial
        : null);
    const recipeId = selected === 'smeltIron' ? 'R06' : selected;
    const choices = this.industry.automaticRecipesFor('furnace');
    if (recipeId && recipeId !== 'available' && !choices.some((recipe) => recipe.id === recipeId))
      choices.push(recipeFor(recipeId));
    return {
      recipeId,
      choices,
      target: machine?.autoStockTarget ?? null,
      status: legacy ? this.legacyFurnaceAutomaticStatus : this.industry.automaticStatus('furnace'),
    };
  }

  private get legacyFurnaceAutomaticStatus(): string {
    if (!this.furnaceRestored || this.systems.furnaceDamaged) return 'Machine offline';
    const order = this.production.pending.find(
      (entry) =>
        entry.stationId === 'furnace' &&
        isAutomaticOrder(entry.id) &&
        !isMachineAutomaticOrder(entry.id),
    );
    if (order?.status === 'smelting')
      return this.furnaceHasPower ? 'Producing' : 'Waiting for power';
    if (order?.status === 'carrying-ore' || order?.status === 'carrying-bar') return 'Delivering';
    if (order?.status === 'ready-output') return 'Output ready';
    if (order) return productionStatusLabel(order);
    const recipes = this.automaticRecipes.filter(
      (recipe) =>
        this.automaticSmeltingMaterial === 'auto' || recipe.id === this.automaticSmeltingMaterial,
    );
    if (
      recipes.length &&
      recipes.every((recipe) => this.industry.stockTargetReached('furnace', recipe.id))
    )
      return 'Stock target reached';
    if (!this.furnaceHasPower) return 'Waiting for power';
    if (this.legacySmeltingWaitsForWork) return 'Waiting for Work queue';
    return `Auto · ${this.machinePriority} priority`;
  }

  private get legacySmeltingWaitsForWork(): boolean {
    return (
      this.machinePriority === 'low' &&
      (this.production.manualPendingCount > 0 ||
        this.director.queue.length > 0 ||
        this.director.activeOrderId !== null ||
        this.construction.active)
    );
  }

  setAutomaticSmeltingMaterial(material: AutomaticSmeltingMaterial): void {
    if (
      !this.furnaceRestored ||
      this.automaticSmeltingMaterial === material ||
      (material !== 'auto' && !this.automaticRecipes.some((recipe) => recipe.id === material))
    )
      return;
    this.automaticSmeltingMaterial = material;
    if (material !== 'auto') this.cancelWaitingAutomaticProduction(material);
    this.refreshProductionDispatch();
  }

  private cancelWaitingAutomaticProduction(except?: SmeltingRecipeId): void {
    for (const order of this.production.pending) {
      if (
        order.recipeId !== except &&
        isAutomaticOrder(order.id) &&
        !isMachineAutomaticOrder(order.id) &&
        this.production.cancel(order.id)
      )
        this.assignments.delete(order.id);
    }
  }

  private automaticProduction(): void {
    if (this.starterDeck) this.industry.automate(this.usedCapacity === 0 && this.storageReady);
    if (this.industry.machine('furnace')?.autoRecipeId) return;
    if (
      this.machinePriority === 'off' ||
      !this.furnaceRestored ||
      !this.cargoRestored ||
      !this.storageReady ||
      !this.furnaceHasPower ||
      this.production.pending.some(
        (order) => isAutomaticOrder(order.id) && !isMachineAutomaticOrder(order.id),
      )
    )
      return;
    if (this.legacySmeltingWaitsForWork) return;
    const material = this.automaticSmeltingMaterial;
    const recipe = this.automaticRecipes.find(
      (candidate) =>
        (material === 'auto' || candidate.id === material) &&
        !this.industry.stockTargetReached('furnace', candidate.id) &&
        this.inventory.view(candidate.input.material).available >= candidate.input.quantity,
    );
    if (!recipe) return;
    let id: string;
    do {
      id = automaticOrderId(recipe.id, this.nextProductionId++);
    } while (this.production.get(id));
    const batch = this.batchFor(recipe.input.material, 'smelter', recipe.input.quantity);
    this.production.submit(id, recipe.id, batch > 1 ? { batch } : {});
    this.director.refreshProduction();
  }

  get canSalvageWreck(): boolean {
    return this.evaEnabled
      ? this.canStartEva && this.evaWreckAvailable('wreck')
      : this.cargoRestored &&
          this.systems.stopped &&
          this.exploration.canSalvage(this.systems.position);
  }

  get canRecoverCoffin(): boolean {
    return !this.exploration.coffinFound && this.canSalvageWreck;
  }

  get collectorAvailable(): boolean {
    return this.world.starterDeck ? this.cargoRestored : !this.world.lockedRooms?.has('collection');
  }

  private miningRequirement(id: SpaceTargetId): string | null {
    if (!this.cargoRestored) return 'Restore the Cargo Hold first';
    if (
      this.mining &&
      (this.systems.target(id)?.kind === 'asteroid' ||
        (this.starterDeck && this.systems.target(id)?.kind === 'comet'))
    ) {
      if (!this.collectorAvailable) return 'Restore the Collection Room first';
      if (!this.mining.canOperateCannon) return 'Repair either bow cannon by EVA first';
      if (this.starterDeck) return 'Automatic cannon · fly in range or set a course';
      return 'Automatic cannon · approach the asteroid with Set course';
    }
    if (!this.exploration.coffinFound) return 'Recover the Storage Coffin first';
    if (this.systems.target(id)?.kind === 'planet') {
      if (this.probe) {
        if (!this.canOrder) return this.queueFullReason;
        if (this.callumCargo || this.food.carryingHarvest || !this.director.canStartExclusiveWork)
          return 'Wait until Callum is available';
        return this.probe.requirement(id);
      }
      return this.world.lockedRooms?.has('probeBay') ? 'Restore the Mining Probe Bay first' : null;
    }
    return this.collectorAvailable ? null : 'Restore the Collection Room first';
  }

  canMineTarget(id: SpaceTargetId): boolean {
    const planet = this.systems.target(id)?.kind === 'planet';
    if (this.probe && planet) return !this.exclusiveExteriorWork && !this.miningRequirement(id);
    return (
      !this.exclusiveExteriorWork &&
      !this.miningRequirement(id) &&
      (planet ? this.systems.orbitTarget === id : this.systems.stopped) &&
      this.exploration.canMine(this.systems.position, id, planet)
    );
  }

  private cometResult(id: SpaceTargetId): CometSearchResult {
    return this.mining?.cannon.hasReleasedSeed(id) || cometContainsSeeds(id) ? 'seeds' : 'empty';
  }

  private cometSearchRequirement(id: SpaceTargetId): string | null {
    if (this.eva?.active) return 'Wait until Callum is back aboard.';
    if (!this.cargoRestored || !this.exploration.coffinFound)
      return 'Recover the Storage Coffin to store frozen samples.';
    if (!this.systems.withinRange(id)) return 'Approach the comet.';
    if (!this.systems.stopped) return 'Stop the ship before searching.';
    return null;
  }

  searchComet(id: SpaceTargetId): CometSearchResult | null {
    const query = this.targetReadout(id)?.cometSearch;
    if (!query || query.result || query.requirement) return null;
    if (this.starterDeck && this.mining) {
      if (!this.mining.cannon.breakComet(id, this.systems.position)) return null;
    } else {
      if (!this.systems.universe.consume(id)) return null;
      if (this.cometResult(id) === 'seeds') this.inventory.deposit('frozenSeeds', 1);
    }
    this.releaseManualControl();
    return this.cometResult(id);
  }

  get canMine(): boolean {
    return this.canMineTarget('asteroid');
  }

  get navigationSummary(): string {
    const storage = this.exploration.coffinFound
      ? 'Storage recovered'
      : 'Find the Storage Coffin at Svale';
    const wreck = this.exploration.wreckSalvaged
      ? 'Wreck salvaged'
      : this.canSalvageWreck
        ? 'Wreck in range · ready to salvage'
        : this.evaEnabled
          ? `Approach Svale wreck (EVA range ${evaSalvageRange} px)`
          : 'Approach Svale wreck and stop';
    const mining = this.mining
      ? `Automatic cannon L${this.mining.cannon.level} · ${this.mining.readout.buffered} ore buffered`
      : this.exploration.mining
        ? `Mining · ${Math.floor(this.exploration.progress * 100)}%${this.systems.generation >= 40 ? '' : ' · no power'}`
        : `${this.exploration.asteroidOre} ore remaining`;
    return `${storage} · ${wreck} · ${mining}`;
  }

  get radarTargets() {
    const position = this.systems.position;
    return this.systems.universe.known(position).map((target) => ({
      id: target.id,
      name: target.name,
      kind: target.kind,
      distance: Math.round(
        Math.hypot(target.position.x - position.x, target.position.y - position.y),
      ),
      remaining: this.systems.universe.remaining(target.id),
      inRange:
        this.evaEnabled && target.kind === 'wreck'
          ? this.systems.gapTo(target.id) <= evaSalvageRange
          : this.systems.withinRange(target.id),
      canSalvage: this.evaEnabled
        ? this.canStartEva && this.evaWreckAvailable(target.id)
        : this.cargoRestored &&
          this.systems.stopped &&
          this.exploration.canSalvage(position, target.id),
      canMine: this.canMineTarget(target.id),
    }));
  }

  get radarSummary(): string {
    const universe = this.systems.universe;
    const position = this.systems.position;
    return `Sector ${Math.floor(position.x / 4096)}:${Math.floor(position.y / 4096)} · Radar L${universe.radarLevel} / ${universe.radarRange} px · Collector L${this.mining?.collector.level ?? universe.collectorLevel} · ${universe.knownIds.length} discoveries`;
  }

  private restoreEquipmentLevels(saved: typeof initialEquipmentLevels | undefined): void {
    if (saved === undefined) {
      this.equipmentLevels = { ...initialEquipmentLevels };
      return;
    }
    if (
      !this.starterDeck ||
      saved === null ||
      Object.keys(saved).length !== stationEquipmentIds.length ||
      !stationEquipmentIds.every((kind) => validEquipmentLevel(saved[kind]))
    )
      throw new Error('Invalid equipment levels');
    this.equipmentLevels = { ...saved };
  }

  private requiresWorkshop(order: ProductionOrder): boolean {
    const gear = equipmentForRecipe(order.recipeId);
    return gear
      ? gear === 'workshop'
      : order.recipeId !== 'R06' && !isSmeltingRecipe(order.recipeId);
  }

  private equipmentRoomReady(kind: StationEquipmentId): boolean {
    if (!this.starterDeck || !stationFor(equipmentRecipes[kind].stationId, this.world))
      return false;
    switch (kind) {
      case 'smelter':
        return this.furnaceRestored;
      case 'greenhouse':
        return true;
      case 'workshop':
        return this.workshopRestored;
      case 'probe':
        return !this.world.lockedRooms?.has('probeBay');
    }
  }

  private canUpgradeEquipment(kind: StationEquipmentId): boolean {
    const next = this.equipmentLevels[kind] + 1;
    if (
      !this.equipmentRoomReady(kind) ||
      !this.storageReady ||
      (!this.starterDeck && !this.canOrder) ||
      next > equipmentMaxLevel ||
      (kind === 'probe' && this.probe?.active) ||
      this.production.pending.some((order) => order.recipeId === equipmentRecipes[kind].id)
    )
      return false;
    const { input } = equipmentRecipe(kind, next);
    return this.inventory.view(input.material).available >= input.quantity;
  }

  private upgradeEquipment(kind: StationEquipmentId): boolean {
    if (!this.canUpgradeEquipment(kind)) return false;
    return this.applyInstantUpgrade(equipmentRecipes[kind].id, {
      equipmentLevel: this.equipmentLevels[kind] + 1,
    });
  }

  private completeEquipmentUpgrade(kind: StationEquipmentId, target: number | undefined): boolean {
    if (
      !this.equipmentRoomReady(kind) ||
      target === undefined ||
      target !== this.equipmentLevels[kind] + 1
    )
      return false;
    this.equipmentLevels[kind] = target;
    return true;
  }

  private validateEquipmentOrders(orders: readonly ProductionOrder[]): void {
    if (!this.starterDeck && this.advancedMetalUnits)
      throw new Error('Advanced metals require the compact deck');
    for (const kind of stationEquipmentIds) {
      const level = this.equipmentLevels[kind];
      const related = orders.filter((order) => equipmentForRecipe(order.recipeId) === kind);
      const pending = related.filter(
        (order) => order.status !== 'completed' && order.status !== 'cancelled',
      );
      const reached = related
        .filter((order) => order.status === 'completed')
        .map((order) => order.equipmentLevel ?? 0);
      if (
        ((level > 1 || related.length) && !this.equipmentRoomReady(kind)) ||
        pending.length > 1 ||
        pending.some((order) => order.equipmentLevel !== level + 1) ||
        reached.some((target) => target > level) ||
        reached.length !== new Set(reached).size
      )
        throw new Error('Invalid saved evolution order');
    }
    for (const order of orders) {
      const smelting =
        isSmeltingRecipe(order.recipeId) ||
        (order.recipeId === 'R06' && order.stationId === 'furnace');
      const level = this.equipmentLevels[smelting ? 'smelter' : 'workshop'];
      const minimum = smeltingRecipes.find((recipe) => recipe.id === order.recipeId)?.level ?? 1;
      if (minimum > level || (order.batch ?? 1) > equipmentBatch(level))
        throw new Error('Saved production requires a higher equipment level');
    }
  }

  private equipmentOption(kind: StationEquipmentId): EquipmentOption {
    const level = this.equipmentLevels[kind];
    const tier = equipmentTier(level);
    const next = level + 1;
    const recipe = equipmentRecipe(kind, next);
    const active = this.production.pending.find((order) => order.recipeId === recipe.id);
    const evolution = Math.min(equipmentMaxLevel, (tier + 1) * 10);
    const benefit = {
      smelter: `up to ${equipmentBatch(level)} bars per batch`,
      greenhouse: `up to ${equipmentBatch(level)} portions per harvest`,
      workshop: `up to ${equipmentBatch(level)} items per batch`,
      probe: `+${tier} sampling capacity`,
    }[kind];
    const requirement = !this.equipmentRoomReady(kind)
      ? 'Restore the equipment first'
      : level === equipmentMaxLevel
        ? 'Maximum level'
        : !this.storageReady
          ? 'Recover storage first'
          : kind === 'probe' && this.probe?.active
            ? 'Finish the current probe expedition'
            : `Applies instantly · next evolution L${evolution}`;
    const progress =
      active?.status === 'smelting'
        ? ` · ${Math.floor((active.progressSeconds * 100) / recipe.durationSeconds)}%`
        : '';
    return {
      id: kind,
      label: recipe.label,
      level,
      maximum: equipmentMaxLevel,
      benefit,
      effects: equipmentBenefits(
        kind,
        level,
        this.farmingSpeed,
        this.world.rooms.some(
          (room) => room.moduleKind === 'probeBay' && !this.world.lockedRooms?.has(room.id),
        ),
      ),
      nextEvolution: evolution,
      cost:
        level === equipmentMaxLevel
          ? null
          : materialCost(
            this.inventory,
            recipe.input.material,
            recipe.input.quantity,
            !!active && active.status !== 'waiting-materials',
          ),
      requirement: active ? productionStatusLabel(active) + progress : requirement,
      detail: `L${level}/${equipmentMaxLevel} · ${benefit} · ${active ? productionStatusLabel(active) + progress : requirement}`,
      canOrder: this.canUpgradeEquipment(kind),
    };
  }

  get equipmentOptions(): readonly EquipmentOption[] {
    return this.starterDeck ? stationEquipmentIds.map((kind) => this.equipmentOption(kind)) : [];
  }

  equipmentAt(station: Station['id']): EquipmentOption | undefined {
    if (!this.starterDeck) return undefined;
    const equipmentStation =
      station === 'foodCultivator'
        ? 'garden'
        : station === 'advancedProbeCradle'
          ? 'probeCradle'
          : station;
    const kind = stationEquipmentIds.find(
      (id) => equipmentRecipes[id].stationId === equipmentStation,
    );
    return kind ? this.equipmentOption(kind) : undefined;
  }

  installationsAt(station: Station['id']): readonly UpgradeOption[] {
    if (this.layoutId !== 'home-v4' || !stationFor(station, this.world)) return [];
    return (Object.keys(installationRecipes) as InstallationKind[])
      .filter(
        (kind) =>
          installationRecipes[kind].stationId === station && (kind !== 'collector' || !this.mining),
      )
      .map((kind) => this.installationOption(kind));
  }

  roomUpgradeStations(id: string): readonly Station['id'][] {
    if (!this.starterDeck) return [];
    const kind = this.world.rooms.find((room) => room.id === id)?.moduleKind ?? id;
    return starterRoomStations[kind] ?? [];
  }

  private installationLevel(kind: InstallationKind): number {
    switch (kind) {
      case 'computer':
        return this.director.level;
      case 'radar':
        return this.systems.universe.radarLevel;
      case 'collector':
        return this.systems.universe.collectorLevel;
      case 'processor':
        return this.robotProcessor.capacity > 1 ? 2 : 1;
      case 'builderTool':
        return this.builderTool ? 2 : 1;
      case 'electricDrive':
        return this.systems.basicPropulsion.auxiliary === 'empty' ? 1 : 2;
      case 'boostDrive':
        return this.systems.basicPropulsion.auxiliary === 'boost' ? 2 : 1;
      case 'driveTank':
        return this.systems.basicPropulsion.tankInstalled ? 2 : 1;
      case 'drivePipe':
        return this.systems.basicPropulsion.pipeInstalled ? 2 : 1;
      case 'basicFuel':
        return 1;
    }
  }

  private installationMax(kind: InstallationKind): number {
    if (kind === 'processor' || kind === 'builderTool' || basicDriveWork.some((id) => id === kind))
      return 2;
    return kind === 'computer' ? computer.maxLevel : 3;
  }

  private installationAvailable(kind: InstallationKind): boolean {
    if (!this.workshopRestored) return false;
    switch (kind) {
      case 'collector':
        return !this.mining && this.collectorAvailable;
      case 'processor':
      case 'builderTool':
        return this.hasBuilderStation;
      case 'electricDrive':
        return this.starterDeck;
      case 'boostDrive':
        return this.starterDeck && this.systems.basicPropulsion.auxiliary !== 'empty';
      case 'driveTank':
        return this.starterDeck && this.systems.basicPropulsion.auxiliary === 'boost';
      case 'drivePipe':
      case 'basicFuel':
        return this.starterDeck && this.systems.basicPropulsion.tankInstalled;
      default:
        return true;
    }
  }

  private canInstall(kind: InstallationKind): boolean {
    const recipe = installationRecipes[kind];
    return (
      this.installationAvailable(kind) &&
      this.storageReady &&
      ((this.starterDeck && kind !== 'basicFuel') || this.canOrder) &&
      (!basicDriveWork.some((id) => id === kind) || this.systems.stopped) &&
      (kind !== 'basicFuel' || this.systems.basicPropulsion.canRefine) &&
      this.installationLevel(kind) < this.installationMax(kind) &&
      !this.production.pending.some((order) => order.recipeId === recipe.id) &&
      this.inventory.view(recipe.input.material).available >= recipe.input.quantity
    );
  }

  private requestInstallation(kind: InstallationKind): boolean {
    if (!this.canInstall(kind)) return false;
    if (this.starterDeck && kind !== 'basicFuel')
      return this.applyInstantUpgrade(installationRecipes[kind].id);
    return this.queueRecipe(installationRecipes[kind].id, 'install');
  }

  private applyInstantUpgrade(
    id: RecipeId,
    selection?: Parameters<ProductionOrders['submit']>[2],
  ): boolean {
    let orderId: string;
    do {
      orderId = 'upgrade-' + this.nextProductionId++;
    } while (this.production.get(orderId));
    if (
      !this.production.installInstantUpgrade(
        orderId,
        id,
        (recipe, order) => this.completeInstallation(recipe, order),
        selection,
      )
    )
      return false;
    this.feedback.emit({
      kind: 'order',
      title: 'Upgrade applied',
      source: orderId,
      lines: [{ label: recipeFor(id).label, value: 'Installed' }],
    });
    return true;
  }

  private completeInstallation(id: RecipeId, order: ProductionOrder): boolean {
    const equipment = equipmentForRecipe(id);
    if (isIndustryRecipe(id)) {
      const completed = this.industry.complete(id, order);
      if (completed && id === 'R22') this.robotProcessor.install();
      if (completed && ['U16', 'U17', 'U18', 'U19'].includes(id)) {
        this.completingComputerInstallation = true;
        try {
          const level = this.industry.machine(order.subjectId ?? order.stationId)?.level ?? 1;
          for (let step = 0; step < 5 && this.director.level < level; step++) {
            const before = this.director.level;
            this.director.upgradeComputer();
            if (this.director.level === before) break;
          }
        } finally {
          this.completingComputerInstallation = false;
        }
      }
      if (completed) this.industryRobots.sync();
      return completed;
    }
    if (equipment) return this.completeEquipmentUpgrade(equipment, order.equipmentLevel);
    if (!this.workshopRestored) return false;
    switch (id) {
      case 'installComputer': {
        const before = this.director.level;
        this.completingComputerInstallation = true;
        try {
          this.director.upgradeComputer();
          return this.director.level > before;
        } finally {
          this.completingComputerInstallation = false;
        }
      }
      case 'installRadar':
        return this.systems.universe.upgradeRadar(this.systems.position);
      case 'installCollector':
        return !this.mining && this.collectorAvailable && this.systems.universe.upgradeCollector();
      case 'installBasicProcessor':
        return this.installRobotProcessor();
      case 'installPipBuilderTool':
        return this.installBuilderTool();
      case 'installElectricDrive':
        return this.systems.installAuxiliaryElectricDrive();
      case 'installBoostDrive':
        return (
          this.installationAvailable('boostDrive') && this.systems.installAuxiliaryBoostDrive()
        );
      case 'installDriveTank':
        return this.systems.installBasicFuelTank();
      case 'installDrivePipe':
        return this.systems.installBasicFuelPipe();
      case 'refineBasicFuel':
        return this.systems.refineBasicDriveFuel();
      default:
        return false;
    }
  }

  private validateInstallations(orders: ReturnType<ProductionOrders['snapshot']>['orders']): void {
    for (const kind of Object.keys(installationRecipes) as InstallationKind[]) {
      const recipe = installationRecipes[kind];
      const history = orders.filter((order) => order.recipeId === recipe.id);
      if (!history.length) continue;
      const completed = history.filter((order) => order.status === 'completed').length;
      const pending = history.filter(
        (order) => order.status !== 'completed' && order.status !== 'cancelled',
      );
      if (
        !this.installationAvailable(kind) ||
        (kind !== 'basicFuel' && completed > this.installationLevel(kind) - 1) ||
        pending.length > 1 ||
        (pending.length > 0 && this.installationLevel(kind) >= this.installationMax(kind))
      )
        throw new Error('Invalid saved equipment installation');
    }
  }

  upgradeRadar(): boolean {
    if (this.layoutId === 'home-v4') return this.requestInstallation('radar');
    return this.systems.universe.upgradeRadar(this.systems.position);
  }

  upgradeCollector(): boolean {
    if (this.mining)
      return this.mining.requestCollector(
        this.workshopRestored &&
          (this.starterDeck || this.canOrder) &&
          this.collectorAvailable &&
          this.storageReady,
        this.starterDeck,
      );
    if (this.layoutId === 'home-v4') return this.requestInstallation('collector');
    return this.collectorAvailable && this.systems.universe.upgradeCollector();
  }

  private installationBenefits(kind: InstallationKind, level: number): readonly UpgradeEffect[] {
    switch (kind) {
      case 'computer':
        return [change('Queued work slots', computerCapacity(level), computerCapacity(level + 1))];
      case 'radar':
        return [
          change(
            'Scan radius',
            this.systems.universe.radarRange,
            Math.max(
              this.systems.universe.radarRange,
              radarRanges[level] ?? this.systems.universe.radarRange,
            ),
            ' px',
          ),
        ];
      case 'processor':
        return [change('Active robots', this.robotProcessor.capacity, 4)];
      case 'builderTool':
        return [{ label: 'Unlocks', after: 'Pip construction work' }];
      case 'electricDrive':
        return [change('Electric drives', 1, 2)];
      case 'boostDrive':
        return [{ label: 'Unlocks', after: 'Fuel-powered boost' }];
      case 'driveTank':
        return [{ label: 'Unlocks', after: 'Drive fuel storage and refining' }];
      case 'drivePipe':
        return [{ label: 'Connects', after: 'Fuel tank → boost drive' }];
      case 'basicFuel':
        return [{ label: 'Produces', after: '1 drive fuel' }];
      case 'collector':
        return [
          {
            label: 'Extraction',
            after: level === 1 ? 'Deep resource layers' : 'Same resource layers',
          },
        ];
    }
  }

  private installationOption(kind: InstallationKind): UpgradeOption {
    const recipe = installationRecipes[kind];
    const pending = this.production.pending.find((order) => order.recipeId === recipe.id);
    const level = this.installationLevel(kind);
    const max = this.installationMax(kind);
    const progress =
      pending?.status === 'smelting'
        ? ` · ${Math.min(99, Math.floor((pending.progressSeconds / recipe.durationSeconds) * 100))}%`
        : '';
    const status = pending ? ' · ' + productionStatusLabel(pending) + progress : '';
    const seconds = Number((recipe.durationSeconds / this.craftWorkSpeed(recipe.id)).toFixed(1));
    const cost =
      this.starterDeck && kind !== 'basicFuel' ? 'Applies instantly' : `${seconds} s active work`;
    const requirement = !this.workshopRestored
      ? 'Restore Workshop first'
      : !this.storageReady
        ? 'Recover storage first'
        : !this.installationAvailable(kind)
          ? kind === 'processor' || kind === 'builderTool'
            ? 'Requires commissioned Pip and a Robot Bay'
            : 'Install the previous drive component first'
          : basicDriveWork.some((id) => id === kind) && !this.systems.stopped
            ? 'Stop the ship first'
            : pending
              ? productionStatusLabel(pending) + progress
              : cost;
    const resources =
      level === max
        ? null
        : materialCost(
          this.inventory,
          recipe.input.material,
          recipe.input.quantity,
          !!pending && pending.status !== 'waiting-materials',
        );
    const option = {
      id: kind,
      label: recipe.label,
      level,
      maximum: max,
      cost: resources,
      canOrder: this.canInstall(kind),
      effects: level >= max ? [] : this.installationBenefits(kind, level),
      requirement,
    };
    if (kind === 'processor' || kind === 'builderTool') {
      const benefit =
        kind === 'processor' ? 'Four active robot slots' : 'Pip can work on construction';
      const requirement =
        level === max
          ? 'Installed'
          : !this.hasBuilderStation
            ? 'Requires commissioned Pip and a Robot Bay'
            : cost;
      return {
        ...option,
        detail: `${benefit} · ${requirement}${status}`,
      };
    }
    if (basicDriveWork.some((id) => id === kind)) {
      return {
        ...option,
        detail: (level === max ? 'Installed' : cost) + status,
      };
    }
    return {
      ...option,
      detail: `Level ${level}/${max} · ${cost}${status}`,
    };
  }

  get upgradeOptions(): readonly (EquipmentOption | UpgradeOption)[] {
    const mining = this.miningReadout;
    const options = [
      this.installationOption('computer'),
      this.installationOption('radar'),
      ...this.equipmentOptions,
    ];
    if (mining) {
      options.push(
        {
          id: 'cannon',
          label: 'Upgrade cannon',
          level: mining.cannon.level,
          maximum: mining.cannonMaxLevel,
          detail: mining.next
            ? this.starterDeck
              ? 'Applies instantly'
              : `${mining.next.upgradeSeconds} s active work`
            : 'Maximum level',
          requirement: this.workshopRestored
            ? mining.ready
              ? mining.upgrade || mining.collectorUpgrade
                ? 'Upgrade already in progress'
                : 'Repair the cannon first'
              : 'Restore the Collection Room first'
            : 'Restore Workshop first',
          cost: mining.cannonCost,
          canOrder: mining.canUpgradeCannon,
          effects: cannonBenefits(mining.cannon, mining.next),
        },
        {
          id: 'collector',
          label: 'Upgrade collector',
          level: mining.collector.level,
          maximum: mining.collectorMaxLevel,
          detail: mining.collectorNext
            ? this.starterDeck
              ? 'Applies instantly'
              : `${mining.collectorNext.seconds} s active work`
            : 'Maximum level',
          requirement: this.workshopRestored
            ? mining.ready
              ? 'Upgrade already in progress'
              : 'Restore the Collection Room first'
            : 'Restore Workshop first',
          cost: mining.collectorCost,
          canOrder: mining.canUpgradeCollector,
          effects: collectorBenefits(mining.collector, mining.collectorNext),
        },
      );
    } else options.push(this.installationOption('collector'));
    if (this.starterDeck) {
      options.push(this.installationOption('processor'), this.installationOption('builderTool'));
      options.push(...basicDriveWork.map((kind) => this.installationOption(kind)));
    }
    return options;
  }

  get upgradeOrders(): readonly ProductionOrder[] {
    return this.production.pending.filter((order) => isUpgradeRecipe(order.recipeId));
  }

  requestUpgrade(id: UpgradeKind): boolean {
    switch (id) {
      case 'smelter':
      case 'greenhouse':
      case 'workshop':
      case 'probe':
        return this.upgradeEquipment(id);
    }
    switch (id) {
      case 'computer': {
        if (this.layoutId === 'home-v4') return this.requestInstallation('computer');
        if (!this.canUpgrade) return false;
        const previous = this.director.level;
        this.director.upgradeComputer();
        return this.director.level > previous;
      }
      case 'radar':
        return this.upgradeRadar();
      case 'collector':
        return this.upgradeCollector();
      case 'cannon':
        return this.requestCannonUpgrade();
      case 'processor':
      case 'builderTool':
      case 'electricDrive':
      case 'boostDrive':
      case 'driveTank':
      case 'drivePipe':
      case 'basicFuel':
        return this.requestInstallation(id);
    }
  }

  salvageTarget(id: SpaceTargetId): 'coffin' | 'ore' | null {
    if (this.evaEnabled) return null;
    if (
      !this.cargoRestored ||
      !this.systems.stopped ||
      !this.exploration.canSalvage(this.systems.position, id)
    )
      return null;
    this.releaseManualControl();
    return this.exploration.salvage(
      this.systems.position,
      () => {
        this.production.receiveOre(wreckOre);
        if (this.starterDeck) this.industry.salvage(id);
      },
      id,
    );
  }

  mineTarget(id: SpaceTargetId): boolean {
    if (!this.canMineTarget(id)) return false;
    if (this.probe && this.systems.target(id)?.kind === 'planet') {
      return this.probe.request(id, () => {
        this.director.suspendForExclusiveWork();
        this.exploration.stopMining();
      });
    }
    this.releaseManualControl();
    return this.exploration.startMining(this.systems.position, id, this.systems.orbitTarget === id);
  }

  setCruise(course: CruiseCourse): boolean {
    if (this.exclusiveExteriorWork || !this.systems.setCruise(course)) return false;
    if (this.travel.active?.id === 'manual-flight') this.travel.cancel();
    this.exploration.stopMining();
    return true;
  }

  brakeFlight(): void {
    if (this.probe?.requestOrbitExit()) return;
    this.systems.brake();
    this.exploration.stopMining();
  }

  setFlightKey(code: string, down: boolean): boolean {
    if (down && code === 'Space' && this.probe?.requestOrbitExit()) return true;
    const handled = this.systems.setKey(code, down);
    if (handled && code === 'Space' && down) this.exploration.stopMining();
    return handled;
  }

  setSurveyCourse(
    address: { sector: FloorTile } | { contact: string } | { structure: string; dock: string },
  ): boolean {
    if (!this.deepSpace || this.exclusiveExteriorWork) return false;
    const accepted =
      'sector' in address
        ? this.deepSpace.sectorWaypoint(address.sector)
        : 'contact' in address
          ? this.deepSpace.approachContact(address.contact)
          : this.deepSpace.approachDock(address.structure, address.dock);
    if (!accepted) return false;
    this.systems.manualRequested = false;
    if (this.travel.active?.id === 'manual-flight') this.travel.cancel();
    this.exploration.stopMining();
    return true;
  }

  enterOrbit(id: SpaceTargetId): boolean {
    if (this.exclusiveExteriorWork || !this.systems.enterOrbit(id)) return false;
    if (this.travel.active?.id === 'manual-flight') this.travel.cancel();
    this.exploration.stopMining();
    return true;
  }

  setCourse(target: SpaceTargetId | null): boolean {
    if (this.exclusiveExteriorWork || !this.systems.setAuto(target)) return false;
    if (this.travel.active?.id === 'manual-flight') this.travel.cancel();
    this.systems.manualRequested = false;
    this.exploration.stopMining();
    return true;
  }

  turnShip(direction: -1 | 1): boolean {
    return this.manualFlightReady && this.systems.turnShip(direction);
  }

  private releaseManualControl(): void {
    if (this.systems.manualRequested) this.toggleManualFlight();
  }

  recoverCoffin(): boolean {
    if (this.evaEnabled) return false;
    if (!this.canRecoverCoffin) return false;
    this.releaseManualControl();
    return this.exploration.recover(this.systems.position);
  }

  salvageWreck(): 'coffin' | 'ore' | null {
    if (this.evaEnabled) return null;
    if (!this.canSalvageWreck) return null;
    this.releaseManualControl();
    return this.exploration.salvage(this.systems.position, () =>
      this.production.receiveOre(wreckOre));
  }

  mineOre(): boolean {
    if (!this.canMine) return false;
    this.releaseManualControl();
    return this.exploration.startMining(this.systems.position);
  }

  beginExpedition(): void {
    if (this.exclusiveExteriorWork) return;
    const fresh = new CrewSession(
      this.starterDeck ? createStarterHome() : createHomeLike(this.world),
      undefined,
      0,
      this.mealsEnabled,
      this.miningEnabled,
      this.evaEnabled,
    );
    fresh.exploration.begin();
    fresh.setTransportPolicy('auto');
    this.restore(fresh.snapshot());
  }

  get roomExpansion() {
    return this.starterDeck
      ? {
        rooms: compactRoomCount(this.world),
        limit: this.industry.roomCapacity,
        canAdd:
          this.construction.canAdd('hullRoom') &&
            expansionPorts(this.world).some((port) => !port.undeveloped),
      }
      : null;
  }

  get blueprints() {
    return this.construction.blueprints.map((blueprint) => {
      const plan = planConstruction(this.world, blueprint);
      const order = this.construction.rows.find((entry) => entry.id === blueprint.id);
      return {
        room: plan?.room ?? blueprintRoom(blueprint),
        ...(order?.stage === 'building' && this.starterDeck && !isCorridorKind(order.kind)
          ? { framing: (order.progress ?? 0) / buildSeconds(order.kind, true) }
          : {}),
        door: plan?.door,
        valid: !!plan && this.systems.canInstall(plan.ship),
      };
    });
  }

  get corridorHatches() {
    return expansionPorts(this.world).map((port) => port.tile);
  }

  suggestBlueprint(id: string) {
    return this.construction.sectionPlacement(id) ?? this.construction.suggested(id);
  }

  get builtSections() {
    return this.construction.sections;
  }

  private get hasBuilderStation(): boolean {
    return this.starterDeck && this.botAvailable && !!stationFor('bayRobotDock', this.world);
  }

  get robotCapacity() {
    return this.starterDeck
      ? {
        active: this.robotProcessor.activeCount,
        maximum: this.robotProcessor.capacity,
      }
      : null;
  }

  /** Register a paid Processor installation at the service dock. */
  private installRobotProcessor(): boolean {
    if (!this.installationAvailable('processor') || this.robotProcessor.capacity > 1) return false;
    this.robotProcessor.install();
    return true;
  }

  /** Complete a builder tool installation after the equipment recipe has paid its cost. */
  private installBuilderTool(): boolean {
    if (this.builderTool || !this.installationAvailable('builderTool')) return false;
    this.builderTool = 'installed';
    return true;
  }

  get builderAssignment() {
    return (
      this.builderTool && {
        assigned: this.builderTool === 'assigned',
        canChange:
          this.canChangeBotAssignment &&
          !this.construction.carried &&
          !this.exclusiveExteriorWork &&
          this.builderTransportAvailable,
      }
    );
  }

  private get builderTransportAvailable(): boolean {
    return this.policy !== 'pip' && ![...this.assignments.values()].includes('pip');
  }

  setBuilderAssignment(assigned: boolean): boolean {
    const assignment = this.builderAssignment;
    if (!assignment?.canChange || assignment.assigned === assigned) return false;
    if (assigned) this.bot.setEnabled(false);
    this.builderTool = assigned ? 'assigned' : 'installed';
    this.dispatchTransport();
    return true;
  }

  private get builderCargo() {
    return this.builderTool === 'assigned' ? this.construction.carriedMaterial : null;
  }

  private get callumConstructionCargo() {
    return this.builderTool === 'assigned' ? null : this.construction.carriedMaterial;
  }

  blueprintPreview(id: string, placement: BlueprintPlacement) {
    const order = this.construction.rows.find((entry) => entry.id === id);
    if (!order) {
      const section = this.construction.relocationPreview(id, placement);
      const room = section?.room ?? this.world.rooms.find((room) => room.id === 'module-' + id);
      if (!room) return null;
      return {
        room: section?.room ?? { ...room, x: placement.x, y: placement.y },
        door: section?.door,
        valid: !!section && this.canRelocateSection(section),
      };
    }
    const blueprint = { ...placement, id, kind: order.kind };
    const plan = planConstruction(this.world, blueprint);
    return {
      room: plan?.room ?? blueprintRoom(blueprint),
      door: plan?.door,
      valid:
        !!plan && this.systems.canInstall(plan.ship) && this.construction.canPlace(id, placement),
    };
  }

  placeBlueprint(id: string, placement: BlueprintPlacement): boolean {
    if (this.construction.sectionPlacement(id)) {
      const moved = this.construction.relocate(id, placement, (plan) =>
        this.canRelocateSection(plan));
      if (moved) {
        this.travel.refresh();
        this.ellie.travel.refresh();
        this.bot.travel.refresh();
      }
      return moved;
    }
    return !!this.blueprintPreview(id, placement)?.valid && this.construction.place(id, placement);
  }

  private canRelocateSection(plan: ConstructionPlan): boolean {
    if (
      !this.constructionAvailable ||
      this.exclusiveExteriorWork ||
      this.industry.snapshot().machines.some((machine) => machine.roomId === plan.room.id) ||
      !this.systems.canInstall(plan.ship)
    ) {
      return false;
    }
    for (const journey of [this.travel, this.ellie.travel, this.bot.travel]) {
      const access = journey === this.travel ? this.restoration.accessRoom : null;
      if (journey.reservedTiles.some((tile) => !isWalkable(plan.ship, tile, access))) return false;
      const destination = journey.active?.tiles;
      if (
        destination?.some((tile) => isWalkable(this.world, tile, access)) &&
        !destination.some((tile) => isWalkable(plan.ship, tile, access))
      )
        return false;
    }
    return true;
  }

  get pilotSeated(): boolean {
    return (
      this.travel.state === 'arrived' &&
      !this.travel.yielded &&
      (this.travel.active?.id === 'pilotSeat' || this.manualFlightReady) &&
      !this.callumCargo
    );
  }

  get manualFlightReady(): boolean {
    const seat = stationFor('pilotSeat', this.world);
    return (
      this.systems.manualRequested &&
      this.director.phase === 'work' &&
      this.travel.state === 'arrived' &&
      this.travel.active?.id === 'manual-flight' &&
      !this.travel.yielded &&
      !!seat?.tiles.some(
        (point) => point.x === this.travel.position.x && point.y === this.travel.position.y,
      )
    );
  }

  toggleManualFlight(): void {
    if (this.exclusiveExteriorWork) return;
    const enable = !this.systems.manualRequested;
    this.systems.setAuto(null);
    this.exploration.stopMining();
    this.systems.manualRequested = enable;
    this.systems.releaseKeys();
    if (!this.systems.manualRequested && this.travel.active?.id === 'manual-flight')
      this.travel.cancel();
  }

  private get miningOreWorker(): TransportWorker {
    const mining = this.mining;
    if (mining?.oreCarrier) return mining.oreCarrier;
    if (
      !mining ||
      !this.botAvailable ||
      this.policy === 'callum' ||
      this.builderTool === 'assigned'
    )
      return 'callum';
    if (this.policy === 'pip') return 'pip';
    return this.pipMiningReady ? 'pip' : 'callum';
  }

  private get pipMiningReady(): boolean {
    return (
      this.botAvailable &&
      this.bot.canTakeLoad &&
      !this.bot.currentTask &&
      !(this.bot.enabled && this.carriedMaterial) &&
      !(
        this.bot.enabled &&
        this.production.nextTransport((id) => {
          const station = stationFor(id, this.world);
          return !!station && this.bot.travel.canReach(station);
        })
      ) &&
      !!this.mining?.destination(this.bot.travel, this.miningStorageSpace, 'pip')
    );
  }

  private receiveMinedMaterial(material: CollectedMaterial, automated = false): void {
    const quantity =
      material === 'frozenSeeds' || automated
        ? 1
        : this.miningYield.collect(material, 1, workSpeed(this.crewXp.mining, 0.25) - 1);
    if (material === 'frozenSeeds') this.inventory.deposit(material, quantity);
    else this.production.receiveMaterial(material, quantity);
    this.creditCrewWork('mining', 1, automated);
  }

  private exchangeNearbyCargo(): void {
    if (
      this.skillBranch('logistics', 'a') < 3 ||
      !this.bot.enabled ||
      !this.bot.canTakeLoad ||
      this.bot.travel.reservedTiles.length !== 1 ||
      this.travel.reservedTiles.length !== 1 ||
      this.exclusiveExteriorWork
    )
      return;
    const first = this.production.cargoFor('primary');
    const second = this.production.cargoFor('pip');
    if (!first && !second) return;
    const a = this.travel.position;
    const b = this.bot.travel.position;
    const separation = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    if (separation > 1) return;
    const distance = (order: ProductionOrder | undefined, position: FloorTile) => {
      if (!order) return 0;
      const station = stationFor(
        order.status === 'carrying-bar' ? 'coffin' : order.stationId,
        this.world,
      )?.tiles[0];
      return station ? Math.abs(position.x - station.x) + Math.abs(position.y - station.y) : 0;
    };
    if (
      distance(first, b) + distance(second, a) < distance(first, a) + distance(second, b) &&
      this.production.exchangeCargo('primary', 'pip', separation)
    ) {
      this.refreshProductionDispatch();
    }
  }

  private tickBot(dt: number): void {
    if (this.builderTool === 'assigned') {
      const holding = !!this.builderCargo;
      this.bot.tick(dt, {
        holding,
        destination:
          holding || this.bot.canTakeLoad ? this.construction.destination(this.bot.travel) : null,
        arrive: () => {
          this.workConstruction(this.bot.travel, dt);
          return this.bot.travel.active?.id !== this.construction.destination(this.bot.travel)?.id;
        },
      });
      return;
    }
    const mining = this.mining;
    if (
      mining &&
      (mining.pipCargo ||
        (this.collectorAvailable &&
          this.storageReady &&
          this.miningOreWorker === 'pip' &&
          this.pipMiningReady))
    ) {
      this.bot.tick(dt, {
        holding: !!mining.pipCargo,
        destination: mining.destination(this.bot.travel, this.miningStorageSpace, 'pip'),
        arrive: () =>
          mining.work(
            this.bot.travel,
            dt,
            this.miningStorageSpace,
            (material) => this.receiveMinedMaterial(material, true),
            'pip',
            true,
            this.miningStorageSlots,
          ),
      });
    } else this.bot.tick(dt);
  }

  private externalDestination() {
    if (this.carriedMaterial && !this.bot.enabled) return null;
    if (this.food.carryingHarvest) return this.food.destination(this.travel);
    if (this.mining?.callumCargo)
      return this.mining.destination(this.travel, this.miningStorageSpace);
    if (this.starterDeck && this.systems.manualRequested && !this.callumCargo) {
      const seat = stationFor('pilotSeat', this.world);
      return seat ? { ...seat, id: 'manual-flight' } : null;
    }
    const restore = this.restoration.destination(this.travel);
    if (
      restore &&
      !this.callumConstructionCargo &&
      (this.builderTool === 'assigned' || !this.construction.active || this.restoration.cargo)
    ) {
      return restore;
    }
    if (this.restoration.cargo) return null;
    const construction =
      this.builderTool === 'assigned' || this.drone?.holdsShip
        ? null
        : this.construction.destination(this.travel);
    if (this.construction.active && construction) return construction;
    if (
      this.furnaceRestored &&
      this.systems.furnaceDamaged &&
      !(this.humanoidWorking && this.humanoid?.canRepair) &&
      !this.callumConstructionCargo &&
      !this.callumCargo
    ) {
      const furnace = stationFor('furnace', this.world);
      if (furnace && this.travel.canReach(furnace)) return { ...furnace, id: 'repair-furnace' };
    }
    if (this.systems.manualRequested && !this.callumConstructionCargo) {
      const seat = stationFor('pilotSeat', this.world);
      if (seat && this.travel.canReach(seat)) return { ...seat, id: 'manual-flight' };
    }
    if (!this.travel.active?.id.startsWith('craft:')) this.production.releaseWork('primary');
    if (!this.mining?.bufferedCount) this.collectorTransferRequested = false;
    if (
      this.collectorTransferRequested &&
      this.canTransferCollector &&
      this.miningOreWorker === 'callum' &&
      !this.callumCargo
    )
      return this.mining?.destination(this.travel, this.miningStorageSpace) ?? null;
    const craft = this.production.craftingOrder;
    if (
      craft &&
      (!isMachineAutomaticOrder(craft.id) || crewPhase(this.director.minute) === 'work') &&
      this.craftPowered &&
      !this.callumConstructionCargo &&
      (!this.requiresWorkshop(craft) || this.workshopRestored)
    ) {
      const station = stationFor(craft.stationId, this.world);
      if (
        station &&
        this.travel.canReach(station) &&
        this.production.claimWork(craft.id, 'primary')
      )
        return { ...station, id: 'craft:' + craft.id };
    }
    if (this.alienResearch.current && !this.callumCargo) {
      const station = stationFor('alienResearchBench', this.world);
      if (station && this.travel.canReach(station)) return { ...station, id: 'alien-analysis' };
    }
    if (construction) return construction;
    if (this.collectorAvailable && this.storageReady && !this.systems.manualRequested)
      return (
        this.mining?.destination(
          this.travel,
          this.miningStorageSpace,
          'callum',
          this.miningOreWorker === 'callum',
        ) ?? null
      );
    return null;
  }

  private craftWorkSpeed(recipe: RecipeId): number {
    if (isIndustryRecipe(recipe)) {
      const skill = this.productionSkill(recipe);
      return (
        this.industry.equipmentBonus *
        (skill === 'engineering'
          ? this.engineeringSpeed
          : skill === 'mechanics'
            ? this.mechanicsSpeed
            : skill === 'research'
              ? workSpeed(this.crewXp.research, 0.3)
              : 1)
      );
    }
    if (!isInstallationRecipe(recipe)) return equipmentSpeed(this.equipmentLevels.workshop);
    return this.productionSkill(recipe) === 'engineering' ? this.engineeringSpeed : 1;
  }

  private workExternal(dt: number): void {
    if (this.carriedMaterial && !this.bot.enabled) return;
    if (this.travel.active?.id === 'alien-analysis') {
      const station = stationFor('alienResearchBench', this.world);
      if (
        this.travel.state === 'arrived' &&
        !this.travel.yielded &&
        station?.tiles.some(
          (tile) => tile.x === this.travel.position.x && tile.y === this.travel.position.y,
        ) &&
        this.alienResearch.work(dt, (work) => this.creditCrewWork('alienResearch', work))
      )
        this.travel.cancel();
      return;
    }
    const craft = this.production.craftingOrder;
    if (this.travel.active?.id.startsWith('craft:')) {
      if (
        craft &&
        (!this.requiresWorkshop(craft) || this.workshopRestored) &&
        this.travel.active.id === 'craft:' + craft.id &&
        stationFor(craft.stationId, this.world)?.tiles.some(
          (point) => point.x === this.travel.position.x && point.y === this.travel.position.y,
        ) &&
        this.production.workCraft(
          craft.id,
          dt * this.craftWorkSpeed(craft.recipeId),
          this.craftPowered,
          (id, order) => this.completeInstallation(id, order),
        )
      )
        this.travel.cancel();
      return;
    }
    if (this.travel.active?.id.startsWith('mining:')) {
      if (
        this.mining?.work(
          this.travel,
          dt,
          this.miningStorageSpace,
          (material) => this.receiveMinedMaterial(material),
          'callum',
          this.miningOreWorker === 'callum',
          this.miningStorageSlots,
        )
      )
        this.travel.cancel();
      return;
    }
    if (this.travel.active?.id === 'food-delivery') {
      this.food.deliver(this.travel);
      return;
    }
    if (this.travel.active?.id.startsWith('restore:')) {
      const wasAvailable = this.botAvailable;
      const workshopPosition =
        this.restoration.pipRepair === 'workshop' ? this.restoration.pipRepairPosition : undefined;
      const pipRepair = this.travel.active.id.startsWith('restore:pip:');
      const robotRepair = pipRepair || this.travel.active.id.startsWith('restore:humanoid:');
      if (
        this.restoration.work(
          this.travel,
          dt * (robotRepair ? 1 : this.mechanicsSpeed),
          (room, work) =>
            this.creditCrewWork(
              room === 'pip' || room === 'humanoid' ? 'robotics' : 'mechanics',
              work,
            ),
        )
      ) {
        if (!wasAvailable && this.botAvailable) {
          this.bot.commission(workshopPosition);
          if (this.starterDeck) {
            // Hauling keeps the starter slot even when the humanoid was repaired first.
            this.robotProcessor.release('humanoid');
            this.robotProcessor.reserve('pip', 'haulBot');
          }
        }
        if (this.restoration.humanoidInstalled) {
          this.robotProcessor.reserve('humanoid', 'repairBot');
          this.syncHumanoid();
        }
        this.travel.refresh();
        this.ellie.travel.refresh();
        this.bot.travel.refresh();
      }
      return;
    }
    if (this.travel.active?.id === 'repair-furnace') {
      if (this.humanoidWorking && this.humanoid?.canRepair) {
        this.travel.cancel();
        return;
      }
      if (this.systems.repairFurnace(dt)) this.travel.cancel();
      return;
    }
    if (this.builderTool !== 'assigned') this.workConstruction(this.travel, dt);
  }

  requestBuild(kind: BuildKind): boolean {
    if (
      !this.constructionAvailable ||
      !this.storageReady ||
      !this.canOrder ||
      !this.construction.canAdd(kind) ||
      (isIndustryRoomKind(kind) && !this.industry.hasTechnology(industryRooms[kind].technology)) ||
      (isCorridorKind(kind) && this.world.layoutId !== 'home-v4')
    )
      return false;
    this.construction.add(kind);
    return true;
  }

  private workConstruction(travel: Journey, dt: number): void {
    if (this.drone?.holdsShip) return;
    const before = this.world.rooms;
    const automated = travel === this.bot.travel;
    this.construction.work(
      travel,
      dt * (automated ? 1 : this.engineeringSpeed),
      (ship) => this.systems.canInstall(ship),
      (work) => this.creditCrewWork('engineering', work, automated),
    );
    if (this.world.rooms !== before) {
      this.travel.refresh();
      this.ellie.travel.refresh();
      this.bot.travel.refresh();
    }
  }

  moveBuild(id: string, index: number): void {
    this.construction.move(id, index);
  }

  setBuildPaused(id: string, paused: boolean): boolean {
    return this.construction.setPaused(id, paused);
  }

  cancelBuild(id: string): boolean {
    return this.construction.cancel(id);
  }

  get transportPolicy(): TransportMode {
    return this.policy;
  }

  get transportWorker(): string {
    return this.bot.enabled ? 'Pip' : 'Callum';
  }

  get canChangeBotAssignment(): boolean {
    return !this.carriedMaterial && !this.mining?.pipCargo;
  }

  get transportSummary(): string {
    if (this.mining?.oreCarrier)
      return `${this.mining.oreCarrier === 'pip' ? 'Pip' : 'Callum'} · Delivering collected ore (cargo locked)`;
    const next = this.production.nextTransport(() => true);
    if (this.carriedMaterial) {
      const journey = this.bot.enabled ? this.bot.travel : this.travel;
      const reason =
        !this.bot.enabled && this.director.phase !== 'work'
          ? 'family/rest break'
          : journey.state === 'blocked' ||
              !next ||
              !this.production.nextTransport((id) => {
                const target = stationFor(id, this.world);
                return !!target && journey.canReach(target);
              })
            ? 'route blocked'
            : journey.waitingForTraffic
              ? 'waiting for traffic'
              : 'load in transit';
      return `${this.transportWorker} · ${reason} (cargo locked)`;
    }
    if (next) {
      if (this.bot.enabled && !this.bot.canTakeLoad) {
        return 'Pip · Waiting to charge · ' + next.orderId;
      }
      const station = stationFor(next.stationId, this.world);
      const journey = this.bot.enabled ? this.bot.travel : this.travel;
      const reachable = this.production.nextTransport((id) => {
        const target = stationFor(id, this.world);
        return !!target && journey.canReach(target);
      });
      if (!station || !reachable)
        return `${this.transportWorker} · route blocked · ${next.orderId}`;
      if (!this.bot.enabled && this.director.phase !== 'work')
        return `Callum · family/rest break · ${next.orderId}`;
      return `${this.transportWorker} · ${transportLabel(next)} · ${next.orderId}`;
    }
    if (this.production.furnaceWorking)
      return this.furnaceHasPower
        ? 'Furnace processing · next transport waits for output'
        : this.systems.furnaceDamaged
          ? 'Furnace paused · waiting for repair'
          : 'Furnace paused · waiting for solar power';
    const craft = this.production.craftingOrder;
    if (craft) {
      if (isInstallationRecipe(craft.recipeId)) return 'Callum · Installing equipment';
      return this.craftPowered
        ? 'Callum · Workshop crafting'
        : 'Workshop · waiting for solar power';
    }
    const waiting = this.production.pending[0];
    if (waiting) return productionStatusLabel(waiting);
    if (!this.botAvailable) return 'No robot installed';
    return this.bot.canTakeLoad
      ? 'No transport pending · Pip explores when idle'
      : 'No transport pending';
  }

  setTransportPolicy(mode: TransportMode): boolean {
    if (
      !isTransportMode(mode) ||
      (mode === 'pip' && (!this.botAvailable || this.builderTool === 'assigned'))
    )
      return false;
    this.policy = mode;
    this.dispatchTransport();
    return true;
  }

  assignTransport(id: string, mode: TransportMode | 'default'): boolean {
    const order = this.production.pending.find((entry) => entry.id === id);
    if (
      !order ||
      (mode === 'pip' && (!this.botAvailable || this.builderTool === 'assigned')) ||
      (mode !== 'default' && !isTransportMode(mode)) ||
      order.status === 'carrying-ore' ||
      order.status === 'carrying-bar'
    )
      return false;
    if (mode === 'default') this.assignments.delete(id);
    else this.assignments.set(id, mode);
    this.dispatchTransport();
    return true;
  }

  toggleBot(): boolean {
    if (!this.canChangeBotAssignment) return false;
    return this.setTransportPolicy(this.bot.enabled ? 'callum' : 'pip');
  }

  private dispatchTransport(): void {
    if (this.crewExteriorWork) return;
    // Once picked up, the same actor must deliver the actual carried unit.
    if (
      this.carriedMaterial ||
      this.mining?.pipCargo ||
      !this.botAvailable ||
      this.builderTool === 'assigned'
    )
      return;
    const task = this.production.nextTransport(() => true);
    const mode = task ? (this.assignments.get(task.orderId) ?? this.policy) : this.policy;
    const canReach = (journey: Journey) =>
      !!task &&
      !!this.production.nextTransport((id) => {
        const station = stationFor(id, this.world);
        return !!station && journey.canReach(station);
      });
    const worker = chooseTransportWorker(
      mode,
      !task || (this.bot.canTakeLoad && canReach(this.bot.travel)),
      canReach(this.travel) && this.director.phase === 'work',
      this.bot.enabled ? 'pip' : 'callum',
    );
    if (this.bot.enabled === (worker === 'pip')) return;
    this.bot.setEnabled(worker === 'pip');
    this.director.refreshProduction();
  }

  get callumCargo() {
    return (
      this.mining?.callumCargo ??
      this.callumConstructionCargo ??
      this.restoration.cargo ??
      (this.bot.enabled ? null : this.carriedMaterial)
    );
  }

  get botCargo() {
    return (
      this.mining?.pipCargo ?? this.builderCargo ?? (this.bot.enabled ? this.carriedMaterial : null)
    );
  }

  get televisionActive(): boolean {
    return (
      (this.travel.state === 'arrived' && this.travel.active?.id === 'television') ||
      (this.ellie.arrived && this.ellie.goal === 'television')
    );
  }

  get status(): string {
    if (this.travel.active?.id === 'alien-analysis')
      return this.travel.state === 'arrived'
        ? 'Analyzing alien sample'
        : 'Walking to Alien Research Lab';
    if (this.probe?.active) return 'Probe · ' + this.probe.readout.status;
    if (this.eva?.active) return 'EVA · ' + this.eva.readout.phase;
    const active = stationsFor(this.world).find((station) => station.id === this.travel.active?.id);
    if (this.manualFlightReady)
      return this.starterDeck
        ? 'At pilot seat · WASD thrust · Q/E turn'
        : 'At pilot seat · WASD to fly';
    if (this.travel.active?.id === 'repair-furnace')
      return this.travel.state === 'arrived'
        ? `Repairing furnace · ${Math.floor(this.systems.repairProgress * 100)}%`
        : 'Walking · furnace repair';
    if (this.travel.active?.id.startsWith('mining:'))
      return 'Mining logistics · ' + this.travel.state;
    if (this.travel.active?.id.startsWith('restore:'))
      return this.restorationWeld ? 'Welding' : 'Restoration · ' + this.travel.state;
    if (this.travel.active?.id.startsWith('craft:')) {
      const order = this.production.craftingOrder;
      const label = order && isInstallationRecipe(order.recipeId) ? 'Installing' : 'Crafting';
      return label + ' · ' + this.travel.state;
    }
    if (this.food.meals?.active) return this.foodReadout.meal?.state ?? 'Meal';
    if (this.travel.active?.id === 'food-delivery') {
      return 'Delivering garden food to the refrigerator';
    }
    if (this.travel.active?.id.startsWith('inspect:')) return 'Inspecting new room';
    if (this.travel.active?.id.startsWith('build-'))
      return this.construction.carried
        ? 'Delivering construction metal'
        : 'Construction · ' + this.travel.state;
    if (this.travel.state === 'blocked') return 'Path blocked';
    if (this.travel.waitingForTraffic) return 'Waiting for a clear aisle';
    if (this.director.transport) return transportLabel(this.director.transport);
    if (this.travel.state === 'walking') return 'Walking · ' + (active?.name ?? 'Aboard');
    switch (this.director.phase) {
      case 'sleep':
        return 'Sleeping until 07:00';
      case 'play-break':
        return this.ellie.arrived ? 'Play break with Ellie' : 'Waiting for Ellie to play';
      case 'help-ellie':
        return this.ellie.arrived ? 'Helping Ellie get ready' : 'Waiting for Ellie at the sink';
      case 'ellie-bedtime':
        return this.ellie.arrived ? 'Putting Ellie to bed' : 'Waiting for Ellie at her bunk';
      case 'work':
        return active?.result ?? 'Idle';
    }
  }

  get childStatus(): string {
    if (this.director.childSleeping) return 'Sleeping until 07:00';
    if (this.director.phase === 'ellie-bedtime' && this.ellie.arrived) return 'Waiting for Dad';
    return this.ellie.activity;
  }

  get activeWorkCapability(): WorkCapabilities | null {
    const id = this.director.activeOrderId;
    return id === null
      ? null
      : workCapabilities({ kind: 'manual', id }, workCapabilityContext(this));
  }

  get queueRows(): readonly QueueRow[] {
    if (!this.director.queue.length) return [];
    const context = workCapabilityContext(this);
    return this.director.queue.map((order) => ({
      capabilities: workCapabilities({ kind: 'manual', id: order.id }, context),
      id: order.id,
      label: stationFor(order.stationId, this.world)?.action ?? order.stationId,
      priority: order.priority,
      status:
        this.director.phase !== 'work' && this.director.orderStatus(order) === 'Queued'
          ? 'Waiting for family schedule'
          : this.director.orderStatus(order),
      progress: Math.round(
        (order.progressSeconds / workDefinition(order.stationId).duration) * 100,
      ),
    }));
  }

  get queueSummary(): string {
    const name = this.director.current
      ? stationsFor(this.world).find((item) => item.id === this.director.current)?.name
      : null;
    return `Current: ${name ?? 'Idle'} · ${Math.round(this.director.progress * 100)}% · Completed: ${this.director.finished}`;
  }

  get canUpgrade(): boolean {
    return this.layoutId === 'home-v4'
      ? this.canInstall('computer')
      : this.workPcAvailable && this.director.level < computer.maxLevel;
  }

  get upgradeLabel(): string {
    return this.canUpgrade ? 'Prototype: Upgrade PC (+2 slots)' : 'PC at maximum level';
  }

  cyclePriority(id: number): void {
    const row = this.director.queue.find((order) => order.id === id);
    if (!row) return;
    this.director.setPriority(id, nextOrderPriority(row.priority));
  }

  get usedCapacity(): number {
    return (
      this.director.queue.length +
      Number(this.director.activeOrderId !== null) +
      this.production.manualPendingCount +
      this.construction.rows.length +
      this.restoration.rows.length +
      (this.mining?.pendingCount ?? 0) +
      Number(
        this.crewExteriorWork &&
          !(
            this.eva?.readout.kind === 'repair' &&
            !!this.industry.machine(this.eva.readout.targetId ?? '')?.exteriorOrderId
          ),
      ) +
      Number(this.alienResearch.current !== null)
    );
  }

  get canOrder(): boolean {
    return this.usedCapacity < this.director.capacity;
  }

  private get queueFullReason(): string {
    const waitingSmelt = this.production.pending.some(
      (order) =>
        order.recipeId === smeltIron.id &&
        order.status === 'waiting-materials' &&
        !isAutomaticOrder(order.id),
    );
    return waitingSmelt
      ? 'Cancel a waiting smelting order in Work PC to free a slot.'
      : 'Work queue full. Cancel a waiting order to free a slot.';
  }

  private openFurnaceHatch(): void {
    if (!this.starterDeck || !this.furnaceRestored) return;
    const hatch = this.world.doors.find(
      (door) =>
        !door.open && door.roomIds.includes('smelter') && door.roomIds.includes('main-corridor'),
    );
    if (hatch) this.toggleDoor(hatch);
  }

  requestFurnaceInspection(): 'ready' | 'cargo' | 'restore' | 'blocked' | 'busy' | 'full' {
    if (!this.furnaceRestored) return 'restore';
    if (this.exclusiveExteriorWork || this.systems.manualRequested) return 'busy';
    this.openFurnaceHatch();
    const station = stationFor('furnace', this.world);
    if (!station || !this.travel.canReach(station)) return 'blocked';
    if (!this.director.prioritizeFurnaceInspection()) return 'full';
    return this.callumCargo || this.food.carryingHarvest ? 'cargo' : 'ready';
  }

  get smeltIronRequirement(): string | null {
    if (!this.furnaceRestored) return 'Restore the Smelter first.';
    if (!this.cargoRestored || !this.storageReady) return 'Recover storage before smelting iron.';
    if (!this.canOrder) return this.queueFullReason;
    if (
      this.layoutId === 'home-v4' &&
      !this.collectorAvailable &&
      this.ironOre.available < smeltIron.input.quantity
    )
      return 'Use scrap to restore the Collection Room, then gather iron ore for smelting.';
    return null;
  }

  get productionRevision(): number {
    return this.production.revision + this.construction.revision;
  }

  get shipRooms() {
    return this.world.rooms;
  }

  get materialStock() {
    return Object.fromEntries(materialIds.map((id) => [id, this.inventory.view(id)])) as Record<
      MaterialId,
      ReturnType<Inventory['view']>
    >;
  }
  restoreIndustryFind(id: string): boolean {
    return this.canOrder && this.industry.restoreFind(id);
  }
  upgradeIndustryFind(id: string): boolean {
    return (this.starterDeck || this.canOrder) && this.industry.upgradeFind(id);
  }
  calibrateIndustryRobot(id: string): boolean {
    return this.canOrder && this.industry.calibrate(id);
  }
  relocateIndustryMachine(id: string, roomId: string, orientation: 0 | 90 | 180 | 270): boolean {
    return this.canOrder && this.industry.relocate(id, roomId, orientation);
  }
  surveyIndustryLayers(): boolean {
    return (
      this.canOrder && !!this.systems.orbitTarget && this.industry.survey(this.systems.orbitTarget)
    );
  }
  repairIndustryMachine(id: string): boolean {
    return this.canOrder && this.industry.repair(id);
  }
  refitIndustryMount(id: string): boolean {
    return (this.starterDeck || this.canOrder) && this.industry.refitMount(id);
  }
  setIndustryAutomatic(id: string, recipe: MachineAutomaticRecipe | null): boolean {
    if (!this.starterDeck || !this.industry.setAutomatic(id, recipe)) return false;
    if (id === 'furnace') this.setMachinePriority('off');
    this.refreshProductionDispatch();
    return true;
  }

  setIndustryStockTarget(id: string, target: number | null): boolean {
    if (!this.starterDeck || !this.industry.setAutomaticStockTarget(id, target)) return false;
    this.refreshProductionDispatch();
    return true;
  }

  requestWarp(id: string): boolean {
    if (
      !this.starterDeck ||
      this.exclusiveExteriorWork ||
      this.callumCargo ||
      this.food.carryingHarvest
    )
      return false;
    return this.industry.warp(this.systems, id);
  }

  requestIndustryRecipe(
    id: RecipeId,
    room: string,
    machine?: string,
    mountSide?: CannonSide,
  ): boolean {
    const shell = (Object.keys(roomRecipeIds) as (keyof typeof roomRecipeIds)[]).find(
      (kind) => roomRecipeIds[kind] === id,
    );
    if (shell) return this.requestBuild(shell);
    if (
      !this.starterDeck ||
      !this.workshopRestored ||
      !this.storageReady ||
      (!isUpgradeRecipe(id) && !this.canOrder) ||
      !this.industry.submit(id, room, machine, undefined, mountSide)
    )
      return false;
    if (!isUpgradeRecipe(id)) this.refreshProductionDispatch();
    return true;
  }

  get ironOre() {
    return this.production.stock('ironOre');
  }

  get ironBars() {
    return this.production.stock('ironBar');
  }

  get metals() {
    return {
      copperOre: this.inventory.view('copperOre'),
      copperBar: this.inventory.view('copperBar'),
      titaniumOre: this.inventory.view('titaniumOre'),
      titaniumBar: this.inventory.view('titaniumBar'),
    };
  }

  private get advancedMetalUnits(): number {
    return Object.values(this.metals).reduce((sum, stock) => sum + stock.total, 0);
  }

  get workshopRestored(): boolean {
    return this.world.layoutId === 'home-v4' && !this.world.lockedRooms?.has('makerLab');
  }

  get components() {
    const others: Partial<Record<MaterialId, ReturnType<Inventory['view']>>> = this.materialStock;
    return {
      ...others,
      metalPlate: this.production.stock('metalPlate'),
      mechanicalPart: this.production.stock('mechanicalPart'),
      metalRod: this.production.stock('metalRod'),
      servoMotor: this.production.stock('servoMotor'),
      controlCore: this.production.stock('controlCore'),
    };
  }

  get craftingRecipes() {
    const availableRecipes = this.world.starterDeck
      ? [
        ...craftRecipes,
        ...starterCraftRecipes.filter((recipe) => stationFor(recipe.stationId, this.world)),
      ]
      : craftRecipes;
    return availableRecipes.map((recipe) => {
      const preferred = this.batchFor(recipe.input.material, 'workshop');
      const batch =
        this.production.stock(recipe.input.material).available >= recipe.input.quantity * preferred
          ? preferred
          : 1;
      return {
        id: recipe.id,
        label: recipe.label,
        stationId: recipe.stationId,
        batch,
        cost: materialCost(this.inventory, recipe.input.material, recipe.input.quantity * batch),
        detail: `${craftStationNames[recipe.stationId]} · ${(recipe.durationSeconds / equipmentSpeed(this.equipmentLevels.workshop)).toFixed(1)} s active work · ${recipe.powerWatts} W`,
        canOrder:
          this.workshopRestored &&
          this.storageReady &&
          this.canOrder &&
          !this.world.lockedRooms?.has(recipe.stationId) &&
          this.production.stock(recipe.input.material).available >= recipe.input.quantity,
      };
    });
  }

  /** Preview and queue a complete, solid-material crafting chain without spending unapproved resources. */
  craftingPlan(recipeId: RecipeId, machineId: string): CraftPlan {
    const unavailable = (reason: string): CraftPlan => ({ steps: [], required: [], reason });
    if (!this.starterDeck || !this.workshopRestored || !this.storageReady)
      return unavailable('Restore Cargo and Workshop first.');

    const candidates: CraftStep[] = [];
    const basic = [...craftRecipes, ...starterCraftRecipes, ...smeltingRecipes];
    for (const recipe of basic) {
      const machine = this.industry.machine(recipe.stationId);
      if (!machine || !this.industry.compatible(machine, recipe.id)) continue;
      if (
        isSmeltingRecipe(recipe.id) &&
        (!this.furnaceRestored ||
          !this.smeltingChoices.some(
            (choice) => choice.id === recipe.id && choice.required <= this.equipmentLevels.smelter,
          ))
      )
        continue;
      if (this.world.lockedRooms?.has(recipe.stationId)) continue;
      candidates.push({
        recipeId: recipe.id,
        stationId: recipe.stationId,
        label: recipe.label,
        inputs: recipeInputs(recipe),
        output: recipe.output,
      });
    }
    for (const recipe of industryRecipes) {
      if (
        !recipe.output ||
        recipe.installs ||
        fluidMaterials.includes(recipe.output.material) ||
        recipeInputs(recipe).some((input) => fluidMaterials.includes(input.material))
      )
        continue;
      const id = recipe.id as RecipeId;
      for (const machine of this.industry.installed) {
        if (!this.industry.compatible(machine, id) || this.industry.requirement(id, machine.id))
          continue;
        candidates.push({
          recipeId: id,
          stationId: machine.id,
          label: recipe.label,
          inputs: recipeInputs(recipe),
          output: recipe.output,
        });
      }
    }
    const goal = candidates.find(
      (entry) => entry.recipeId === recipeId && (!machineId || entry.stationId === machineId),
    );
    if (!goal) return unavailable('Install or restore the required production station first.');
    const currentStock = this.materialStock;
    const stock = Object.fromEntries(materialIds.map((id) => [id, currentStock[id].available]));
    return planCraft(goal, candidates, stock, this.director.capacity - this.usedCapacity);
  }

  confirmCraftingPlan(recipeId: RecipeId, machineId: string, approved: CraftPlan): boolean {
    const plan = this.craftingPlan(recipeId, machineId);
    if (plan.reason || JSON.stringify(plan) !== JSON.stringify(approved)) return false;
    const previous = new Set(this.production.pending.map((order) => order.id));
    for (const step of plan.steps) {
      let ordered = false;
      if (isIndustryRecipe(step.recipeId)) {
        const station = this.industry.machine(step.stationId);
        if (station)
          ordered = this.requestIndustryRecipe(step.recipeId, station.roomId, station.id);
      } else {
        if (isSmeltingRecipe(step.recipeId)) this.openFurnaceHatch();
        ordered = this.canOrder && this.queueRecipe(step.recipeId, 'craft');
      }
      if (!ordered) {
        for (const order of this.production.pending.filter((entry) => !previous.has(entry.id)))
          this.cancelProduction(order.id);
        return false;
      }
    }
    return true;
  }

  requestCraft(recipeId: CraftRecipeId): boolean {
    const recipe = this.craftingRecipes.find((entry) => entry.id === recipeId);
    if (!recipe?.canOrder) return false;
    return this.queueRecipe(recipeId, 'craft', recipe.batch > 1 ? { batch: recipe.batch } : {});
  }

  private queueRecipe(
    recipeId: RecipeId,
    prefix: string,
    selection?: Parameters<ProductionOrders['submit']>[2],
  ): boolean {
    let orderId: string;
    do {
      orderId = `${prefix}-${this.nextProductionId++}`;
    } while (this.production.get(orderId));
    this.production.submit(orderId, recipeId, selection);
    this.feedback.emit({
      kind: 'order',
      title: 'Work order queued',
      source: orderId,
      lines: [{ label: recipeFor(recipeId).label, value: 'Queued' }],
    });
    this.refreshProductionDispatch();
    return true;
  }

  get carriedMaterial() {
    return this.production.carriedMaterial;
  }

  get workingFurnaces(): readonly string[] {
    const powered = this.poweredProductionIds;
    return [
      ...new Set(
        this.production.activeOrders
          .filter(
            (order) =>
              powered.has(order.id) &&
              isFurnaceRecipe(order.recipeId) &&
              (order.stationId === 'furnace' ||
                this.industry.machine(order.stationId)?.kind.startsWith('Furnace')),
          )
          .map((order) => order.stationId),
      ),
    ];
  }

  get furnaceWorking(): boolean {
    return this.workingFurnaces.includes('furnace');
  }

  get outputReadyOrders(): readonly ProductionOrder[] {
    return this.production.pending.filter((order) => order.status === 'ready-output');
  }

  get canTransferCollector(): boolean {
    return (
      !!this.mining?.bufferedCount &&
      this.collectorAvailable &&
      this.storageReady &&
      this.miningStorageSpace &&
      !this.systems.manualRequested &&
      !this.exclusiveExteriorWork &&
      !this.mining.pendingCount &&
      !!this.mining.destination(
        this.miningOreWorker === 'pip' ? this.bot.travel : this.travel,
        true,
        this.miningOreWorker,
      )
    );
  }

  requestCollectorTransfer(): boolean {
    if (!this.canTransferCollector) return false;
    this.collectorTransferRequested = true;
    return true;
  }

  get productionSummary(): string {
    const carried = this.carriedMaterial
      ? `${this.production.carriedQuantity} ${materialNames[this.carriedMaterial]}`
      : 'Empty';
    return `Carrying: ${carried}${this.carriedMaterial && this.bot.enabled ? ' (Pip)' : ''} · Furnace: ${this.production.furnaceOre} ore / ${this.production.furnaceBars} bar · Completed: ${this.production.completed}`;
  }

  stationProductionRows(stationId: string): readonly ProductionRow[] {
    return this.productionRowReadout(stationId);
  }

  get productionRows(): readonly ProductionRow[] {
    return this.productionRowReadout();
  }

  private productionRowReadout(stationId?: string): readonly ProductionRow[] {
    if (!this.production.pending.length) return [];
    const context = workCapabilityContext(this);
    return this.production.pending
      .filter((order) =>
        stationId ? order.stationId === stationId : !isMachineAutomaticOrder(order.id))
      .map((order) => {
        const recipe = productionRecipe(order);
        const crafting = !isAutonomousRecipe(order.recipeId);
        const state =
          !order.paused && order.status === 'smelting'
            ? crafting && !this.craftPowered
              ? 'Waiting for solar power'
              : !crafting && !this.furnaceHasPower
                ? this.systems.furnaceDamaged
                  ? 'Waiting for repair'
                  : 'Waiting for solar power'
                : productionStatusLabel(order)
            : productionStatusLabel(order);
        const assignedRobot = this.industryRobots.readout.find(
          (robot) => robot.workId === order.id || robot.id === order.carrierId,
        );
        const worker =
          assignedRobot?.name ??
          (order.status === 'smelting'
            ? crafting
              ? 'Callum'
              : 'Furnace'
            : this.production.nextTransport(() => true)?.orderId === order.id
              ? this.transportWorker
              : transportModeLabels[this.assignments.get(order.id) ?? this.policy]);
        return {
          id: order.id,
          capabilities: workCapabilities({ kind: 'production', id: order.id }, context),
          label:
            recipe.label +
            (isAutomaticOrder(order.id) ? ' · Automatic' : '') +
            ((order.batch ?? 1) > 1 ? ` ×${order.batch}` : ''),
          status:
            order.status === 'smelting'
              ? `${this.industry.isExteriorOrder(order) ? 'EVA assembly / service' : state} · ${Math.min(99, Math.floor((order.progressSeconds / recipe.durationSeconds) * 100))}%`
              : state,
          canCancel: canCancelProduction(order),
          progress:
            order.status === 'smelting'
              ? order.progressSeconds / recipe.durationSeconds
              : order.status === 'ready-output' || order.status === 'carrying-bar'
                ? 1
                : null,
          assignment: this.assignments.get(order.id) ?? 'default',
          priority: priorityOf(order),
          worker: order.paused ? 'None' : worker,
          locked: order.status === 'carrying-ore' || order.status === 'carrying-bar',
        };
      });
  }

  requestSmeltIron(id?: string): boolean {
    if (id !== undefined && this.production.get(id))
      return this.production.get(id)?.recipeId === smeltIron.id;
    if (this.smeltIronRequirement || (id !== undefined && isAutomaticOrder(id))) return false;
    let orderId = id;
    if (orderId === undefined) {
      do {
        orderId = `iron-${this.nextProductionId++}`;
      } while (this.production.get(orderId));
    }
    this.openFurnaceHatch();
    const batch = this.batchFor(smeltIron.input.material, 'smelter');
    this.production.submit(orderId, smeltIron.id, batch > 1 ? { batch } : {});
    this.refreshProductionDispatch();
    return true;
  }

  private batchFor(material: MaterialId, kind: 'smelter' | 'workshop', units = 1): number {
    const capacity = equipmentBatch(this.equipmentLevels[kind]);
    const available = this.inventory.view(material).available;
    return Math.max(1, Math.min(capacity, Math.floor(available / units)));
  }

  get smeltingChoices() {
    const level = this.equipmentLevels.smelter;
    const choices = this.starterDeck
      ? [
        {
          ...recipeFor('R06'),
          id: 'R06' as const,
          label: smeltIron.label,
          output: smeltIron.output,
          level: 1,
        },
        ...smeltingRecipes.filter((recipe) => recipe.id !== smeltIron.id),
      ]
      : smeltingRecipes;
    return choices
      .filter((recipe) => this.starterDeck || recipe.id === smeltIron.id)
      .map((recipe) => {
        const batch = this.batchFor(recipe.input.material, 'smelter', recipe.input.quantity);
        const available = this.inventory.view(recipe.input.material).available;
        return {
          id: recipe.id,
          label: recipe.label,
          batch,
          required: recipe.level,
          available,
          inputQuantity: recipe.input.quantity * batch,
          cost: materialCost(this.inventory, recipe.input.material, recipe.input.quantity * batch),
          input: materialNames[recipe.input.material],
          output: materialNames[recipe.output.material],
          inputMaterial: recipe.input.material,
          outputMaterial: recipe.output.material,
          seconds: (recipe.durationSeconds / equipmentSpeed(level)).toFixed(1),
          canOrder:
            this.smeltIronRequirement === null &&
            recipe.level <= level &&
            (recipe.id !== 'reclaimScrap' || available >= recipe.input.quantity),
        };
      });
  }

  requestSmelting(id: FurnaceRecipeId): boolean {
    if (id === smeltIron.id) return this.requestSmeltIron();
    const choice = this.smeltingChoices.find((recipe) => recipe.id === id);
    if (!choice?.canOrder) return false;
    this.openFurnaceHatch();
    return this.queueRecipe(id, 'smelt', {
      ...(choice.batch > 1 ? { batch: choice.batch } : {}),
      ...(id === 'R06' ? { stationId: 'furnace' as const } : {}),
    });
  }

  cycleProductionPriority(id: string): boolean {
    const order = this.production.get(id);
    if (!order || !this.production.setPriority(id, nextOrderPriority(priorityOf(order))))
      return false;
    this.refreshProductionDispatch();
    return true;
  }

  moveProduction(id: string, displacement: number): boolean {
    if (!this.production.moveOrder(id, displacement)) return false;
    this.refreshProductionDispatch();
    return true;
  }

  private refreshProductionDispatch(): void {
    this.dispatchTransport();
    this.director.refreshProduction();
    this.bot.refresh();
    this.industryRobots?.refresh();
  }

  setProductionPaused(id: string, paused: boolean): boolean {
    if (!this.production.setPaused(id, paused)) return false;
    this.refreshProductionDispatch();
    return true;
  }

  cancelProduction(id: string): boolean {
    const cancelled = this.production.cancel(id);
    if (cancelled) this.industry.cancel(id);
    if (cancelled) {
      if (isAutomaticOrder(id)) this.production.automaticPriority = 'off';
      this.assignments.delete(id);
      this.refreshProductionDispatch();
    }
    return cancelled;
  }

  get queueRevision(): string {
    const { director } = this;
    const food = this.foodReadout;
    return JSON.stringify([
      this.probeReadout,
      this.probePosition,
      this.construction.revision,
      this.builderTool,
      this.robotCapacity,
      [...(this.world.lockedRooms ?? [])],
      this.restoration.rows.map((row) => ({ ...row, progress: Math.floor(row.progress * 100) })),
      this.scrap,
      this.frozenSeeds,
      this.components,
      this.starterDeck ? this.metals : null,
      this.starterDeck ? this.equipmentLevels : null,
      this.starterDeck ? crewSkills.map((skill) => Math.floor(this.crewXp[skill] + 1e-8)) : null,
      this.engineeringBranch,
      this.industry.skillBranches,
      this.alienResearch.snapshot(),
      this.craftPowerSummary,
      this.botAvailable,
      food.tomatoes,
      food.cultured,
      food.carrying,
      food.enabled,
      food.state,
      food.meal,
      Math.floor(food.progress * 100),
      this.systems.solarEnabled,
      this.ellie.wildlifeReaction,
      this.systems.battery,
      this.powerPriority,
      this.electricalDraw,
      this.systems.manualRequested,
      this.systems.autoTarget,
      this.systems.orbitTarget,
      this.systems.cruiseCourse,
      this.systems.stopped,
      this.systems.enginesOn,
      Math.floor(this.systems.speed),
      Math.floor(this.systems.position.x / 8),
      Math.floor(this.systems.position.y / 8),
      Math.floor(this.systems.universe.time),
      this.systems.furnaceDamaged,
      Math.floor(this.systems.repairProgress * 10),
      this.radarSummary,
      this.systems.universe.knownIds,
      this.systems.universe.snapshot().extracted,
      this.navigationSummary,
      this.miningReadout,
      this.evaReadout,
      this.evaVisuals,
      this.mining?.cannon.shotSequence,
      this.mining?.cannon.impacts.at(-1)?.id,
      this.canRecoverCoffin,
      this.canSalvageWreck,
      this.canMine,
      this.machinePriority,
      this.automaticSmeltingMaterial,
      this.manualFlightReady,
      this.systems.heading,
      director.queue,
      director.phase,
      this.productionRevision,
      this.bot.enabled,
      this.policy,
      [...this.assignments],
      this.transportSummary,
      this.bot.status,
      director.level,
      director.current,
      director.transport,
      director.finished,
      director.herbCount,
      director.plantsReady,
      director.harvestAutomatically,
      director.activeOrderId,
      Math.floor(director.progress * 10),
      director.childSleeping,
      this.ellie.activity,
      this.world.doors.map((door) => door.open),
    ]);
  }

  toggleDoor(door: Door): boolean {
    if (this.eva?.blocksDoor(door.id) || this.probe?.blocksDoor(door.id)) return false;
    if (!this.world.doors.includes(door)) return false;
    const changed = this.actors.toggleDoor(door);
    if (changed) {
      this.director.refreshRoutes();
      this.dispatchTransport();
    }
    return changed;
  }

  setComputerOpen(open: boolean): void {
    this.director.setComputerOpen(open);
    if (open) this.director.visitComputerWhenAvailable();
  }

  tick(dt: number): void {
    if (!Number.isFinite(dt) || dt <= 0) return;
    if ((this.evaEnabled || this.starterDeck) && dt > simulationStep) {
      let remaining = dt;
      while (remaining > 1e-9) {
        const step = Math.min(simulationStep, remaining);
        this.tickStep(step);
        remaining -= step;
      }
      return;
    }
    this.tickStep(dt);
  }

  private tickStep(dt: number): void {
    this.feedback.advance(dt);
    if (this.starterDeck) {
      this.industry.tick(dt);
      if (this.mining)
        this.mining.cannon.extractionAllowed = (target) =>
          (target.mineral !== 'coreMineral' && target.mineral !== 'prismDust') ||
          this.industry.hasTechnology('T15');
      if (this.systems.collisions) {
        this.industry.discover('automatic-stop');
        if (this.industry.discover('collision:' + this.systems.collisions)) {
          const mounted = this.industry.installed.filter((machine) => !!machine.mount);
          const damaged = mounted[this.systems.collisions % Math.max(1, mounted.length)];
          if (damaged) this.industry.damage(damaged.id, 0.25);
        }
      }
      if (this.systems.orbitTarget) this.industry.discover('orbit');
      if (this.bot.currentTask) this.industry.discover('robot-delivery');
      for (const entry of this.deepSpace?.archive.entries ?? []) {
        if (this.industry.discover('survey:' + entry.id)) this.creditCrewWork('exploration', 10);
        if (entry.kind === 'history') this.industry.discover('thermal-script');
        if (entry.kind === 'artifact') this.industry.discover('solar-collector');
        if (entry.id.includes('transmission')) this.industry.discover('home-signal');
        if (entry.id.includes('star')) this.industry.discover('star');
      }
      if ((this.deepSpace?.archive.progress.decoded ?? 0) >= 2)
        this.industry.discover('two-pulses');
    }
    this.actors.update();
    this.exchangeNearbyCargo();
    if (this.skillBranch('logistics', 'b')) {
      if (this.travel.waitingForTraffic)
        this.actors.rerouteAvailable(this.travel.actorId, this.skillBranch('logistics', 'b') >= 3);
      if (this.bot.travel.waitingForTraffic)
        this.actors.rerouteAvailable(
          this.bot.travel.actorId,
          this.skillBranch('logistics', 'b') >= 3,
        );
    }
    const miningFirst = this.powerPriority === 'mining';
    if (miningFirst) this.tickMiningEquipment(dt, this.systems.availablePower);
    const priorityWatts = miningFirst ? this.miningPowerUsed : 0;
    this.automaticProduction();
    this.dispatchTransport();
    const batteryStep = this.starterDeck
      ? {
        solar: this.systems.generation,
        available: this.systems.availablePower,
        smelter: this.furnaceWorking ? 60 : 0,
        workshop: this.craftPowerSupplied,
      }
      : null;
    this.director.tick(dt);
    this.restoration.updateDoorAccess(this.travel);
    if (this.botAvailable && this.robotProcessor.status('pip') !== 'waiting') this.tickBot(dt);
    if (this.humanoidWorking)
      this.humanoid?.tick(dt, (work) => this.creditCrewWork('mechanics', work, true));
    const manuallyPiloted = this.manualFlightReady;
    const wasOrbiting = this.systems.orbitTarget !== null;
    this.systems.tick(dt, manuallyPiloted);
    if (this.starterDeck) {
      const work = this.pilotingRoutes.visit(this.systems.position);
      if (!wasOrbiting && this.systems.orbitTarget === null)
        this.creditCrewWork('piloting', work, !manuallyPiloted);
    }
    const deepSpace = this.deepSpace;
    deepSpace?.tick(dt);
    if (
      deepSpace &&
      this.director.childPhase === 'play' &&
      this.director.phase === 'work' &&
      !this.food.meals?.active &&
      !this.ellie.watchingWildlife &&
      this.director.current !== 'ellie'
    ) {
      const sighting = deepSpace.archive.takeFaunaSighting();
      if (sighting) this.ellie.watchWildlife(sighting.name, sighting.reaction);
    }
    if (
      this.pendingKeepsakeVisit &&
      this.feedback.presenting &&
      this.director.phase === 'work' &&
      this.director.childPhase === 'play' &&
      !this.food.meals?.active &&
      !this.ellie.isPlaying &&
      !this.ellie.watchingKeepsake &&
      !this.ellie.watchingWildlife &&
      this.director.current !== 'ellie' &&
      this.director.current !== 'desk'
    ) {
      if (this.ellie.admireKeepsake(this.pendingKeepsakeVisit)) {
        this.feedback.emit({
          kind: 'family',
          title: 'Come and see!',
          source: 'Ellie',
          position: this.ellie.feet,
          lines: [
            { label: 'Ellie is visiting the specimen display', value: this.pendingKeepsakeVisit },
          ],
        });
        this.pendingKeepsakeVisit = null;
      }
    }
    const exterior = this.industry.exteriorOrder;
    if (exterior && !this.exclusiveExteriorWork && this.director.canStartExclusiveWork) {
      const machine = this.industry.machine(exterior.subjectId ?? exterior.stationId);
      if (machine)
        this.eva?.requestRepair(() => {
          this.director.suspendForExclusiveWork();
          const worker = this.production.workOwner(exterior.id);
          if (worker) this.production.releaseWork(worker);
        }, machine.id);
    }
    this.eva?.tick(dt);
    this.probe?.tick(dt);
    this.tickMiningDrone(dt);
    const miningTarget = this.exploration.miningTarget;
    const canPowerExtraction =
      (this.exploration.probe ? this.systems.orbitTarget === miningTarget : this.systems.stopped) &&
      !this.systems.manualRequested &&
      (!miningTarget || !this.miningRequirement(miningTarget));
    const industrialWatts = batteryStep ? batteryStep.smelter + batteryStep.workshop : 0;
    const extractionWatts =
      batteryStep &&
      miningTarget &&
      canPowerExtraction &&
      batteryStep.available - industrialWatts - priorityWatts >= 40
        ? 40
        : 0;
    const foodDemand = this.food.powerDemand;
    let used = industrialWatts + extractionWatts;
    if (this.mining && !miningFirst) {
      const available = batteryStep
        ? batteryStep.available - used - foodDemand
        : this.systems.generation -
          (this.production.furnaceWorking ? 60 : 0) -
          (this.exploration.mining ? 40 : 0) -
          this.craftPowerSupplied -
          cultureWatts;
      this.tickMiningEquipment(dt, available);
    }
    used += this.miningPowerUsed;
    const advancedExtractionWatts = this.starterDeck
      ? this.industry.processExtraction(
        dt,
        this.systems,
        Math.max(0, this.systems.availablePower - used),
      )
      : 0;
    used += advancedExtractionWatts;
    const foodPowered = batteryStep
      ? batteryStep.available - used >= cultureWatts
      : this.foodPowered;
    this.food.tick(dt, foodPowered);
    const miningPowered = batteryStep
      ? extractionWatts > 0
      : this.systems.generation >= 40 && canPowerExtraction;
    this.exploration.tick(
      dt,
      this.systems.position,
      miningPowered,
      () => this.receiveMinedMaterial('ironOre', true),
      this.systems.orbitTarget,
    );
    if (batteryStep) {
      const cultivator = foodPowered ? foodDemand : 0;
      const supplied = used + cultivator;
      const pipCharger = this.botAvailable
        ? this.bot.receiveCharge(dt, batteryStep.available - supplied)
        : 0;
      const dronesWereActive = this.industryDrones.active;
      const dronePower = this.industryDrones.tick(
        dt,
        Math.max(0, batteryStep.available - supplied - pipCharger),
      );
      if (
        dronesWereActive &&
        !this.industryDrones.active &&
        !this.drone?.active &&
        !this.crewExteriorWork
      )
        this.systems.unlockEva();
      const fleetCharger =
        dronePower +
        this.industryRobots.tick(
          dt,
          Math.max(0, batteryStep.available - supplied - pipCharger - dronePower),
        );
      const mining = this.mining?.powerAllocation;
      this.electricalDraw = {
        smelter: batteryStep.smelter,
        workshop: batteryStep.workshop,
        cultivator,
        cannons: mining?.cannon ?? 0,
        collector: mining?.collector ?? 0,
        pipCharger: pipCharger + fleetCharger,
        extraction: extractionWatts + advancedExtractionWatts,
      };
      this.systems.settleBattery(dt, batteryStep.solar, supplied + pipCharger + fleetCharger);
    }
    this.construction.allocate();
    for (const id of this.assignments.keys()) {
      const order = this.production.get(id);
      if (!order || order.status === 'completed' || order.status === 'cancelled')
        this.assignments.delete(id);
    }
    this.actors.update();
    if (this.feedback.enabled && this.feedback.time >= this.nextFeedbackSample) {
      this.nextFeedbackSample = this.feedback.time + 0.2;
      this.feedback.observe(sessionFeedbackFacts(this, this.world));
    }
  }

  private tickMiningEquipment(dt: number, available: number): void {
    if (!this.mining) return;
    const hardwareReady =
      !this.exclusiveExteriorWork && this.cargoRestored && this.collectorAvailable;
    const ready =
      hardwareReady &&
      (this.starterDeck || (this.systems.stopped && !this.systems.manualRequested));
    let remaining = dt;
    while (remaining > 1e-9) {
      const step = Math.min(simulationStep, remaining);
      this.mining.tick(step, this.systems.position, { cannon: ready, collector: ready }, available);
      remaining -= step;
    }
  }

  start(changed: () => void): () => void {
    return startSimulation(
      (dt) => this.tick(dt),
      changed,
      () => this.systems.releaseKeys(),
      (catchingUp) => this.feedback.setPresentation(!catchingUp && !document.hidden),
    );
  }
}
