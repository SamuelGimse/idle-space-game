import type {
  GameFeedback,
} from '../sim/gameFeedback.ts';
import type {
  Keepsake,
} from '../sim/rewardPayoffs.ts';
import {
  block,
  type Surface,
} from './pixels.ts';
export function fittingStage(level: number): number {
  return level < 2 ? 0 : Math.min(6, 1 + Math.floor(level / 10));
}
export function paintRewardFittings(
  c: Surface,
  width: number,
  height: number,
  level: number,
): void {
  const stage = fittingStage(level);
  if (!stage) return;
  const color = stage >= 4 ? '#b1a5d9' : stage >= 2 ? '#9dd8ca' : '#b49a71';
  const y = Math.max(1, height - 6);
  const fill = Math.max(1, Math.floor(((width - 4) * (level % 10)) / 9));
  block(c, 2, height - 2, fill, 1, color);
  if (level >= 100) {
    block(c, width - 7, 2, 4, 2, '#f3d89c');
    block(c, width - 6, 0, 2, 2, '#f3d89c');
  }
  for (let index = 0; index < stage; index++) {
    const x = 3 + index * 4;
    if (x + 3 >= width) break;
    block(c, x, y - (index % 2), 3, 4, '#213844');
    block(c, x + 1, y - (index % 2), 1, 3, color);
  }
  if (stage >= 2) {
    block(c, 3, 2, Math.min(width - 6, 8 + stage * 2), 2, '#364b57');
    block(c, 4, 2, stage, 1, color);
  }
}
export function paintKeepsakeShelf(c: Surface, items: readonly Keepsake[], width: number): void {
  const slots = Math.max(0, Math.min(6, Math.floor((width - 3) / 7)));
  const display = slots ? items.slice(-slots) : [];
  if (!display.length) return;
  block(c, 0, -9, display.length * 7 + 3, 2, '#856e54');
  for (const [index, item] of display.entries()) {
    const x = index * 7 + 2;
    if (item.kind === 'sample') {
      block(c, x, -17, 4, 7, '#557e85');
      block(c, x + 1, -16, 2, 5, '#a5d8b4');
      block(c, x, -18, 4, 1, '#8a939b');
    } else if (item.kind === 'milestone') {
      block(c, x, -14, 4, 3, '#b79b68');
      block(c, x + 1, -17, 2, 3, '#e1c58b');
    } else {
      block(c, x, -17, 4, 6, '#7f729a');
      block(c, x + 1, -16, 2, 3, '#c7b6dc');
    }
  }
}
export function reactionAge(feed: GameFeedback | undefined, actor: string): number | null {
  if (!feed?.enabled || !feed.presenting) return null;
  const event = feed
    .since(0)
    .findLast((entry) =>
      actor === 'callum'
        ? ['room', 'level'].includes(entry.kind)
        : actor === 'ellie'
          ? ['sample', 'analysis'].includes(entry.kind)
          : entry.kind === 'automation' && entry.source === actor);
  if (!event) return null;
  const age = (feed.time - event.time) / 2;
  return age >= 0 && age < 1 ? age : null;
}
export function paintAdmiration(
  c: Surface,
  x: number,
  y: number,
  reduced: boolean,
  age: number,
): void {
  const rise = reduced ? 0 : Math.sin(age * Math.PI) * 2;
  block(c, x - 5, y - 36 - rise, 10, 8, '#182c35');
  block(c, x - 2, y - 34 - rise, 2, 2, '#e6d2a2');
  block(c, x, y - 33 - rise, 3, 1, '#a9d9b8');
}
