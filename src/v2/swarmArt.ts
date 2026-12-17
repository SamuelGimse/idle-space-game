import type {
  Faction,
} from './factions.ts';
import {
  default as kaar,
} from './swarms/kaar.webp';
import {
  default as orra,
} from './swarms/orra.webp';
import {
  default as vael,
} from './swarms/vael.webp';

// Source rectangles in the original 1536 × 1024 concept sheets. Keep the
// negative space around narrow ships out of the gameplay scale calculation.
type Crop = readonly [number, number, number, number];
export const artwork = {
  Orra: {
    sheet: orra,
    tint: '#ff906f',
    crops: [
      [77, 76, 370, 366],
      [570, 63, 383, 388],
      [1073, 55, 395, 397],
      [66, 559, 385, 377],
      [570, 563, 381, 380],
      [1067, 551, 402, 388],
    ],
  },
  Kaar: {
    sheet: kaar,
    tint: '#58e8ea',
    crops: [
      [99, 88, 354, 346],
      [578, 73, 368, 373],
      [1072, 83, 371, 355],
      [85, 557, 377, 376],
      [565, 545, 383, 386],
      [1059, 557, 384, 370],
    ],
  },
  Vael: {
    sheet: vael,
    tint: '#ff8d80',
    crops: [
      [193, 130, 160, 256],
      [718, 17, 101, 454],
      [1115, 70, 323, 369],
      [96, 560, 351, 359],
      [526, 584, 483, 293],
      [1120, 575, 303, 329],
    ],
  },
} as const satisfies Record<Faction, { sheet: string; tint: string; crops: readonly Crop[] }>;
