import type {
  OrderPriority,
} from '../sim/crewDirector.ts';
import type {
  WorkAction,
  WorkCapabilities,
} from '../sim/workCapabilities.ts';

export type BeltKind = 'manual' | 'restoration' | 'production' | 'construction';
export type BeltRow = {
  readonly label: string;
  readonly text: string;
  readonly worker: string;
  readonly progress: number | null;
  readonly priority?: OrderPriority;
  readonly capabilities: WorkCapabilities;
} & (
  | { readonly kind: 'manual'; readonly id: number }
  | { readonly kind: Exclude<BeltKind, 'manual'>; readonly id: string }
);

export const beltLabels = {
  manual: 'Work',
  restoration: 'Repair',
  production: 'Production',
  construction: 'Build',
} as const satisfies Record<BeltKind, string>;

export function beltAction(action: WorkAction): string {
  return {
    pause: 'Pause',
    resume: 'Resume',
    cancel: 'Cancel',
    priority: 'Priority',
    moveUp: '‹',
    moveDown: '›',
  }[action];
}
