function tool(
  name: string,
  cost: number,
  watts: number,
  description: string,
  color: string,
  period: number,
  reach: number,
  count: number,
) {
  return { name, cost, watts, limit: 1, info: [description], color, period, reach, count } as const;
}
export const starter = tool(
  'Mining Cannon',
  0,
  0,
  'One fragment per cycle',
  '#f9ce93',
  1.85,
  420,
  1,
);
export const miners = {
  beam: tool('Pulse miner', 125, 2, 'Rapid single pulses', '#9ec8df', 1.25, 420, 1),
  lance: tool('Horizon lance', 180, 2, 'Long reach · 68 m', '#dbe6ff', 2.2, 680, 1),
  splitter: tool('Seam splitter', 260, 2, 'Two fragments · 36 m', '#e79961', 2.1, 360, 2),
  arc: tool('Arc miner', 390, 3, 'Splits between two asteroids', '#aba8ff', 1.75, 520, 1),
  ferrous: tool(
    'Ferrite resonance',
    420,
    2,
    'Four fragments from iron · one otherwise',
    '#a4bfda',
    2,
    445,
    1,
  ),
  induction: tool(
    'Induction array',
    475,
    2,
    'Four fragments from copper · one otherwise',
    '#d88354',
    1.95,
    445,
    1,
  ),
  sonic: tool('Sonic core', 590, 3, 'Five fragments up close · 28 m', '#e4ce9f', 2.6, 280, 5),
  prism: tool(
    'Prism array',
    740,
    3,
    'Four fragments from titanium · two otherwise',
    '#d7b3e6',
    1.9,
    460,
    2,
  ),
  flare: tool(
    'Solar cutter',
    970,
    4,
    'Extra fragment per two added panels',
    '#f3b567',
    1.6,
    490,
    2,
  ),
  rift: tool(
    'Rift projector',
    1640,
    5,
    'Two fragments from up to three asteroids',
    '#a0d2cc',
    2.1,
    620,
    2,
  ),
};
export type Miner = keyof typeof miners;
export function isMiner(id: string): id is Miner {
  return Object.hasOwn(miners, id);
}
export const points = [
  { name: 'Starboard bow', x: 85, y: -79 },
  { name: 'Port mid', x: 4, y: 88 },
  { name: 'Starboard mid', x: 2, y: -88 },
  { name: 'Port aft', x: -92, y: 87 },
  { name: 'Starboard aft', x: -92, y: -87 },
  { name: 'Port stern', x: -187, y: 70 },
  { name: 'Starboard stern', x: -187, y: -70 },
  { name: 'Port shoulder', x: 116, y: 60 },
  { name: 'Starboard shoulder', x: 116, y: -60 },
  { name: 'Reactor spine', x: -164, y: 0 },
];
export const primary = { name: 'Port bow', x: 82, y: 82 };
export const emptyMounts = () => points.map((): Miner | null => null);
