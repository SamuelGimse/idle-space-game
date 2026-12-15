import {
  extractionFamilies,
  industryRecipes,
  industryUpgrades,
} from '../content/industryCatalog.ts';
import {
  installedMachineLevels,
  machineBenefits,
  machineTracks,
  upgradedKinds,
} from '../content/machinePerformance.ts';
import {
  recipeFor,
  type RecipeId,
  recipeInputs,
} from '../content/recipes.ts';
import {
  change,
  type UpgradeEffect,
} from '../content/upgradeBenefits.ts';
import {
  type MaterialCost,
  materialShortage,
} from './materialCost.ts';
import type {
  CrewSession,
  UpgradeKind,
} from './session.ts';

type Equipment = Exclude<UpgradeKind, 'basicFuel'>;
const equipmentNames: Record<Equipment, string> = {
  computer: 'Work PC',
  radar: 'Radar',
  smelter: 'Smelter',
  greenhouse: 'Greenhouse',
  workshop: 'Workshop',
  probe: 'Mining probe',
  cannon: 'Cannons',
  collector: 'Magnetic collector',
  processor: 'Pip processor',
  builderTool: 'Pip builder tool',
  electricDrive: 'Auxiliary drive',
  boostDrive: 'Drive boost',
  driveTank: 'Drive tank',
  drivePipe: 'Fuel pipe',
};
export type UpgradeAction =
  | { kind: 'equipment'; id: Equipment }
  | { kind: 'machine'; id: string; recipe: RecipeId; room: string }
  | { kind: 'mount' | 'find'; id: string };
export type UpgradeGroup = 'Machines' | 'Robots' | 'Ship' | 'Equipment';
export type UpgradeEntry = {
  id: string;
  name: string;
  group: UpgradeGroup;
  level: number;
  maximum: number;
  label: string;
  cost: MaterialCost | null;
  effects: readonly UpgradeEffect[];
  requirement: string | null;
  canBuy: boolean;
  maxed: boolean;
  action: UpgradeAction;
};

/** One read-only catalogue for every supported paid equipment upgrade. */
export function readUpgradeCatalog(session: CrewSession): readonly UpgradeEntry[] {
  const pending = session.upgradeOrders;
  const stock = session.materialStock;
  const busy = (id: string) => pending.some((order) => (order.subjectId ?? order.stationId) === id);
  const entries: UpgradeEntry[] = session.upgradeOptions.flatMap((option) => {
    if (option.id === 'basicFuel') return [];
    const id = option.id;
    const group: UpgradeGroup =
      id === 'processor' || id === 'builderTool'
        ? 'Robots'
        : ['smelter', 'greenhouse', 'workshop', 'probe', 'cannon', 'collector'].includes(id)
          ? 'Machines'
          : 'Ship';
    return [
      {
        id: 'equipment:' + id,
        name: equipmentNames[id],
        group,
        level: option.level,
        maximum: option.maximum,
        label: option.label,
        cost: option.cost,
        effects: option.effects,
        requirement: option.canOrder
          ? null
          : option.level >= option.maximum
            ? 'Maximum level'
            : option.cost && materialShortage(option.cost)
              ? 'Not enough materials'
              : option.requirement,
        canBuy: option.canOrder,
        maxed: option.level >= option.maximum,
        action: { kind: 'equipment' as const, id },
      },
    ];
  });
  const costFor = (recipe: RecipeId): MaterialCost => {
    const inputs = recipeInputs(recipeFor(recipe));
    const first = inputs[0] ?? { material: 'ironOre' as const, quantity: 0 };
    return {
      ...first,
      available: stock[first.material].available,
      committed: false,
      others: inputs.slice(1).map((input) => ({
        ...input,
        available: stock[input.material].available,
        committed: false,
      })),
    };
  };
  for (const machine of session.industry.installed) {
    // The native PC already has the shared queue-capacity upgrade above.
    if (machine.id === 'desk') continue;
    const levels = industryUpgrades
      .filter(
        (entry) =>
          machineTracks[entry.track]?.includes(machine.kind) && entry.level === machine.level + 1,
      )
      .map((entry) => ({
        recipe: entry.id as RecipeId,
        level: entry.level,
        label: entry.name,
        effects: machineBenefits(
          machine.kind,
          machine.level,
          entry.level,
          !machine.id.startsWith('machine:'),
        ),
      }));
    const replacements = industryRecipes
      .filter((entry) => entry.installs && upgradedKinds[entry.installs] === machine.kind)
      .map((entry) => ({
        recipe: entry.id as RecipeId,
        level: installedMachineLevels[entry.installs ?? ''] ?? machine.level + 1,
        label: entry.label,
        effects: [
          { label: 'Replaces', before: machine.kind, after: entry.installs ?? entry.label },
          ...machineBenefits(
            entry.installs ?? machine.kind,
            machine.level,
            installedMachineLevels[entry.installs ?? ''] ?? machine.level + 1,
          ),
        ],
      }));
    for (const upgrade of [...levels, ...replacements]) {
      const cost = costFor(upgrade.recipe);
      const requirement = busy(machine.id)
        ? 'Upgrade already in progress'
        : !session.workshopRestored
          ? 'Restore Workshop first'
          : !session.storageReady
            ? 'Recover storage first'
            : (session.industry.requirement(upgrade.recipe, machine.id) ??
              (materialShortage(cost) ? 'Not enough materials' : null));
      entries.push({
        id: machine.id + ':' + upgrade.recipe,
        name: machine.kind,
        group: 'Machines',
        level: machine.level,
        maximum: Math.max(5, upgrade.level),
        label: upgrade.label,
        cost,
        effects: upgrade.effects,
        requirement,
        canBuy: requirement === null,
        maxed: false,
        action: { kind: 'machine', id: machine.id, recipe: upgrade.recipe, room: machine.roomId },
      });
    }
    if (
      machine.mount &&
      machine.level < 5 &&
      extractionFamilies.some(([kind]) => kind === machine.kind)
    ) {
      const cost = costFor('Z4');
      const requirement = busy(machine.id)
        ? 'Upgrade already in progress'
        : materialShortage(cost)
          ? 'Not enough materials'
          : null;
      entries.push({
        id: machine.id + ':refit',
        name: machine.kind,
        group: 'Machines',
        level: machine.level,
        maximum: 5,
        label: 'Refit',
        cost,
        effects: machineBenefits(machine.kind, machine.level, machine.level + 1),
        requirement,
        canBuy: requirement === null,
        maxed: false,
        action: { kind: 'mount', id: machine.id },
      });
    }
  }
  for (const find of session.industry.items.filter((entry) => entry.restored && entry.level < 5)) {
    const cost = costFor('Z3');
    const bench = session.industry.installed.some(
      (machine) => machine.kind === 'Workbench' && machine.enabled,
    );
    const requirement = !bench
      ? 'Requires an active Workbench'
      : busy(find.id)
        ? 'Upgrade already in progress'
        : materialShortage(cost)
          ? 'Not enough materials'
          : null;
    entries.push({
      id: 'find:' + find.id,
      name: find.name,
      group: find.kind === 'robot' || find.kind === 'processor' ? 'Robots' : 'Equipment',
      level: find.level,
      maximum: 5,
      label: 'Refit',
      cost,
      effects: [change('Equipment level', find.level, find.level + 1)],
      requirement,
      canBuy: requirement === null,
      maxed: false,
      action: { kind: 'find', id: find.id },
    });
  }
  return entries;
}

export function buyUpgrade(session: CrewSession, action: UpgradeAction): boolean {
  switch (action.kind) {
    case 'equipment':
      return session.requestUpgrade(action.id);
    case 'machine':
      return session.requestIndustryRecipe(action.recipe, action.room, action.id);
    case 'mount':
      return session.refitIndustryMount(action.id);
    case 'find':
      return session.upgradeIndustryFind(action.id);
  }
}
