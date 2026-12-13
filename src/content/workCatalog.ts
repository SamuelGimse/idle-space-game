import type {
  Station,
} from './home.ts';

export type WorkDefinition = {
  readonly duration: number;
  readonly requirement: 'available' | 'garden-ready' | 'child-awake';
  readonly effect: 'none' | 'harvest' | 'family';
};

const inspection: WorkDefinition = { duration: 7, requirement: 'available', effect: 'none' };

// Job rules are data, not UI commands. Production recipes can be added here in step 11+.
const definitions: Partial<Record<Station['id'], WorkDefinition>> = {
  garden: { duration: 7, requirement: 'garden-ready', effect: 'harvest' },
  ellie: { duration: 7, requirement: 'child-awake', effect: 'family' },
};

export function workDefinition(stationId: Station['id']): WorkDefinition {
  return stationId.startsWith('machine:growing-bed-')
    ? { duration: 7, requirement: 'available', effect: 'harvest' }
    : (definitions[stationId] ?? inspection);
}
