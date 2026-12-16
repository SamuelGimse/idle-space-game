// A column is attached to a hardpoint on the hull. Rows extend away
// from the centreline. Decks are numbered from zero in the simulation.
export type Bay = { root: number; row: number; deck: number };
export const roots = [
  { x: -42, y: 75, name: 'Port midship' },
  { x: 42, y: -76, name: 'Starboard forward' },
  { x: -114, y: -70, name: 'Starboard aft' },
  { x: 37, y: 76, name: 'Port forward' },
  { x: -114, y: 70, name: 'Port aft' },
  { x: 119, y: -94, name: 'Starboard shoulder' },
  { x: 119, y: 94, name: 'Port shoulder' },
  { x: 189, y: -65, name: 'Starboard bow' },
];
export function baseBay(root: number): Bay {
  return { root, deck: 0, row: 0 };
}
export function same(a: Bay, b: Bay) {
  return a.root === b.root && a.row === b.row && a.deck === b.deck;
}
export function bayName(b: Bay) {
  return (
    (roots[b.root]?.name ?? 'Hull') + ' · D' + (b.deck + 1) + (b.row ? ' · Row ' + (b.row + 1) : '')
  );
}
export const directions = ['Along hull', 'Stack', 'Outward'] as const;
export function extensions(bays: Bay[]) {
  const options = roots.map((_, root) => ({
    site: baseBay(root),
    parent: -1,
    mode: directions[0] as (typeof directions)[number],
  }));
  for (const [parent, b] of bays.entries()) {
    if (b.deck < 2) options.push({ site: { ...b, deck: b.deck + 1 }, parent, mode: 'Stack' });
    if (b.row < 3) options.push({ site: { ...b, row: b.row + 1 }, parent, mode: 'Outward' });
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
  const x = design ? ([-42, 42, -126, 42, -126, 126, 126, 203][site.root] ?? 0) : root.x;
  const y = design ? Math.sign(root.y) * (site.root < 2 ? 54 : 108) : root.y;
  return { x, y: y + Math.sign(y) * site.row * 59, z: site.deck * 61 };
}
export function clearance(bays: Bay[]) {
  return Math.max(
    131,
    ...bays.map((b, i) => {
      const { y } = bayPoint(i, 0, bays);
      return y > 0 ? y + 56 + b.deck * (44 + b.row * 5) : 0;
    }),
  );
}
export function heldAbove(bays: Bay[], i: number) {
  const b = bays[i];
  return b && b.deck > 0 && bays.some((o) => same(o, { ...b, deck: b.deck - 1 }));
}
export function shown(bays: Bay[], i: number, top: number) {
  const b = bays[i];
  return (
    !b ||
    (b.deck <= top &&
      !bays.some((o) => o.root === b.root && o.row === b.row && o.deck > b.deck && o.deck <= top))
  );
}
