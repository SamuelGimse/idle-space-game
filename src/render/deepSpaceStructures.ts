import type {
  megaStructureParts,
} from '../sim/megaStructures.ts';
import type {
  FloorTile,
} from '../sim/ship.ts';
import type {
  stellarObjectsInBounds,
} from '../sim/spaceBiomes.ts';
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

type Module = ReturnType<typeof megaStructureParts>[number];
type StellarObject = ReturnType<typeof stellarObjectsInBounds>[number];
type Palette = Module['palette'];

function ribs(c: Surface, color: string, span: number): void {
  for (let x = -44; x < 48; x += span) {
    stroke(c, color, 1.8, [
      [x - 5, -16],
      [x, -10],
      [x, 10],
      [x - 5, 16],
    ]);
  }
}

function mainDeck(c: Surface, { shell, shadow, light }: Palette): void {
  polygon(c, shadow, [
    [-50, -14],
    [-44, -20],
    [41, -20],
    [50, -13],
    [50, 12],
    [43, 19],
    [-41, 19],
    [-50, 12],
  ]);
  block(c, -46, -11, 92, 19, shell);
  block(c, -42, -15, 84, 2, light);
  block(c, -35, 10, 70, 2, shell);
  ribs(c, shadow, 12);
  for (let x = -40; x < 45; x += 9) block(c, x, -4, 5, 2, light);
}

function cathedral(c: Surface, { shell, shadow, light }: Palette): void {
  polygon(c, shadow, [
    [-50, 13],
    [-50, -10],
    [-38, -21],
    [-26, -16],
    [-12, -23],
    [6, -19],
    [21, -23],
    [38, -18],
    [50, -7],
    [50, 15],
    [33, 22],
    [-37, 22],
  ]);
  block(c, -47, 8, 94, 11, shell);
  for (let x = -37; x <= 41; x += 18) {
    polygon(c, shell, [
      [x - 8, 14],
      [x - 8, -10],
      [x, -20],
      [x + 7, -10],
      [x + 7, 14],
    ]);
    polygon(c, shadow, [
      [x - 5, 8],
      [x - 5, -7],
      [x, -13],
      [x + 4, -7],
      [x + 4, 8],
    ]);
    stroke(c, light, 1, [
      [x - 2, 8],
      [x - 2, -7],
      [x, -10],
      [x + 1.8, -7],
      [x + 1.8, 8],
    ]);
    block(c, x - 8, 15, 16, 1, light);
  }
}

function solarTruss(c: Surface, { shell, shadow, light }: Palette): void {
  polygon(c, shadow, [
    [-49, -7],
    [-34, -15],
    [-25, -15],
    [-18, -21],
    [13, -20],
    [20, -16],
    [45, -16],
    [49, 13],
    [27, 14],
    [21, 6],
    [2, 14],
    [-18, 16],
    [-41, 16],
  ]);
  for (let x = -41; x < 47; x += 14) {
    polygon(c, shell, [
      [x, -13],
      [x + 9, -17],
      [x + 15, 9],
      [x + 4, 13],
    ]);
    stroke(c, shadow, 1, [
      [x + 2, -6],
      [x + 11, -10],
    ]);
    stroke(c, light, 1, [
      [x + 3, -7],
      [x + 11, -11],
    ]);
    stroke(c, shadow, 1, [
      [x + 4, 1],
      [x + 14, -3],
    ]);
  }
  block(c, -48, 5, 94, 1, light);
}

function brokenShell(c: Surface, { shell, shadow, light }: Palette): void {
  polygon(c, shadow, [
    [-48, -12],
    [-36, -23],
    [29, -22],
    [45, -15],
    [50, 3],
    [41, 20],
    [-37, 22],
    [-50, 9],
  ]);
  polygon(c, shell, [
    [-48, -9],
    [-34, -20],
    [-16, -19],
    [-20, -10],
    [-15, -6],
    [-24, 17],
    [-37, 18],
    [-47, 4],
  ]);
  polygon(c, shell, [
    [-9, -19],
    [21, -21],
    [39, -13],
    [43, 7],
    [38, 18],
    [14, 18],
    [6, 10],
    [-13, 11],
    [-6, -7],
  ]);
  stroke(c, light, 1, [
    [-46, -7],
    [-33, -17],
    [-22, -16],
  ]);
  stroke(c, light, 1.4, [
    [-18, 8],
    [-10, -6],
    [-3, -11],
    [22, -13],
    [36, -8],
    [37, 4],
  ]);
  ribs(c, shadow, 16);
  block(c, 10, -7, 20, 10, shadow);
  block(c, 28, -7, 2, 10, light);
}

function station(c: Surface, { shell, shadow, light }: Palette): void {
  block(c, -50, -13, 100, 26, shadow);
  block(c, -50, -8, 100, 16, shell);
  block(c, -48, -9, 96, 1, light);
  for (let x = -45; x <= 43; x += 14) {
    block(c, x, -20, 4, 39, shell);
    block(c, x + 1, -20, 1, 7, light);
    block(c, x + 6, 0, 4, 2, shadow);
    block(c, x + 7, 0, 1.5, 1.2, light);
  }
}

function machine(c: Surface, { shell, shadow, light }: Palette): void {
  polygon(c, shadow, [
    [-50, -15],
    [-38, -20],
    [28, -20],
    [50, -12],
    [50, 11],
    [33, 20],
    [-37, 20],
    [-50, 11],
  ]);
  for (let x = -44; x < 48; x += 14) {
    block(c, x, -17, 8, 32, shell);
    block(c, x + 1, -15, 7, 3, light);
    block(c, x - 2, -3, 12, 7, light);
    block(c, x + 11, -9, 2, 18, shell);
  }
  block(c, -49, -2, 98, 5, shell);
  block(c, -43, -1, 86, 1, light);
}

function gateway(c: Surface, { shell, shadow, light }: Palette): void {
  polygon(c, shadow, [
    [-50, -17],
    [-37, -22],
    [36, -22],
    [50, -17],
    [50, 18],
    [39, 23],
    [-39, 23],
    [-50, 18],
  ]);
  block(c, -50, -10, 100, 20, shell);
  stroke(c, light, 1.4, [
    [-50, -5],
    [-35, -13],
    [-17, -13],
    [-8, -4],
    [9, -4],
    [19, -13],
    [36, -13],
    [50, -5],
  ]);
  stroke(c, shadow, 4, [
    [-50, 4],
    [-34, 14],
    [-17, 14],
    [-9, 7],
    [9, 7],
    [19, 14],
    [36, 14],
    [50, 4],
  ]);
  for (let x = -40; x < 42; x += 16) {
    stroke(c, light, 1, [
      [x, -1],
      [x + 2, 3],
      [x + 5, 1],
      [x + 7, 4],
    ]);
  }
}

function archive(c: Surface, { shell, shadow, light }: Palette): void {
  block(c, -50, -22, 100, 43, shadow);
  for (let x = -47; x <= 47; x += 13) {
    const shift = x % 4;
    block(c, x, -18 + shift, 9, 31 - shift, shell);
    block(c, x, -19 + shift, 10, 2, light);
    for (let y = -12 + shift; y <= 9; y += 6) {
      block(c, x + 2, y, 5, 2, shadow);
      block(c, x + 5, y, 2, 1, light);
    }
  }
  block(c, -48, 15, 96, 2, light);
}

function tissue(c: Surface, { shell, shadow, light }: Palette, time: number): void {
  const breath = 2 * Math.sin(time * 0.23);
  polygon(c, shadow, [
    [-50, -7],
    [-40, -15],
    [-14, -13],
    [9, -22],
    [37, -19],
    [50, -9],
    [49, 9],
    [32, 12],
    [11, 22],
    [-5, 14],
    [-26, 17],
    [-42, 13],
  ]);
  polygon(c, shell, [
    [-49, -3],
    [-32, -10],
    [-13, -4],
    [12, -14],
    [33, -10],
    [49, -4],
    [38, 5],
    [13, 11],
    [-1, 5],
    [-30, 10],
    [-43, 4],
  ]);
  stroke(c, light, 2, [
    [-43, 0],
    [-31, -4],
    [-10, 0],
    [11, -7],
    [35, -4],
    [43, 0],
  ]);
  for (let x = -37; x < 43; x += 10) {
    const curl = Math.sin(time + x * 0.62) * 0.5 + breath;
    stroke(c, shell, 2, [
      [x - 2, -3],
      [x, -10],
      [x + 9, -12 + curl],
      [x + 8, -18 + curl],
    ]);
    stroke(c, light, 0.65, [
      [x, 2],
      [x + 3, 5],
      [x + 6, 4],
      [x + 4, 9 + curl],
    ]);
  }
}

function landingPoint(c: Surface, { shell, shadow, light }: Palette, time: number): void {
  block(c, -31, -17, 62, 34, shadow);
  block(c, -27, -14, 54, 28, shell);
  block(c, -19, -10, 38, 20, shadow);
  for (let start = -1; start <= 1; start += 2) {
    polygon(c, light, [
      [start * 22, -7],
      [start * 13, 0],
      [start * 22, 7],
      [start * 26, 7],
      [start * 17, 0],
      [start * 26, -7],
    ]);
  }
  c.globalAlpha = 0.72 + 0.28 * Math.sin(time * 2);
  block(c, -31, -16, 6, 3, light);
  block(c, 25, -16, 6, 3, light);
  block(c, -31, 13, 6, 3, light);
  block(c, 25, 13, 6, 3, light);
  c.globalAlpha = 1;
}

function ruin(c: Surface, { shell, shadow, light }: Palette): void {
  polygon(c, shadow, [
    [-47, -3],
    [-36, -17],
    [-21, -11],
    [-16, 0],
    [4, 1],
    [3, 13],
    [-32, 16],
    [-44, 9],
  ]);
  polygon(c, shell, [
    [-42, -3],
    [-34, -14],
    [-24, -10],
    [-19, -2],
    [-26, 4],
    [-38, 4],
  ]);
  polygon(c, shadow, [
    [11, 0],
    [22, -13],
    [33, -10],
    [38, -4],
    [49, 1],
    [38, 7],
    [19, 9],
  ]);
  polygon(c, shell, [
    [18, -1],
    [24, -8],
    [33, -7],
    [37, -1],
    [28, 5],
    [21, 5],
  ]);
  block(c, -8, -7, 6, 3, shell);
  block(c, 32, -2, 2, 1.5, light);
}

export function paintDeepStructure(
  c: Surface,
  module: Module,
  point: FloorTile,
  zoom: number,
  time: number,
  reduced: boolean,
): void {
  const far = module.width * zoom < 34 || module.height * zoom < 11;
  const width = Math.max(3, module.width * zoom);
  const height = Math.max(2, module.height * zoom);
  time = reduced ? 0 : time;
  c.save();
  c.translate(point.x, point.y);
  c.rotate(module.angle);
  if (far && module.role !== 'dock') {
    const { shell, shadow, light } = module.palette;
    block(c, -width / 2, -height / 2, width, height, module.role === 'wreck' ? shadow : shell);
    if (height > 4 && width > 8 && module.role !== 'wreck') {
      block(c, -width / 2 + 1, -height / 2 + 1, width - 2, 1, light);
    }
    c.restore();
    return;
  }
  const palette = module.palette;
  c.scale(width / 100, height / 48);
  if (module.role === 'dock') landingPoint(c, palette, time);
  else if (module.role === 'wreck') ruin(c, palette);
  else if (
    module.role === 'core' &&
    (module.kind === 'orbitalRing' || module.kind === 'dysonRemnant')
  ) {
    oval(c, palette.shadow, 0, 0, 47, 22);
    oval(c, palette.shell, -3, -1, 39, 21);
    stroke(c, palette.light, 1.6, [
      [-43, 3],
      [-32, -12],
      [-14, -20],
      [11, -20],
      [27, -16],
    ]);
    if (module.kind === 'dysonRemnant' && !reduced) halo(c, -3, -1, 47, palette.light, 0.48);
  } else {
    switch (module.kind) {
      case 'orbitalRing':
        mainDeck(c, palette);
        break;
      case 'stellarCathedral':
        cathedral(c, palette);
        break;
      case 'dysonRemnant':
        solarTruss(c, palette);
        break;
      case 'hollowPlanet':
        brokenShell(c, palette);
        break;
      case 'infiniteStation':
        station(c, palette);
        break;
      case 'worldEngine':
        machine(c, palette);
        break;
      case 'ancientGateway':
        gateway(c, palette);
        break;
      case 'theArchive':
        archive(c, palette);
        break;
      case 'livingMegastructure':
        tissue(c, palette, time);
        break;
    }
    if (module.role === 'rib') ribs(c, palette.shadow, 18);
  }
  c.restore();
}

export function paintStellarObject(
  c: Surface,
  object: StellarObject,
  point: FloorTile,
  radius: number,
  reduced: boolean,
): void {
  const { x, y } = point;
  if (object.kind === 'gravityLens') {
    c.save();
    c.translate(x, y);
    c.rotate(-0.32);
    oval(c, '#03050ad9', 0, 0, radius * 0.52, radius * 0.47);
    for (let index = 0; index <= 2; index++) {
      c.beginPath();
      c.ellipse(
        0,
        0,
        (0.62 + index * 0.15) * radius,
        (0.28 + index * 0.085) * radius,
        0,
        0.02,
        5.7 - index * 0.43,
      );
      c.strokeStyle = object.color;
      c.globalAlpha = 0.62 - index * 0.16;
      c.lineWidth = Math.max(0.8, radius * (0.023 - index * 0.005));
      c.stroke();
    }
    c.restore();
    if (!reduced) halo(c, x, y, radius * 1.2, object.color, 0.17);
    return;
  }

  const light = c.createRadialGradient(x - radius * 0.15, y - radius * 0.28, 0, x, y, radius);
  light.addColorStop(0, '#f7f2e2');
  light.addColorStop(0.49, object.color);
  light.addColorStop(1, object.color + '7a');
  c.save();
  c.beginPath();
  c.arc(x, y, radius, 0, Math.PI * 2);
  c.clip();
  c.fillStyle = light;
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  if (radius > 20) {
    const random = generator(Math.floor(Math.abs(object.position.x)));
    c.globalAlpha = 0.17;
    for (let index = 0; index < 73; index++) {
      const angle = random() * Math.PI * 2;
      const offset = 0.95 * Math.sqrt(random()) * radius;
      const size = Math.max(1, radius * (0.016 + 0.05 * random()));
      block(
        c,
        x + Math.cos(angle) * offset,
        y + Math.sin(angle) * offset,
        size * 1.7,
        size,
        index % 3 ? '#f9dba1' : '#5c313b',
      );
    }
  }
  c.restore();
  if (!reduced) halo(c, x, y, radius * 1.48, object.color, 0.25);
}
