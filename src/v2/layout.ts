import type {
  Game,
} from './game.ts';
import type {
  WeaponId,
} from './survivalGear.ts';
type Attachment = { tower?: number; weapon?: WeaponId };
// A column is attached to a hardpoint on the hull. Rows extend away
// from the centreline. Decks are numbered from zero in the simulation.
export type Bay = Attachment & {
  built?: boolean;
  root: number;
  row: number;
  deck: number;
  via?: number;
};
export const roots = [
  { x: -42, y: 75, name: 'Port midship' },
  { x: 42, y: -76, name: 'Starboard forward' },
  { x: -114, y: -70, name: 'Starboard aft' },
  { x: 37, y: 76, name: 'Port forward' },
  { x: -114, y: 70, name: 'Port aft' },
  ...[1, -1].flatMap((side) =>
    Array.from({ length: 7 }, (_, i) => ({
      x: -132 - 72 * i,
      y: side * 34,
      name: (side === 1 ? 'Port' : 'Starboard') + ' · Section ' + (i + 1),
    }))),
];
export function pairRoot(site: Bay) {
  return site.root >= 5 && site.root < 12 && !site.deck && !site.row ? site.root + 7 : null;
}
export function axial(b?: Bay) {
  return !!b && b.root >= 5 && !b.deck && !b.row;
}
export function aftLength(bays: Bay[]) {
  return 72 * Math.max(0, ...bays.map((b) => (b.root >= 12 ? b.root - 11 : b.root - 4)));
}
export function baseBay(root: number): Bay {
  return { root, deck: 0, row: 0 };
}
export function same(a: Bay, b: Bay) {
  return a.root === b.root && a.row === b.row && a.deck === b.deck;
}
export function deckLabel(deck: number) {
  return deck < 0 ? 'B' + Math.abs(deck) : 'D' + (deck + 1);
}
export function bayName(b: Bay) {
  return (
    (roots[b.root]?.name ?? 'Hull') +
    ' · ' +
    deckLabel(b.deck) +
    (b.row ? ' · Row ' + (b.row + 1) : '')
  );
}
export const directions = ['Along hull', 'Lengthen', 'Stack', 'Below', 'Outward', 'Link'] as const;
export function extensions(bays: Bay[], sidesOnly = false) {
  const options = roots.slice(0, 5).map((_, root) => ({
    site: baseBay(root),
    parent: -1,
    mode: directions[0] as (typeof directions)[number],
  }));
  if (sidesOnly) {
    // Each column has exactly one exposed edge, on the original flight deck.
    for (const [parent, section] of bays.entries()) {
      const edge = options[section.root];
      if (!edge || section.deck !== 0 || section.row < edge.site.row) continue;
      edge.parent = parent;
      edge.site.row = section.row + 1;
      edge.mode = 'Outward';
    }
    return options;
  }
  const root = 5 + aftLength(bays) / 72;
  if (root < 12) options.push({ site: baseBay(root), parent: -1, mode: 'Lengthen' });
  for (const [parent, b] of bays.entries()) {
    const { root: r, row, deck } = b;
    if (deck <= 0 && deck > -2)
      options.push({ site: { root: r, row, deck: deck - 1 }, parent, mode: 'Below' });
    if (deck >= 0 && deck < 2)
      options.push({ site: { root: r, row, deck: deck + 1 }, parent, mode: 'Stack' });
    if (r === 5 || r === 12) {
      if (!deck) options.push({ site: baseBay(r === 5 ? 4 : 2), parent, mode: 'Outward' });
    } else if (row < 3)
      options.push({ site: { root: r, row: row + 1, deck }, parent, mode: 'Outward' });
    if (r >= 5 && row > 0) {
      const first = r < 12 ? 5 : 12;
      for (const dest of [r - 1, r + 1]) {
        if (dest <= first || dest >= first + aftLength(bays) / 72) continue;
        const site = { root: dest, row, deck, via: parent };
        if (!options.some((o) => o.mode === 'Link' && same(o.site, site)))
          options.push({ site, parent, mode: 'Link' });
      }
    }
  }
  return options.filter((o) => !bays.some((b) => same(b, o.site)));
}
export function bayPoint(
  index: number,
  design = 0,
  bays: Bay[] = [],
  site = bays[index] ?? baseBay(index),
) {
  const root = roots[site.root] ?? { x: 0, y: 0 };
  if (site.root >= 5)
    return { x: root.x, y: root.y + Math.sign(root.y) * site.row * 59, z: site.deck * 61 };
  const x = design
    ? ([-42, 42, -126, 42, -126][site.root] ?? root.x)
    : (site.root === 2 || site.root === 4) && aftLength(bays)
      ? -132
      : root.x;
  const y = design
    ? Math.sign(root.y) * (site.root < 2 ? 76 : 108)
    : (site.root === 2 || site.root === 4) && aftLength(bays)
      ? Math.sign(root.y) * 93
      : root.y;
  return { x, y: y + Math.sign(y) * site.row * 59, z: site.deck * 61 };
}
export function clearance(bays: Bay[], side = 1) {
  return Math.max(
    131,
    ...bays.map((b, i) => {
      const { y } = bayPoint(i, 0, bays);
      return side * y > 0 ? side * y + 56 + Math.max(0, b.deck) * (44 + b.row * 5) : 0;
    }),
  );
}
export function hasLift(bays: Bay[], i: number) {
  const b = bays[i];
  return b && b.deck !== 0 && bays.some((o) => same(o, { ...b, deck: b.deck - Math.sign(b.deck) }));
}
export function shown(bays: Bay[], i: number, top: number) {
  const b = bays[i];
  return (
    !b ||
    (b.deck <= top &&
      !bays.some((o) => o.root === b.root && o.row === b.row && o.deck > b.deck && o.deck <= top))
  );
}

// Survival purchases reserve the physical hull immediately. Mechanics can then
// work in parallel without changing the indices of later purchases.
export function addSection(g: Game, site?: Bay, gear: Attachment = {}) {
  const options = extensions(g.bays, !!g.survival);
  const option = site
    ? options.find((o) => same(o.site, site) && site.via === o.site.via)
    : options[0];
  if (!option) return -1;
  const index = g.bays.length;
  g.bays.push({ ...option.site, built: true, ...gear });
  g.slots.push(null);
  const pair = pairRoot(option.site);
  if (pair !== null) {
    g.bays.push({ ...baseBay(pair), built: true });
    g.slots.push(null);
  }
  return index;
}
export function sectionOrigin(g: Game, index: number) {
  if (index < 0) return g.position;
  const { x, y } = bayPoint(index, g.design, g.bays);
  const c = Math.cos(g.angle),
    s = Math.sin(g.angle);
  return { x: g.position.x + c * x + s * y, y: g.position.y + s * x - c * y };
}
