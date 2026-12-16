import {
  stationFor,
} from '../content/home.ts';
import {
  extractionFamilies,
  industryUpgrades,
  isIndustryRecipe,
  technologies,
} from '../content/industryCatalog.ts';
import {
  installedMachineLevels,
  machineCannon,
  machineCollector,
  machineEngineSpeed,
  machineGeneration,
  machineRadarRange,
  machineReactorCapacity,
  machineReactorRate,
  machineTracks,
  upgradedKinds,
} from '../content/machinePerformance.ts';
import {
  fluidMaterials,
  materialIds,
} from '../content/materials.ts';
import {
  isRecipeId,
  isUpgradeRecipe,
  recipeFor,
  type RecipeId,
  recipeInputs,
  recipes,
} from '../content/recipes.ts';
import {
  robotIdentities,
} from '../content/robotIdentities.ts';
import {
  isSpecializedSkill,
} from '../content/skillTrees.ts';
import type {
  ShipSystems,
} from './flight.ts';
import type {
  FeedbackInput,
} from './gameFeedback.ts';
import type {
  Inventory,
  MaterialId,
} from './inventory.ts';
import type {
  CannonTuning,
} from './miningCannon.ts';
import {
  shortestRoute,
} from './path.ts';
import {
  productionRecipe,
} from './production.ts';
import {
  isMachineAutomaticOrder,
  type ProductionOrder,
  type ProductionOrders,
} from './production.ts';
import type {
  RobotRole,
} from './robotProcessor.ts';
import {
  contains,
  type Fixture,
  type FloorTile,
  isWalkable,
  type Ship,
  tileKey,
} from './ship.ts';
import {
  shipAnchorFor,
  solarPositionFor,
  tilePosition,
} from './shipGeometry.ts';
import {
  stellarObjectsInBounds,
} from './spaceBiomes.ts';
import {
  TankStorage,
} from './tankStorage.ts';

export const rarities = [
  'Common',
  'Uncommon',
  'Rare',
  'Epic',
  'Legendary',
  'Mythic',
  'Cosmic',
] as const;
export type Rarity = (typeof rarities)[number];
export type MachineAutomaticRecipe = RecipeId | 'available';
export const cannonSides = ['north', 'south', 'west', 'east'] as const;
export type CannonSide = (typeof cannonSides)[number];
export type Machine = {
  id: Fixture['id'];
  kind: string;
  roomId: string;
  level: number;
  health: number;
  installed: boolean;
  enabled: boolean;
  charge: number;
  fuelSeconds: number;
  point: FloorTile;
  width: number;
  height: number;
  orientation: 0 | 90 | 180 | 270;
  approach: FloorTile;
  links: string[];
  fluid: MaterialId | null;
  tankQuantity?: number;
  quality?: number;
  workTargetId?: string;
  originalFindId?: string;
  mount?: NonNullable<Ship['exteriorEquipment']>[number];
  autoRecipeId?: MachineAutomaticRecipe;
  autoLastRecipeId?: RecipeId;
  autoStockTarget?: number;
  robotRole?: RobotRole;
  calibration?: number;
  exteriorOrderId?: string;
  relocation?: { roomId: string; orientation: 0 | 90 | 180 | 270 };
  pipeRoute?: FloorTile[];
  heat?: number;
  coolingSeconds?: number;
  targetId?: string;
  targetMaterial?: MaterialId;
};
export type UniqueFind = {
  id: string;
  definitionId: string;
  generatorVersion: 1;
  source: string;
  name: string;
  kind: 'robot' | 'suit' | 'tool' | 'processor' | 'relic';
  rarity: Rarity;
  age: number;
  origin: string;
  history: string;
  appearance: number;
  traits: { efficiency: number; capacity: number };
  quality: number;
  drawback: number;
  echoSourceId?: string;
  analyzed?: true;
  restored: boolean;
  level: number;
  location: 'storage' | 'equipped' | 'museum';
};
type IndustrySnapshot = {
  version: 1;
  nextId: number;
  machines: Machine[];
  technologies: string[];
  discoveries: string[];
  finds: UniqueFind[];
  sources: string[];
  branches: Record<string, 'a' | 'b'>;
};

const baseMachines: readonly [Fixture['id'], string, string][] = [
  ['craftBench', 'Workbench', 'makerLab'],
  ['makerBench', 'Fabricator', 'makerLab'],
  ['furnace', 'Furnace', 'smelter'],
  ['labBench', 'Research Lab', 'makerLab'],
  ['reactor', 'Drive Reactor', 'engine'],
  ['batteryBank', 'Battery Bank', 'engine'],
  ['desk', 'Ship Computer', 'cockpit'],
  ['pilotSeat', 'Ship Scanner', 'cockpit'],
  ['bayRobotDock', 'Robot Bay', 'robotBay'],
];
const furnaceRank: Readonly<Record<string, number>> = {
  Furnace: 1,
  'Furnace II': 2,
  'Furnace III': 3,
};
const extractionKinds = new Set<string>(extractionFamilies.map(([name]) => name));
function hash(value: string): number {
  let seed = 2166136261;
  for (const character of value) seed = Math.imul(seed ^ character.charCodeAt(0), 16777619) >>> 0;
  return seed;
}
function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** Installed instances and research share the existing production and storage ledgers. */
export class Industry {
  instantUpgrades = false;
  installUpgrade: ((recipe: RecipeId, order: ProductionOrder) => boolean) | null = null;
  onFeedback: ((event: FeedbackInput) => void) | null = null;
  private machines: Machine[] = [];
  private installedMachines: Machine[] = [];
  private unlocked = new Set(['T00']);
  private discoveries = new Set<string>();
  private sources = new Set<string>();
  private finds: UniqueFind[] = [];
  private branches: Record<string, 'a' | 'b'> = {};
  private nextId = 1;

  private readonly world: Ship;
  private readonly inventory: Inventory;
  private readonly production: ProductionOrders;
  private syncedFixtures: Ship['fixtures'] | null = null;
  private syncedLocks = '';
  private syncedInventory = -1;
  private stellarCell = '';
  private extractionStars: ReturnType<typeof stellarObjectsInBounds> = [];
  readonly tanks: TankStorage;
  constructor(world: Ship, inventory: Inventory, production: ProductionOrders) {
    this.world = world;
    this.inventory = inventory;
    this.production = production;
    this.tanks = new TankStorage(() => this.machines, inventory, production);
    production.planFluidInputs = (order, restoring) => this.tanks.plan(order, restoring);
    production.onFluidsConsumed = (order) => this.tanks.consumeOrder(order);
    production.onFluidOutput = (order) => {
      if (!isIndustryRecipe(order.recipeId)) return true;
      const output = productionRecipe(order).output;
      const machine = this.machine(order.stationId);
      return !!output && !!machine && this.tanks.deposit(machine, output.material, output.quantity);
    };
  }

  sync(force = false): void {
    const locks = [...(this.world.lockedRooms ?? [])].sort().join(',');
    const changedGeometry =
      force || this.syncedFixtures !== this.world.fixtures || this.syncedLocks !== locks;
    if (changedGeometry)
      for (const [id, kind, roomId] of baseMachines) {
        const fixture = this.world.fixtures.find((entry) => entry.id === id);
        const station = stationFor(id, this.world);
        if (
          !fixture ||
          !station ||
          this.world.lockedRooms?.has(roomId) ||
          this.machines.some((entry) => entry.id === id)
        )
          continue;
        this.machines.push({
          id,
          kind,
          roomId,
          level: 1,
          health: 1,
          installed: true,
          enabled: true,
          charge: 0,
          fuelSeconds: 0,
          point: { x: fixture.x, y: fixture.y },
          width: fixture.width,
          height: fixture.height,
          orientation: 0,
          approach: { ...(station.tiles[0] ?? fixture) },
          links: [],
          fluid: null,
        });
      }
    if (changedGeometry)
      for (const fixture of this.world.fixtures) {
        if (
          !fixture.id.startsWith('module-machine:') ||
          !fixture.machine ||
          this.machines.some((machine) => machine.id === fixture.id)
        )
          continue;
        const room = this.world.rooms.find((entry) => contains(entry, fixture));
        if (!room) continue;
        const kinds: Readonly<Record<string, string>> = {
          'Robot service dock': 'Robot Bay',
          'Advanced workbench': 'Workbench',
          'Advanced probe cradle': 'Mining/Survey Probe',
        };
        this.machines.push({
          id: fixture.id,
          kind: kinds[fixture.machine.name] ?? fixture.machine.name,
          roomId: room.id,
          level: 1,
          health: 1,
          installed: true,
          enabled: true,
          charge: 0,
          fuelSeconds: 0,
          point: { x: fixture.x, y: fixture.y },
          approach: { ...fixture.machine.approach },
          width: fixture.width,
          height: fixture.height,
          orientation: 0,
          links: [],
          fluid: null,
        });
      }
    this.discoveries.add('solar');
    if (force || this.syncedInventory !== this.inventory.revision) {
      for (const id of materialIds) if (this.inventory.view(id).total > 0) this.discoveries.add(id);
      this.syncedInventory = this.inventory.revision;
    }
    if (this.production.completed) this.discoveries.add('delivery');
    for (const machine of this.machines) {
      if (machine.kind.endsWith('Bot') && machine.installed) this.discoveries.add('robot');
    }
    if (
      new Set(
        this.installed
          .filter((machine) => ['Tool Pack', 'Cargo Suit'].includes(machine.kind))
          .map((machine) => machine.kind),
      ).size >= 2
    )
      this.discover('tools');
    if (changedGeometry) this.attachFixtures();
    this.syncedFixtures = this.world.fixtures;
    this.syncedLocks = locks;
  }

  private attachFixtures(): void {
    this.installedMachines = this.machines.filter((machine) => machine.installed);
    const fixtures = this.world.fixtures.filter((fixture) => !fixture.id.startsWith('machine:'));
    for (const machine of this.machines.filter((entry) => entry.id.startsWith('machine:'))) {
      fixtures.push({
        id: machine.id,
        ...machine.point,
        width: machine.width,
        height: machine.height,
        machine: {
          name: machine.kind,
          approach: { ...machine.approach },
          installed: machine.installed,
          level: machine.level,
          health: machine.health,
          enabled: machine.enabled,
          ...(machine.pipeRoute ? { pipeRoute: machine.pipeRoute } : {}),
          ...(this.exhibitFor(machine.id)
            ? { exhibit: this.exhibitFor(machine.id) as UniqueFind }
            : {}),
        },
      });
    }
    const previous = this.world.fixtures.filter((fixture) => fixture.id.startsWith('machine:'));
    const current = fixtures.filter((fixture) => fixture.id.startsWith('machine:'));
    const exteriorEquipment = this.machines.flatMap((machine) =>
      machine.mount
        ? [
          {
            ...machine.mount,
            installed: machine.installed,
            enabled: machine.enabled,
            level: machine.level,
            health: machine.health,
          },
        ]
        : []);
    if (JSON.stringify(this.world.exteriorEquipment ?? []) !== JSON.stringify(exteriorEquipment))
      Object.assign(this.world, { exteriorEquipment });
    if (JSON.stringify(previous) !== JSON.stringify(current))
      Object.assign(this.world, { fixtures });
  }

  get roomCapacity(): number {
    return this.hasTechnology('T23')
      ? 96
      : this.hasTechnology('T15')
        ? 48
        : this.hasTechnology('T01')
          ? 24
          : 12;
  }
  get installed(): readonly Machine[] {
    return this.installedMachines;
  }
  get items(): readonly UniqueFind[] {
    return this.finds;
  }
  get learned(): readonly string[] {
    return [...this.unlocked];
  }
  get skillBranches(): Readonly<Record<string, 'a' | 'b'>> {
    return this.branches;
  }
  get deliveryKeepsakes(): readonly { id: string; name: string }[] {
    const result: { id: string; name: string }[] = [];
    for (const key of this.discoveries) {
      if (!key.startsWith('automation-keepsake:')) continue;
      try {
        const value: unknown = JSON.parse(key.slice('automation-keepsake:'.length));
        if (Array.isArray(value) && typeof value[0] === 'string' && typeof value[1] === 'string')
          result.push({ id: value[0], name: value[1] });
      } catch {
        /* Ignore malformed imported presentation metadata. */
      }
    }
    return result;
  }

  hasDiscovery(id: string): boolean {
    return this.discoveries.has(id);
  }

  discover(id: string): boolean {
    const fresh = !this.discoveries.has(id);
    this.discoveries.add(id);
    return fresh;
  }
  hasTechnology(id: string): boolean {
    return this.unlocked.has(id);
  }
  machine(id: string): Machine | undefined {
    return this.machines.find((machine) => machine.id === id);
  }

  private trigger(id: string): boolean {
    const triggers: Readonly<Record<string, string>> = {
      T02: 'scrap',
      T03: 'solar',
      T04: 'delivery',
      T05: 'robot-delivery',
      T06: 'waterIce',
      T07: 'orbit',
      T08: 'titaniumOre',
      T09: 'waterIce',
      T10: 'cloudGas',
      T11: 'wreck',
      T12: 'robot',
      T14: 'shortage',
      T15: 'orbit',
      T16: 'coreMineral',
      T17: 'star',
      T18: 'stellarPlasma',
      T19: 'tools',
      T20: 'robot-memory',
      T21: 'thermal-script',
      T22: 'prismDust',
      T23: 'two-pulses',
      T24: 'legendary',
      T26: 'home-signal',
      T27: 'automatic-stop',
      T28: 'solar-collector',
    };
    if (id === 'T13') return this.unlocked.size >= 4;
    return !triggers[id] || this.discoveries.has(triggers[id]);
  }

  technologyVisible(id: string): boolean {
    return (
      !['T20', 'T21', 'T24', 'T26', 'T28'].includes(id) ||
      this.hasTechnology(id) ||
      this.trigger(id)
    );
  }

  researchRequirement(id: string): string | null {
    const tech = technologies.find((entry) => entry.id === id);
    if (!tech) return 'Unknown technology';
    if (this.unlocked.has(id)) return 'Researched';
    if (this.production.pending.some((order) => order.recipeId === id)) return 'Research queued';
    const missing = tech.requires.filter((dependency) => !this.unlocked.has(dependency));
    if (missing.length)
      return (
        'Research first: ' +
        missing
          .map((dependency) => technologies.find((entry) => entry.id === dependency)?.name)
          .join(', ')
      );
    if (!this.trigger(id)) return 'Discovery required: ' + tech.trigger;
    if (
      !this.installed.some(
        (machine) =>
          ['Research Lab', 'Xenobiology Lab'].includes(machine.kind) &&
          machine.enabled &&
          machine.health > 0,
      )
    )
      return 'Restore or install a Research Lab';
    return null;
  }

  compatible(machine: Machine, recipeId: RecipeId): boolean {
    const recipe = recipeFor(recipeId);
    if (!machine.installed || !machine.enabled || machine.health <= 0) return false;
    if (recipe.machine === 'Build Site') return true;
    if (recipeId === 'smeltIron') return (furnaceRank[machine.kind] ?? 0) >= 1;
    if (!recipe.machine)
      return (
        (
          {
            furnace: 'Furnace',
            sheetPress: 'Sheet Press',
            rodMachine: 'Rod Machine',
            craftBench: 'Workbench',
            makerBench: 'Fabricator',
          } as Readonly<Record<string, string>>
        )[recipe.stationId] === machine.kind
      );
    if (machine.kind === 'Xenobiology Lab' && recipe.machine === 'Research Lab') return true;
    if (machine.kind === 'Precision Optics' && recipe.machine === 'Fabricator') return true;
    if (recipe.machine?.startsWith('Furnace'))
      return (furnaceRank[machine.kind] ?? 0) >= (furnaceRank[recipe.machine] ?? 0);
    return machine.kind === recipe.machine;
  }
  automaticRecipesFor(id: string) {
    const machine = this.machine(id);
    if (!machine?.installed) return [];
    const choices = this.automaticChoices(machine);
    const selected = machine.autoRecipeId;
    if (selected === 'smeltCopper' || selected === 'smeltTitanium')
      return [...choices, recipeFor(selected)];
    return choices;
  }
  private automaticChoices(machine: Machine, unlocked: ReadonlySet<string> = this.unlocked) {
    const available = { ...machine, enabled: true, health: 1 };
    return recipes.filter(
      (recipe) =>
        recipe.output &&
        recipe.id !== 'smeltIron' &&
        recipe.id !== 'smeltCopper' &&
        recipe.id !== 'smeltTitanium' &&
        !recipe.id.startsWith('E') &&
        (!recipe.technology || unlocked.has(recipe.technology)) &&
        this.compatible(available, recipe.id as RecipeId),
    );
  }
  setAutomatic(id: string, selected: MachineAutomaticRecipe | null): boolean {
    const recipeId = selected === 'smeltIron' ? 'R06' : selected;
    const machine = this.machine(id);
    if (
      !machine?.installed ||
      (recipeId === 'available'
        ? !this.automaticRecipesFor(id).length
        : recipeId && !this.automaticRecipesFor(id).some((recipe) => recipe.id === recipeId))
    )
      return false;
    if ((machine.autoRecipeId ?? null) === recipeId) return true;
    this.production.suspendMachineAutomation(id);
    delete machine.autoLastRecipeId;
    if (recipeId) machine.autoRecipeId = recipeId;
    else delete machine.autoRecipeId;
    return true;
  }
  setAutomaticStockTarget(id: string, target: number | null): boolean {
    const machine = this.machine(id);
    if (
      !machine?.installed ||
      (target !== null && (!Number.isSafeInteger(target) || target < 1 || target > 100000))
    )
      return false;
    if (target === null) delete machine.autoStockTarget;
    else machine.autoStockTarget = target;
    return true;
  }

  stockTargetReached(id: string, recipeId: RecipeId): boolean {
    const machine = this.machine(id);
    const output = recipeFor(recipeId).output;
    if (!machine?.autoStockTarget || !output || fluidMaterials.includes(output.material))
      return false;
    // Delivered units are already in inventory; count only the remainder of each pending batch.
    const incoming = this.production.pending.reduce((total, order) => {
      const produced = productionRecipe(order).output;
      return (
        total +
        (produced?.material === output.material
          ? produced.quantity - (order.deliveredOutput ?? 0)
          : 0)
      );
    }, 0);
    return this.inventory.view(output.material).total + incoming >= machine.autoStockTarget;
  }

  automaticStatus(id: string): string {
    const machine = this.machine(id);
    if (!machine?.autoRecipeId) return 'Off';
    const order = this.production.pending.find(
      (entry) => entry.stationId === id && isMachineAutomaticOrder(entry.id),
    );
    if (order?.status === 'smelting') return 'Producing';
    if (order?.status === 'carrying-ore' || order?.status === 'carrying-bar') return 'Delivering';
    if (!machine.enabled || machine.health <= 0) return 'Machine offline';
    if (!(this.production.canServiceBackground?.() ?? true)) return 'Waiting for Work queue';
    if (order?.status === 'ready-output') return 'Output ready';
    if (machine.autoRecipeId !== 'available' && this.stockTargetReached(id, machine.autoRecipeId))
      return 'Stock target reached';
    return machine.autoRecipeId === 'available' ? 'Auto · available materials' : 'Auto · when idle';
  }
  automate(idle: boolean): void {
    if (!idle) {
      this.production.suspendMachineAutomation();
      return;
    }
    for (const machine of this.installed) {
      const mode = machine.autoRecipeId === 'smeltIron' ? 'R06' : machine.autoRecipeId;
      if (!mode || this.production.pending.some((order) => order.stationId === machine.id))
        continue;
      machine.autoRecipeId = mode;
      const choices =
        mode === 'available' ? this.automaticRecipesFor(machine.id) : [recipeFor(mode)];
      const previous = choices.findIndex((recipe) => recipe.id === machine.autoLastRecipeId);
      const stationId = machine.id as ProductionOrder['stationId'];
      for (let offset = 1; offset <= choices.length; offset++) {
        const recipe = choices[(previous + offset) % choices.length];
        if (
          !recipe ||
          !isRecipeId(recipe.id) ||
          !this.compatible(machine, recipe.id) ||
          this.stockTargetReached(machine.id, recipe.id)
        )
          continue;
        const planned: ProductionOrder = {
          recipeId: recipe.id,
          stationId,
          id: '',
          status: 'reserved',
          progressSeconds: 0,
        };
        if (
          recipeInputs(recipe).some(
            (input) => this.inventory.view(input.material).available < input.quantity,
          ) ||
          !this.feedAvailable(planned) ||
          !this.canReceive(planned)
        )
          continue;
        this.production.submit('auto-machine-' + this.nextId++, recipe.id, { stationId });
        if (mode === 'available') machine.autoLastRecipeId = recipe.id;
        break;
      }
    }
  }

  requirement(recipeId: RecipeId, machineId?: string): string | null {
    if (!isIndustryRecipe(recipeId)) return 'Unknown industry recipe';
    const recipe = recipeFor(recipeId);
    if (recipeId.startsWith('T')) return this.researchRequirement(recipeId);
    if (recipe.technology && !this.unlocked.has(recipe.technology))
      return 'Research ' + technologies.find((tech) => tech.id === recipe.technology)?.name;
    if (
      recipeId === 'R47' &&
      !this.finds.some(
        (find) =>
          find.kind === 'robot' &&
          !find.echoSourceId &&
          !this.finds.some((other) => other.echoSourceId === find.id) &&
          !this.machines.some((machine) => machine.originalFindId === find.id),
      )
    )
      return 'Recover an original robot body with memory';
    if (recipeId.startsWith('U')) {
      const upgrade = industryUpgrades.find((entry) => entry.id === recipeId);
      const machine = machineId ? this.machine(machineId) : undefined;
      if (
        !upgrade ||
        !machine ||
        !machineTracks[upgrade.track]?.includes(machine.kind) ||
        machine.level >= upgrade.level ||
        machine.level < upgrade.level - 1
      )
        return 'Select the previous equipment level';
    }
    if (
      !recipe.installs &&
      !this.installed.some(
        (machine) => (!machineId || machine.id === machineId) && this.compatible(machine, recipeId),
      )
    )
      return 'Install or restore ' + recipe.machine;
    return null;
  }

  private location(
    roomId: string,
    kind: string,
    orientation: 0 | 90 | 180 | 270 = 0,
    ignoreId?: string,
    mountedOn?: CannonSide,
  ): Pick<Machine, 'point' | 'approach' | 'width' | 'height' | 'orientation'> | null {
    const world = {
      ...this.world,
      fixtures: this.world.fixtures.filter((fixture) => fixture.id !== ignoreId),
    };
    const room = world.rooms.find((entry) => entry.id === roomId);
    if (!room || room.corridor || world.lockedRooms?.has(roomId) || room.id === 'main-corridor')
      return null;
    const large = [
      'Furnace',
      'Furnace II',
      'Furnace III',
      'Fission Plant',
      'Fusion Plant',
      'Warp Drive',
      'Airlock Chamber',
    ].includes(kind);
    const square = ['Fabricator', 'Research Lab', 'Recycler', 'Refinery', 'Robot Bay'].includes(
      kind,
    );
    const baseWidth = large
      ? 3
      : square ||
          [
            'Workbench',
            'Battery Bank',
            'Growing Bed',
            'Sofa',
            'Dining Table',
            'Shower',
            'Recovery Bed',
          ].includes(kind)
        ? 2
        : 1;
    const baseHeight = large ? 3 : square || kind === 'Fluid Tank' ? 2 : 1;
    const width = orientation === 90 || orientation === 270 ? baseHeight : baseWidth;
    const height = orientation === 90 || orientation === 270 ? baseWidth : baseHeight;
    const stations = world.fixtures.flatMap((fixture) => {
      const station = stationFor(fixture.id, world);
      return station ? station.tiles : [];
    });
    for (let y = room.y; y <= room.y + room.height - height; y++)
      for (let x = room.x; x <= room.x + room.width - width; x++) {
        const point = { x, y };
        if (mountedOn && !this.exterior(kind, 'preview', roomId, point, mountedOn)) continue;
        const rectangle = { ...point, width, height };
        const cells = Array.from({ length: width * height }, (_, index) => ({
          x: x + (index % width),
          y: y + Math.floor(index / width),
        }));
        if (
          cells.some(
            (tile) =>
              !isWalkable(world, tile) ||
              world.fixtures.some((fixture) => !fixture.machine && contains(fixture, tile)) ||
              stations.some((station) => tileKey(station) === tileKey(tile)),
          )
        )
          continue;
        if (
          world.doors.some((door) =>
            door.tiles.some((tile) =>
              cells.some((cell) => Math.abs(tile.x - cell.x) + Math.abs(tile.y - cell.y) <= 1)))
        )
          continue;
        for (const approach of [
          { x: x + Math.floor(width / 2), y: y + height },
          { x: x + Math.floor(width / 2), y: y - 1 },
        ]) {
          if (!contains(room, approach) || !isWalkable(world, approach)) continue;
          const preview = {
            ...world,
            fixtures: [...world.fixtures, { id: 'machine:preview' as const, ...rectangle }],
          };
          const spine = world.rooms.find((entry) => entry.id === 'main-corridor');
          const origin = spine ? { x: spine.x, y: spine.y } : approach;
          if (!shortestRoute(preview, origin, new Set([tileKey(approach)]))) continue;
          if (
            stations.some((station) => !shortestRoute(preview, origin, new Set([tileKey(station)])))
          )
            continue;
          return { point, approach, width, height, orientation };
        }
      }
    return null;
  }

  cannonPlacementSides(kind: string, roomId: string): readonly CannonSide[] {
    if (!machineCannon(kind, 1)) return [];
    return cannonSides.filter((side) => this.location(roomId, kind, 0, undefined, side));
  }

  private exterior(
    kind: string,
    id: string,
    roomId: string,
    point: FloorTile,
    side?: CannonSide,
  ): Machine['mount'] {
    const kinds = [
      'Solar Panel',
      'Solar Array',
      'Prism Array',
      'Electric Engine',
      'Boost Engine',
      'Scrap Mining Cannon',
      'Light Mining Turret',
      'Heavy Mining Cannon',
      'Precision Mining Laser',
      'Pulse Mining Laser',
      'Mining Rig',
      'Deep Rig',
      'Gas Scoop',
      'Star Collector',
      'Salvage Cutter',
      'Magnetic Collector',
      'Precision Collector',
    ];
    if (!kinds.includes(kind)) return undefined;
    const room = this.world.rooms.find((entry) => entry.id === roomId);
    if (!room) return undefined;
    const origin = tilePosition(room);
    const at = tilePosition(point);
    const panel = kind.includes('Solar') || kind === 'Prism Array';
    const width = panel ? 48 : 24;
    const height = panel ? 24 : 24;
    const candidates = [
      { x: at.x, y: origin.y - height - 16, side: 'north' as const },
      { x: at.x, y: origin.y + room.height * 16 + 16, side: 'south' as const },
      { x: origin.x - width - 16, y: at.y, side: 'west' as const },
      { x: origin.x + room.width * 16 + 16, y: at.y, side: 'east' as const },
    ];
    const overlaps = (
      a: { x: number; y: number; width: number; height: number },
      b: { x: number; y: number; width: number; height: number },
    ) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
    const solar = { ...solarPositionFor(this.world), width: 164, height: 62 };
    for (const candidate of candidates) {
      if (side && candidate.side !== side) continue;
      const bounds = { id, kind, ...candidate, width, height };
      if (
        overlaps(bounds, solar) ||
        this.world.exteriorEquipment?.some((equipment) => overlaps(bounds, equipment))
      )
        continue;
      if (
        this.world.rooms.some((existing) =>
          overlaps(bounds, {
            x: tilePosition(existing).x - 16,
            y: tilePosition(existing).y - 16,
            width: existing.width * 16 + 32,
            height: existing.height * 16 + 32,
          }))
      )
        continue;
      return bounds;
    }
    return undefined;
  }

  wreckReader: () => number = () => 0;
  recyclerTier: () => number = () => 0;
  shareResearchData: () => boolean = () => false;
  miningPreference: (material: MaterialId) => number = () => 0;
  submit(
    recipeId: RecipeId,
    roomId: string,
    machineId?: string,
    originalFindId?: string,
    mountSide?: CannonSide,
  ): boolean {
    this.sync(true);
    const salvageRecipe = (
      { R10: 'R76', R11: 'R77', R12: 'R78', R67: 'R79' } as Readonly<Record<string, RecipeId>>
    )[recipeId];
    if (
      !machineId &&
      salvageRecipe &&
      this.recyclerTier() >= 3 &&
      !this.requirement(salvageRecipe) &&
      recipeInputs(recipeFor(salvageRecipe)).every(
        (input) => this.inventory.view(input.material).available >= input.quantity,
      )
    )
      recipeId = salvageRecipe;
    const recipe = recipeFor(recipeId);
    if (
      recipe.installs === 'Airlock Chamber' &&
      this.world.rooms.find((room) => room.id === roomId)?.moduleKind !== 'industry-airlock'
    )
      return false;
    if (this.requirement(recipeId, machineId)) return false;
    if (
      recipeInputs(recipe).some(
        ({ material, quantity }) =>
          this.discoveries.has(material) && this.inventory.view(material).available < quantity,
      )
    )
      this.discover('shortage');
    let target = machineId ? this.machine(machineId) : undefined;
    let planned: Machine | null = null;
    if (
      recipe.installs &&
      !recipeId.startsWith('T') &&
      !recipeId.startsWith('U') &&
      !upgradedKinds[recipe.installs]
    ) {
      if (mountSide && (!machineCannon(recipe.installs, 1) || !cannonSides.includes(mountSide)))
        return false;
      const at = this.location(roomId, recipe.installs, 0, undefined, mountSide);
      if (!at) return false;
      planned = {
        id: `machine:${recipe.installs === 'Growing Bed' ? 'growing-bed-' : ''}${this.nextId++}`,
        kind: recipe.installs,
        roomId,
        level: 1,
        health: 1,
        installed: false,
        enabled: true,
        charge: 0,
        fuelSeconds: 0,
        ...at,
        links: [],
        fluid: null,
      };
      const exterior = this.exterior(recipe.installs, planned.id, roomId, planned.point, mountSide);
      if (exterior) planned.mount = exterior;
      else if (
        [
          'Solar Panel',
          'Solar Array',
          'Prism Array',
          'Electric Engine',
          'Boost Engine',
          'Scrap Mining Cannon',
          'Light Mining Turret',
          'Heavy Mining Cannon',
          'Precision Mining Laser',
          'Pulse Mining Laser',
          'Mining Rig',
          'Deep Rig',
          'Gas Scoop',
          'Star Collector',
          'Salvage Cutter',
          'Magnetic Collector',
          'Precision Collector',
        ].includes(recipe.installs)
      )
        return false;
      this.machines.push(planned);
      target = planned;
      this.attachFixtures();
    } else if (recipe.installs && upgradedKinds[recipe.installs]) {
      target =
        target ??
        this.installed.find((machine) => machine.kind === upgradedKinds[recipe.installs ?? '']);
      if (target?.kind !== upgradedKinds[recipe.installs]) return false;
    } else if (!recipeId.startsWith('U')) {
      const candidates = this.installed.filter((machine) => this.compatible(machine, recipeId));
      if (recipe.machine === 'Research Lab' && this.shareResearchData())
        candidates.sort(
          (a, b) =>
            this.production.pending.filter((order) => order.stationId === a.id).length -
            this.production.pending.filter((order) => order.stationId === b.id).length,
        );
      target = target ?? candidates[0];
      if (!target || !this.compatible(target, recipeId)) return false;
    }
    if (!target) return false;
    if (
      fluidMaterials.some(
        (fluid) =>
          (recipeInputs(recipe).some((amount) => amount.material === fluid) ||
            recipe.output?.material === fluid) &&
          !this.connectedTank(target, fluid),
      )
    ) {
      if (planned) this.removePlanned(planned.id);
      return false;
    }
    const workbench =
      planned && recipe.machine !== 'Build Site'
        ? this.installed.find(
          (machine) =>
            (!machineId || machine.id === machineId) && this.compatible(machine, recipeId),
        )
        : target;
    if (!workbench) {
      if (planned) this.removePlanned(planned.id);
      return false;
    }
    if (planned && recipeId === 'R47') {
      const body = this.finds.find(
        (find) =>
          find.kind === 'robot' &&
          (!originalFindId || find.id === originalFindId) &&
          !find.echoSourceId &&
          !this.finds.some((other) => other.echoSourceId === find.id) &&
          !this.machines.some((machine) => machine.originalFindId === find.id),
      );
      if (!body) {
        this.removePlanned(planned.id);
        return false;
      }
      planned.originalFindId = body.id;
      body.location = 'storage';
      planned.robotRole =
        robotIdentities.find((entry) => entry.serial === body.definitionId)?.role ?? 'haulBot';
    }
    const id = `industry-${this.nextId++}`;
    return this.submitWork(id, recipeId, {
      stationId: workbench.id as `machine:${string}`,
      ...(planned && workbench !== planned ? { subjectId: planned.id } : {}),
    });
  }

  private submitWork(
    id: string,
    recipeId: RecipeId,
    selection: Parameters<ProductionOrders['submit']>[2],
  ): boolean {
    if (this.instantUpgrades && isUpgradeRecipe(recipeId)) {
      const target = selection?.subjectId ?? selection?.stationId;
      if (
        target &&
        this.production.pending.some(
          (order) =>
            (order.subjectId ?? order.stationId) === target && isUpgradeRecipe(order.recipeId),
        )
      )
        return false;
      return this.production.installInstantUpgrade(
        id,
        recipeId,
        this.installUpgrade ?? ((recipe, order) => this.complete(recipe, order)),
        selection,
      );
    }
    this.production.submit(id, recipeId, selection);
    return true;
  }

  preserveQuality: () => boolean = () => false;
  precisionBonus: () => number = () => 0;
  discoveryBonus: () => number = () => 0;
  fieldRepair: () => number = () => 0;
  calibrationBonus: () => number = () => 0;
  calibrate(id: string): boolean {
    const machine = this.machine(id);
    const bay = this.installed.find(
      (unit) => unit.kind === 'Robot Bay' && unit.enabled && unit.health > 0,
    );
    if (
      !machine ||
      !bay ||
      !machine.installed ||
      !(machine.kind.endsWith('Bot') || machine.kind.endsWith('Drone')) ||
      this.production.pending.some((order) => order.subjectId === id) ||
      (machine.calibration ?? 0) >= this.calibrationBonus() - 1e-9
    )
      return false;
    this.production.submit('industry-' + this.nextId++, 'Z5', {
      stationId: bay.id as `machine:${string}`,
      subjectId: id,
    });
    return true;
  }
  relocate(id: string, roomId: string, orientation: 0 | 90 | 180 | 270): boolean {
    const machine = this.machine(id);
    if (
      !machine?.id.startsWith('machine:') ||
      machine.mount ||
      machine.links.length ||
      this.machines.some((unit) => unit.links.includes(id)) ||
      machine.kind.endsWith('Bot') ||
      machine.kind.endsWith('Drone') ||
      this.production.pending.some((order) => order.stationId === id || order.subjectId === id) ||
      !this.location(roomId, machine.kind, orientation, id)
    )
      return false;
    machine.relocation = { roomId, orientation };
    this.production.submit('industry-' + this.nextId++, 'Z6', {
      stationId: machine.id as `machine:${string}`,
    });
    return true;
  }
  survey(id: string): boolean {
    const scanner = this.installed.find(
      (unit) =>
        ['Ship Scanner', 'Survey Radar', 'Deep Radar'].includes(unit.kind) &&
        unit.enabled &&
        unit.health > 0,
    );
    if (
      !scanner ||
      this.sources.has('survey:' + id) ||
      this.production.pending.some((order) => order.recipeId === 'Z7' && order.subjectId === id)
    )
      return false;
    this.production.submit('industry-' + this.nextId++, 'Z7', {
      stationId: scanner.id as `machine:${string}`,
      subjectId: id,
    });
    return true;
  }
  requireExteriorConstruction = false;
  get exteriorOrder(): ProductionOrder | undefined {
    return this.production.pending.find(
      (order) =>
        !order.paused &&
        order.status === 'smelting' &&
        this.machines.some((machine) => machine.exteriorOrderId === order.id),
    );
  }
  exteriorPoint(id: string): FloorTile | undefined {
    const machine = this.machine(id);
    const mount = machine?.mount;
    if (!mount) return undefined;
    const anchor = shipAnchorFor(this.world);
    const point = {
      x: mount.x + mount.width / 2 - anchor.x,
      y: mount.y + mount.height / 2 - anchor.y,
    };
    if (mount.side === 'north') point.y -= mount.height / 2 + 6;
    else if (mount.side === 'south') point.y += mount.height / 2 + 6;
    else if (mount.side === 'east') point.x += mount.width / 2 + 6;
    else point.x -= mount.width / 2 + 6;
    return point;
  }
  isExteriorOrder(order: ProductionOrder): boolean {
    return this.machines.some((machine) => machine.exteriorOrderId === order.id);
  }
  complete(recipeId: RecipeId, order: ProductionOrder, exteriorReceived = false): boolean {
    if (!isIndustryRecipe(recipeId)) return false;
    const exteriorMachine = this.machine(order.subjectId ?? order.stationId);
    if (
      this.requireExteriorConstruction &&
      exteriorMachine?.mount &&
      !(this.instantUpgrades && isUpgradeRecipe(recipeId))
    ) {
      if (!exteriorReceived) {
        exteriorMachine.exteriorOrderId = order.id;
        return false;
      }
      if (exteriorMachine.exteriorOrderId !== order.id) return false;
      delete exteriorMachine.exteriorOrderId;
    }
    if (recipeId === 'Z8') {
      const target = this.machine(order.stationId);
      if (!target || target.kind !== 'Fission Plant' || target.fuelSeconds > 0) return false;
      target.fuelSeconds = 300;
      return true;
    }
    if (recipeId === 'Z5') {
      const target = this.machine(order.subjectId ?? '');
      if (!target) return false;
      target.calibration = this.calibrationBonus();
      return true;
    }
    if (recipeId === 'Z6') {
      const target = this.machine(order.stationId);
      const destination = target?.relocation;
      const at =
        target && destination
          ? this.location(destination.roomId, target.kind, destination.orientation, target.id)
          : null;
      if (!target || !destination || !at) return false;
      Object.assign(target, at, { roomId: destination.roomId });
      delete target.relocation;
      this.attachFixtures();
      return true;
    }
    if (recipeId === 'Z9') {
      const find = this.finds.find((entry) => entry.id === order.subjectId);
      if (!find || find.analyzed) return false;
      find.analyzed = true;
      this.discover('analysis:' + find.origin);
      return true;
    }
    if (recipeId === 'Z7') {
      if (!order.subjectId) return false;
      this.recordSurvey(order.subjectId);
      return true;
    }
    if (recipeId === 'Z1' || recipeId === 'Z4') {
      const target = this.machine(order.stationId);
      if (!target) return false;
      if (recipeId === 'Z1') target.health = 1;
      else {
        if (target.level >= 5) return false;
        target.level++;
      }
      this.attachFixtures();
      return true;
    }
    if (recipeId === 'Z2' || recipeId === 'Z3') {
      const find = this.finds.find((entry) => entry.id === order.subjectId);
      if (!find) return false;
      if (recipeId === 'Z2') {
        find.restored = true;
        find.quality = Math.min(1, find.quality + this.precisionBonus());
      } else find.level++;
      return true;
    }
    if (recipeId.startsWith('T')) {
      this.unlocked.add(recipeId);
      return true;
    }
    const target = this.machine(order.subjectId ?? order.stationId);
    const recipe = recipeFor(recipeId);
    if (!target || !recipe.installs) return false;
    const priorQuality = target.quality ?? 0.5;
    target.quality = order.inputQuality ?? 0.5;
    if ((recipeId.startsWith('U') || target.installed) && this.preserveQuality())
      target.quality = Math.max(priorQuality, target.quality ?? 0.5);

    if (recipeId.startsWith('U')) {
      const upgrade = industryUpgrades.find((entry) => entry.id === recipeId);
      if (!upgrade) return false;
      target.level = upgrade.level;
    } else {
      target.kind = recipe.installs;
      target.level = installedMachineLevels[recipe.installs] ?? target.level;
      target.installed = true;
      if (target.originalFindId) {
        const original = this.finds.find((find) => find.id === target.originalFindId);
        if (!original) return false;
        original.restored = true;
        original.location = 'equipped';
      }
    }
    if (target.mount) target.mount = { ...target.mount, kind: target.kind };
    this.attachFixtures();
    return true;
  }

  private removePlanned(id: string): void {
    this.machines = this.machines.filter((machine) => machine.id !== id);
    this.attachFixtures();
  }
  cancel(orderId: string): void {
    const order = this.production.get(orderId);
    if (
      order?.status === 'cancelled' &&
      this.machine(order.subjectId ?? order.stationId)?.installed === false
    )
      this.removePlanned(order.subjectId ?? order.stationId);
  }
  canModify: (id: string) => boolean = () => true;
  toggle(id: string): boolean {
    const machine = this.machine(id);
    if (!machine?.installed || !this.canModify(id)) return false;
    machine.enabled = !machine.enabled;
    this.attachFixtures();
    return true;
  }
  damage(id: string, amount: number): boolean {
    const machine = this.machine(id);
    if (!machine || !Number.isFinite(amount) || amount <= 0) return false;
    machine.health = Math.max(0, machine.health - amount);
    this.attachFixtures();
    return true;
  }
  repair(id: string): boolean {
    const machine = this.machine(id);
    if (
      !machine ||
      machine.health >= 1 ||
      this.production.pending.some((order) => order.recipeId === 'Z1' && order.stationId === id)
    )
      return false;
    this.production.submit('industry-' + this.nextId++, 'Z1', {
      stationId: machine.id as `machine:${string}`,
    });
    return true;
  }
  refitMount(id: string): boolean {
    const machine = this.machine(id);
    if (
      !machine?.installed ||
      !machine.mount ||
      !extractionKinds.has(machine.kind) ||
      machine.level >= 5 ||
      this.production.pending.some(
        (order) =>
          order.stationId === id && (!this.instantUpgrades || isUpgradeRecipe(order.recipeId)),
      )
    )
      return false;
    return this.submitWork('industry-' + this.nextId++, 'Z4', {
      stationId: machine.id as `machine:${string}`,
    });
  }
  loadTank(id: string): boolean {
    return this.tanks.fill(id);
  }
  assignFluid(id: string, fluid: MaterialId): boolean {
    const tank = this.machine(id);
    if (
      !tank?.installed ||
      tank.kind !== 'Fluid Tank' ||
      !fluidMaterials.includes(fluid) ||
      (tank.fluid && tank.fluid !== fluid)
    )
      return false;
    tank.fluid = fluid;
    tank.tankQuantity ??= 0;
    this.tanks.fill(id);
    return true;
  }
  connect(id: string, tankId: string, fluid: MaterialId): boolean {
    const machine = this.machine(id);
    const tank = this.machine(tankId);
    if (
      !machine?.installed ||
      !tank?.installed ||
      tank.kind !== 'Fluid Tank' ||
      !fluidMaterials.includes(fluid) ||
      (tank.fluid && tank.fluid !== fluid) ||
      !this.installed.some((entry) => entry.kind === 'Pipe')
    )
      return false;
    if (machine.links.includes(tankId)) return true;
    const pipe = this.installed.find((entry) => entry.kind === 'Pipe' && entry.links.length === 0);
    if (!pipe) return false;
    const route = shortestRoute(this.world, machine.approach, new Set([tileKey(tank.approach)]));
    if (!route) return false;
    const firstAssignment = tank.fluid === null;
    tank.fluid = fluid;
    tank.tankQuantity ??= 0;
    if (firstAssignment) this.tanks.fill(tankId);
    pipe.pipeRoute = route;
    pipe.links = [id, tankId];
    machine.links.push(tankId);
    this.production.refreshReservations();
    return true;
  }
  disconnect(id: string, tankId: string): boolean {
    const machine = this.machine(id);
    if (!machine?.links.includes(tankId)) return false;
    machine.links = machine.links.filter((link) => link !== tankId);
    const pipe = this.machines.find(
      (entry) => entry.kind === 'Pipe' && entry.links[0] === id && entry.links[1] === tankId,
    );
    if (pipe) {
      pipe.links = [];
      delete pipe.pipeRoute;
    }
    return true;
  }
  feedAvailable(order: ProductionOrder): boolean {
    return this.tanks.feedAvailable(order);
  }
  private connectedTank(machine: Machine, fluid: MaterialId): boolean {
    return this.tanks.connected(machine, fluid).length > 0;
  }
  canReceive(order: ProductionOrder): boolean {
    const output = productionRecipe(order).output;
    if (!output || !fluidMaterials.includes(output.material)) return true;
    const machine = this.machine(order.stationId);
    return !!machine && this.tanks.room(machine, output.material) >= output.quantity;
  }
  operatingEfficiency(machine: Machine): number {
    if (!machine.enabled) return 0;
    if (machine.health > 0) return 1 + ((machine.quality ?? 0.5) - 0.5) * 0.2;
    const repair = this.production.activeOrders.find(
      (order) =>
        order.recipeId === 'Z1' &&
        order.stationId === machine.id &&
        !order.paused &&
        order.progressSeconds >= recipeFor('Z1').durationSeconds / 2,
    );
    return repair ? this.fieldRepair() : 0;
  }
  operational(order: ProductionOrder): boolean {
    if (!isIndustryRecipe(order.recipeId)) {
      const machine = this.machine(order.stationId);
      return !machine || (machine.enabled && machine.health > 0);
    }
    const machine = this.machine(order.stationId);
    if (order.recipeId === 'Z1' || order.recipeId === 'Z6') return !!machine;
    const recipe = recipeFor(order.recipeId);
    if (recipe.machine === 'Build Site' || order.recipeId.startsWith('U'))
      return !!machine && machine.health > 0 && this.feedAvailable(order);
    const output = recipe.output;
    return (
      !!machine &&
      this.operatingEfficiency(machine) > 0 &&
      this.feedAvailable(order) &&
      (!output ||
        !fluidMaterials.includes(output.material) ||
        this.connectedTank(machine, output.material))
    );
  }

  heatMount(id: string, seconds: number): void {
    const machine = this.machine(id);
    if (machine)
      machine.heat = Math.min(
        100,
        (machine.heat ?? 0) + seconds * (machine.kind === 'Pulse Mining Laser' ? 30 : 10),
      );
  }
  get cannonMounts(): readonly {
    id: string;
    muzzle: FloorTile;
    tuning: Partial<CannonTuning>;
    level: number;
  }[] {
    const anchor = shipAnchorFor(this.world);
    return this.installed.flatMap((machine) => {
      const profile = machineCannon(machine.kind, machine.level);
      const mount = machine.mount;
      if (
        !profile ||
        !mount ||
        !machine.enabled ||
        machine.health <= 0 ||
        (machine.heat ?? 0) >= 95
      )
        return [];
      const muzzle = {
        x: mount.x + mount.width / 2 - anchor.x,
        y: mount.y + mount.height / 2 - anchor.y,
      };
      if (mount.side === 'north') muzzle.y -= mount.height / 2 + 2;
      else if (mount.side === 'south') muzzle.y += mount.height / 2 + 2;
      else if (mount.side === 'east') muzzle.x += mount.width / 2 + 2;
      else muzzle.x -= mount.width / 2 + 2;
      return [
        {
          id: machine.id,
          muzzle,
          level: machine.level,
          tuning: {
            ...profile,
            ...(machine.targetId ? { targetId: machine.targetId } : {}),
            ...(machine.targetMaterial ? { mineral: machine.targetMaterial } : {}),
            ...(machine.kind === 'Precision Mining Laser' || machine.kind === 'Salvage Cutter'
              ? { beam: true }
              : {}),
            ...(machine.kind === 'Salvage Cutter' ? { wreck: true } : {}),
          },
        },
      ];
    });
  }
  setTarget(id: string, targetId: string | null, material: MaterialId | null): boolean {
    const machine = this.machine(id);
    if (!machine?.installed || (targetId !== null && !targetId.trim())) return false;
    if (targetId) machine.targetId = targetId;
    else delete machine.targetId;
    if (material) machine.targetMaterial = material;
    else delete machine.targetMaterial;
    return true;
  }
  get electricDriveStrength(): number {
    const engines = this.installed.filter(
      (machine) =>
        ['Electric Engine', 'Boost Engine'].includes(machine.kind) &&
        this.operatingEfficiency(machine) > 0,
    );
    const energy = this.installed
      .filter(
        (machine) => machine.kind === 'Drive Reactor' && this.operatingEfficiency(machine) > 0,
      )
      .reduce((sum, machine) => sum + machine.charge, 0);
    return (
      engines.reduce((sum, machine) => sum + 1 + (machine.level - 1) * 0.15, 0) *
      Math.min(1, energy / Math.max(1, engines.length))
    );
  }
  get engineSpeed() {
    return this.installed
      .filter(
        (machine) =>
          ['Electric Engine', 'Boost Engine'].includes(machine.kind) &&
          this.operatingEfficiency(machine) > 0,
      )
      .reduce(
        (speed, machine) => ({
          electric: Math.max(speed.electric, machineEngineSpeed(machine.level)),
          boost: Math.max(
            speed.boost,
            machine.kind === 'Boost Engine' ? machineEngineSpeed(machine.level, true) : 1,
          ),
        }),
        { electric: 1, boost: 1 },
      );
  }
  burnDrive(seconds: number): void {
    let demand =
      this.installed.filter(
        (machine) =>
          ['Electric Engine', 'Boost Engine'].includes(machine.kind) &&
          this.operatingEfficiency(machine) > 0,
      ).length *
      30 *
      seconds;
    for (const reactor of this.installed.filter(
      (machine) => machine.kind === 'Drive Reactor' && this.operatingEfficiency(machine) > 0,
    )) {
      const used = Math.min(demand, reactor.charge);
      reactor.charge -= used;
      demand -= used;
    }
  }
  get extraBoostDrives(): number {
    return this.installed.filter(
      (machine) =>
        machine.kind === 'Boost Engine' &&
        machine.enabled &&
        machine.health > 0 &&
        machine.fuelSeconds > 0 &&
        this.connectedTank(machine, 'driveFuel'),
    ).length;
  }
  burnBoost(seconds: number): void {
    for (const machine of this.installed)
      if (
        machine.kind === 'Boost Engine' &&
        machine.enabled &&
        machine.health > 0 &&
        this.connectedTank(machine, 'driveFuel')
      )
        machine.fuelSeconds = Math.max(0, machine.fuelSeconds - seconds);
  }
  get collectorMounts() {
    const anchor = shipAnchorFor(this.world);
    return this.installed.flatMap((machine) =>
      machine.mount &&
      ['Magnetic Collector', 'Precision Collector'].includes(machine.kind) &&
      machine.enabled &&
      machine.health > 0
        ? [
          {
            id: machine.id,
            position: {
              x: machine.mount.x + machine.mount.width / 2 - anchor.x,
              y: machine.mount.y + machine.mount.height / 2 - anchor.y,
            },
            ...machineCollector(machine.kind, machine.level),
            ...(machine.targetMaterial ? { material: machine.targetMaterial } : {}),
          },
        ]
        : []);
  }
  get extraCollectors(): number {
    return this.installed.filter(
      (machine) =>
        ['Magnetic Collector', 'Precision Collector'].includes(machine.kind) &&
        machine.enabled &&
        machine.health > 0,
    ).length;
  }

  get radarRange(): number {
    return this.installed
      .filter(
        (machine) =>
          ['Ship Scanner', 'Survey Radar', 'Deep Radar'].includes(machine.kind) &&
          this.operatingEfficiency(machine) > 0,
      )
      .reduce((range, machine) => Math.max(range, machineRadarRange(machine.level)), 1800);
  }
  get solarGeneration(): number {
    return this.installed.reduce(
      (sum, machine) =>
        sum +
        (this.operatingEfficiency(machine) > 0
          ? (['Solar Panel', 'Solar Array', 'Prism Array'].includes(machine.kind)
            ? machineGeneration(machine.kind, machine.level)
            : 0) * this.operatingEfficiency(machine)
          : 0),
      0,
    );
  }
  get generation(): number {
    return this.installed.reduce((sum, machine) => {
      if (this.operatingEfficiency(machine) <= 0) return sum;
      if (
        (machine.kind === 'Fission Plant' || machine.kind === 'Fusion Plant') &&
        machine.fuelSeconds <= 0
      )
        return sum;
      return (
        sum + machineGeneration(machine.kind, machine.level) * this.operatingEfficiency(machine)
      );
    }, 0);
  }
  get reservePower(): number {
    return this.installed
      .filter(
        (machine) =>
          (machine.id.startsWith('machine:') || machine.level > 1) &&
          machine.kind === 'Battery Bank' &&
          machine.enabled &&
          machine.health > 0,
      )
      .reduce((sum, machine) => sum + Math.min(60 * machine.level, machine.charge * 30), 0);
  }
  settlePower(seconds: number, net: number): void {
    for (const machine of this.installed.filter(
      (entry) =>
        (entry.id.startsWith('machine:') || entry.level > 1) &&
        entry.kind === 'Battery Bank' &&
        entry.enabled &&
        entry.health > 0,
    )) {
      const delta = Math.max(
        -machine.charge,
        Math.min(
          3600 * (machine.id.startsWith('machine:') ? machine.level : machine.level - 1) -
            machine.charge,
          Math.max(-60 * machine.level, Math.min(60 * machine.level, net)) * seconds,
        ),
      );
      machine.charge += delta;
      net -= delta / seconds;
    }
    for (const machine of this.installed.filter(
      (entry) => entry.kind === 'Warp Drive' && entry.enabled && entry.health > 0,
    )) {
      const delta = Math.min(7200 - machine.charge, Math.max(0, Math.min(120, net)) * seconds);
      machine.charge += delta;
      net -= delta / seconds;
    }
    for (const machine of this.installed.filter(
      (entry) => entry.kind === 'Drive Reactor' && this.operatingEfficiency(entry) > 0,
    )) {
      const limit = machineReactorCapacity(machine.level);
      const rate = machineReactorRate(machine.level);
      const delta = Math.min(limit - machine.charge, Math.max(0, Math.min(rate, net)) * seconds);
      machine.charge += delta;
      net -= delta / seconds;
    }
  }

  warp(systems: ShipSystems, id: string): boolean {
    const drive = this.installed.find(
      (machine) =>
        machine.kind === 'Warp Drive' &&
        machine.enabled &&
        machine.health > 0 &&
        machine.charge >= 7200 &&
        this.connectedTank(machine, 'coolant'),
    );
    if (
      !drive ||
      !this.hasTechnology('T23') ||
      !this.tanks.consume(drive, 'coolant', 2, 'warp:' + drive.id, () => systems.warpTo(id))
    )
      return false;
    drive.charge -= 7200;
    return true;
  }
  get readyGardens(): Fixture['id'][] {
    return this.installed
      .filter(
        (machine) =>
          machine.kind === 'Growing Bed' &&
          machine.enabled &&
          machine.health > 0 &&
          machine.charge >= 120,
      )
      .map((machine) => machine.id);
  }
  harvestBed(id: string): boolean {
    const machine = this.machine(id);
    if (!machine || !this.readyGardens.includes(machine.id)) return false;
    machine.charge = 0;
    return true;
  }
  tick(seconds: number): void {
    this.sync();
    for (const machine of this.installed) {
      machine.heat = Math.max(
        0,
        (machine.heat ?? 0) - seconds * ((machine.coolingSeconds ?? 0) > 0 ? 20 : 2),
      );
      machine.coolingSeconds = Math.max(0, (machine.coolingSeconds ?? 0) - seconds);
      if (
        (machine.heat ?? 0) > 40 &&
        !machine.coolingSeconds &&
        this.connectedTank(machine, 'coolant') &&
        this.tanks.consume(machine, 'coolant', 1, 'cool:' + machine.id)
      ) {
        machine.coolingSeconds = 60;
      }
      if (
        machine.kind === 'Boost Engine' &&
        machine.enabled &&
        machine.health > 0 &&
        machine.fuelSeconds <= 0 &&
        this.connectedTank(machine, 'driveFuel') &&
        this.tanks.consume(machine, 'driveFuel', 1, 'fuel:' + machine.id)
      ) {
        machine.fuelSeconds = 30;
      }
      if (machine.kind === 'Growing Bed' && machine.enabled && machine.health > 0)
        machine.charge = Math.min(120, machine.charge + seconds);
      if (
        !machine.enabled ||
        machine.health <= 0 ||
        !['Fission Plant', 'Fusion Plant'].includes(machine.kind)
      )
        continue;
      if (machine.kind === 'Fission Plant' && machine.fuelSeconds <= 0) {
        if (
          (this.production.canServiceBackground?.() ?? true) &&
          this.inventory.view('reactorCell').available > 0 &&
          !this.production.pending.some((order) => order.stationId === machine.id)
        )
          this.production.submit('auto-machine-' + this.nextId++, 'Z8', {
            stationId: machine.id as `machine:${string}`,
          });
        continue;
      }
      if (machine.kind === 'Fusion Plant') {
        if (!this.connectedTank(machine, 'fusionFuel')) continue;
        if (
          machine.fuelSeconds <= 0 &&
          this.tanks.consume(machine, 'fusionFuel', 1, 'fuel:' + machine.id)
        ) {
          machine.fuelSeconds = 300;
        }
      }
      machine.fuelSeconds = Math.max(0, machine.fuelSeconds - seconds);
    }
  }

  orbitalMaterials(planet: { planetBiome?: string }, deep: boolean): readonly MaterialId[] {
    if (deep)
      return planet.planetBiome === 'crystal'
        ? ['coreMineral', 'prismDust', 'titaniumOre']
        : ['coreMineral', 'titaniumOre'];
    return planet.planetBiome === 'ice'
      ? ['waterIce', 'silicates']
      : planet.planetBiome === 'crystal'
        ? ['silicates', 'copperOre']
        : ['ironOre', 'titaniumOre'];
  }
  processExtraction(seconds: number, systems: ShipSystems, availableWatts: number): number {
    const extractors = this.installed.filter((machine) =>
      ['Gas Scoop', 'Star Collector', 'Mining Rig', 'Deep Rig', 'Mining/Survey Probe'].includes(
        machine.kind,
      ));
    if (!extractors.length && !this.hasTechnology('T15')) return 0;
    const position = systems.position;
    const cell = {
      x: Math.floor(position.x / 1024) * 1024,
      y: Math.floor(position.y / 1024) * 1024,
    };
    const key = `${cell.x},${cell.y}`;
    if (key !== this.stellarCell) {
      this.extractionStars = stellarObjectsInBounds({
        x: cell.x - 6000,
        y: cell.y - 6000,
        width: 13024,
        height: 13024,
      });
      this.stellarCell = key;
    }
    const star = this.extractionStars.find(
      (body) =>
        body.kind === 'star' &&
        Math.hypot(body.position.x - position.x, body.position.y - position.y) - body.radius < 1800,
    );
    if (star) this.discover('star');
    let used = 0;
    for (const machine of extractors) {
      if (
        !machine.enabled ||
        machine.health <= 0 ||
        this.production.pending.some((order) => order.stationId === machine.id)
      )
        continue;
      const orbit = systems.orbitTarget ? systems.target(systems.orbitTarget) : undefined;
      let material: MaterialId;
      let source: string;
      let watts: number;
      if (machine.kind === 'Gas Scoop' && orbit?.kind === 'planet' && orbit.radius >= 7200) {
        material = 'cloudGas';
        source = orbit.id;
        watts = 60;
      } else if (
        machine.kind === 'Star Collector' &&
        star &&
        systems.stopped &&
        this.installed.some(
          (unit) =>
            ['Heat Plaque', 'Coolant Pump'].includes(unit.kind) && unit.enabled && unit.health > 0,
        )
      ) {
        material = 'stellarPlasma';
        source = star.id;
        watts = 120;
      } else if (
        ['Mining Rig', 'Deep Rig', 'Mining/Survey Probe'].includes(machine.kind) &&
        orbit?.kind === 'planet' &&
        systems.universe.remaining(orbit.id, machine.kind === 'Deep Rig') > 0 &&
        (machine.kind !== 'Deep Rig' || this.sources.has('survey:' + orbit.id))
      ) {
        const choices = [...this.orbitalMaterials(orbit, machine.kind === 'Deep Rig')].sort(
          (a, b) => this.miningPreference(a) - this.miningPreference(b),
        );
        material =
          machine.targetMaterial && choices.includes(machine.targetMaterial)
            ? machine.targetMaterial
            : (choices[0] ?? 'ironOre');
        source = orbit.id;
        watts = machine.kind === 'Deep Rig' ? 105 : 75;
      } else continue;
      if (
        availableWatts - used < watts ||
        (fluidMaterials.includes(material) &&
          (!this.connectedTank(machine, material) || this.tanks.room(machine, material) < 1))
      )
        continue;
      if (machine.workTargetId !== source) {
        machine.workTargetId = source;
        machine.fuelSeconds = 0;
      }
      if (machine.kind === 'Star Collector') {
        machine.heat = Math.min(100, (machine.heat ?? 0) + seconds * 8);
        if (machine.heat >= 95) continue;
      }
      used += watts;
      machine.fuelSeconds += seconds;
      if (machine.fuelSeconds < 30 / machine.level) continue;
      if (!fluidMaterials.includes(material)) {
        const recipeId = (
          {
            waterIce: 'E1',
            titaniumOre: 'E2',
            coreMineral: 'E3',
            prismDust: 'E4',
            ironOre: 'E5',
            copperOre: 'E6',
            silicates: 'E7',
          } as const
        )[
          material as
            | 'waterIce'
            | 'titaniumOre'
            | 'coreMineral'
            | 'prismDust'
            | 'ironOre'
            | 'copperOre'
            | 'silicates'
        ];
        if (
          !this.production.receiveAtStation(
            'auto-extract-' + this.nextId++,
            recipeId,
            machine.id as `machine:${string}`,
          )
        )
          continue;
        if (!systems.universe.consume(source, machine.kind === 'Deep Rig'))
          throw new Error('Extraction source depleted during delivery reservation');
      } else {
        if (!this.tanks.deposit(machine, material, 1)) continue;
        this.production.receiveMaterial(material, 1);
      }
      machine.fuelSeconds = 0;
      this.discover(material);
    }
    return used;
  }
  surveyed(source: string): boolean {
    return this.sources.has('survey:' + source);
  }
  onSurvey: () => void = () => undefined;
  recordSurvey(source: string): boolean {
    const key = 'survey:' + source;
    if (this.sources.has(key)) return false;
    this.sources.add(key);
    this.onSurvey();
    this.discover('signal');
    this.discover('survey');
    return true;
  }
  salvage(source: string): void {
    if (this.sources.has(source)) return;
    if (this.wreckReader() >= 1) this.recordSurvey(source);
    this.sources.add(source);
    this.discover('wreck');
    this.inventory.deposit('brokenBoard', 1);
    this.inventory.deposit('robotParts', 1);
    const seed = hash(source);
    const roll = Math.floor((seed % 10000) / (1 + this.discoveryBonus()));
    const rarity: Rarity =
      roll === 0
        ? 'Cosmic'
        : roll < 10
          ? 'Mythic'
          : roll < 100
            ? 'Legendary'
            : roll < 500
              ? 'Epic'
              : roll < 1800
                ? 'Rare'
                : roll < 4500
                  ? 'Uncommon'
                  : 'Common';
    const kinds = ['robot', 'suit', 'tool', 'processor', 'relic'] as const;
    const kind = kinds[seed % kinds.length] ?? 'relic';
    const originals = robotIdentities.filter(
      (entry) =>
        entry.name !== 'Pip' && !this.finds.some((find) => find.definitionId === entry.serial),
    );
    const original = kind === 'robot' ? originals[seed % originals.length] : undefined;
    this.finds.push({
      id: 'find:' + source,
      definitionId: original?.serial ?? 'salvage-' + kind,
      generatorVersion: 1,
      source,
      kind,
      rarity,
      name: original?.name ?? rarity + ' ' + kind,
      age: 50 + (seed % 6000),
      origin: original?.origin ?? 'Drift archive ' + (seed % 97),
      history: original
        ? original.history + ' Recovered from ' + source + '.'
        : 'Recovered from ' + source + '. Its original serial and markings are preserved.',
      appearance: seed,
      traits: { efficiency: 1 + (seed % 20) / 100, capacity: 1 + (seed % 4) },
      quality: 0.5 + (seed % 51) / 100,
      drawback: 1 + (seed % 9) / 100,
      restored: false,
      level: 1,
      location: 'storage',
    });
    if (kind === 'robot') this.discover('robot-memory');
    if (rarities.indexOf(rarity) >= 4) this.discover('legendary');
    const found = this.finds.at(-1);
    this.onFeedback?.({
      kind: 'salvage',
      title: 'Salvage complete',
      source,
      lines: [
        {
          label: 'Broken board',
          value: '+1',
          material: 'brokenBoard',
          quantity: 1,
          detail: 'Stored',
        },
        {
          label: 'Robot parts',
          value: '+1',
          material: 'robotParts',
          quantity: 1,
          detail: 'Stored',
        },
        ...(found
          ? [
            {
              label: found.name,
              value: found.rarity,
              rarity: found.rarity,
              detail: `${Math.round(found.quality * 100)}% quality · ${found.restored ? 'Restored' : 'Needs restoration'} · ${found.history} · Recorded efficiency ${Math.round((found.traits.efficiency - 1) * 100)}% · capacity ${found.traits.capacity} · drawback ×${found.drawback.toFixed(2)}`,
            },
          ]
          : []),
      ],
    });
  }
  researchQuestions(id: string): readonly string[] {
    const find = this.finds.find((entry) => entry.id === id);
    if (!find) return [];
    const related =
      find.kind === 'robot'
        ? ['T20', 'T19']
        : find.kind === 'processor'
          ? ['T23', 'T13']
          : find.kind === 'relic'
            ? ['T21', 'T24']
            : ['T02', 'T21'];
    return technologies
      .filter((tech) => related.includes(tech.id) && !this.unlocked.has(tech.id))
      .map((tech) => tech.name);
  }
  relatedFinds(id: string): readonly UniqueFind[] {
    const find = this.finds.find((entry) => entry.id === id);
    return find?.analyzed
      ? this.finds.filter((other) => other.id !== id && other.origin === find.origin)
      : [];
  }
  analyzeFind(id: string): boolean {
    const find = this.finds.find((entry) => entry.id === id);
    const labs = this.installed.filter(
      (unit) => unit.kind === 'Research Lab' && this.operatingEfficiency(unit) > 0,
    );
    if (this.shareResearchData())
      labs.sort(
        (a, b) =>
          this.production.pending.filter((order) => order.stationId === a.id).length -
          this.production.pending.filter((order) => order.stationId === b.id).length,
      );
    const lab = labs[0];
    if (
      !find ||
      find.analyzed ||
      !lab ||
      this.production.pending.some((order) => order.recipeId === 'Z9' && order.subjectId === id)
    )
      return false;
    this.production.submit('industry-' + this.nextId++, 'Z9', {
      stationId: lab.id as `machine:${string}`,
      subjectId: id,
    });
    return true;
  }
  restoreFind(id: string): boolean {
    const find = this.finds.find((entry) => entry.id === id);
    if (find?.kind === 'robot') {
      if (this.machines.some((machine) => machine.originalFindId === id)) return false;
      const bay = this.installed.find(
        (machine) => machine.kind === 'Robot Bay' && machine.enabled && machine.health > 0,
      );
      if (!bay) return false;
      return [bay.roomId, ...this.world.rooms.map((room) => room.id)].some((room) =>
        this.submit('R47', room, bay.id, id));
    }
    return this.findWork(id, 'Z2');
  }
  upgradeFind(id: string): boolean {
    return this.findWork(id, 'Z3');
  }
  private findWork(id: string, recipeId: 'Z2' | 'Z3'): boolean {
    const find = this.finds.find((entry) => entry.id === id);
    const bench = this.installed.find((machine) => machine.kind === 'Workbench' && machine.enabled);
    if (
      !find ||
      !bench ||
      (recipeId === 'Z2' ? find.restored : !find.restored || find.level >= 5) ||
      this.production.pending.some((order) => order.subjectId === id)
    )
      return false;
    return this.submitWork('industry-' + this.nextId++, recipeId, {
      stationId: bench.id as `machine:${string}`,
      subjectId: id,
    });
  }
  private exhibitFor(id: string): UniqueFind | undefined {
    const cases = this.installed.filter((machine) => machine.kind === 'Museum Case');
    const index = cases.findIndex((machine) => machine.id === id);
    return index < 0 ? undefined : this.finds.filter((find) => find.location === 'museum')[index];
  }
  moveFind(id: string, location: UniqueFind['location']): boolean {
    const find = this.finds.find((entry) => entry.id === id);
    if (
      !find ||
      !find.restored ||
      (this.machines.some((machine) => machine.originalFindId === id) && location !== 'equipped') ||
      (location !== 'storage' && this.finds.some((entry) => entry.echoSourceId === id)) ||
      (location === 'museum' &&
        find.location !== 'museum' &&
        this.finds.filter((entry) => entry.location === 'museum').length >=
          this.installed.filter((machine) => machine.kind === 'Museum Case').length) ||
      (location === 'equipped' &&
        ((find.kind === 'robot' &&
          !this.machines.some((machine) => machine.originalFindId === id)) ||
          find.kind === 'relic' ||
          this.finds.some((other) => other.echoSourceId === find.id)))
    )
      return false;
    if (location === 'equipped' && find.kind !== 'robot')
      for (const other of this.finds)
        if (other.kind === find.kind && other.location === 'equipped') other.location = 'storage';
    find.location = location;
    this.attachFixtures();
    return true;
  }
  get equipmentBonus(): number {
    const used = new Set<string>();
    return this.finds
      .filter((find) => find.location === 'equipped')
      .reduce((bonus, find) => {
        const original = find.echoSourceId
          ? this.finds.find((entry) => entry.id === find.echoSourceId)
          : find;
        if (!original || used.has(original.id)) return bonus;
        used.add(original.id);
        return (
          bonus +
          Math.max(0, original.traits.efficiency / original.drawback - 1) *
            (1 + (original.level - 1) * 0.1)
        );
      }, 1);
  }
  bindEcho(sourceId: string, targetId: string): boolean {
    const source = this.finds.find((find) => find.id === sourceId);
    const target = this.finds.find((find) => find.id === targetId);
    if (
      !source ||
      !target ||
      source === target ||
      !source.restored ||
      !target.restored ||
      source.echoSourceId ||
      this.machines.some((machine) => machine.originalFindId === sourceId) ||
      this.finds.some((find) => find.echoSourceId === targetId) ||
      rarities.indexOf(source.rarity) < 4 ||
      !this.hasTechnology('T24') ||
      !this.installed.some((machine) => machine.kind === 'Echo Cradle' && machine.enabled) ||
      this.finds.some((find) => find.echoSourceId === sourceId)
    )
      return false;
    target.echoSourceId = source.id;
    source.location = 'storage';
    this.attachFixtures();
    return true;
  }
  unbindEcho(targetId: string): boolean {
    const target = this.finds.find((find) => find.id === targetId);
    if (!target?.echoSourceId) return false;
    delete target.echoSourceId;
    return true;
  }
  chooseBranch(skill: string, branch: 'a' | 'b' | null): boolean {
    if (!isSpecializedSkill(skill)) return false;
    if (branch) this.branches[skill] = branch;
    else
      this.branches = Object.fromEntries(
        Object.entries(this.branches).filter(([id]) => id !== skill),
      );
    return true;
  }

  snapshot(): IndustrySnapshot {
    return copy({
      version: 1,
      nextId: this.nextId,
      machines: this.machines,
      technologies: [...this.unlocked],
      discoveries: [...this.discoveries],
      finds: this.finds,
      sources: [...this.sources],
      branches: this.branches,
    });
  }
  restore(saved?: IndustrySnapshot): void {
    this.syncedFixtures = null;
    this.syncedInventory = -1;
    this.stellarCell = '';
    this.extractionStars = [];
    this.machines = [];
    this.unlocked = new Set(['T00']);
    this.discoveries.clear();
    this.sources.clear();
    this.finds = [];
    this.nextId = 1;
    this.branches = {};
    if (!saved) {
      this.attachFixtures();
      return;
    }
    const seen = new Set<string>();
    if (
      saved.version !== 1 ||
      !Number.isSafeInteger(saved.nextId) ||
      saved.nextId < 1 ||
      !Array.isArray(saved.machines) ||
      !Array.isArray(saved.technologies) ||
      !Array.isArray(saved.finds) ||
      !Array.isArray(saved.discoveries) ||
      !Array.isArray(saved.sources) ||
      !saved.branches
    )
      throw new Error('Invalid industry save');
    for (const machine of saved.machines) {
      const room = this.world.rooms.find(
        (entry) =>
          entry.id === machine.roomId ||
          baseMachines.some(([id, , roomId]) => id === machine.id && roomId === machine.roomId),
      );
      if (
        !room ||
        typeof machine.id !== 'string' ||
        seen.has(machine.id) ||
        (machine.tankQuantity !== undefined &&
          (machine.kind !== 'Fluid Tank' ||
            !Number.isSafeInteger(machine.tankQuantity) ||
            machine.tankQuantity < 0 ||
            machine.tankQuantity > 40 ||
            (!machine.fluid && machine.tankQuantity > 0))) ||
        (machine.quality !== undefined &&
          (!Number.isFinite(machine.quality) || machine.quality < 0.5 || machine.quality > 1)) ||
        typeof machine.kind !== 'string' ||
        !Number.isSafeInteger(machine.level) ||
        machine.level < 1 ||
        machine.level > 5 ||
        ![machine.health, machine.charge, machine.fuelSeconds].every(
          (value) => Number.isFinite(value) && value >= 0,
        ) ||
        machine.health > 1 ||
        (machine.exteriorOrderId !== undefined &&
          (typeof machine.exteriorOrderId !== 'string' ||
            !machine.exteriorOrderId.trim() ||
            !machine.mount)) ||
        (machine.calibration !== undefined &&
          (!Number.isFinite(machine.calibration) ||
            machine.calibration < 0 ||
            machine.calibration > 0.25)) ||
        (machine.robotRole !== undefined &&
          ![
            'haulBot',
            'buildBot',
            'repairBot',
            'researchBot',
            'utilityBot',
            'miningDrone',
            'salvageDrone',
          ].includes(machine.robotRole)) ||
        (machine.relocation !== undefined &&
          (!this.world.rooms.some((room) => room.id === machine.relocation?.roomId) ||
            ![0, 90, 180, 270].includes(machine.relocation.orientation))) ||
        (machine.heat !== undefined &&
          (!Number.isFinite(machine.heat) || machine.heat < 0 || machine.heat > 100)) ||
        (machine.coolingSeconds !== undefined &&
          (!Number.isFinite(machine.coolingSeconds) ||
            machine.coolingSeconds < 0 ||
            machine.coolingSeconds > 60)) ||
        (machine.targetId !== undefined &&
          (typeof machine.targetId !== 'string' || !machine.targetId.trim())) ||
        (machine.targetMaterial !== undefined && !materialIds.includes(machine.targetMaterial)) ||
        (machine.pipeRoute !== undefined &&
          (!Array.isArray(machine.pipeRoute) ||
            machine.pipeRoute.length < 1 ||
            machine.pipeRoute.some(
              (point, index) =>
                !Number.isSafeInteger(point.x) ||
                !Number.isSafeInteger(point.y) ||
                (!isWalkable(this.world, point) &&
                  !this.world.doors.some((door) =>
                    door.tiles.some((tile) => tile.x === point.x && tile.y === point.y))) ||
                (index > 0 &&
                  Math.abs(point.x - (machine.pipeRoute?.[index - 1]?.x ?? Infinity)) +
                    Math.abs(point.y - (machine.pipeRoute?.[index - 1]?.y ?? Infinity)) !==
                    1),
            ))) ||
        machine.charge > (machine.kind === 'Warp Drive' ? 7200 : 3600 * machine.level) ||
        machine.fuelSeconds > 300 ||
        typeof machine.installed !== 'boolean' ||
        typeof machine.enabled !== 'boolean' ||
        !Array.isArray(machine.links) ||
        (machine.autoRecipeId !== undefined &&
          (machine.autoRecipeId === 'available'
            ? !this.automaticChoices(machine, new Set(saved.technologies)).length
            : !isRecipeId(machine.autoRecipeId) ||
              !recipeFor(machine.autoRecipeId).output ||
              !this.compatible(
                { ...machine, installed: true, enabled: true, health: 1 },
                machine.autoRecipeId,
              ) ||
              (recipeFor(machine.autoRecipeId).technology &&
                !saved.technologies.includes(recipeFor(machine.autoRecipeId).technology ?? '')))) ||
        (machine.autoStockTarget !== undefined &&
          (!Number.isSafeInteger(machine.autoStockTarget) ||
            machine.autoStockTarget < 1 ||
            machine.autoStockTarget > 100000)) ||
        (machine.autoLastRecipeId !== undefined &&
          (machine.autoRecipeId !== 'available' ||
            !this.automaticChoices(machine, new Set(saved.technologies)).some(
              (recipe) => recipe.id === machine.autoLastRecipeId,
            ))) ||
        new Set(machine.links).size !== machine.links.length ||
        machine.links.some(
          (id) =>
            typeof id !== 'string' ||
            id === machine.id ||
            !saved.machines.some((entry) => entry.id === id),
        ) ||
        (machine.id.startsWith('machine:') &&
          (!/^machine:(?:growing-bed-)?[1-9]\d*$/.test(machine.id) ||
            Number(/(\d+)$/.exec(machine.id)?.[1]) >= saved.nextId)) ||
        (machine.mount !== undefined &&
          (machine.mount.id !== machine.id ||
            machine.mount.kind !== machine.kind ||
            !['north', 'south', 'east', 'west'].includes(machine.mount.side) ||
            ![machine.mount.x, machine.mount.y, machine.mount.width, machine.mount.height].every(
              Number.isFinite,
            ) ||
            machine.mount.width <= 0 ||
            machine.mount.height <= 0)) ||
        (machine.fluid !== null && !fluidMaterials.includes(machine.fluid)) ||
        !Number.isSafeInteger(machine.width) ||
        !Number.isSafeInteger(machine.height) ||
        machine.width < 1 ||
        machine.height < 1 ||
        machine.width > 5 ||
        machine.height > 5 ||
        ![0, 90, 180, 270].includes(machine.orientation) ||
        !Number.isSafeInteger(machine.point.x) ||
        !Number.isSafeInteger(machine.point.y) ||
        !Number.isSafeInteger(machine.approach.x) ||
        !Number.isSafeInteger(machine.approach.y) ||
        (machine.id.startsWith('machine:') &&
          (!contains(room, machine.point) ||
            !contains(room, {
              x: machine.point.x + machine.width - 1,
              y: machine.point.y + machine.height - 1,
            }) ||
            !contains(room, machine.approach)))
      )
        throw new Error('Invalid installed machine');
      seen.add(machine.id);
    }
    for (const techId of saved.technologies) {
      const tech = technologies.find((entry) => entry.id === techId);
      if (!tech || !tech.requires.every((id) => saved.technologies.includes(id)))
        throw new Error('Invalid technology graph');
    }
    if (
      !saved.technologies.includes('T00') ||
      new Set(saved.technologies).size !== saved.technologies.length ||
      new Set(saved.sources).size !== saved.sources.length ||
      saved.sources.some((source) => typeof source !== 'string' || !source.trim()) ||
      saved.discoveries.some((discovery) => typeof discovery !== 'string' || !discovery.trim()) ||
      new Set(saved.finds.map((find) => find.source)).size !== saved.finds.length
    )
      throw new Error('Invalid industry identities');
    for (const find of saved.finds) {
      if (
        (find.analyzed !== undefined && find.analyzed !== true) ||
        typeof find.id !== 'string' ||
        find.generatorVersion !== 1 ||
        typeof find.definitionId !== 'string' ||
        !Number.isFinite(find.quality) ||
        find.quality < 0 ||
        find.quality > 1 ||
        !Number.isFinite(find.drawback) ||
        find.drawback < 1 ||
        find.drawback > 2 ||
        seen.has(find.id) ||
        !saved.sources.includes(find.source) ||
        !rarities.includes(find.rarity) ||
        !['storage', 'equipped', 'museum'].includes(find.location) ||
        typeof find.restored !== 'boolean' ||
        !Number.isSafeInteger(find.level) ||
        find.level < 1 ||
        find.level > 5 ||
        !['robot', 'suit', 'tool', 'processor', 'relic'].includes(find.kind) ||
        ![find.name, find.origin, find.history].every((value) => typeof value === 'string') ||
        !Number.isSafeInteger(find.traits.capacity) ||
        find.traits.capacity < 1 ||
        find.traits.capacity > 4 ||
        !Number.isFinite(find.traits.efficiency) ||
        find.traits.efficiency < 1 ||
        find.traits.efficiency > 2 ||
        !Number.isSafeInteger(find.age) ||
        find.age < 0 ||
        !Number.isSafeInteger(find.appearance)
      )
        throw new Error('Invalid unique find');
      seen.add(find.id);
      if (
        find.echoSourceId &&
        (!saved.finds.some(
          (source) =>
            source.id === find.echoSourceId &&
            source.restored &&
            source.location === 'storage' &&
            find.restored &&
            !source.echoSourceId &&
            rarities.indexOf(source.rarity) >= 4,
        ) ||
          saved.finds.filter((entry) => entry.echoSourceId === find.echoSourceId).length > 1)
      )
        throw new Error('Invalid echo binding');
    }
    const robotBodies = new Set<string>();
    for (const machine of saved.machines) {
      if (!machine.originalFindId) continue;
      const original = saved.finds.find((find) => find.id === machine.originalFindId);
      if (
        !original ||
        original.kind !== 'robot' ||
        robotBodies.has(original.id) ||
        original.echoSourceId ||
        saved.finds.some((find) => find.echoSourceId === original.id)
      )
        throw new Error('Invalid original robot assignment');
      if (machine.installed && !original.restored) throw new Error('Unrestored robot assignment');
      robotBodies.add(original.id);
    }
    this.machines = copy(saved.machines);
    this.unlocked = new Set(saved.technologies);
    this.discoveries = new Set(saved.discoveries);
    this.finds = copy(saved.finds);
    for (const machine of this.machines)
      if (machine.originalFindId && machine.installed) {
        const original = this.finds.find((find) => find.id === machine.originalFindId);
        if (original) original.location = 'equipped';
      }
    this.sources = new Set(saved.sources);
    if (
      Object.entries(saved.branches).some(
        ([skill, branch]) => !isSpecializedSkill(skill) || (branch !== 'a' && branch !== 'b'),
      )
    )
      throw new Error('Invalid skill specialization');
    this.branches = { ...saved.branches };
    this.nextId = saved.nextId;
    this.attachFixtures();
  }
}
