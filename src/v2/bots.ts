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
// Additional V1 frames retain their pilot's original specialty.
export const frames = {
  maintenance: ['Maintenance Bot', 'Faster factory cycles'],
  survey: ['Survey Drone', 'Faster scans and sector probes'],
  courier: ['Courier Drone', 'Carries up to six units to the pod'],
  restored: ['Restored Bot', 'Recovers extra titanium from wrecks'],
  universal: ['Universal Bot', 'Faster across all delivery routes'],
  hybrid: ['Mining/Salvage Drone', 'Assists both extraction and wreck recovery'],
} as const;
const kits = Object.keys(frames) as (keyof typeof frames)[];
export function frameAt(i: number) {
  return i > 0 ? kits[(i - 1) % kits.length] : undefined;
}
export function frameBonus(f: { bots: unknown[] }, frame: keyof typeof frames) {
  const first = kits.indexOf(frame) + 1;
  return Math.sqrt(Math.max(0, Math.ceil((f.bots.length - first) / kits.length))) * 0.12;
}
export function botAt(i: number) {
  const bot = robotIdentities[i % robotIdentities.length] ?? robotIdentities[0];
  const series = Math.floor(i / robotIdentities.length);
  return series
    ? { ...bot, name: bot.name + ' ' + (series + 1), serial: bot.serial + '-' + (series + 1) }
    : bot;
}
export function bonus(f: { bots: unknown[] }, role: Role) {
  // Pip is the baseline. Additional specialists give diminishing returns.
  let count = 0;
  for (let i = 1; i < f.bots.length; i++) if (botAt(i).role === role) count++;
  return (
    Math.sqrt(count) * 0.18 +
    (role === 'miningDrone' || role === 'salvageDrone' ? frameBonus(f, 'hybrid') : 0)
  );
}
