import type {
  Station,
} from '../content/home.ts';
import type {
  SpaceKind,
} from './universe.ts';

export type Panel =
  | ''
  | 'furniture'
  | 'station'
  | 'computer'
  | 'construction'
  | 'production'
  | 'inventory'
  | 'robot'
  | 'cockpit'
  | 'radar'
  | 'target'
  | 'cannon'
  | 'collector'
  | 'solar'
  | 'settings'
  | 'tasks'
  | 'doors'
  | 'lights'
  | 'room'
  | 'expansion';

export const workTabs = [
  { id: 'work', label: 'Work' },
  { id: 'production', label: 'Production' },
  { id: 'industry', label: 'Industry' },
  { id: 'construction', label: 'Construction' },
  { id: 'upgrade', label: 'Upgrade' },
] as const;
export type WorkTab = (typeof workTabs)[number]['id'];

export const settingsTabs = [
  { id: 'game', label: 'Game' },
  { id: 'display', label: 'Display' },
  { id: 'test', label: 'Test controls' },
] as const;
export type SettingsTab = (typeof settingsTabs)[number]['id'];

export function stationPanelFor(id: Station['id']): Panel {
  switch (id) {
    case 'desk':
      return 'computer';
    case 'constructionPc':
      return 'construction';
    case 'furnace':
      return 'production';
    case 'coffin':
      return 'inventory';
    case 'collectorIntake':
      return 'collector';
    case 'robotDock':
    case 'robotDockTwo':
    case 'bayRobotDock':
      return 'robot';
    case 'pilotSeat':
      return 'cockpit';
    case 'batteryBank':
      return 'solar';
    default:
      return 'station';
  }
}

export const cometSearchLabels = {
  seeds: 'Frozen seeds recovered',
  empty: 'No seeds found',
} as const;

export function targetAction(kind: SpaceKind): string {
  if (kind === 'wreck') return 'Salvage wreck';
  if (kind === 'planet') return 'Launch probe';
  if (kind === 'comet') return 'Search comet';
  return 'Mine iron ore';
}

export function furnitureName(id: string): string {
  if (id === 'chest') return 'Cockpit chest';
  if (id === 'locker') return 'Equipment locker';
  return 'Furniture';
}
