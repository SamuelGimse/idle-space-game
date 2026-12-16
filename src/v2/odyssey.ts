import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import {
  mergeGeometries,
} from 'three/addons/utils/BufferGeometryUtils.js';

import {
  spaceFraction,
} from '../sim/spaceCoordinates.ts';
import {
  designs,
  outline,
} from './designs.ts';
import {
  type Facility,
  type Level,
  type Machine,
  machine,
  type Room,
} from './equipment.ts';
import {
  metalFinish,
  metalUV,
} from './finish.ts';
import {
  flies,
  type FlightTool,
  type Miner,
  miners,
  starter,
} from './miners.ts';
type P = [number, number, number];
import {
  type Bay,
  bayPoint,
  heldAbove,
} from './layout.ts';
const pi = Math.PI;
const dark = metalFinish(0x252630, 0.6, 0.48);
const graphite = metalFinish(0x46444a, 0.48, 0.55);
const steel = metalFinish(0x9d9c99, 0.67, 0.39);
const ceramic = metalFinish(0xa29e92, 0.19, 0.64);
const rust = metalFinish(0x924929, 0.57, 0.39);
const brass = metalFinish(0xcf9040, 0.63, 0.31);
const glass = new MeshPhysicalMaterial({
  color: 0x061423,
  metalness: 0.48,
  roughness: 0.09,
  clearcoat: 1,
  envMapIntensity: 1.15,
  side: DoubleSide,
});
const amber = new MeshBasicMaterial({ color: 0xffb86b });
const cold = new MeshBasicMaterial({ color: 0xb7e5f3 });
const wrapped = metalFinish(0xb3afa6, 0.12, 0.8);
const foil = metalFinish(0xce8933, 0.79, 0.44);
const twoSides = [-1, 1];

function texture(n: number, paint: (x: number, y: number) => number[]) {
  const pixels = new Uint8ClampedArray(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) pixels.set([...paint(x, y), 255], (y * n + x) * 4);
  const map = new DataTexture(new Uint8Array(pixels.buffer), n, n);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}
// Long crinkles interrupted by small diagonal folds in the foil blankets.
const folds = texture(256, (x, y) => {
  const u = (x * pi) / 128,
    v = (y * pi) / 128;
  const a = Math.sin(u * 12 + 2 * Math.cos(v * 3)),
    b = Math.sin(v * 8 - u * 5 + Math.cos(u * 6)),
    c = Math.sin(25 * u + 14 * v + 3 * Math.sin(6 * v));
  const n = 132 + 47 * a + 28 * c - 71 * Math.abs(b) + 25 * spaceFraction(x, y, 87);
  return [n, n, n];
});
folds.repeat.set(3, 3);
foil.bumpMap = folds;
foil.bumpScale = 0.87;
wrapped.bumpMap = folds;
wrapped.bumpScale = 0.25;
const cellMap = texture(256, (x, y) => {
  const edge = x % 64 < 2 || y % 32 < 2,
    contact = x % 16 === 0;
  const brightness = spaceFraction(x >> 6, y >> 5, 54) * 14 + (contact ? 22 : 0);
  return edge ? [88, 93, 114] : [9 + brightness, 14 + brightness, 38 + brightness];
});
cellMap.colorSpace = SRGBColorSpace;
const solarGlass = Array.from(
  { length: 8 },
  (_, i) =>
    new MeshPhysicalMaterial({
      color: i % 2 ? 0xd2d7eb : 0x656b87,
      map: cellMap,
      metalness: 0.35,
      roughness: 0.66 - Math.floor(i / 2) * 0.025,
      clearcoat: 0.06,
      clearcoatRoughness: 0.57,
      specularIntensity: 0.18,
      envMapIntensity: 0.33 + Math.floor(i / 2) * 0.08,
      side: DoubleSide,
    }),
);

// Static parts are batched once by finish and shared across installations.
const cache = new Map<string, Group>();
function assembly(key: string, build: (parts: Workshop) => void) {
  let group = cache.get(key);
  if (!group) {
    const parts = new Workshop();
    build(parts);
    group = parts.finish();
    group.name = key;
    cache.set(key, group);
  }
  return group.clone();
}
class Workshop {
  batches = new Map<Material, BufferGeometry[]>();
  add(m: Material, geometry: BufferGeometry, x = 0, y = 0, z = 0, keepUV = false) {
    const geo = geometry.index ? geometry.toNonIndexed() : geometry;
    geo.translate(x, y, z);
    if (!keepUV) metalUV(geo);
    const list = this.batches.get(m) ?? [];
    list.push(geo);
    this.batches.set(m, list);
  }
  finish() {
    const group = new Group();
    for (const [m, list] of this.batches) {
      const mesh = new Mesh(mergeGeometries(list), m);
      mesh.castShadow = !m.transparent;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
  line(m: Material, r: number, ...points: P[]) {
    const path = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
    this.add(m, new TubeGeometry(path, points.length === 2 ? 1 : points.length * 3, r, 6));
  }
  box(m: Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    this.add(m, new BoxGeometry(w, h, d), x, y, z);
  }
  ball(m: Material, x: number, y: number, z: number, w: number, h = w, d = h) {
    this.add(m, new SphereGeometry(1, 24, 16).scale(w, h, d), x, y, z);
  }
  barrel(m: Material, x: number, y: number, z: number, len: number, r: number, end = r) {
    this.add(m, new CylinderGeometry(end, r, len, 48).rotateZ(-pi / 2), x, y, z);
  }
  rim(m: Material, x: number, y: number, z: number, r: number, t: number) {
    this.add(m, new TorusGeometry(r, t, 7, 48).rotateY(pi / 2), x, y, z);
  }
  disc(m: Material, x: number, y: number, z: number, r: number, h: number) {
    this.add(m, new CylinderGeometry(r, r, h, 32).rotateX(pi / 2), x, y, z);
  }
}

// The forward pressure vessel has an actual aperture. Glazing covers only
// the opening, so the pilot, consoles and lamps remain visible through it.
const windshield = new MeshPhysicalMaterial({
  color: 0x8b9397,
  clearcoat: 1,
  roughness: 0.14,
  transparent: true,
  opacity: 0.2,
  depthWrite: false,
  side: DoubleSide,
  envMapIntensity: 0.36,
});
function bridgeShell(p: Workshop) {
  const radius = (x: number) => 72 - (x - 109) * 0.45;
  const polar = (x: number, a: number, offset = 0): P => [
    x,
    Math.sin(a) * (radius(x) + offset),
    Math.cos(a) * (radius(x) + offset),
  ];
  function span(m: Material, x: number, u: number, a: number, b: number) {
    const vertices: number[] = [];
    for (let j = 0; j < 48; j++) {
      const f = a + (j * (b - a)) / 48,
        t = f + (b - a) / 48;
      vertices.push(
        ...polar(x, f),
        ...polar(u, f),
        ...polar(u, t),
        ...polar(x, f),
        ...polar(u, t),
        ...polar(x, t),
      );
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    g.computeVertexNormals();
    p.add(m, g);
  }
  span(wrapped, 109, 118, 0, pi * 2);
  span(wrapped, 118, 191, 0.85, 2 * pi - 0.85);
  span(wrapped, 191, 209, 0, 2 * pi);
  span(windshield, 118, 191, -0.85, 0.85);
  for (const a of [-0.85, -0.47, 0.47, 0.85]) {
    p.line(graphite, 2, polar(118, a), polar(191, a));
    p.line(steel, 0.85, polar(118, a, 1.8), polar(191, a, 1.8));
  }
  for (const x of [118, 191]) {
    p.rim(graphite, x, 0, 0, radius(x), 2.4);
    p.rim(steel, x - 0.8, 0, 0, radius(x) + 2, 0.75);
    for (const a of [-0.8, -0.4, 0, 0.4, 0.8]) p.ball(brass, ...polar(x, a, 2), 1.7);
  }
  for (const s of twoSides) {
    p.line(amber, 0.72, polar(124, s * 0.81, -2), polar(179, s * 0.81, -2));
    p.line(steel, 0.64, polar(129, s * 0.52, 0.25), polar(158, s * 0.52, 0.25));
  }
}
export function odyssey() {
  return assembly('Outer skin', (p) => {
    // White insulated command cone and docking collar.
    p.barrel(graphite, 87, 0, 0, 22, 64, 74);
    p.barrel(wrapped, 101, 0, 0, 17, 74, 72);
    bridgeShell(p);
    for (const [x, r, t, m] of [
      [80, 66, 3, dark],
      [85, 70, 2, steel],
      [92, 74, 2, dark],
      [97, 74, 1.3, steel],
      [111, 71, 1, steel],

      [193, 34.4, 1, steel],
      [205, 29, 1.2, dark],
    ] as const)
      p.rim(m, x, 0, 0, r, t);
    for (let i = 0; i < 16; i++) {
      const a = (pi * 2 * i) / 16;
      const at = (x: number, r: number): P => [x, r * Math.sin(a), r * Math.cos(a)];
      if (i >= 3 && i <= 13)
        p.line(
          i % 4 === 0 ? steel : graphite,
          i % 4 === 0 ? 1.05 : 0.52,
          at(109, 72.5),
          at(209, 27.5),
        );
      p.line(steel, 2.4, at(78, 66), at(94, 75), at(109, 73));
      p.ball(brass, ...at(113, 71), 1.9);
      p.ball(dark, ...at(194, 34.4), 1.25);
    }
    for (const s of twoSides) {
      p.box(dark, 101, 48 * s, 56, 10, 13, 5);
      p.box(ceramic, 101, 48 * s, 59, 8, 11, 2);
      p.line(rust, 0.94, [97, 55 * s, 51], [122, 51 * s, 42], [151, 43 * s, 31], [194, 26 * s, 21]);
    }
    p.barrel(dark, 217, 0, 0, 20, 27, 21);
    for (const x of [211, 215, 221, 227]) p.rim(steel, x, 0, 0, 26 - (x - 211) * 0.32, 1.3);
    p.barrel(glass, 229, 0, 0, 6, 17);
    p.rim(graphite, 232, 0, 0, 17, 1.5);
    // Open backbone. Two foil-covered vessels sit below the diagonals.
    p.barrel(dark, -28, 0, 0, 213, 23);
    p.barrel(steel, -110, 0, 0, 64, 29, 37);
    for (const s of twoSides) {
      const y = s * 30;
      p.barrel(foil, 6, y, 13, 76, 24);
      for (const x of [-32, 44]) p.ball(foil, x, y, 13, 18, 24, 24);
      for (const x of [-25, 27]) {
        p.rim(dark, x, y, 13, 24, 1.4);
        p.rim(steel, x + 1, y, 13, 24, 0.8);
      }
      for (let j = 0; j < 5; j++) p.rim(brass, -18 + j * 9, y, 13, 24, 0.25);
      p.barrel(steel, 63, y, 14, 12, 8);
      p.ball(ceramic, 71, 44 * s, 21, 8, 9, 19);
      p.barrel(dark, -105, s * 29, 8, 77, 12);
      p.barrel(steel, -124, s * 28, 16, 28, 12);
      p.box(graphite, -87, s * 36, 24, 34, 20, 22);
      p.box(ceramic, -87, s * 36, 36, 32, 19, 3);
      for (let j = 0; j < 7; j++) p.box(dark, -99 + j * 4, s * 36, 38, 2, 12, 1.5);
      for (let j = 0; j < 3; j++)
        p.line(
          j === 0 ? rust : steel,
          1.25,
          [-155, s * (15 + j * 5), 23],
          [-123, s * (13 + j * 5), 42],
          [-85, s * (12 + j * 4), 39],
          [-55, s * (12 + j * 4), 34],
          [57, s * (9 + j * 4), 39],
          [86, s * (23 + j * 4), 52],
        );
      p.line(steel, 2.35, [-143, s * 28, 10], [-54, s * 46, 14], [84, s * 63, 14]);
      p.line(steel, 2, [-139, s * 18, 29], [-39, s * 32, 44], [80, s * 45, 51]);
      for (let j = 0; j < 4; j++) {
        const x = -139 + j * 55;
        p.line(
          steel,
          1.55,
          [x, s * (18 + j * 7), 29 + j * 6],
          [x + 26, s * (34 + j * 8), 14],
          [x + 55, s * (25 + j * 7), 35 + j * 6],
        );
        p.ball(steel, x, s * (18 + j * 7), 30 + j * 6, 4);
        p.ball(dark, x, s * (18 + j * 7), 33 + j * 6, 1.7);
      }
    }
    p.line(steel, 2, [-135, 0, 31], [-39, 0, 48], [79, 0, 63]);
    p.line(rust, 1.8, [-142, 5, 31], [-101, 5, 44], [-55, 5, 49], [64, 5, 57], [78, 8, 64]);
    for (const s of twoSides) {
      for (let i = 0; i < 3; i++) {
        const y = (6 + i * 5) * s;
        p.line(
          i === 0 ? rust : steel,
          1.2,
          [-158, y, 22],
          [-145, y, 37],
          [-119, y, 42],
          [-103, y, 36],
        );
        p.rim(dark, -114 + i * 9, 0, 0, 31 + i * 0.2, 0.75);
      }
      p.line(
        rust,
        2,
        [-168, s * 12, 11],
        [-156, 32 * s, 32],
        [-129, 37 * s, 39],
        [-113, 33 * s, 36],
        [-101, 28 * s, 27],
      );
      p.line(
        steel,
        1.4,
        [-139, s * 20, 29],
        [-77, s * 17, 47],
        [-58, s * 43, 33],
        [13, s * 38, 43],
        [62, s * 13, 59],
      );
      for (const x of [-61, -32, 1, 42, 67]) {
        p.ball(steel, x, 0, 54 + x * 0.135, 2.3);
        p.line(graphite, 0.9, [x, 0, 54 + x * 0.135], [x + 14, s * 14, 48 + x * 0.135]);
      }
    }
    p.barrel(graphite, -146, 0, 0, 25, 32, 38);
    for (const x of [-153, -146, -138]) p.rim(steel, x, 0, 0, 35 + (x + 146) * 0.35, 1.6);
  });
}
export function antenna() {
  return assembly('Directional antenna', (p) => {
    p.line(steel, 1.8, [-94, 31, 24], [-91, 62, 52]);
    p.add(
      steel,
      new SphereGeometry(16, 32, 8, 0, 2 * pi, 0, 1.4).scale(1, 0.26, 1).rotateX(0.94),
      -91,
      64,
      53,
    );
    p.add(ceramic, new TorusGeometry(15.8, 0.85, 6, 32).rotateX(-0.63), -91, 64, 53);
    p.line(brass, 0.72, [-91, 64, 53], [-91, 74, 65]);
    p.ball(dark, -91, 74, 65, 2);
  });
}

// Every efficiency tier unfolds three more sections, keeping the root hinge on the mast.
const panelFolds = (cells: number) => 5 + 3 * cells;
export function panelCenter(index: number, cells: number, center = 131) {
  const halfWidth = panelFolds(cells) * 9;
  return {
    x: -47 + (index % 2 ? -1 : 1) * (7 + halfWidth),
    y: center + Math.floor(index / 2) * 63,
  };
}
function blanket(cells: number) {
  return assembly('Photovoltaic blanket ' + cells, (p) => {
    const span = panelFolds(cells),
      step = 18;
    for (let i = 0; i < span; i++) {
      const x = (i - (span - 1) / 2) * step;
      const tilt = i % 2 ? 0.47 : -0.47;
      const m = solarGlass[cells * 2 + (i % 2)] ?? solarGlass[0];
      if (!m) continue;
      const face = new PlaneGeometry(step / Math.cos(tilt), 56).rotateY(tilt);
      p.add(m, face, x, 0, 0, true);
      const dz = (Math.tan(tilt) * step) / 2;
      for (const s of twoSides) {
        p.line(steel, 0.53, [x - step / 2, s * 28, dz], [x + step / 2, s * 28, -dz]);
        p.ball(brass, x - step / 2, s * 28, dz, 0.96);
      }
      p.line(i % 2 ? steel : graphite, 0.37, [x - step / 2, -28, dz], [x - step / 2, 28, dz]);
      if (i % 2 === 0) for (let j = 0; j < cells; j++) p.box(cold, x, -24 + j * 3, 3, 2, 0.8, 0.5);
    }
    for (const s of twoSides) p.line(steel, 0.96, [s * span * 9, -30, -2], [s * span * 9, 30, -2]);
  });
}
export function solarWing(level: Level, center = 131) {
  const assemblyRoot = new Group();
  assemblyRoot.name = 'Solar wing';
  const frame = assembly('Array support ' + level.solar + ' ' + center, (p) => {
    for (const s of twoSides) {
      p.line(steel, 1.9, [-49 + s * 17, 27, -8], [-47 + s * 5, 91, -8], [-47, center, 4]);
      p.line(dark, 1, [-49 + s * 10, 33, -9], [-47 + s * 5, 89, -9]);
    }
    for (let i = 0; i <= Math.floor(level.solar / 2); i++) {
      const y = panelCenter(i * 2, level.cells, center).y;
      if (i) p.line(steel, 2.4, [-47, y - 63, 4], [-47, y, 4]);
      p.barrel(steel, -47, y, 4, 17, 4);
      p.box(graphite, -47, y, 5, 9, 11, 9);
      p.box(ceramic, -47, y, 10, 8, 10, 2);
      p.ball(brass, -47, y, 12, 2);
    }
  });
  assemblyRoot.add(frame);
  for (let i = 0; i <= level.solar; i++) {
    const { x, y } = panelCenter(i, level.cells, center),
      panel = blanket(level.cells);
    panel.scale.y = 0.55 + 0.15 * level.cells;
    panel.position.set(x, y, 4);
    assemblyRoot.add(panel);
  }
  return assemblyRoot;
}
export const exhaustX = -239;
const bell = dark.clone();
bell.side = DoubleSide;
export function propulsion(level: number) {
  return assembly('Odyssey main drive ' + level, (p) => {
    const radius = level ? 29 + level : 44;
    const offsets = level ? [-39, 39] : [0];
    for (const y of offsets) {
      p.barrel(graphite, -166, y, 0, 43, 19, 23);
      p.rim(steel, -157, y, 0, 23, 2);
      p.rim(brass, -175, y, 0, 20, 1.7);
      p.line(steel, 5, [-171, y, 0], [-143, y * 0.54, 0]);
      p.line(rust, 2, [-189, y, 15], [-174, y, 26], [-148, y * 0.8, 27], [-128, y * 0.7, 21]);
      for (const s of twoSides) {
        p.line(steel, 2, [-189, y + s * 12, 0], [-166, y + s * 26, 5], [-145, y * 0.6 + s * 19, 8]);
        p.ball(steel, -169, y + s * 17, 13, 8);
      }
      p.add(
        bell,
        new CylinderGeometry(14, radius, 54, 48, 1, true).rotateZ(-pi / 2),
        exhaustX + 27,
        y,
        0,
      );
      p.barrel(dark, -185, y, 0, 2, 14);
      for (let i = 0; i <= 19; i++) {
        const a = i / 19;
        p.rim(
          i === 0 || i === 19 ? steel : graphite,
          exhaustX + 54 * a,
          y,
          0,
          radius + (14 - radius) * a,
          i === 0 ? 1.3 : 0.45,
        );
      }
      for (let i = 0; i < level; i++) p.rim(brass, -184 + i * 4, y, 0, 18 + i * 0.45, 0.85);
    }
  });
}
function machineCover(id: Machine, level: number) {
  return assembly('Module ' + id + ' ' + level, (p) => {
    p.barrel(ceramic, 0, 0, 0, 48, 19);
    p.ball(wrapped, 23, 0, 0, 10, 19, 19);
    p.ball(wrapped, -23, 0, 0, 10, 19, 19);
    for (const x of [-21, 21]) p.rim(graphite, x, 0, 0, 19, 1.8);
    if (id === 'smelter') {
      p.box(graphite, 0, 0, 19, 34, 21, 5);
      for (let j = 0; j < level; j++) {
        const x = (j - (level - 1) / 2) * 10;
        for (let k = 0; k < 4; k++) p.box(amber, x, k * 4 - 6, 22, 7, 1.6, 0.9);
      }
    } else if (id === 'press') {
      for (const s of twoSides) {
        p.disc(dark, s * 9, 0, 18, 9, 5);
        p.disc(steel, s * 9, 0, 21, 6, 2);
        p.disc(cold, s * 9, 0, 22.3, 2, 1);
      }
    } else {
      p.barrel(foil, 0, 0, 18, 28, 8);
      for (const x of [-11, 0, 11]) p.rim(graphite, x, 0, 18, 8, 1);
    }
  });
}
function facility(id: Facility, tier: number, inside: boolean) {
  return assembly('Facility ' + id + ' ' + tier + ' ' + inside, (p) => {
    const z = inside ? 4 : 20;
    if (!inside) {
      p.barrel(wrapped, 0, 0, 0, 49, 19);
      for (const s of twoSides) {
        p.ball(steel, s * 24, 0, 0, 8, 18.8, 18.8);
        p.rim(graphite, s * 21, 0, 0, 19, 2.3);
        p.rim(id === 'workshop' ? rust : brass, s * 17, 0, 0, 19, 0.7);
      }
    }
    p.box(dark, 0, 0, z - 1, 43, 24, 4);
    for (const s of twoSides) p.line(steel, 1, [-22, s * 12, z + 2], [22, s * 12, z + 2]);
    for (let j = 0; j < tier; j++) p.box(amber, -15 + j * 5, 12, z + 3, 3, 1.7, 1);
    if (id === 'lab') {
      for (const x of [-13, 0, 13]) {
        p.disc(steel, x, 0, z + 3, 6, 4);
        p.disc(x === 0 ? amber : cold, x, 0, z + 8, 4.6, 7);
        p.disc(graphite, x, 0, z + 12, 5.6, 2);
        p.disc(glass, x, 0, z + 13, 3.8, 1);
        for (const s of twoSides) p.disc(brass, x + s * 4.8, 0, z + 8, 0.5, 8);
      }
    } else if (id === 'workshop') {
      p.barrel(steel, 0, 0, z + 5, 10, 6);
      p.box(cold, 0, 0, z + 11, 7, 2, 1);
      for (const s of twoSides) {
        p.disc(rust, 16 * s, 4 * s, z + 4, 5, 5);
        p.line(brass, 1.9, [16 * s, 4 * s, z + 5], [14 * s, -6 * s, z + 15], [6 * s, 0, z + 12]);
        p.ball(graphite, 14 * s, -6 * s, z + 15, 3.2);
        p.ball(amber, 6 * s, 0, z + 12, 1.4);
      }
    } else if (id === 'observatory') {
      p.disc(steel, 0, 0, z + 4, 10, 7);
      p.ball(graphite, 0, 0, z + 9, 13, 13, 4);
      p.add(ceramic, new TorusGeometry(12, 1, 6, 32), 0, 0, z + 11);
      for (const s of twoSides) p.line(steel, 0.6, [0, 12 * s, z + 11], [0, 0, z + 18]);
      p.ball(cold, 0, 0, z + 18, 1.4);
      for (const x of [-17, 17]) p.box(foil, x, 0, z + 4, 6, 19, 4);
    } else if (id === 'hangar') {
      p.barrel(ceramic, 0, 0, z + 7, 23, 5);
      p.ball(foil, 12, 0, z + 7, 4, 5, 5);
      for (const x of [-14, -7, 8]) p.rim(graphite, x, 0, z + 7, 5.3, 1.5);
      for (const s of twoSides) p.box(steel, -3, s * 8, z + 7, 16, 4, 3);
    } else {
      for (const x of [-13, 0, 13])
        for (const s of twoSides) {
          p.box(x === 0 ? rust : brass, x, 5 * s, z + 5, 12, 9, 9);
          for (const d of twoSides) p.box(graphite, x + 3 * d, 5 * s, z + 10, 1.2, 9, 1);
        }
    }
  });
}
export function plant(level: Level, slots: (Room | null)[], bays: Bay[], design = 0) {
  const group = new Group();
  group.name = 'Service modules';
  for (const [i, id] of slots.entries()) {
    if (i < 2 && !id && !bays.slice(2).some((b) => b.root === i)) continue;
    const vertical = heldAbove(bays, i);
    const { x, y, z } = bayPoint(i, design, bays);
    const pod = assembly('Lock ' + i + ' ' + !!id + ' ' + vertical + ' ' + Math.sign(y), (p) => {
      if (vertical) {
        for (const side of twoSides) {
          for (const x of [-19, 19]) p.line(steel, 2.4, [x, side * 14, -10], [x, side * 14, -51]);
          p.line(brass, 1.2, [-19, side * 14, -13], [19, side * 14, -46]);
        }
        p.disc(graphite, 0, 0, -30, 11, 38);
      } else {
        p.box(dark, 0, Math.sign(y) * -20, -3, 25, 36, 20);
        for (const s of twoSides) p.line(steel, 2, [s * 20, 0, 0], [s * 17, -Math.sign(y) * 43, 0]);
      }
      if (!id) {
        p.barrel(wrapped, 0, 0, 0, 59, 22);
        for (const a of [-30, 30]) p.rim(steel, a, 0, 0, 22, 2);
      }
    });
    pod.name = 'Lock ' + i;
    pod.position.set(x, y, z);
    group.add(pod);
    if (id) {
      const m = machine(id) ? machineCover(id, level[id]) : facility(id, level[id], false);
      m.position.set(x, y, z + 2);
      group.add(m);
    }
  }
  if (!design)
    group.add(
      assembly('Power unit ' + level.reactor + ' / ' + level.magnet, (p) => {
        for (let i = 0; i < level.reactor; i++) {
          const x = -124 + i * 8;
          p.barrel(steel, x, 0, 36, 5, 13);
          p.rim(cold, x, 0, 36, 13, 0.7);
        }
        for (let i = 0; i < Math.min(5, level.magnet); i++)
          p.rim(rust, 210 + i * 4, 0, 0, 29 - i * 1.1, 1.7);
      }),
    );
  return group;
}

export function cargoLock(tier: number) {
  const level = Math.min(4, tier);
  return assembly('Freight lock ' + level, (p) => {
    p.box(graphite, -42, -67, 0, 47, 55, 11);
    for (const s of twoSides) {
      const x = -42 + s * 24;
      p.barrel(steel, x, -44, 11, 6, 7);
      p.line(steel, 2.4, [x, -34, 21], [x, -63, 14], [x, -92, 12]);
      p.line(rust, 1.1, [x + 3 * s, -51, 12], [x + 3 * s, -90, 11]);
      p.box(wrapped, x, -72, 13, 6, 27, 7);
      p.ball(amber, x, -88, 14, 2);
    }
    for (let i = 0; i < level; i++) p.box(cold, -53 + i * 7, -90, 7, 4, 2, 1);
  });
}
export function cargoCraft(tier: number, service = false) {
  const level = Math.min(4, tier);
  return assembly(service ? 'Mechanical tender' : 'Courier ' + level, (p) => {
    const r = 12 + level;
    p.barrel(wrapped, -1, 0, 0, 26, r);
    p.barrel(ceramic, 16, 0, 0, 13, r, 7);
    p.barrel(glass, 23, 0, 0, 4, 6);
    for (const x of [-13, 9]) p.rim(graphite, x, 0, 0, r, 1.4);
    p.barrel(graphite, -22, 0, 0, 11, 9, 4);
    p.rim(steel, -27, 0, 0, 9, 0.8);
    p.rim(rust, -16, 0, 0, 8, 1.1);
    p.box(glass, 15, 0, r - 2, 6, 10, 2);
    for (const s of twoSides) {
      p.barrel(service ? rust : foil, -2, s * r, 0, 19, 3);
      p.line(steel, 0.85, [-16, s * 7, 6], [-11, s * r, 4], [10, s * r, 4], [16, s * 7, 5]);
      p.ball(service ? amber : cold, 8, s * r, 4, 1.5);
    }
    for (let i = 0; i < level; i++) p.rim(brass, -8 + i * 4, 0, 0, r, 0.9);
    if (service) {
      for (const s of twoSides) {
        p.box(dark, -4, s * 17, 1, 22, 6, 9);
        p.line(steel, 1.5, [5, s * 16, 3], [21, s * 23, 4], [30, s * 21, 4]);
        p.ball(amber, 30, s * 21, 4, 2);
      }
    }
  });
}
export function extractor(id: Miner | undefined, tier: number) {
  const level = Math.min(4, tier);
  const tool = id ? miners[id] : starter;
  const index = id ? Object.keys(miners).indexOf(id) + 1 : 0;
  return assembly(tool.name + ' ' + level, (p) => {
    const glow = new MeshBasicMaterial({ color: tool.color });
    p.disc(graphite, 0, 0, 1, 14, 4);
    p.disc(steel, 0, 0, 4, 11, 3);
    if (id && flies(id)) {
      for (let i = 0; i < level; i++) p.disc(brass, -8, -6 + i * 3, 15, 0.95, 2);
      if (id === 'drone' || id === 'bomb') {
        p.disc(dark, 0, 0, 9, 11, 7);
        for (const s of twoSides) {
          p.box(steel, 2, s * 10, 12, 21, 4, 8);
          p.box(glow, 6, s * 10, 16.2, 7, 1, 1);
        }
        if (id === 'bomb') {
          p.ball(rust, 0, 0, 12, 8);
          p.rim(brass, 0, 0, 12, 8, 1.2);
        } else for (const s of twoSides) p.box(foil, 0, 4 * s, 13, 13, 5, 4);
      } else if (id === 'saw' || id === 'vortex') {
        p.disc(graphite, 0, 0, 10, 12, 9);
        p.add(steel, new TorusGeometry(10, 1.5, 6, 32), 0, 0, 15);
        for (let i = 0; i < 8; i++) {
          const a = (i * pi) / 4;
          p.disc(id === 'saw' ? brass : glow, 11 * Math.cos(a), 11 * Math.sin(a), 17, 2, 3);
        }
        p.disc(glow, 0, 0, 16, 5, 3);
      } else {
        const spread = id === 'seeker' ? 7 : id === 'bounce' ? 5 : 4;
        p.box(graphite, -3, 0, 10, 16, 19, 9);
        for (const s of twoSides) {
          p.barrel(
            id === 'dart' ? rust : steel,
            9,
            s * spread,
            12,
            id === 'dart' ? 32 : 24,
            id === 'seeker' ? 4.9 : 2.5,
          );
          p.rim(brass, 12, s * spread, 12, id === 'seeker' ? 5 : 2.7, 1);
          p.barrel(glow, 17, s * spread, 12, 3, id === 'seeker' ? 5 : 2.7);
        }
        if (id === 'bounce') p.ball(glow, 12, 0, 12, 4);
        if (id === 'pellet') p.barrel(brass, 16, 0, 12, 19, 2);
      }
      return;
    }
    p.barrel(wrapped, 1, 0, 10, 16, 8);
    p.rim(dark, 7, 0, 10, 8, 1);
    p.ball(foil, -7, 0, 10, 6, 7, 7);
    const lenses = 1 + (index % 3);
    for (let i = 0; i < lenses; i++) {
      const y = (i - (lenses - 1) / 2) * 7;
      const end = 20 + Math.floor(index / 3) * 3 + level;
      p.barrel(graphite, (end + 6) / 2, y, 11, end - 6, 3.5);
      p.rim(steel, end - 1, y, 11, 3.6, 0.94);
      p.barrel(glow, end + 1, y, 11, 3, 2.7);
    }
    for (const s of twoSides) p.line(steel, 1, [-8, 6 * s, 9], [3, 10 * s, 14], [15, 9 * s, 11]);
    for (let i = 0; i < level; i++) p.barrel(brass, 10 + i * 2.2, 0, 11, 1.3, 4 + lenses * 1.55);
    p.box(glow, 0, 0, 18, 4, 6, 1);
  });
}

function perimeter(p: Workshop, points: [number, number][], height: number) {
  for (const [i, [x, y]] of points.entries()) {
    const next = points[(i + 1) % points.length];
    if (!next) continue;
    const [u, v] = next;
    p.line(graphite, 3.4, [x, y, 4], [u, v, 4]);
    p.line(steel, 1.8, [x, y, height], [u, v, height]);
    p.line(rust, 0.8, [x, y, height - 3], [u, v, height - 3]);
    p.disc(dark, x, y, height, 3, 2);
    p.disc(steel, x, y, height + 1.4, 1.6, 1.2);
  }
}
function livingDeck() {
  return assembly('Odyssey cabin frame', (p) => {
    const path = outline(designs[0]);
    perimeter(p, path, 8);
    // Tapered pressure shell with an exposed pipe chase inside each gunwale.
    for (const [i, [x, y]] of path.entries()) {
      const next = path[(i + 1) % path.length];
      if (!next) continue;
      const [u, v] = next;
      const length = Math.hypot(x - u, y - v),
        angle = Math.atan2(v - y, u - x);
      p.add(graphite, new BoxGeometry(length, 3, 8).rotateZ(angle), (x + u) / 2, (y + v) / 2, 5.4);
      if (x > 95 || u > 95) continue;
      p.line(brass, 0.72, [x, y, 10.5], [u, v, 10.5]);
    }
    for (const s of twoSides) {
      const y = 51 * s;
      for (const x of [-16, 12, 40, 66]) {
        p.line(steel, 1.6, [x, y - 6 * s, 4], [x, y, 14], [x + 3, y, 16]);
        p.box(graphite, x, y, 15, 8, 4, 4);
        p.box(amber, x, y, 17.2, 4, 1.7, 0.6);
      }
      p.line(
        rust,
        1.2,
        [-59, 47 * s, 9],
        [-24, y, 11],
        [31, y, 12],
        [69, 54 * s, 14],
        [83, 61 * s, 14],
      );
      p.line(
        steel,
        1.05,
        [-59, 47 * s, 12],
        [-24, y, 15],
        [31, y, 16],
        [69, 54 * s, 18],
        [83, 61 * s, 18],
      );
      for (const x of [-71, -15, 12, 69]) {
        p.box(graphite, x, s * 15, 6, 14, 5, 9);
        for (let j = -2; j <= 2; j++) p.box(steel, x + 2.4 * j, s * 15, 10.8, 0.7, 4, 1);
      }
    }
    for (const s of twoSides) {
      // Reinforced bridge, pilot instruments and the rear service rack.
      p.line(
        ceramic,
        2.4,
        [78, s * 62, 11],
        [94, s * 72, 12],
        [110, s * 70, 12],
        [175, s * 41, 12],
        [207, s * 26, 12],
        [229, s * 19, 12],
      );
      p.line(glass, 3.6, [126, s * 58, 9], [163, s * 42, 9], [196, s * 28, 9]);
      p.line(cold, 0.7, [141, s * 52, 14], [155, s * 46, 14]);
      p.line(steel, 2, [87, s * 69, 11], [87, s * 16, 11]);
      p.disc(brass, 87, 16 * s, 11, 3, 3);
      p.line(amber, 1, [91, s * 54, 15], [91, s * 40, 15]);
      p.line(steel, 1.6, [-100, s * 42, 10], [-86, s * 13, 10]);
      p.line(steel, 1.6, [-86, s * 13, 10], [87, s * 16, 10]);
      for (const x of [-71, -42, 42, 70]) {
        p.box(dark, x, 13 * s, 10, 19, 4, 5);
        p.box(amber, x, 13 * s, 13, 13, 1, 1);
      }
      for (const x of [-143, -135, -127, -119, -111]) p.box(steel, x, s * 31, 7, 4, 10, 8);
      p.line(
        rust,
        1.7,
        [-150, s * 18, 9],
        [-137, s * 25, 11],
        [-107, s * 24, 11],
        [-97, s * 14, 8],
      );
    }
    for (const s of twoSides) {
      const x = 29 + s * 14;
      p.box(dark, x, 33, 6, 25, 29, 8);
      p.box(ceramic, x, 33, 10, 23, 27, 4);
      p.box(s > 0 ? rust : graphite, x, 28, 13, 22, 18, 5);
      p.ball(wrapped, x, 43, 14, 9, 4, 3);
      for (const side of twoSides) {
        p.line(
          steel,
          1.1,
          [x + side * 11.6, 19, 7],
          [x + side * 11.6, 23, 15],
          [x + side * 11.6, 45, 16],
        );
        p.box(steel, x + side * 9, 28, 15.8, 1, 18, 0.85);
      }
      for (let j = 0; j < 4; j++)
        p.box(s > 0 ? brass : steel, x, 23 + 3.6 * j, 15.65, 15, 0.34, 0.43);
      p.box(graphite, x, 47, 14, 20, 4, 9);
      p.box(amber, x, 45, 18, 13, 1.6, 1.4);
    }
    for (const x of [-82, -64, -7]) {
      p.box(dark, x, 31, 6, 17, 22, 10);
      p.box(x === -64 ? rust : steel, x, 31, 12, 15, 19, 4);
      for (const s of twoSides) p.box(graphite, x + 4 * s, 31, 15, 1.5, 19, 2);
      p.box(dark, x, 31, 15, 6, 9, 2);
      p.box(steel, x, 31, 16, 4, 6, 1);
      p.box(brass, x, 24, 15.5, 5, 2, 1);
    }
    p.line(steel, 1.7, [-67, -23, 13], [-16, -23, 13]);
    for (const s of twoSides)
      p.line(graphite, 3.2, [-42 + s * 24, -24, 13], [-42 + s * 24, -79, 13]);
    p.box(amber, -42, -24, 14.9, 18, 2, 2);
    p.barrel(foil, 7, -32, 8, 17, 9);
    p.ball(foil, -1, -32, 8, 6, 9, 9);
    p.ball(foil, 15, -32, 8, 6, 9, 9);
    for (const x of [1, 13]) p.rim(graphite, x, -32, 8, 9.4, 1.4);
    for (const x of [61, 73]) {
      p.barrel(steel, x, -33, 10, 10, 13);
      for (const s of twoSides) p.rim(graphite, x + s * 3, -33, 10, 13.4, 1);
      p.box(amber, x, -34, 24, 3, 6, 1);
    }
    p.line(rust, 1.6, [17, -34, 9], [22, -45, 11], [41, -48, 10], [62, -48, 15], [68, -41, 17]);
  });
}
// Cutaway view of the working parts inside each pressure vessel.
function productionLine(id: Machine, level: number) {
  const machine = assembly('Machine ' + id + ' ' + level, (p) => {
    p.box(graphite, 0, 0, 5, 44, 23, 6);
    p.box(dark, 0, 0, 9, 37, 21, 3);
    for (const s of twoSides) {
      p.line(steel, 1.2, [-21, 11 * s, 11], [21, 11 * s, 11]);
      p.box(steel, 21 * s, 0, 9, 5, 17, 6);
      for (let i = -2; i <= 2; i++) p.box(dark, 21 * s, i * 3, 12.5, 4, 1, 1);
      p.line(rust, 1.1, [s * 24, -7, 6], [s * 26, 0, 8], [s * 25, 9, 10], [s * 20, 11, 12]);
    }
    if (id === 'smelter') {
      for (let i = 0; i < level; i++) {
        const x = (i - (level - 1) / 2) * 12;
        p.disc(steel, x, 0, 13, 6, 6);
        p.disc(rust, x, 0, 16, 5, 2);
        p.disc(amber, x, 0, 17, 3.7, 1);
      }
    } else if (id === 'press') {
      for (const s of twoSides) {
        p.box(brass, s * 13, 0, 12, 3, 15, 4);
        p.box(steel, s * 8, 0, 13, 6, 16, 5);
        p.box(graphite, s * 7, 0, 16, 2, 16, 2);
      }
    } else {
      for (const s of twoSides) {
        p.disc(steel, s * 13, 0, 13, 5, 5);
        p.disc(brass, s * 13, 0, 16, 3, 2);
        p.line(steel, 1.5, [s * 13, 0, 17], [s * 7, 7 * s, 18], [s * 3, 3 * s, 19]);
      }
    }
  });
  const rotor = assembly('Drive ' + id, (p) => {
    if (id === 'press') {
      p.box(rust, 0, 0, 14, 6, 6, 4);
      p.box(amber, 0, 0, 16, 4, 2, 1);
    } else if (id === 'assembly') {
      p.disc(glass, 0, 0, 13, 7, 4);
      for (let i = 0; i < 3; i++)
        p.disc(cold, Math.cos((2 * pi * i) / 3) * 4, Math.sin((2 * pi * i) / 3) * 4, 16, 1.5, 1);
    } else {
      p.box(steel, 0, 0, 18, 1.5, 19, 1.5);
      p.box(amber, 0, 0, 19, 0.8, 12, 1);
    }
  });
  machine.add(rotor);
  return machine;
}

export function machinery(level: Level, slots: (Room | null)[], bays: Bay[], design = 0) {
  const group = new Group();
  if (!design) {
    group.add(livingDeck());
    group.add(
      assembly('Reactor ' + level.reactor, (p) => {
        p.disc(dark, -126, 0, 6, 24, 9);
        p.disc(steel, -126, 0, 12, 21, 3);
        for (let j = 0; j < 12; j++) {
          const x = -126 + Math.cos((j * pi) / 6) * 18,
            y = Math.sin((j * pi) / 6) * 18;
          p.disc(j < level.reactor * 2 ? brass : graphite, x, y, 15, 4, 5);
        }
        p.disc(dark, -126, 0, 15, 14, 5);
        p.disc(cold, -126, 0, 18, 11, 2);
        p.disc(glass, -126, 0, 20, 9, 2);
        p.disc(cold, -126, 0, 22, 5, 3);
      }),
    );
  }
  for (const [i, id] of slots.entries()) {
    if (i < 2 && !id && !bays.slice(2).some((b) => b.root === i)) continue;
    const vertical = heldAbove(bays, i);
    const { x, y, z } = bayPoint(i, design, bays);
    const room = assembly('Room ' + i + ' ' + vertical + ' ' + Math.sign(y), (p) => {
      const s = Math.sign(y);
      const half = i === 2 ? 22 : 19;
      const outline: [number, number][] = [
        [-24, -half],
        [24, -half],
        [32, -11],
        [32, 11],
        [24, half],
        [-24, half],
        [-32, 11],
        [-32, -11],
      ];
      if (!vertical) p.box(graphite, 0, -s * 26, -2, 24, 42, 5);
      p.box(dark, 0, 0, -2, 60, half * 2 - 4, 6);
      perimeter(p, outline, 9);
      if (vertical) {
        for (const side of twoSides) {
          for (const x of [-22, 22]) {
            p.line(graphite, 2.1, [x, side * 15, -2], [x, side * 15, -53]);
            p.line(brass, 0.7, [x - 2, side * 15, -2], [x - 2, side * 15, -53]);
          }
          p.line(steel, 1.1, [-22, side * 15, -49], [22, side * 15, -8]);
          p.line(steel, 1.1, [22, side * 15, -49], [-22, side * 15, -8]);
          p.box(amber, 0, side * 17, 8, 12, 1.3, 2);
        }
        p.disc(steel, -23, 0, 2, 6, 2);
        p.disc(dark, -23, 0, 3, 5, 2);
        for (let j = -2; j <= 2; j++) p.box(brass, -23, j * 2, 4, 7, 0.8, 0.6);
        return;
      }
      // Raised threshold bridges both coamings, with illuminated guide strips.
      p.box(graphite, 0, -s * 24, 9.5, 20, 20, 3);
      for (let y = 16; y <= 32; y += 4) p.box(dark, 0, -s * y, 11.25, 17, 1, 0.8);
      for (const side of twoSides) p.box(amber, side * 9, -s * 24, 12, 1, 12, 1);
      for (const side of twoSides) {
        p.line(steel, 2.2, [side * 12, -s * half, 8], [side * 12, -s * 38, 8]);
        p.box(amber, side * 20, s * (half - 1), 10, 8, 1.6, 1.8);
      }
    });
    room.name = 'Room ' + i;
    room.position.set(x, y, z);
    room.userData.bay = i;
    group.add(room);
    if (!id) continue;
    const device = machine(id) ? productionLine(id, level[id]) : facility(id, level[id], true);
    device.name = 'Machine ' + id;
    device.position.set(x, y, z);
    device.userData.bay = i;
    group.add(device);
  }
  return group;
}

export function cockpit() {
  return assembly('Flight controls', (p) => {
    p.box(graphite, 151, 0, -2, 78, 69, 4);
    p.disc(dark, 126, 0, 6, 11, 10);
    p.box(rust, 125, 0, 11, 14, 18, 9);
    p.box(steel, 119, 0, 16, 4, 19, 12);
    p.box(dark, 121, 0, 17, 4, 18, 14);
    p.box(rust, 122, 0, 22, 5, 13, 7);
    for (const s of twoSides) {
      p.box(graphite, 128, 10 * s, 10, 18, 3, 14);
      p.box(steel, 130, s * 10, 18, 13, 3, 2);
      p.box(cold, 134, s * 10, 19.5, 3, 1.5, 1);
      // Avionics cabinets and hard lines either side of the operator.
      const angle = -s * 0.39;
      for (let j = 0; j < 3; j++) {
        const x = 105 + j * 15,
          y = s * (51 - j * 6);
        p.add(graphite, new BoxGeometry(14, 14, 13).rotateZ(angle), x, y, 9);
        p.add(steel, new BoxGeometry(12, 12, 2).rotateZ(angle), x, y, 16);
        p.add(glass, new BoxGeometry(10, 9, 1.4).rotateZ(angle), x, y, 17.6);
        for (let k = -1; k <= 1; k++) {
          p.add(
            k === 1 ? amber : cold,
            new BoxGeometry(4 + ((j + k + 1) % 3), 0.74, 0.7).rotateZ(angle),
            x + k * s,
            y + k * 2.2,
            18.6,
          );
        }
      }
      p.line(
        rust,
        1.5,
        [93, 32 * s, 9],
        [102, 40 * s, 11],
        [126, 31 * s, 11],
        [153, 25 * s, 9],
        [167, 19 * s, 9],
      );
      p.line(
        steel,
        1.25,
        [93, 28 * s, 9],
        [102, 36 * s, 11],
        [126, 27 * s, 11],
        [153, 21 * s, 9],
        [167, 15 * s, 9],
      );
      p.line(graphite, 4, [158, s * 33, 9], [172, s * 25, 11], [185, s * 11, 9]);
      p.line(steel, 1.8, [158, s * 33, 14], [172, s * 25, 15], [185, s * 11, 13]);
    }
    for (let j = 0; j < 5; j++) {
      const x = 192 + j * 5;
      p.box(graphite, x, 0, 5, 4, 35 - j * 4, 6);
      p.box(steel, x, 0, 8.4, 1.2, 28 - j * 4, 1);
    }
    for (const s of twoSides) {
      p.line(wrapped, 2.5, [117, s * 44, 9], [170, s * 28, 9], [191, s * 22, 9]);
      p.line(amber, 1.2, [126, s * 38, 12], [157, s * 30, 12]);
      for (let j = 0; j < 4; j++) {
        const x = 162 + 5 * j;
        p.box(graphite, x, s * (28 - 4 * j), 9, 10, 8, 12);
        p.box(glass, x, s * (28 - 4 * j), 16, 8, 6, 2);
        p.box(j === 0 ? amber : cold, x, s * (28 - 4 * j), 17.5, 3, 0.85, 1);
      }
    }
    p.box(dark, 180, 0, 6, 14, 18, 10);
    p.box(steel, 181, 0, 12, 11, 17, 4);
    p.box(glass, 181, 0, 15, 9, 14, 3);
    for (let j = -2; j <= 2; j++) p.box(cold, 181, j * 2.3, 17, j % 2 ? 4 : 7, 0.75, 1);
  });
}

export function flyingModel(kind: FlightTool) {
  return assembly('Mining flight ' + kind, (p) => {
    const glow = new MeshBasicMaterial({ color: miners[kind].color });
    switch (kind) {
      case 'drone':
        p.disc(graphite, 0, 0, 0, 9, 10);
        p.disc(steel, 0, 0, 5, 7, 2);
        p.disc(dark, 0, 0, 7, 5, 2);
        p.disc(glow, 2, 0, 9, 2.8, 2);
        for (const s of twoSides) {
          p.barrel(wrapped, -2, s * 8, 0, 14, 3);
          p.barrel(glow, -10, s * 8, 0, 3, 2);
          p.line(brass, 1.4, [3, s * 6, 3], [11, s * 9, 3], [15, s * 4, 3]);
          p.ball(cold, 15, s * 4, 3, 1.6);
        }
        break;
      case 'saw':
      case 'vortex':
        p.disc(graphite, 0, 0, 0, 10, 4);
        for (let i = 0; i < 12; i++) {
          const a = (i * pi) / 6;
          p.line(
            kind === 'saw' ? steel : glow,
            1.6,
            [9 * Math.cos(a), 9 * Math.sin(a), 0],
            [14 * Math.cos(a + 0.2), 14 * Math.sin(a + 0.2), 0],
          );
        }
        p.disc(glow, 0, 0, 3, 6, 2);
        p.disc(dark, 0, 0, 5, 3, 3);
        break;
      case 'bomb':
      case 'bounce': {
        const r = kind === 'bomb' ? 10 : 6;
        p.ball(kind === 'bomb' ? rust : glow, 0, 0, 0, r);
        for (const s of twoSides)
          p.rim(kind === 'bomb' ? glow : steel, s * r * 0.42, 0, 0, r * 0.94, 1.15);
        break;
      }
      case 'dart':
        p.barrel(glow, 0, 0, 0, 17, 1.6);
        p.barrel(brass, 10, 0, 0, 9, 4, 0.3);
        for (const s of twoSides) p.line(glow, 1.3, [-6, 0, 0], [-13, s * 4, 1]);
        break;
      case 'seeker':
        p.barrel(ceramic, 0, 0, 0, 19, 4, 3);
        p.barrel(rust, 11, 0, 0, 7, 3, 0.35);
        p.barrel(glow, -15, 0, 0, 12, 0.4, 3.5);
        for (const s of twoSides) p.line(steel, 1.6, [-4, s * 2, 1], [-10, s * 7, 1]);
        break;
      case 'pellet':
        p.barrel(brass, 0, 0, 0, 10, 3);
        p.ball(glow, 5, 0, 0, 3);
        p.barrel(glow, -12, 0, 0, 15, 0.1, 2);
    }
  });
}
