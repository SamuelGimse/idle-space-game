import type {
  FloorTile,
  Rectangle,
} from '../sim/ship.ts';
import {
  block,
  generator,
  layer,
  type Surface,
} from './pixels.ts';

type Polygon = readonly (readonly [number, number])[];

export const spaceSpriteSize = 96;
export const spaceSpriteCenter = spaceSpriteSize / 2;

const rockShapes = [
  [
    [5, 50],
    [13, 28],
    [34, 12],
    [59, 7],
    [67, 15],
    [83, 23],
    [91, 45],
    [84, 64],
    [66, 83],
    [46, 90],
    [25, 77],
    [16, 72],
  ],
  [
    [7, 68],
    [27, 50],
    [34, 32],
    [57, 11],
    [83, 8],
    [90, 17],
    [75, 42],
    [61, 49],
    [52, 70],
    [36, 72],
    [14, 86],
  ],
  [
    [5, 54],
    [11, 32],
    [29, 21],
    [48, 28],
    [53, 38],
    [67, 23],
    [82, 28],
    [91, 45],
    [88, 64],
    [73, 79],
    [57, 73],
    [45, 65],
    [27, 82],
    [12, 72],
  ],
  [
    [8, 27],
    [28, 13],
    [59, 8],
    [77, 22],
    [57, 29],
    [49, 41],
    [65, 45],
    [83, 34],
    [91, 53],
    [76, 76],
    [55, 85],
    [30, 85],
    [16, 66],
    [10, 50],
  ],
  [
    [10, 45],
    [16, 23],
    [35, 10],
    [57, 9],
    [75, 17],
    [87, 32],
    [89, 56],
    [80, 76],
    [65, 87],
    [39, 89],
    [24, 79],
    [10, 62],
  ],
  [
    [6, 47],
    [21, 28],
    [28, 33],
    [41, 19],
    [66, 14],
    [83, 21],
    [91, 39],
    [79, 43],
    [87, 56],
    [68, 73],
    [55, 65],
    [39, 77],
    [22, 69],
    [16, 72],
  ],
] as const satisfies readonly Polygon[];

const rockPalettes = [
  ['#292329', '#3b3032', '#514345', '#6b5551', '#8d7462', '#b1815e'],
  ['#20262a', '#2b363d', '#3e4a50', '#586368', '#748080', '#9d8671'],
  ['#27232c', '#362e3a', '#4c4150', '#66566a', '#826f7d', '#9d8172'],
  ['#25282a', '#353b3a', '#454b45', '#606456', '#7d7f66', '#a0946d'],
] as const;

export const rockAppearanceCount = rockShapes.length;

function path(c: Surface, points: Polygon): void {
  c.beginPath();
  for (const [index, [x, y]] of points.entries()) {
    if (index === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.closePath();
}

function polygon(c: Surface, points: Polygon, color: string): void {
  path(c, points);
  c.fillStyle = color;
  c.fill();
}

function pit(c: Surface, x: number, y: number, size: number, shadow: string, rim: string): void {
  polygon(
    c,
    [
      [x, y + 3],
      [x + 4, y],
      [x + size - 3, y + 1],
      [x + size, y + 4],
      [x + size - 3, y + 9],
      [x + 2, y + 8],
    ],
    rim,
  );
  polygon(
    c,
    [
      [x + 1, y + 3],
      [x + 4, y + 1],
      [x + size - 3, y + 2],
      [x + size - 2, y + 4],
      [x + size - 4, y + 7],
      [x + 3, y + 6],
    ],
    shadow,
  );
}

function rockSprite(c: Surface, shapeIndex: number, seed: number, starter: boolean): void {
  const shape = rockShapes[shapeIndex] ?? rockShapes[0];
  const palette =
    rockPalettes[starter ? 0 : (seed >>> 12) % rockPalettes.length] ?? rockPalettes[0];
  const [outline, shade, base, light, rim, ore] = palette;
  const random = generator(seed);
  const shoulder = 32 + Math.round(random() * 24);
  polygon(c, shape, base);
  c.save();
  c.clip();
  polygon(
    c,
    [
      [0, 0],
      [86, 0],
      [shoulder + 11, 31],
      [shoulder, 50],
      [17, 61],
      [0, 38],
    ],
    light,
  );
  polygon(
    c,
    [
      [0, 13],
      [64, 4],
      [shoulder, 21],
      [25, 28],
      [8, 41],
    ],
    rim,
  );
  polygon(
    c,
    [
      [12, 75],
      [23, 59],
      [shoulder, 50],
      [71, 39],
      [96, 21],
      [97, 92],
      [52, 97],
    ],
    shade,
  );
  polygon(
    c,
    [
      [48, 95],
      [57, 74],
      [77, 69],
      [95, 49],
      [98, 98],
    ],
    outline,
  );
  polygon(
    c,
    [
      [18, 49],
      [34, 37],
      [shoulder + 4, 40],
      [shoulder, 52],
      [31, 59],
    ],
    base,
  );
  for (let i = 0; i < 66; i++) {
    const x = random() * spaceSpriteSize;
    const y = random() * spaceSpriteSize;
    const size = 1 + Math.floor(random() * 4);
    block(c, x, y, size, 1 + (size % 2), y < 42 && i % 3 === 0 ? rim : shade);
  }
  const pits = shapeIndex === 4 ? 7 : 3;
  for (let i = 0; i < pits; i++)
    pit(c, 16 + random() * 57, 18 + random() * 55, 7 + random() * 9, outline, light);
  for (let i = 0; i < 3; i++) {
    const x = 21 + random() * 47;
    const y = 28 + random() * 39;
    block(c, x, y, 7, 2, shade);
    block(c, x + 3, y - 2, 4, 2, ore);
    block(c, x + 7, y - 4, 2, 2, ore);
  }
  c.restore();
  path(c, shape);
  c.lineJoin = 'bevel';
  c.lineWidth = 2;
  c.strokeStyle = outline;
  c.stroke();
}

type WreckAppearance = {
  hull: Polygon;
  panels: readonly (readonly [number, number, number, number])[];
  breach: Rectangle;
  beacon: FloorTile;
  stripe: string;
};

// Svale's torn salvage hull, a wide hauler, a broken ring station, a forked tug,
// a finned relay and a snapped passenger hull use different silhouettes.
export const wreckAppearances = [
  {
    hull: [
      [4, 34],
      [20, 34],
      [21, 24],
      [51, 24],
      [51, 30],
      [75, 30],
      [89, 39],
      [92, 47],
      [89, 59],
      [77, 67],
      [54, 67],
      [52, 74],
      [29, 74],
      [29, 63],
      [10, 63],
      [10, 55],
      [4, 55],
    ],
    panels: [
      [9, 39, 14, 8],
      [24, 27, 26, 8],
      [55, 34, 20, 10],
      [77, 39, 10, 16],
      [13, 52, 11, 7],
      [34, 63, 17, 7],
      [62, 58, 17, 6],
    ],
    breach: { x: 29, y: 44, width: 29, height: 15 },
    beacon: { x: 56, y: 48 },
    stripe: '#52778d',
  },
  {
    hull: [
      [7, 31],
      [25, 31],
      [25, 14],
      [56, 14],
      [56, 19],
      [74, 19],
      [74, 31],
      [87, 31],
      [87, 63],
      [73, 63],
      [73, 82],
      [47, 82],
      [47, 72],
      [23, 72],
      [23, 62],
      [7, 62],
    ],
    panels: [
      [11, 37, 13, 20],
      [29, 18, 23, 15],
      [57, 23, 13, 14],
      [76, 37, 8, 21],
      [28, 53, 15, 15],
      [52, 68, 16, 10],
    ],
    breach: { x: 45, y: 40, width: 24, height: 24 },
    beacon: { x: 65, y: 47 },
    stripe: '#9b724a',
  },
  {
    hull: [
      [9, 35],
      [19, 16],
      [40, 7],
      [60, 8],
      [75, 17],
      [67, 29],
      [57, 25],
      [44, 25],
      [31, 34],
      [30, 55],
      [41, 69],
      [58, 72],
      [68, 63],
      [73, 78],
      [59, 88],
      [39, 89],
      [20, 76],
      [10, 61],
    ],
    panels: [
      [22, 20, 16, 8],
      [41, 10, 17, 11],
      [14, 40, 12, 14],
      [21, 62, 13, 9],
      [40, 77, 19, 8],
    ],
    breach: { x: 49, y: 12, width: 17, height: 11 },
    beacon: { x: 61, y: 20 },
    stripe: '#8a675e',
  },
  {
    hull: [
      [8, 15],
      [35, 15],
      [37, 28],
      [53, 28],
      [56, 39],
      [78, 39],
      [89, 46],
      [89, 55],
      [78, 65],
      [54, 65],
      [51, 83],
      [35, 83],
      [32, 74],
      [9, 74],
      [9, 57],
      [28, 57],
      [28, 46],
      [7, 46],
    ],
    panels: [
      [14, 19, 16, 21],
      [10, 59, 16, 11],
      [35, 32, 15, 9],
      [58, 43, 22, 9],
      [55, 56, 16, 5],
      [36, 68, 12, 10],
    ],
    breach: { x: 28, y: 46, width: 22, height: 15 },
    beacon: { x: 47, y: 53 },
    stripe: '#64806e',
  },
  {
    hull: [
      [31, 7],
      [68, 7],
      [68, 23],
      [63, 23],
      [61, 39],
      [86, 39],
      [89, 52],
      [81, 61],
      [60, 61],
      [60, 87],
      [37, 87],
      [37, 68],
      [13, 68],
      [13, 56],
      [7, 56],
      [7, 41],
      [36, 41],
      [36, 25],
      [31, 25],
    ],
    panels: [
      [35, 11, 28, 11],
      [11, 45, 24, 8],
      [17, 58, 19, 6],
      [64, 43, 20, 10],
      [40, 66, 16, 17],
    ],
    breach: { x: 40, y: 30, width: 17, height: 21 },
    beacon: { x: 55, y: 48 },
    stripe: '#64788d',
  },
  {
    hull: [
      [6, 39],
      [17, 30],
      [31, 28],
      [34, 20],
      [55, 18],
      [58, 29],
      [77, 29],
      [73, 36],
      [92, 38],
      [90, 56],
      [79, 64],
      [59, 64],
      [58, 73],
      [36, 74],
      [30, 66],
      [15, 63],
      [7, 55],
    ],
    panels: [
      [15, 37, 13, 12],
      [36, 23, 16, 10],
      [31, 38, 25, 9],
      [63, 40, 22, 9],
      [17, 53, 17, 7],
      [40, 65, 15, 5],
    ],
    breach: { x: 46, y: 50, width: 34, height: 12 },
    beacon: { x: 77, y: 54 },
    stripe: '#8d786b',
  },
] as const satisfies readonly WreckAppearance[];

const hullTears = [
  { x: 76, y: 65, angle: -0.37 },
  { x: 52, y: 79, angle: 0.25 },
  { x: 64, y: 20, angle: Math.PI / 2 },
  { x: 14, y: 73, angle: 0.4 },
  { x: 82, y: 44, angle: -Math.PI / 2 },
  { x: 85, y: 55, angle: -Math.PI / 2 },
] as const;

function tearHull(c: Surface, tear: (typeof hullTears)[number]): void {
  c.save();
  c.translate(tear.x, tear.y);
  c.rotate(tear.angle);
  polygon(
    c,
    [
      [-10, 4],
      [-8, -4],
      [-3, -6],
      [0, -12],
      [4, -8],
      [8, -7],
      [13, 4],
    ],
    '#211f27',
  );
  polygon(
    c,
    [
      [-8, 3],
      [-7, -3],
      [-2, -3],
      [0, -9],
      [3, -5],
      [7, -5],
      [10, 4],
    ],
    '#99745c',
  );
  c.globalCompositeOperation = 'destination-out';
  polygon(
    c,
    [
      [-6, 15],
      [-5, 0],
      [-1, -1],
      [0, -7],
      [3, -2],
      [6, -2],
      [11, 15],
    ],
    '#ffffff',
  );
  c.restore();
}

function wreckHullPlating(c: Surface, stripe: string, seed: number): void {
  const random = generator(seed);
  const plates = ['#262831', '#30323a', '#37343b', '#3e3839', '#50423d'] as const;
  for (let y = 0; y < 96; y += 5) {
    for (let x = y % 2 ? -3 : 0; x < 96; x += 7) {
      c.fillStyle = plates[Math.floor(random() * plates.length)] ?? plates[0];
      const damage = random();
      c.fillRect(x + 0.35, y + 0.35, 6.55, damage < 0.12 ? 2.7 : 4.55);
      c.fillStyle = damage > 0.86 ? stripe : y < 60 ? '#6e5040' : '#484047';
      c.fillRect(x + 0.65, y + 0.55, 5.3, 0.45);
      c.fillRect(x + 0.6, y + 0.85, 0.42, 1.5);
      c.fillStyle = damage > 0.93 ? '#ab7753' : '#201e28';
      c.fillRect(x + 1, y + 1.25, 0.45, 0.45);
      c.fillRect(x + 5.5, y + 3.6, 0.45, 0.45);
    }
  }
}

function wreckPanel(
  c: Surface,
  x: number,
  y: number,
  width: number,
  height: number,
  stripe: string,
): void {
  c.fillStyle = '#1a1c24';
  c.fillRect(x, y, width, height);
  c.fillStyle = '#575150';
  c.fillRect(x + 0.65, y + 0.7, width - 1.3, height - 1.4);
  c.fillStyle = '#292c34';
  c.fillRect(x + 1.2, y + 1.3, width - 2.4, height - 2.55);
  c.fillStyle = '#a07c5c';
  c.fillRect(x + 0.7, y + 0.65, width - 1.4, 0.45);
  for (let i = 2.4; i < width - 2.8; i += 3.2) {
    c.fillStyle = '#484850';
    c.fillRect(x + i, y + 1.7, 0.55, height - 3.4);
    c.fillStyle = stripe;
    c.fillRect(x + i + 0.6, y + 1.7, 1.35, 0.45);
    c.fillStyle = '#171c23';
    c.fillRect(x + i + 0.9, y + 2.45, 1.1, height - 4.35);
  }
  c.fillStyle = '#c17f50';
  c.fillRect(x + width - 1.9, y + 1.75, 0.42, 0.8);
}

function wreckSprite(c: Surface, shapeIndex: number, seed: number): void {
  const shape = wreckAppearances[shapeIndex] ?? wreckAppearances[0];
  const random = generator(seed);
  polygon(c, shape.hull, '#24242d');
  c.save();
  c.clip();
  wreckHullPlating(c, shape.stripe, seed + 42);
  const stripeY = shapeIndex === 0 ? 36 : 32;
  for (let x = 5; x <= 90; x += 9) {
    c.fillStyle = '#20232b';
    c.fillRect(x, stripeY - 0.7, 7.2, 2.35);
    c.fillStyle = shape.stripe;
    c.fillRect(x + 0.35, stripeY, 6.5, 0.6);
  }
  for (const [x, y, width, height] of shape.panels) {
    wreckPanel(c, x, y, width, height, shape.stripe);
  }
  for (let i = 0; i < 180; i++) {
    c.fillStyle = i % 3 === 0 ? '#6a4236' : '#282630';
    c.fillRect(random() * 96, random() * 96, 0.4 + random() * 1.6, 0.4);
  }
  const { x, y, width, height } = shape.breach;
  polygon(
    c,
    [
      [x, y + 2],
      [x + 5, y - 2],
      [x + 8, y + 1],
      [x + width - 3, y],
      [x + width, y + 6],
      [x + width - 3, y + height],
      [x + 7, y + height - 1],
      [x - 1, y + height - 3],
    ],
    '#76523e',
  );
  polygon(
    c,
    [
      [x + 2, y + 3],
      [x + 7, y + 1],
      [x + width - 5, y + 2],
      [x + width - 2, y + 7],
      [x + width - 5, y + height - 2],
      [x + 2, y + height - 3],
    ],
    '#1c2027',
  );
  for (let i = 4; i < width - 4; i += 3.4) {
    c.fillStyle = '#3b3b43';
    c.fillRect(x + i, y + 2.5, 1.35, height - 4.3);
    c.fillStyle = '#a47c59';
    c.fillRect(x + i, y + 3.05, 0.45, height - 5.3);
    c.fillStyle = '#8b6251';
    c.fillRect(x + i + 0.45, y + height * 0.67, 1.8, 0.65);
  }
  for (let wire = 0; wire < 3; wire++) {
    const start = y + 4.2 + wire;
    c.beginPath();
    c.moveTo(x + 2.4, start);
    c.lineTo(x + width * 0.32, start + 0.5);
    c.lineTo(x + width * 0.48, start + 2.3);
    c.lineTo(x + width - 3.6 - wire * 1.5, start + 2.3);
    c.lineWidth = 0.48;
    c.strokeStyle = wire === 1 ? '#4f818b' : '#b37345';
    c.stroke();
  }
  for (let crack = 0; crack < 4; crack++) {
    const side = crack % 2 === 0 ? -1 : 1;
    const edge = side < 0 ? x : x + width - 2;
    const level = y + 3 + Math.floor(random() * (height - 5));
    for (let segment = 0; segment < 5; segment++) {
      block(
        c,
        edge + side * segment * 2,
        level + Math.floor(segment / 2) * side,
        2,
        1,
        segment === 1 ? '#8d6952' : '#28252c',
      );
    }
  }
  block(c, shape.beacon.x - 1, shape.beacon.y - 1, 3, 3, '#59453c');
  block(c, shape.beacon.x, shape.beacon.y, 1, 1, '#cca66b');
  if (shapeIndex === 0) {
    const nameplate = [
      '111101010100111',
      '100101101100100',
      '111101111100110',
      '001101101100100',
      '111010101111111',
    ];
    for (const [row, line] of nameplate.entries()) {
      for (const [index, pixel] of [...line].entries()) {
        if (pixel === '1') block(c, 45 + index + Math.floor(index / 3), 38 + row, 1, 1, '#93b1c1');
      }
    }
  }
  path(c, shape.hull);
  c.lineJoin = 'bevel';
  c.lineWidth = 2.8;
  c.strokeStyle = '#755847';
  c.stroke();
  c.restore();
  path(c, shape.hull);
  c.lineJoin = 'bevel';
  c.lineWidth = 1.15;
  c.strokeStyle = '#201e25';
  c.stroke();
  tearHull(c, hullTears[shapeIndex] ?? hullTears[0]);
}

function cometSprite(c: Surface, seed: number): void {
  const random = generator(seed);
  const core: Polygon = [
    [8, 44],
    [13, 34],
    [25, 31],
    [32, 21],
    [44, 20],
    [52, 12],
    [67, 17],
    [75, 23],
    [82, 38],
    [86, 47],
    [78, 67],
    [65, 79],
    [50, 80],
    [42, 71],
    [29, 72],
    [18, 61],
    [10, 60],
  ];
  polygon(c, core, '#526f82');
  c.save();
  c.clip();
  polygon(
    c,
    [
      [8, 43],
      [36, 18],
      [69, 13],
      [85, 36],
      [60, 36],
      [43, 51],
      [29, 43],
    ],
    '#9ec8cf',
  );
  polygon(
    c,
    [
      [14, 38],
      [50, 13],
      [70, 17],
      [61, 26],
      [43, 26],
      [27, 43],
    ],
    '#d3e5df',
  );
  polygon(
    c,
    [
      [10, 53],
      [30, 52],
      [42, 65],
      [65, 62],
      [85, 42],
      [96, 88],
      [30, 88],
    ],
    '#304555',
  );
  polygon(
    c,
    [
      [31, 47],
      [44, 43],
      [50, 48],
      [59, 40],
      [66, 44],
      [52, 54],
      [38, 59],
    ],
    '#76a3ae',
  );
  for (let i = 0; i < 35; i++) {
    block(
      c,
      12 + random() * 70,
      18 + random() * 62,
      i % 4 === 0 ? 4 : 2,
      1,
      i % 3 === 0 ? '#d2e8e1' : '#456274',
    );
  }
  c.restore();
  path(c, core);
  c.lineJoin = 'bevel';
  c.lineWidth = 2;
  c.strokeStyle = '#283947';
  c.stroke();
}

export function makeSpaceSprite(
  kind: 'wreck' | 'asteroid' | 'comet',
  shape: number,
  seed: number,
  starter: boolean,
) {
  const resolution = kind === 'wreck' ? 3 : 1;
  const c = layer(spaceSpriteSize * resolution, spaceSpriteSize * resolution);
  c.scale(resolution, resolution);
  if (kind === 'wreck') wreckSprite(c, shape, seed);
  else if (kind === 'comet') cometSprite(c, seed);
  else rockSprite(c, shape, seed, starter);
  return c.canvas;
}
