import {
  industrySprite,
} from '../content/industryArt.ts';
import type {
  EquipmentArt,
} from './crew.ts';
import type {
  Surface,
} from './pixels.ts';

export function paintIndustrySprite(
  c: Surface,
  art: EquipmentArt,
  kind: string,
  x: number,
  y: number,
  width: number,
  height: number,
  level = 1,
  health = 1,
  enabled = true,
  identity?: string,
): boolean {
  const sprite = industrySprite(kind, level, identity);
  const atlas = sprite ? art[sprite.atlas] : undefined;
  if (!sprite || !atlas) {
    const id = (
      {
        'Coffee Maker': 'coffee',
        Speaker: 'stereoL1',
        'Wall Screen': 'televisionL1',
        'Photo Display': 'homeShelf',
        Bunk: 'bed',
        'Cargo Suit': 'suitL1',
        Furnace: 'furnace',
        'Research Lab': 'researchLabL1',
      } as Readonly<Record<string, string>>
    )[kind];
    const fallback = id ? art[id] : undefined;
    if (!fallback) return false;
    c.drawImage(fallback, x, y, width, height);
    return true;
  }
  const { index, columns } = sprite;
  const inset = sprite.atlas === 'industryOriginalRobots' ? 0 : 2;
  const size = sprite.width / columns;
  const cellHeight = sprite.height / sprite.rows;
  c.save();
  c.imageSmoothingEnabled = false;
  c.globalAlpha = enabled && health > 0 ? 1 : 0.35;
  c.drawImage(
    atlas,
    (index % columns) * size + inset,
    Math.floor(index / columns) * cellHeight + inset,
    size - inset * 2,
    cellHeight - inset * 2,
    x,
    y,
    width,
    height,
  );
  if (health < 1) {
    c.fillStyle = '#b17b55';
    c.fillRect(x + 2, y + height - 3, Math.max(2, Math.floor(width * health)), 2);
  }
  c.restore();
  return true;
}
