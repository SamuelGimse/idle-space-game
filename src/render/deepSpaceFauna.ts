import type {
  DeepSpaceContact,
} from '../sim/deepSpace.ts';
import type {
  FloorTile,
} from '../sim/ship.ts';
import {
  faunaArtRadius,
  serpentSection,
} from '../sim/spaceFauna.ts';
import {
  oval,
  polygon,
  stroke,
} from './deepSpaceShapes.ts';
import {
  block,
  generator,
  halo,
  type Surface,
} from './pixels.ts';

type FaunaContact = Extract<DeepSpaceContact, { kind: 'fauna' }>;

const twoPi = Math.PI * 2;

function jellyfish(c: Surface, group: FaunaContact, time: number): void {
  const random = generator(group.seed);
  const count = Math.min(13, group.groupSize);
  for (let index = 0; index < count; index++) {
    const angle = random() * twoPi;
    const distance = count === 1 ? 0 : 37 * Math.sqrt(random());
    const held = group.sampling && index === 0;
    const pulse = time + index * 1.43;
    const flatten = 1 + 0.17 * Math.sin(pulse);
    c.save();
    if (!held)
      c.translate(Math.cos(angle) * distance + Math.sin(pulse) * 3, Math.sin(angle) * distance);
    c.scale(flatten * 0.62, 0.62);
    // Illuminated inner tissue shows through the soft bell.
    polygon(c, '#346580cb', [
      [-18, 0],
      [-16, -8],
      [-10, -14],
      [2, -16],
      [13, -11],
      [17, -5],
      [18, 4],
      [7, 10],
      [-11, 7],
    ]);
    polygon(c, '#8ddaccbb', [
      [-17, 0],
      [-10, -9],
      [1, -11],
      [11, -7],
      [15, -3],
      [2, -5],
      [-8, -4],
    ]);
    polygon(c, '#d4f1dbb5', [
      [-16, 1],
      [-6, 4],
      [5, 6],
      [15, 2],
      [12, 7],
      [3, 10],
      [-11, 7],
    ]);
    for (let thread = 0; thread < 5; thread++) {
      const x = thread * 5 - 10;
      const sway = 5 * Math.sin(pulse + thread);
      stroke(c, thread % 2 ? '#64bcbd9c' : '#a8dfcbad', thread % 2 ? 1.3 : 2, [
        [x, 7],
        [x + sway * 0.39, 14],
        [x + sway, 22],
        [x + sway - 4, 30 - thread],
      ]);
    }
    c.restore();
  }
}

function voidRay(c: Surface, time: number): void {
  const sweep = Math.sin(time * 1.3) * 7;
  polygon(c, '#182936', [
    [47, 0],
    [34, -8],
    [19, -15],
    [-7, -24],
    [-35, -38 + sweep],
    [-20, -9],
    [-24, 0],
    [-19, 9],
    [-35, 38 - sweep],
    [-3, 23],
    [16, 13],
    [34, 7],
  ]);
  polygon(c, '#405c71', [
    [39, -1],
    [20, -10],
    [-7, -20],
    [-32, -34 + sweep],
    [-16, -9],
    [-8, -2],
    [12, 3],
  ]);
  polygon(c, '#52677b', [
    [30, 3],
    [11, 15],
    [-6, 19],
    [-31, 34 - sweep],
    [-19, 11],
    [-9, 5],
  ]);
  polygon(c, '#85a3ad', [
    [35, -2],
    [18, -7],
    [0, -7],
    [-14, 0],
    [1, 3],
    [20, 2],
  ]);
  stroke(c, '#558798', 2, [
    [-15, 1],
    [-25, 0],
    [-36, Math.sin(time) * 5],
    [-49, 1 + Math.sin(time + 2) * 7],
  ]);
  for (let i = 0; i < 4; i++) {
    block(c, 2 - i * 6, -11 - 2 * i, 2, 1, '#90c9c6');
    block(c, -i * 5, 11 + 2 * i, 2, 1, '#70a4b0');
  }
  block(c, 26, -3, 3, 1.4, '#ebdda6');
}

function crawler(c: Surface, time: number, hull: boolean): void {
  const shell = hull ? '#664956' : '#5b4d8a';
  const vein = hull ? '#dc9c86' : '#a59fdf';
  const shadow = hull ? '#2d242e' : '#221c3d';
  for (const sign of [-1, 1]) {
    for (let leg = 0; leg < 4; leg++) {
      const x = 18 - leg * 13;
      const stride = Math.sin(time * 5 + leg * 2 + sign * 2) * 7;
      stroke(c, shadow, 6, [
        [x, sign * 6],
        [x + stride, sign * 22],
        [x - 8 + stride, sign * (27 + leg)],
      ]);
      stroke(c, vein, 1.7, [
        [x, sign * 6],
        [x + stride, sign * 22],
        [x - 8 + stride, sign * (27 + leg)],
      ]);
    }
  }
  polygon(c, shadow, [
    [-35, -6],
    [-21, -17],
    [7, -15],
    [27, -9],
    [36, 1],
    [21, 12],
    [-12, 16],
    [-29, 9],
  ]);
  polygon(c, shell, [
    [-33, -5],
    [-18, -15],
    [6, -13],
    [20, -7],
    [15, 7],
    [-11, 11],
    [-25, 6],
  ]);
  if (!hull) {
    polygon(c, '#b4e0e8', [
      [-24, -10],
      [-19, -26],
      [-7, -33],
      [0, -20],
      [-3, -4],
    ]);
    polygon(c, vein, [
      [-8, -29],
      [4, -15],
      [-3, -4],
      [-14, -18],
    ]);
    polygon(c, '#61afb6', [
      [3, -12],
      [10, -29],
      [20, -19],
      [18, -5],
    ]);
    polygon(c, '#d2c1f0', [
      [-25, -10],
      [-20, -17],
      [-15, -10],
      [-17, 0],
    ]);
  } else {
    for (let i = 0; i < 5; i++)
      stroke(c, vein, 1.5, [
        [-23 + i * 8, -10],
        [-21 + i * 8, 6],
      ]);
  }
  block(c, 24, -3, 4, 2, hull ? '#f0bb79' : '#d2fafa');
}

function colony(
  c: Surface,
  contact: FaunaContact,
  time: number,
  hull: boolean,
  radius: number,
): void {
  const count = Math.min(radius < 13 ? 1 : 6, contact.groupSize);
  const random = generator(contact.seed);
  for (let index = 0; index < count; index++) {
    const angle = index * 2.39996;
    const distance = index === 0 ? 0 : 27 * Math.sqrt(index / count);
    c.save();
    c.translate(Math.cos(angle) * distance, Math.sin(angle) * distance);
    c.rotate((random() - 0.5) * 0.77);
    const scale = count === 1 ? 1 : index === 0 ? 0.57 : 0.36 + random() * 0.12;
    c.scale(scale, scale);
    crawler(c, time + index * 1.4, hull);
    c.restore();
  }
}

function whale(c: Surface, time: number): void {
  const roll = Math.sin(time * 1.1) * 5;
  polygon(c, '#1e3547', [
    [48, -2],
    [42, -12],
    [30, -17],
    [8, -19],
    [-12, -14],
    [-34, -3 + roll],
    [-47, -12 + roll],
    [-46, 4 + roll],
    [-50, 18 + roll],
    [-34, 11 + roll],
    [-10, 12],
    [8, 20],
    [28, 16],
    [43, 8],
  ]);
  polygon(c, '#465c86', [
    [45, -2],
    [37, -12],
    [24, -16],
    [3, -16],
    [-20, -9],
    [-35, 0 + roll],
    [-18, 3],
    [2, 6],
    [21, 4],
    [42, 3],
  ]);
  polygon(c, '#697eab', [
    [-4, -7],
    [11, -12],
    [31, -12],
    [43, -5],
    [35, -1],
    [12, -2],
  ]);
  polygon(c, '#b7a6c4', [
    [-17, 5],
    [4, 8],
    [22, 9],
    [42, 4],
    [35, 10],
    [21, 14],
    [3, 13],
  ]);
  polygon(c, '#37465f', [
    [6, 3],
    [21, 6],
    [14, 15],
    [-10, 31 + roll],
    [-1, 18],
  ]);
  polygon(c, '#61758e', [
    [5, 6],
    [13, 9],
    [-5, 22 + roll],
    [-12, 27 + roll],
    [-3, 14],
  ]);
  polygon(c, '#66778f', [
    [-34, 1 + roll],
    [-45, -8 + roll],
    [-42, 5 + roll],
    [-47, 15 + roll],
    [-34, 8 + roll],
  ]);
  stroke(c, '#a2b5ce', 1, [
    [42, 5],
    [26, 8],
    [12, 6],
  ]);
  block(c, 34, -3, 3, 2, '#ecdc9f');
  for (let index = 0; index < 7; index++) {
    const x = index * 6 - 14;
    const y = -9 + (x * x) / 225;
    block(c, x, y, 1.8, 1.4, '#b9ceee');
  }
}

function lanterns(c: Surface, group: FaunaContact, time: number, reduced: boolean): void {
  const random = generator(group.seed);
  const count = Math.max(1, Math.min(60, group.groupSize));
  for (let index = 0; index < count; index++) {
    const radius = 46 * Math.sqrt(random());
    const angle = random() * twoPi + time * (0.085 - radius * 0.0004);
    const held = group.sampling && index === 0;
    const x = held ? 0 : radius * Math.cos(angle);
    const y = held ? 0 : radius * Math.sin(angle) * 0.7;
    const intensity = 0.32 + (reduced ? 0.38 : (0.5 + 0.5 * Math.sin(time * 2 + index)) * 0.66);
    const large = index % 10 === 0;
    if (large && !reduced) halo(c, x, y, 7, '#e6d97d', 0.34 * intensity);
    c.globalAlpha = intensity;
    block(c, x - 1, y, large ? 4 : 2, large ? 3 : 1.8, index % 4 ? '#efd29b' : '#a0e5b8');
  }
}

function serpent(c: Surface, time: number, large: boolean): void {
  const pieces = large ? 30 : 24;
  for (let part = pieces; part >= 0; part--) {
    const { x, y, girth } = serpentSection(part, time, large);
    const skin = large ? '#29474b' : '#58517c';
    const plates = large ? '#6d9290' : '#a394b0';
    oval(c, skin, x, y, girth * 1.11, girth);
    if (part % (large ? 2 : 3) === 0) {
      polygon(c, large ? '#335d63' : '#534778', [
        [x + girth / 2, y],
        [x - girth * 0.8, y - girth * 1.8],
        [x - girth, y + 1],
      ]);
      oval(
        c,
        plates,
        x - 1,
        y - girth * 0.48,
        Math.max(1, girth * 0.28),
        Math.max(0.7, girth * 0.15),
      );
    }
    if (large && part % 2 === 0)
      stroke(c, '#80b2a3', 0.8, [
        [x - girth * 0.7, y + 2],
        [x, y + girth * 0.5],
        [x + girth * 0.55, y + 4],
      ]);
    if (part === 0) {
      polygon(c, large ? '#577d79' : '#9083a4', [
        [x - girth * 1.6, y - girth * 0.42],
        [x + girth * 0.78, y - girth * 0.63],
        [x + girth, y - 1],
        [x + girth * 0.38, y + girth * 0.28],
        [x - girth, y + girth * 0.67],
      ]);
      if (large) {
        stroke(c, '#95bba5', 0.9, [
          [x + 8, y + 3],
          [x + 11, y + 13],
          [x + 0, y + 21],
          [x - 13, y + 23],
        ]);
        stroke(c, '#6c9c8e', 1.15, [
          [x + 8, y - 9],
          [x + 4, y - 21],
          [x - 16, y - 30],
        ]);
      }
      block(c, x + girth * 0.4, y - 3, 2, 2.3, large ? '#cadcb8' : '#bfecdc');
    }
  }
}

export function paintDeepFauna(
  c: Surface,
  contact: FaunaContact,
  point: FloorTile,
  radius: number,
  time: number,
  reduced: boolean,
): void {
  const detail = reduced || contact.sampling ? contact.phase * twoPi : time + contact.phase * twoPi;
  c.save();
  c.translate(point.x, point.y);
  c.rotate(contact.heading);
  c.scale(radius / faunaArtRadius, radius / faunaArtRadius);
  switch (contact.type) {
    case 'jellyfish':
      jellyfish(c, contact, detail);
      break;
    case 'voidRay':
      voidRay(c, detail);
      break;
    case 'crystalCrawler':
      colony(c, contact, detail, false, radius);
      break;
    case 'starWhale':
      whale(c, detail);
      break;
    case 'lanternSwarm':
      lanterns(c, contact, detail, reduced);
      break;
    case 'hullParasite':
      colony(c, contact, detail * (contact.state === 'attached' ? 0.42 : 1), true, radius);
      break;
    case 'nebulaSerpent':
    case 'leviathan':
      serpent(c, detail, contact.type === 'leviathan');
      break;
  }
  c.restore();
}
