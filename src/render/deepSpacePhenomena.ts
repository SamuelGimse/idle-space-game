import type {
  DeepSpaceContact,
} from '../sim/deepSpace.ts';
import type {
  FloorTile,
} from '../sim/ship.ts';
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

type EncounterContact = Extract<DeepSpaceContact, { kind: 'encounter' }>;

function observer(c: Surface, time: number, reduced: boolean): void {
  const pulse = 0.51 + Math.sin(time * 0.7) * 0.2;
  polygon(c, '#3a455b', [
    [-45, 0],
    [-15, -14],
    [39, -7],
    [49, 0],
    [39, 6],
    [-15, 13],
  ]);
  polygon(c, '#202635', [
    [-41, 0],
    [-15, -9],
    [39, -4],
    [46, 0],
    [39, 3],
    [-15, 9],
  ]);
  polygon(c, '#738088', [
    [-33, -1],
    [-11, -10],
    [39, -4],
    [27, -2],
    [-11, -6],
  ]);
  polygon(c, '#20252f', [
    [-3, -8],
    [9, -15],
    [27, -12],
    [36, 0],
    [24, 11],
    [9, 14],
    [-4, 7],
  ]);
  if (!reduced) halo(c, 20, 0, 19, '#94bdba', pulse * 0.45);
  oval(c, '#849a9b', 22, 0, 8, 4);
  oval(c, '#c4ded4', 23, 0, 5, 1.5);
  block(c, -32, 0, 6, 1, '#718b8c');
}

function fleet(c: Surface, contact: EncounterContact, point: FloorTile, radius: number): void {
  const random = generator(contact.seed);
  const sin = Math.sin(contact.heading);
  const cos = Math.cos(contact.heading);
  const count = Math.min(320, contact.groupSize);
  const width = c.canvas.width;
  const height = c.canvas.height;
  const nearby = 66;
  for (let index = 0; index < count; index++) {
    const distance = Math.sqrt(random());
    const angle = random() * Math.PI * 2;
    const localX = radius * distance * Math.cos(angle);
    const localY = 0.65 * radius * distance * Math.sin(angle);
    const x = point.x + localX * cos - localY * sin;
    const y = point.y + localX * sin + localY * cos;
    const size = Math.max(
      1.6,
      Math.min(nearby, radius * (0.013 + 0.016 * random()) * (index % 39 === 0 ? 3 : 1)),
    );
    if (x + size < 0 || x - size > width || y + size < 0 || y - size > height) continue;
    c.save();
    c.translate(x, y);
    c.rotate(contact.heading + ((index % 11) - 5) * 0.009);
    c.scale(size, size);
    polygon(c, index % 3 ? '#273440' : '#34333b', [
      [-0.94, -0.12],
      [-0.62, -0.3],
      [0.15, -0.28],
      [0.66, -0.16],
      [1, 0],
      [0.56, 0.19],
      [-0.25, 0.27],
      [-0.94, 0.13],
    ]);
    if (size >= 3) {
      stroke(c, '#565a68', 0.08, [
        [-0.72, -0.16],
        [0.12, -0.16],
        [0.65, -0.09],
      ]);
      polygon(c, '#3b4b55', [
        [-0.65, 0.12],
        [-0.5, 0.43],
        [-0.1, 0.38],
        [-0.23, 0.11],
      ]);
      if (index % 5 === 0)
        stroke(c, '#87564b', 0.05, [
          [0.27, -0.06],
          [0.54, -0.052],
        ]);
    }
    c.restore();
  }
}

function impossible(c: Surface, time: number): void {
  const shear = Math.sin(time * 0.33) * 4;
  polygon(c, '#33274d', [
    [-47, -13],
    [-30, -42],
    [3, -52],
    [41, -29],
    [50, 11],
    [33, 46],
    [-4, 53],
    [-38, 27],
  ]);
  polygon(c, '#7a72a5', [
    [-44, -12],
    [-29, -38],
    [-1, -48],
    [37, -26],
    [16, -17],
    [-6, -33],
    [-27, -26],
    [-37, -13 + shear],
  ]);
  polygon(c, '#505185', [
    [-44, -12],
    [-37, -13 + shear],
    [-4, 2],
    [19, -10],
    [20, -29],
    [38, -24],
    [35, 0],
    [5, 23],
    [-11, 16],
    [-42, 4],
  ]);
  polygon(c, '#9a73b6', [
    [-42, 4],
    [-24, 9],
    [0, 25],
    [37, 1],
    [45, 9],
    [33, 29],
    [2, 47],
    [-4, 37],
    [-34, 29],
  ]);
  polygon(c, '#191629', [
    [-26, -25],
    [-6, -31],
    [14, -19],
    [6, -9],
    [-6, -17],
    [-18, -16],
    [-5, -7],
    [-3, 1],
    [-34, -11],
  ]);
  polygon(c, '#1b182b', [
    [5, 20],
    [20, 8],
    [37, 0],
    [34, 16],
    [6, 33],
    [-10, 29],
  ]);
  stroke(c, '#b1a5d2', 1, [
    [-39, -14],
    [-20, -23],
    [-9, -21],
    [13, -8],
    [35, -24],
  ]);
  stroke(c, '#a8c5d9', 0.72, [
    [-32, 14],
    [-4, 29],
    [26, 12],
    [42, 11],
  ]);
  for (let index = 0; index < 6; index++) {
    block(c, -54 + index * 17, -21 + (index % 3) * 17 + shear, 12, 1.2, '#76639ab2');
  }
}

function sleepingGiant(c: Surface, contact: EncounterContact, time: number): void {
  const revealed = contact.state !== 'dormant';
  const breath = revealed ? Math.sin(time * 0.9) * 3 : 0;
  polygon(c, '#313541', [
    [-49, -1],
    [-40, -29],
    [-22, -40],
    [-1, -38],
    [8, -41],
    [22, -30],
    [38, -26],
    [50, -6],
    [44, 19],
    [12, 36 + breath],
    [-17, 33],
    [-38, 24],
  ]);
  polygon(c, '#5b5760', [
    [-47, -8],
    [-32, -29],
    [-20, -31],
    [-2, -21],
    [22, -28],
    [43, -15],
    [24, -5],
    [-3, -11],
    [-20, 0],
  ]);
  polygon(c, '#746164', [
    [-25, -33],
    [-21, -39],
    [-4, -34],
    [5, -36],
    [18, -27],
    [0, -24],
  ]);
  polygon(c, '#3f414e', [
    [12, -3],
    [44, -11],
    [46, 3],
    [28, 18],
    [3, 23],
    [-17, 16],
    [-34, 16],
  ]);
  stroke(c, '#8a716e', 1.6, [
    [-29, -17],
    [-13, -10],
    [-1, -12],
    [11, -6],
    [28, -7],
  ]);
  if (revealed) {
    for (let strand = 0; strand < 5; strand++) {
      const left = strand * 14 - 31;
      const sway = 7 * Math.sin(time * 0.7 + strand);
      stroke(c, '#303d48', 6, [
        [left, 18],
        [left + sway, 30],
        [left + sway + 6, 38 + breath],
        [left + sway - 8, 51 + breath - strand * 1.4],
      ]);
      stroke(c, '#688493', 1.5, [
        [left, 18],
        [left + sway, 30],
        [left + sway + 6, 38 + breath],
        [left + sway - 8, 51 + breath - strand * 1.4],
      ]);
    }
    oval(c, '#23232b', 22, -3, 11, 7);
    oval(c, '#b7916e', 24, -3, 7, 4);
    block(c, 26, -6, 1.5, 6, '#28282f');
    block(c, 24, -4, 2.5, 1.2, '#e8d7ab');
  }
}

function movingStars(c: Surface, time: number): void {
  const ripple = Math.sin(time * 0.28) * 3;
  polygon(c, '#020308', [
    [-65, -11],
    [-48, -25],
    [-22, -22],
    [9, -30],
    [40, -24],
    [61, -9],
    [51, 3],
    [40, 7 + ripple],
    [19, 21],
    [-13, 20],
    [-31, 29],
    [-46, 14],
    [-57, 11],
  ]);
  stroke(c, '#23233387', 0.52, [
    [-60, -13],
    [-48, -25],
    [-23, -23],
    [10, -30],
    [41, -24],
    [58, -12],
  ]);
  stroke(c, '#171a2677', 0.52, [
    [-45, 14],
    [-32, 29],
    [-13, 20],
    [17, 22],
    [40, 7 + ripple],
    [52, 3],
  ]);
}

function beacon(c: Surface, time: number, reduced: boolean): void {
  const sweep = time * 0.24;
  const power = 0.64 + Math.sin(time * 1.75) * 0.21;
  if (!reduced) {
    const distance = 50;
    const toX = distance * Math.cos(sweep);
    const toY = -24 + distance * Math.sin(sweep);
    const glow = c.createLinearGradient(0, -24, toX, toY);
    glow.addColorStop(0, '#d2dcb17f');
    glow.addColorStop(1, '#aed2ad00');
    c.save();
    c.globalAlpha = power;
    c.fillStyle = glow;
    c.beginPath();
    c.moveTo(0, -24);
    c.lineTo(toX - 0.15 * (toY + 24), toY + toX * 0.15);
    c.lineTo(toX + 0.15 * (toY + 24), toY - toX * 0.15);
    c.closePath();
    c.fill();
    c.restore();
  }
  polygon(c, '#303643', [
    [-28, 34],
    [-17, 21],
    [-16, 8],
    [-6, -18],
    [-8, -25],
    [-3, -35],
    [3, -35],
    [9, -25],
    [6, -18],
    [18, 10],
    [17, 23],
    [28, 34],
  ]);
  polygon(c, '#65727a', [
    [-11, 22],
    [-4, -13],
    [0, -17],
    [6, -16],
    [13, 21],
    [5, 29],
    [-7, 29],
  ]);
  block(c, -24, 26, 48, 4, '#605f61');
  block(c, -19, 23, 38, 3, '#9a8c77');
  block(c, -7, -26, 14, 7, '#91cdb5');
  block(c, -3, -24, 6, 3, '#e2eacb');
  for (let i = 0; i < 4; i++) block(c, -3, -10 + 7 * i, 6, 1, '#cab589');
  if (!reduced) halo(c, 0, -23, 11, '#d2e6b5', power);
}

function door(c: Surface): void {
  polygon(c, '#343546', [
    [-33, -42],
    [-25, -49],
    [25, -49],
    [34, -41],
    [34, 39],
    [25, 46],
    [-26, 46],
    [-34, 39],
  ]);
  polygon(c, '#070913', [
    [-20, -31],
    [-16, -34],
    [16, -34],
    [20, -30],
    [20, 31],
    [14, 36],
    [-15, 36],
    [-20, 32],
  ]);
  stroke(c, '#79787d', 1.8, [
    [-31, 38],
    [-31, -39],
    [-24, -46],
    [22, -46],
    [31, -39],
    [31, 39],
  ]);
  stroke(c, '#4f7e7d', 1.2, [
    [-24, 32],
    [-24, -33],
    [-17, -39],
    [17, -39],
    [24, -33],
    [24, 31],
  ]);
  stroke(c, '#666375', 2, [
    [-33, 35],
    [-26, 42],
    [25, 42],
    [33, 35],
  ]);
  for (let index = 0; index < 10; index++) {
    const y = -33 + index * 7;
    block(c, -30, y, 4, 1.5, index % 2 ? '#959078' : '#545364');
    block(c, 26, y, 4, 1.5, index % 2 ? '#959078' : '#545364');
  }
  for (let support = -1; support <= 1; support += 2) {
    const x = support * 34;
    polygon(c, '#252937', [
      [x, -22],
      [x + support * 12, -7],
      [x + support * 12, 26],
      [x, 34],
    ]);
    stroke(c, '#62616b', 1.4, [
      [x + support * 5, -12],
      [x + support * 10, -5],
      [x + support * 10, 22],
    ]);
  }
}

export function paintDeepEncounter(
  c: Surface,
  contact: EncounterContact,
  point: FloorTile,
  radius: number,
  time: number,
  reduced: boolean,
): void {
  if (contact.type === 'silentFleet') {
    fleet(c, contact, point, radius);
    return;
  }
  const detail = reduced ? 0 : time + contact.phase * 2;
  c.save();
  c.translate(point.x, point.y);
  c.rotate(contact.heading);
  c.scale(radius / 56, radius / 56);
  switch (contact.type) {
    case 'observer':
      observer(c, detail, reduced);
      break;
    case 'impossiblePlanet':
      impossible(c, detail);
      break;
    case 'sleepingGiant':
      sleepingGiant(c, contact, detail);
      break;
    case 'movingStars':
      movingStars(c, detail);
      break;
    case 'beacon':
      beacon(c, detail, reduced);
      break;
    case 'door':
      door(c);
      break;
    case 'echo':
    case 'ghostSignal':
    case 'transmission':
      break;
  }
  c.restore();
}
