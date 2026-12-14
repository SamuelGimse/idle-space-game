import {
  industryRecipes,
  isIndustryRecipe,
  technologies,
} from '../content/industryCatalog.ts';
import {
  type MaterialAmount,
  materialNames,
} from '../content/materials.ts';
import {
  type CraftRecipeId,
  craftRecipes,
  recipeFor,
  type RecipeId,
  recipeInputs,
  starterCraftRecipes,
} from '../content/recipes.ts';
import type {
  CrewSession,
} from '../sim/session.ts';

export const workConsoleKinds = ['Workbench', 'Fabricator', 'Research Lab', 'Xenobiology Lab'];
export type StationTask = {
  id: string;
  name: string;
  result: string;
  seconds: number;
  power: number;
  inputs: readonly { material: MaterialAmount['material']; quantity: number; available: number }[];
  reason: string | null;
  learned: boolean;
  queued: boolean;
};
export function readStationWork(session: CrewSession, id: string) {
  const machine = session.industry.machine(id);
  const research = machine?.kind === 'Research Lab' || machine?.kind === 'Xenobiology Lab';
  const stock = session.materialStock;
  const costs = (inputs: readonly MaterialAmount[]) =>
    inputs.map((input) => ({ ...input, available: stock[input.material].available }));
  const missing = (inputs: StationTask['inputs']) =>
    inputs
      .filter((input) => input.available < input.quantity)
      .map((input) => `${input.quantity - input.available} ${materialNames[input.material]}`)
      .join(' · ');
  const stationReason = !machine?.installed
    ? 'Restore this station first'
    : machine.health <= 0
      ? 'Repair this station first'
      : !machine.enabled
        ? 'Turn this station on in Settings'
        : !session.workshopRestored
          ? 'Restore Workshop first'
          : null;
  const queueReason = session.canOrder
    ? null
    : 'Work queue full · finish or cancel an order at the Work PC';
  const tasks: StationTask[] = research
    ? technologies
      .filter((tech) => tech.id !== 'T00' && session.industry.technologyVisible(tech.id))
      .map((tech) => {
        const inputs = costs(tech.inputs);
        const requirement = session.industry.researchRequirement(tech.id);
        return {
          id: tech.id,
          name: tech.name,
          result: tech.unlocks.length ? 'Unlocks ' + tech.unlocks.join(', ') : tech.trigger,
          seconds: tech.seconds,
          power: 45,
          inputs,
          learned: session.industry.hasTechnology(tech.id),
          queued: requirement === 'Research queued',
          reason:
            stationReason ??
              requirement ??
              (missing(inputs) ? 'Need ' + missing(inputs) : queueReason),
        };
      })
    : [
      ...session.craftingRecipes
        .filter((entry) => entry.stationId === id)
        .map((entry) => {
          const definition = [...craftRecipes, ...starterCraftRecipes].find(
            (recipe) => recipe.id === entry.id,
          );
          if (!definition) throw new Error('Unknown basic crafting recipe');
          const inputs = costs([
            { material: entry.cost.material, quantity: entry.cost.quantity },
          ]);
          return {
            id: entry.id,
            name: entry.label,
            result: `${definition.output.quantity * entry.batch} ${materialNames[definition.output.material]} → Cargo Hold`,
            seconds: definition.durationSeconds,
            power: definition.powerWatts,
            inputs,
            learned: false,
            queued: false,
            reason:
              stationReason ??
                (!session.storageReady
                  ? 'Restore Cargo Hold first'
                  : missing(inputs)
                    ? 'Need ' + missing(inputs)
                    : !entry.canOrder
                      ? (queueReason ?? 'Station unavailable')
                      : null),
          };
        }),
      ...industryRecipes
        .filter((recipe) => !recipe.installs && recipe.machine === machine?.kind)
        .map((recipe) => {
          const inputs = costs(recipeInputs(recipe));
          return {
            id: recipe.id,
            name: recipe.label,
            result: recipe.output
              ? `${recipe.output.quantity} ${materialNames[recipe.output.material]} → Cargo Hold`
              : recipe.label,
            seconds: recipe.durationSeconds,
            power: recipe.powerWatts,
            inputs,
            learned: false,
            queued: false,
            reason:
              stationReason ??
                session.industry.requirement(recipe.id as RecipeId, id) ??
                (missing(inputs) ? 'Need ' + missing(inputs) : queueReason),
          };
        }),
    ];
  tasks.sort(
    (a, b) => Number(a.learned) - Number(b.learned) || Number(!!a.reason) - Number(!!b.reason),
  );
  return {
    machine,
    research,
    tasks,
    stationReason,
    jobs: session.stationProductionRows(id),
    power: session.craftPowerSummary,
  };
}
export function orderStationWork(session: CrewSession, machineId: string, id: string): boolean {
  const station = readStationWork(session, machineId);
  if (!station.machine || !station.tasks.some((task) => task.id === id && !task.reason))
    return false;
  if (isIndustryRecipe(id))
    return session.requestIndustryRecipe(id, station.machine.roomId, machineId);
  const recipe = recipeFor(id as CraftRecipeId);
  return !!recipe && session.requestCraft(id as CraftRecipeId);
}
