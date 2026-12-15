import type {
  MaterialAmount,
} from '../content/materials.ts';
import type {
  RecipeId,
} from '../content/recipes.ts';
import type {
  MaterialId,
} from '../sim/inventory.ts';

export type CraftStep = {
  readonly recipeId: RecipeId;
  readonly stationId: string;
  readonly label: string;
  readonly inputs: readonly MaterialAmount[];
  readonly output: MaterialAmount;
};

export type CraftPlan = {
  readonly steps: readonly CraftStep[];
  readonly required: readonly MaterialAmount[];
  readonly reason: string | null;
};

/** A reservation-aware preview. Each planned step is one existing recipe batch. */
export function planCraft(
  goal: CraftStep,
  candidates: readonly CraftStep[],
  stock: Readonly<Partial<Record<MaterialId, number>>>,
  capacity: number,
): CraftPlan {
  const available = new Map<MaterialId, number>();
  for (const step of [goal, ...candidates]) {
    for (const { material } of [...step.inputs, step.output])
      available.set(material, stock[material] ?? 0);
  }
  const steps: CraftStep[] = [];
  const initial = new Map(available);
  const consumed = new Map<MaterialId, number>();
  function take(material: MaterialId, quantity: number, stack: ReadonlySet<MaterialId>): boolean {
    const onHand = available.get(material) ?? 0;
    if (onHand >= quantity) {
      available.set(material, onHand - quantity);
      const original = Math.min(quantity, initial.get(material) ?? 0);
      initial.set(material, (initial.get(material) ?? 0) - original);
      consumed.set(material, (consumed.get(material) ?? 0) + original);
      return true;
    }
    if (stack.has(material) || steps.length >= capacity) return false;
    const next = new Set([...stack, material]);
    for (const candidate of candidates.filter(
      (entry) =>
        entry.output.material === material &&
        !entry.inputs.some((input) => input.material === material),
    )) {
      const oldAvailable = new Map(available);
      const oldInitial = new Map(initial);
      const oldConsumed = new Map(consumed);
      const oldLength = steps.length;
      let success = true;
      while ((available.get(material) ?? 0) < quantity) {
        if (
          steps.length >= capacity ||
          !candidate.inputs.every((input) => take(input.material, input.quantity, next))
        ) {
          success = false;
          break;
        }
        steps.push(candidate);
        available.set(material, (available.get(material) ?? 0) + candidate.output.quantity);
      }
      if (success && take(material, quantity, stack)) return true;
      steps.splice(oldLength);
      available.clear();
      initial.clear();
      consumed.clear();
      for (const [id, value] of oldAvailable) available.set(id, value);
      for (const [id, value] of oldInitial) initial.set(id, value);
      for (const [id, value] of oldConsumed) consumed.set(id, value);
    }
    return false;
  }
  const feasible =
    capacity > 0 &&
    goal.inputs.every((input) =>
      take(input.material, input.quantity, new Set([goal.output.material]))) &&
    steps.length < capacity;
  if (!feasible)
    return {
      steps: [],
      required: [],
      reason: 'Not enough available raw materials, stations or free work slots.',
    };
  steps.push(goal);
  return {
    steps,
    required: [...consumed]
      .filter(([, quantity]) => quantity > 0)
      .map(([material, quantity]) => ({ material, quantity })),
    reason: null,
  };
}
