import type {
  Station,
} from './roomTemplates.ts';

type Facing = Station['facing'];

export const humanoidSheetSize = [1774, 887] as const;
export const humanoidFrames = {
  south: { idle: [138, 18, 173, 490], damaged: [89, 573, 270, 307] },
  west: { idle: [622, 18, 89, 491], damaged: [946, 575, 274, 282] },
  east: { idle: [1065, 18, 89, 490], damaged: [541, 575, 289, 285] },
  north: { idle: [1465, 18, 174, 490], damaged: [1400, 578, 301, 267] },
} as const satisfies Record<
  Facing,
  Record<'idle' | 'damaged', readonly [number, number, number, number]>
>;
