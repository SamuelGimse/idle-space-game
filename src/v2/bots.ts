import {
  robotIdentities,
} from '../content/robotIdentities.ts';

export const specialties = {
  haulBot: ['Hauler', 'Fast cargo transfers'],
  repairBot: ['Mechanic', 'Faster servicing and refits'],
  salvageDrone: ['Salvager', 'Shorter salvage missions'],
  researchBot: ['Researcher', 'More RP from discoveries'],
  utilityBot: ['Gardener', 'Faster planting and watering'],
  buildBot: ['Builder', 'Faster room construction'],
  miningDrone: ['Prospector', 'Faster extraction cycles'],
} as const;
export type Role = keyof typeof specialties;
export function botAt(i: number) {
  return robotIdentities[i % robotIdentities.length] ?? robotIdentities[0];
}
export function bonus(f: { bots: unknown[] }, role: Role) {
  // Pip is the baseline. Additional specialists give diminishing returns.
  let count = 0;
  for (let i = 1; i < f.bots.length; i++) if (botAt(i).role === role) count++;
  return Math.sqrt(count) * 0.18;
}
