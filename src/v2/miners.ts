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
  return {
    name,
    cost,
    watts,
    limit: 31,
    info: [description],
    color,
    period,
    reach,
    count,
  } as const;
}
export const starter = 'drone' as const;
export const towerLimit = 5;
export const towerCount = (mounts: readonly (string | null)[]) =>
  1 + mounts.filter((id) => id === starter).length;
export const botMilestones = [4, 9] as const;
export const botsPerTower = (level: number) =>
  1 + botMilestones.filter((tier) => level >= tier).length;
export const towerName = (drill = false) => (drill ? 'Drill bot tower' : 'Mining bot tower');
export const flightTools = {
  pellet: tool('Mass driver', 85, 1, 'Fast projectile · 2 force on impact', '#ffdf9c', 2, 485, 2),
  bounce: tool('Ricochet', 220, 2, 'Bounces between up to 3 rocks', '#72e8ff', 3.5, 510, 2),
  bomb: tool(
    'Quarry bomb',
    310,
    3,
    'Rare blast · 10 force plus nearby rocks',
    '#ff8055',
    14,
    485,
    10,
  ),
  seeker: tool(
    'Seeker rocket',
    385,
    3,
    'Curves toward a target · finds another if lost',
    '#ffa35c',
    3.6,
    710,
    4,
  ),
  drone: tool(
    'Prospector Bay',
    460,
    2,
    '3 force · Mining bot returns with extracted ore',
    '#8ee6b2',
    6,
    695,
    3,
  ),
  dart: tool('Delay dart', 530, 3, 'Sticks to rock · 7 force after 3 s', '#ff6d85', 5.5, 555, 7),
  saw: tool('Orbit saw', 640, 3, 'Circles the rock · cuts 4 times', '#c6b5ff', 4.3, 510, 1),
  vortex: tool(
    'Gravity well',
    890,
    4,
    'Three pulses pull ore from a cluster',
    '#69cfde',
    6.4,
    615,
    1,
  ),
};
export type FlightTool = keyof typeof flightTools;
export function flies(id: string): id is FlightTool {
  return Object.hasOwn(flightTools, id);
}
export const miners = {
  beam: tool('Pulse miner', 125, 2, 'Rapid single pulses', '#9ec8df', 1.25, 420, 1),
  lance: tool('Horizon lance', 180, 2, 'Long reach · 68 m', '#dbe6ff', 2.2, 680, 1),
  splitter: tool('Seam splitter', 260, 2, '2 force · 36 m', '#e79961', 2.1, 360, 2),
  arc: tool('Arc miner', 390, 3, 'Splits between two asteroids', '#aba8ff', 1.75, 520, 1),
  ferrous: tool(
    'Ferrite resonance',
    420,
    2,
    '4 force on Fe minerals · 1 otherwise',
    '#a4bfda',
    2,
    445,
    1,
  ),
  induction: tool(
    'Induction array',
    475,
    2,
    '4 force on Cu minerals · 1 otherwise',
    '#d88354',
    1.95,
    445,
    1,
  ),
  sonic: tool('Sonic core', 590, 3, '5 force up close · 28 m', '#e4ce9f', 2.6, 280, 5),
  prism: tool(
    'Prism array',
    740,
    3,
    '4 force on Ti minerals · 2 otherwise',
    '#d7b3e6',
    1.9,
    460,
    2,
  ),
  flare: tool('Solar cutter', 970, 4, '+1 force per two added panels', '#f3b567', 1.6, 490, 2),
  rift: tool('Rift projector', 1640, 5, '2 force on up to three asteroids', '#a0d2cc', 2.1, 620, 2),
  ...flightTools,
  auxiliary: tool(
    'Mining cannon',
    65,
    1,
    'Additional mining cannon · 1 force per shot',
    '#f9ce93',
    1.85,
    420,
    1,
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
export function mountPoint(index: number, design: number) {
  const pt = points[index] ?? primary;
  return { x: pt.x * (design ? 0.75 : 0.84), y: pt.y * (design ? 0.46 : 0.51) };
}
export const emptyMounts = () => points.map((): Miner | null => null);
