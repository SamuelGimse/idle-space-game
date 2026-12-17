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
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  ShaderMaterial,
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
  bayLife,
  bayWindows,
  bridgeLife,
  quarters,
  quiltCover,
} from './habitat.ts';
import {
  flies,
  type FlightTool,
  type Miner,
  miners,
} from './miners.ts';
type P = [number, number, number];
import {
  aftLength,
  axial,
  type Bay,
  bayPoint,
  hasLift,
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
export class Workshop {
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
const windshield = new ShaderMaterial({
  name: 'Flight deck glass',
  transparent: true,
  depthWrite: false,
  side: DoubleSide,
  vertexShader: `
    varying vec3 panel;
    varying vec3 eye;
    varying vec3 facing;
    void main() {
      vec4 v = modelViewMatrix * vec4(position,1.);
      eye = -v.xyz;
      panel = position;
      facing = normalMatrix * vec3(.45, normalize(position.yz));
      gl_Position = projectionMatrix * v;
    }`,
  fragmentShader: `
    varying vec3 panel;
    varying vec3 eye;
    varying vec3 facing;
    void main(){
      vec3 n=normalize(facing), v=normalize(eye);
      float edge=pow(1.-abs(dot(n,v)),2.);
      vec3 reflectDir=reflect(-v,n);
      float streak=dot(reflectDir,normalize(vec3(.64,.76,.13)));
      float glint=1.-smoothstep(.014,.08,abs(streak-.5));
      float haze=1.-smoothstep(.04,.31,abs(streak-.34));
      float angle=abs(atan(panel.y,panel.z));
      float border=smoothstep(.76,.85,angle)+1.-smoothstep(0.,4.,min(panel.x-118.,191.-panel.x));
      vec3 tint=mix(vec3(.105,.34,.46),vec3(.58,.84,.91),min(1.,edge+glint*.56+haze*.22));
      gl_FragColor=vec4(tint,min(.68,.18+edge*.36+glint*.14+haze*.09+border*.21));
    }`,
});
const radius = (x: number) => 72 - (x - 109) * 0.45;
const polar = (x: number, a: number, offset = 0): P => [
  x,
  Math.sin(a) * (radius(x) + offset),
  Math.cos(a) * (radius(x) + offset),
];
function span(p: Workshop, m: Material, x: number, u: number, a: number, b: number) {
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
// Keep the same pane above the pilot when the roof is removed.
export function canopy() {
  return assembly('Cockpit glazing', (p) => {
    span(p, windshield, 118, 191, -0.85, 0.85);
    for (const a of [-0.85, -0.47, 0.47, 0.85]) {
      p.line(graphite, 0.99, polar(118, a), polar(191, a));
      p.line(steel, 0.39, polar(118, a, 0.94), polar(191, a, 0.94));
    }
    for (const x of [118, 191]) {
      const arc = Array.from({ length: 19 }, (_, i) => polar(x, (i - 9) * 0.15));
      p.line(steel, 1.23, ...arc);
    }
  });
}
import {
  type ItemId,
  items,
} from './survivalGear.ts';
// Fill the forward cap and dorsal collar before using either canopy rail.
function socket(index: number, compact: boolean) {
  const nose = compact ? 7 : 3,
    collar = compact ? 15 : 7;
  const side = (i: number) => (i % 2 ? 1 : -1) * Math.ceil(i / 2);
  if (index < nose)
    return {
      x: 202,
      a: side(index) * (compact ? 0.24 : 0.55),
      r: radius(202),
      size: compact ? 0.76 : 1.65,
    };
  const j = index - nose;
  if (j < collar)
    return { x: 103, a: side(j) * (compact ? 0.11 : 0.235), r: 73.4, size: compact ? 0.8 : 1.7 };
  const k = j - collar,
    slots = compact ? 14 : 5;
  const x = 124 + (Math.floor(k / 2) % slots) * (compact ? 4.7 : 14);
  const a = (k % 2 ? 1 : -1) * (1.01 + (compact ? Math.floor(k / (2 * slots)) * 0.18 : 0));
  return { x, a, r: radius(x), size: compact ? 0.46 : 1.27 };
}
// Bend a small metal wire to the item's outline. Separate paths must not
// leave a bridge between the disconnected pieces of an icon.
function wireEmblem(p: Workshop, id: ItemId) {
  const path = window.document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', items[id].path);
  const length = path.getTotalLength();
  const metal =
    items[id].rarity === 'Rare' ? brass : items[id].rarity === 'Uncommon' ? steel : ceramic;
  let line: P[] = [];
  function finish() {
    if (line.length > 1) {
      p.line(graphite, 0.72, ...line);
      p.line(metal, 0.47, ...line.map(([x, y, z]): P => [x, y, z + 0.46]));
    }
    line = [];
  }
  for (let i = 0; i <= Math.ceil(length); i++) {
    const { x, y } = path.getPointAtLength(Math.min(i, length));
    const pt: P = [(x - 12) * 0.39, (12 - y) * 0.39, 1.6];
    const last = line.at(-1);
    if (last && Math.hypot(last[0] - pt[0], last[1] - pt[1]) > 0.55) finish();
    line.push(pt);
  }
  finish();
}
export function podFitting(id: ItemId, index: number, compact: boolean) {
  const part = assembly('Pod fitting ' + id, (p) => {
    switch (id) {
      case 'shades':
        p.box(brass, 0, 0, 2, 10, 1, 1);
        for (const x of [-2.6, 2.6]) {
          p.disc(brass, x, 0, 2.1, 2.55, 1.2);
          p.disc(glass, x, 0, 2.9, 2.14, 0.65);
          p.box(cold, x - 0.6, 0.65, 3.27, 1.25, 0.4, 0.2);
        }
        break;
      case 'spring':
      case 'reload':
      case 'surge': {
        const coil: P[] = [];
        for (let j = 0; j < 44; j++)
          coil.push([j / 5 - 4.3, 2 * Math.sin(j * 0.72), 3.4 + 2 * Math.cos(j * 0.72)]);
        p.line(id === 'spring' ? brass : rust, 0.52, ...coil);
        break;
      }
      case 'powder':
      case 'canteen':
      case 'oil':
      case 'siphon':
        p.barrel(id === 'powder' ? wrapped : id === 'oil' ? brass : steel, 0, 0, 3.6, 7, 2.5);
        p.barrel(dark, 3.6, 0, 3.6, 2, 1.6);
        p.rim(id === 'powder' ? rust : brass, -1, 0, 3.6, 2.5, 0.66);
        break;
      case 'pickup':
      case 'polish':
      case 'critical':
      case 'field':
      case 'shield':
        p.disc(brass, 0, 0, 2.5, 3.7, 2.2);
        p.disc(id === 'polish' ? foil : glass, 0, 0, 3.7, 2.8, 0.7);
        p.box(steel, 0, 0, 4.2, 1, 4, 0.45);
        break;
      default:
        wireEmblem(p, id);
    }
  });
  const { x, a, r, size } = socket(index, compact);
  const collar = x === 103;
  part.rotation.set(-a, collar ? 0.12 : 0.42, 0);
  const surface = r - size * (id === 'shades' ? 1.4 : 0.9);
  part.position.set(x, Math.sin(a) * surface, Math.cos(a) * surface);
  part.scale.setScalar(size);
  return part;
}
function bridgeShell(p: Workshop) {
  span(p, wrapped, 109, 118, 0, pi * 2);
  span(p, wrapped, 118, 191, 0.85, 2 * pi - 0.85);
  span(p, wrapped, 191, 209, 0, 2 * pi);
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

// Further upgrades improve cell output inside the deployed hardware envelope.
const panelFolds = (cells: number) => 3 + 2 * cells;
const spanLength = (cells: number) => panelFolds(cells) * 18 * (0.64 + cells * 0.08);
export function panelCenter(index: number, cells: number, bays: Bay[] = [], sides: number[] = []) {
  cells = Math.min(cells, 3);
  const side = sides[index] ?? (index % 2 ? -1 : 1);
  const n = Array.from({ length: index }, (_, i) => sides[i] ?? (i % 2 ? -1 : 1)).filter(
    (s) => s === side,
  ).length;
  const base = Math.max(78, ...bays.map((_, i) => side * bayPoint(i, 0, bays).y + 38));
  return {
    x: [-105, -65, -25, 15, 55][n % 5] ?? -105,
    y: side * (base + spanLength(cells) / 2 + Math.floor(n / 5) * (spanLength(cells) + 8)),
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
export function solarWing(level: Level, bays: Bay[] = [], sides: number[] = []) {
  const cells = Math.min(3, level.cells);
  const root = new Group();
  root.name = 'Solar wing';
  const mounts = Array.from({ length: level.solar + 1 }, (_, i) =>
    panelCenter(i, level.cells, bays, sides));
  root.add(
    assembly('Array support ' + JSON.stringify(mounts), (p) => {
      for (const { x, y } of mounts) {
        const side = Math.sign(y),
          hinge = y - (side * spanLength(cells)) / 2;
        for (const s of twoSides)
          p.line(
            steel,
            1.2,
            [x + s * 9, side * 25, -9],
            [x + s * 4, hinge - side * 7, -6],
            [x, hinge, 3],
          );
        p.barrel(brass, x, hinge, 4, 14, 2.5);
        p.box(graphite, x, hinge, 5, 7, 6, 7);
        p.ball(cold, x, hinge, 9, 1.3);
      }
    }),
  );
  for (const { x, y } of mounts) {
    const panel = blanket(cells);
    panel.rotation.z = (Math.sign(y) * pi) / 2;
    panel.scale.set(0.64 + 0.08 * cells, 0.35 + 0.07 * cells, 0.55);
    panel.position.set(x, y, 4);
    root.add(panel);
  }
  return root;
}
export const exhaustX = -239;
const bell = dark.clone();
bell.side = DoubleSide;
export function propulsion(tier: number) {
  const level = Math.min(5, tier);
  return assembly('Odyssey main drive ' + level, (p) => {
    const radius = level ? 18 + level : 26;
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
      p.barrel(cold, -188, y, 0, 3, 13);
      for (let i = 0; i <= 19; i++) {
        const a = i / 19;
        p.rim(
          i === 2 || i === 14 ? cold : i === 0 || i === 19 ? steel : graphite,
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
    } else if (id === 'winder') {
      p.barrel(dark, 0, 0, 18, 32, 8);
      for (let x = -12; x <= 12; x += 4) p.rim(brass, x, 0, 18, 8, 1.4);
    } else if (id === 'chamber') {
      for (const s of twoSides) {
        p.barrel(graphite, 0, s * 7, 19, 30, 6);
        p.barrel(cold, 0, s * 7, 19, 17, 6.3);
        for (const x of [-9, 0, 9]) p.rim(steel, x, s * 7, 19, 6.4, 1);
      }
    } else if (id === 'forge') {
      p.disc(graphite, 0, 0, 19, 15, 6);
      p.disc(amber, 0, 0, 22, 11, 1);
      p.disc(steel, 0, 0, 23, 8, 3);
      for (let i = 0; i < 6; i++)
        p.box(brass, 12 * Math.cos((pi * i) / 3), 12 * Math.sin((pi * i) / 3), 23, 4, 5, 4);
    } else {
      p.barrel(foil, 0, 0, 18, 28, 8);
      for (const x of [-11, 0, 11]) p.rim(graphite, x, 0, 18, 8, 1);
    }
  });
}
const materialLeaf = new MeshStandardMaterial({ color: 0x568250, roughness: 0.72 });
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
    if (id === 'garden') {
      const leaf = materialLeaf;
      for (const s of twoSides) {
        p.box(steel, 0, s * 6, z + 2, 40, 9, 4);
        p.box(dark, 0, s * 6, z + 4, 38, 8, 2);
        p.line(
          brass,
          0.8,
          [-19, s * 10, z + 5],
          [-19, s * 10, z + 16],
          [19, s * 10, z + 16],
          [19, s * 10, z + 5],
        );
        p.box(cold, 0, s * 10, z + 15, 33, 1, 1);
        for (let j = 0; j < 6; j++) {
          const x = j * 6.5 - 16;
          for (let k = 0; k < 4; k++) {
            const a = (k * pi) / 2 + j;
            p.ball(
              leaf,
              x + 1.8 * Math.cos(a),
              s * 6 + 1.8 * Math.sin(a),
              z + 6 + (j % 3) + k * 0.67,
              2,
              1.7,
              2.9,
            );
          }
          if (!inside && j % 2) p.ball(rust, x + 1, s * 6, z + 11, 1.6);
        }
      }
    } else if (id === 'lab') {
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
// A complete pressure section spans two rooms and the central passage.
// Side branches share their pressure tunnels with the adjacent modules.
function stationFrame(bays: Bay[], inside: boolean) {
  const group = new Group();
  const length = aftLength(bays);
  if (!length) return group;
  const end = -96 - length;
  const shell = assembly((inside ? 'Central corridor ' : 'Station hull ') + length, (p) => {
    if (inside) {
      p.box(graphite, -96 - length / 2, 0, 1.13, length, 22, 0.23);
      for (let j = 0; j < length; j += 4) {
        const x = -98 - j;
        p.box(dark, x, 0, 1.31, 0.56, 17, 0.1);
        if (j % 24 === 0) for (const s of twoSides) p.box(amber, x, 9.6 * s, 1.38, 6, 0.76, 0.25);
      }
      for (const s of twoSides) {
        p.line(brass, 0.46, [end, 11 * s, 1.6], [-91, 11 * s, 1.6]);
        p.line(steel, 1.2, [end, 53 * s, 10], [-96, 53 * s, 10]);
      }
    } else {
      p.barrel(graphite, -96 - length / 2, 0, -4, length, 28);
      p.barrel(graphite, end - 18, 0, 0, 41, 32, 41);
      for (const s of twoSides) {
        p.barrel(steel, end - 18, s * 25, 3, 48, 13, 14);
        p.line(rust, 2, [end - 50, 15 * s, 18], [end - 23, 29 * s, 29], [end, 29 * s, 32]);
        p.line(steel, 1.8, [end - 40, 12 * s, 26], [end - 19, 14 * s, 36], [-90, 14 * s, 38]);
        p.line(brass, 1.1, [end - 28, 7 * s, 33], [-95, 7 * s, 42]);
        p.line(graphite, 2.8, [end, 53 * s, 5], [-96, 53 * s, 5]);
        p.line(steel, 1, [end, 54 * s, 8], [-96, 54 * s, 8]);
        for (let j = 0; j < length; j += 72) {
          const x = -132 - j;
          p.barrel(dark, x, s * 32, 0, 71.96, 20.4);
          for (const v of [-31, 31]) p.rim(steel, x + v, s * 32, 0, 20.8, 1);
          p.line(steel, 1.6, [x - 36, 14 * s, 38], [x, 42 * s, 27], [x + 36, 14 * s, 38]);
          p.line(steel, 1.2, [x - 36, 42 * s, 23], [x + 36, 42 * s, 23]);
          p.box(graphite, x + 32, s * 45, 15, 6, 14, 9);
          p.box(amber, x + 32, s * 46, 20, 3, 7, 1);
          p.barrel(foil, x, 8 * s, 26, 63, 9);
          for (let k = -2; k <= 2; k++)
            p.rim(k === 0 ? brass : dark, x + 12 * k, s * 8, 26, 9.4, 0.75);
        }
      }
    }
  });
  group.add(shell);
  for (const [i, b] of bays.entries()) {
    if (b.root < 5 || !b.row) continue;
    const here = bayPoint(i, 0, bays);
    if (
      !bays.some(
        (o, j) =>
          o.row === b.row &&
          o.deck === b.deck &&
          bayPoint(j, 0, bays).x === here.x + 72 &&
          bayPoint(j, 0, bays).y === here.y,
      )
    )
      continue;
    const link = assembly(inside ? 'Cross passage' : 'Pressure coupling', (p) => {
      if (inside) {
        p.box(graphite, 0, 0, 2, 19, 18, 4);
        for (const s of twoSides) p.line(brass, 0.74, [-9, s * 9, 6], [9, s * 9, 6]);
      } else {
        p.barrel(graphite, 0, 0, 0, 21, 13);
        for (const x of [-5, 0, 5]) p.rim(x ? steel : brass, x, 0, 0, 13, 1);
      }
    });
    link.position.set(here.x + 36, here.y, here.z);
    link.userData.bay = i;
    group.add(link);
  }
  return group;
}
export function plant(level: Level, slots: (Room | null)[], bays: Bay[], design = 0) {
  const group = new Group();
  group.name = 'Service modules';
  group.add(stationFrame(bays, false));
  for (const [i, id] of slots.entries()) {
    if (i < 2 && !bays[i]?.built && !id && !bays.slice(2).some((b) => b.root === i)) continue;
    const vertical = hasLift(bays, i) ? Math.sign(bays[i]?.deck ?? 0) : 0;
    const { x, y, z } = bayPoint(i, design, bays);
    const core = axial(bays[i]);
    const link = bays[i]?.via !== undefined;
    const section = bays[i];
    const mount = section?.weapon ? 'weapon' : section?.tower !== undefined ? 'tower' : '';
    const pod = assembly(
      'Lock ' +
        mount +
        ' ' +
        i +
        ' ' +
        !!id +
        ' ' +
        vertical +
        ' ' +
        Math.sign(y) +
        ' ' +
        core +
        ' ' +
        link,
      (p) => {
        if (vertical) {
          for (const side of twoSides) {
            for (const x of [-19, 19])
              p.line(steel, 2.4, [x, side * 14, -10 * vertical], [x, side * 14, -51 * vertical]);
            p.line(brass, 1.2, [-19, side * 14, -13 * vertical], [19, side * 14, -46 * vertical]);
          }
          p.disc(graphite, 0, 0, -30 * vertical, 11, 38);
        } else if (!core && !link) {
          p.box(dark, 0, Math.sign(y) * -20, -3, 25, 36, 20);
          for (const s of twoSides)
            p.line(steel, 2, [s * 20, 0, 0], [s * 17, -Math.sign(y) * 43, 0]);
        }
        bayWindows(p, Math.sign(y) || 1, false, !id);
        if (!id) {
          p.barrel(mount ? graphite : wrapped, 0, 0, 0, 59, 22);
          for (const a of [-30, 30]) p.rim(steel, a, 0, 0, 22, 2);
          if (mount) {
            if (mount === 'weapon') {
              // A low armored gun deck with a recessed traverse ring and two heat sinks.
              p.add(dark, new CylinderGeometry(25, 31, 13, 8).rotateX(pi / 2), 0, 0, 15);
              p.add(graphite, new CylinderGeometry(22, 25, 6, 8).rotateX(pi / 2), 0, 0, 24);
              p.add(rust, new TorusGeometry(18, 2, 8, 48), 0, 0, 27);
              p.disc(steel, 0, 0, 29, 14, 6);
              for (const side of twoSides) {
                p.box(dark, side * 25, 0, 15, 12, 35, 14);
                p.box(rust, side * 25, 0, 23, 11, 31, 3);
                for (let j = -3; j <= 3; j++) p.box(graphite, side * 25, j * 4, 25, 8, 2, 1.5);
                for (const x of [-8, 0, 8]) p.box(amber, x, side * 21, 25, 5, 1, 1);
              }
              return;
            }
            const trim = brass;
            p.disc(dark, 0, 0, 23, 19, 12);
            p.disc(trim, 0, 0, 29, 18, 2);
            p.disc(graphite, 0, 0, 31, 16, 2);
            for (const side of twoSides) {
              p.rim(dark, side * 23, 0, 0, 22, 2.2);
              p.rim(trim, side * 27, 0, 0, 22, 1.2);
              p.box(steel, side * 22, 0, 22, 7, 27, 4);
              for (let j = -2; j <= 2; j++) p.box(dark, side * 22, j * 4, 24, 6, 2, 1);
              p.box(cold, side * 22, Math.sign(y) * 15, 23, 6, 1.5, 2);
              p.line(trim, 1.2, [side * 26, -12, 17], [side * 17, -12, 23], [side * 12, -9, 26]);
            }
          }
        }
      },
    );
    pod.name = 'Lock ' + i;
    pod.position.set(x, y, z);
    group.add(pod);
    if (id) {
      const m = machine(id)
        ? machineCover(id, Math.min(3, level[id]))
        : facility(id, Math.min(3, level[id]), false);
      m.position.set(x, y, z + 2);
      group.add(m);
    }
  }
  if (!design)
    group.add(
      assembly(
        'Power unit ' + level.reactor + ' / ' + level.magnet + ' ' + aftLength(bays),
        (p) => {
          for (let i = 0; i < Math.min(5, level.reactor); i++) {
            const x = -124 + i * 8 - aftLength(bays);
            p.barrel(steel, x, 0, 36, 5, 13);
            p.rim(cold, x, 0, 36, 13, 0.7);
          }
          for (let i = 0; i < Math.min(5, level.magnet); i++)
            p.rim(rust, 210 + i * 4, 0, 0, 29 - i * 1.1, 1.7);
        },
      ),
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
export function cargoCraft(tier: number) {
  const level = Math.min(4, tier);
  return assembly('Courier ' + level, (p) => {
    const r = 12 + level;
    p.barrel(foil, -1, 0, 0, 26, r);
    for (const s of twoSides) {
      p.rim(brass, s * 10 - 2, 0, 0, r + 0.3, 1.45);
      p.line(brass, 0.95, [-13, s * 4, r - 1], [9, s * 4, r - 1], [18, s * 3, r - 5]);
      p.box(amber, -2, s * 7, r - 1, 12, 1.2, 1.1);
    }
    p.box(graphite, -1, 0, r, 12, 6, 1.6);
    for (let i = 0; i < 4; i++) p.box(brass, -5 + i * 2.7, 0, r + 1, 1.4, 5, 0.8);
    p.barrel(brass, 16, 0, 0, 13, r, 7);
    p.barrel(glass, 23, 0, 0, 4, 6);
    for (const x of [-13, 9]) p.rim(graphite, x, 0, 0, r, 1.4);
    p.barrel(graphite, -22, 0, 0, 11, 9, 4);
    p.rim(steel, -27, 0, 0, 9, 0.8);
    p.rim(rust, -16, 0, 0, 8, 1.1);
    p.box(glass, 15, 0, r - 2, 6, 10, 2);
    for (const s of twoSides) {
      p.barrel(foil, -2, s * r, 0, 19, 3);
      p.line(steel, 0.85, [-16, s * 7, 6], [-11, s * r, 4], [10, s * r, 4], [16, s * 7, 5]);
      p.ball(cold, 8, s * r, 4, 1.5);
    }
    for (let i = 0; i < level; i++) p.rim(brass, -8 + i * 4, 0, 0, r, 0.9);
  });
}
export function razorRotor() {
  return assembly('Razor halo', (p) => {
    p.disc(graphite, 0, 0, 0, 9.4, 3.5);
    p.disc(steel, 0, 0, 2, 7.4, 1);
    p.disc(graphite, 0, 0, 3, 4.8, 1);
    p.add(brass, new TorusGeometry(8.6, 0.75, 6, 36), 0, 0, 2);
    p.add(cold, new TorusGeometry(3.5, 0.38, 6, 36), 0, 0, 3.6);
    p.disc(steel, 0, 0, 3.6, 2, 1);
    for (let i = 0; i < 9; i++) {
      const a = (i * 2 * pi) / 9;
      const corner = (r: number, t: number, z: number): P => [
        r * Math.cos(a + t),
        r * Math.sin(a + t),
        z,
      ];
      const tip = corner(16, 0.62, 0.3);
      const heel = corner(8, 0.42, 0.9);
      const root = corner(8, 0, 1);
      const bevel = corner(12.6, 0.23, 0.85);
      const blade = new BufferGeometry();
      blade.setAttribute(
        'position',
        new Float32BufferAttribute([...root, ...bevel, ...heel, ...bevel, ...tip, ...heel], 3),
      );
      blade.computeVertexNormals();
      p.add(ceramic, blade);
      p.line(steel, 0.62, root, bevel, tip);
      p.line(cold, 0.24, corner(12.6, 0.23, 1.54), corner(15.9, 0.61, 0.81));
      p.line(graphite, 0.95, corner(5, 0.1, 2), corner(7.5, 0.1, 2));
      p.disc(amber, 6.4 * Math.cos(a + 0.33), 6.4 * Math.sin(a + 0.33), 2.6, 0.54, 0.5);
    }
  });
}
export function lightCannon() {
  return assembly('Light coil cannon', (p) => {
    p.disc(graphite, 0, 0, 1, 11, 5);
    p.disc(steel, 0, 0, 4, 9, 2);
    p.box(graphite, -3, 0, 9, 16, 12, 8);
    p.box(steel, -5, 0, 13, 9, 10, 2);
    p.barrel(steel, 13, 0, 9, 23, 3.2, 2.2);
    for (const x of [6, 9, 12]) p.rim(brass, x, 0, 9, 3.2, 0.75);
    p.barrel(graphite, 23, 0, 9, 6, 3);
    p.rim(steel, 26, 0, 9, 2.8, 0.5);
    p.box(amber, -8, 0, 14.2, 1, 6, 0.6);
  });
}
// The launch rail is fixed relative to the hull. Each lane has its own
// cradle, while drill bots use a shared circular airlock with sliding shutters.
export function botTower(drill: boolean, count: number) {
  const tower = assembly('Bot dock ' + drill + ' ' + count, (p) => {
    if (drill) {
      p.disc(steel, 0, 0, 1, 19, 4);
      p.disc(dark, 0, 0, 4, 17, 4);
      p.add(brass, new TorusGeometry(15, 1.6, 7, 48), 0, 0, 6);
      p.add(amber, new TorusGeometry(12, 0.6, 6, 36), 0, 0, 6.5);
      for (let i = 0; i < 12; i++) {
        const angle = (pi * i) / 6;
        p.disc(steel, 17 * Math.cos(angle), 17 * Math.sin(angle), 5, 1, 3);
      }
      for (const side of twoSides) {
        p.barrel(steel, 0, side * 14, 10, 48, 1.5);
        for (const x of [-21, 21]) p.barrel(rust, x, side * 14, 10, 6, 2.5);
      }
      for (let i = 0; i < count; i++) p.box(amber, (i - (count - 1) / 2) * 5, -18, 8, 3, 1.5, 2);
    } else {
      p.box(graphite, 0, 0, 2, 36, 31, 6);
      for (const side of twoSides) {
        p.barrel(brass, 0, side * 15, 7, 39, 3.1);
        for (const x of [-13, 13]) p.rim(dark, x, side * 15, 7, 3.4, 1);
      }
      for (let i = 0; i < count; i++) {
        const y = (i - (count - 1) / 2) * 9;
        p.box(dark, 0, y, 6, 41, 8, 5);
        for (const side of twoSides) p.box(steel, 0, y + side * 3, 9, 41, 1, 2);
        p.box(cold, 3, y, 9, 27, 1.3, 1);
        p.box(foil, -15, y, 10, 8, 6, 6);
        p.box(cold, 20, y, 9, 2, 5, 1);
      }
    }
  });
  if (drill)
    for (const side of twoSides) {
      const leaf = assembly('Shutter ' + side, (p) => {
        p.add(
          graphite,
          new CylinderGeometry(14, 14, 3, 24, 1, false, side === 1 ? 0 : pi, pi).rotateX(pi / 2),
          0,
          0,
          10,
        );
        for (const x of [3, 7, 11]) {
          const h = Math.sqrt(14 * 14 - x * x);
          p.box(x === 7 ? brass : steel, side * x, 0, 12, 3.5, h * 1.86, 1.5);
        }
        p.box(dark, side * 1, 0, 13, 1.3, 24, 1);
        p.box(amber, side * 1, 0, 14, 0.9, 9, 0.7);
      });
      tower.add(leaf);
    }
  return tower;
}
export function setShutters(tower: Group, opening: number) {
  for (const side of twoSides) {
    const leaf = tower.getObjectByName('Shutter ' + side);
    if (leaf) leaf.position.x = side * (0.15 + 13 * opening);
  }
}
export function extractor(id: Miner, tier: number) {
  const level = Math.min(4, tier);
  const tool = miners[id];
  const index = Object.keys(miners).indexOf(id) + 1;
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
function livingDeck(length: number) {
  return assembly('Odyssey cabin frame' + length, (p) => {
    const path = outline(designs[0], length);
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
      if (!length) p.line(steel, 1.6, [-100, s * 42, 10], [-86, s * 13, 10]);
      p.line(steel, 1.6, [-86, s * 13, 10], [87, s * 16, 10]);
      for (const x of [-71, -42, 42, 70]) {
        p.box(dark, x, 13 * s, 10, 19, 4, 5);
        p.box(amber, x, 13 * s, 13, 13, 1, 1);
      }
      for (const x of [-143, -135, -127, -119, -111]) p.box(steel, x - length, s * 31, 7, 4, 10, 8);
      p.line(
        rust,
        1.7,
        [-150 - length, s * 18, 9],
        [-137 - length, s * 25, 11],
        [-107 - length, s * 24, 11],
        [-97 - length, s * 14, 8],
      );
    }
    quarters(p);
    for (const x of [-82, -64]) {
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
        p.disc(steel, x, 0, 13, 5.9, 7);
        for (let j = 0; j < 3; j++)
          p.disc(j === 1 ? brass : graphite, x, 0, 13 + j * 1.75, 6, 0.81);
        p.disc(rust, x, 0, 17, 5.6, 1.4);
        p.disc(dark, x, 0, 17.7, 4.9, 0.45);
        p.disc(amber, x, 0, 18, 4, 0.35);
        for (let k = 0; k < 8; k++) {
          const a = (k * pi) / 4;
          p.ball(steel, x + Math.cos(a) * 5, Math.sin(a) * 5, 18, 0.56);
        }
        for (const s of twoSides)
          p.line(brass, 0.72, [x, s * 5, 14], [x, s * 9, 15], [x + 4, s * 10, 13]);
      }
    } else if (id === 'press') {
      for (const s of twoSides) {
        p.box(brass, s * 13, 0, 12, 3, 15, 4);
        p.box(steel, s * 8, 0, 13, 6, 16, 5);
        p.box(graphite, s * 7, 0, 16, 2, 16, 2);
      }
    } else if (id === 'winder') {
      for (const s of twoSides) p.disc(steel, s * 15, 0, 14, 5, 9);
      p.barrel(dark, 0, 0, 16, 26, 4);
      for (let i = -9; i <= 9; i += 3) p.rim(brass, i, 0, 16, 5, 0.93);
    } else if (id === 'chamber') {
      for (const x of [-12, 0, 12]) {
        p.disc(graphite, x, 0, 13, 5.6, 6);
        p.disc(cold, x, 0, 16, 4.5, 2);
        p.disc(glass, x, 0, 18, 3.6, 2);
      }
    } else if (id === 'forge') {
      p.disc(rust, 0, 0, 12, 10, 4);
      p.disc(amber, 0, 0, 15, 7, 3);
      for (const s of twoSides) {
        p.box(steel, s * 14, 0, 14, 6, 17, 8);
        p.box(brass, s * 14, 0, 18, 4, 13, 1);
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
    } else if (id === 'winder') {
      p.rim(steel, 0, 0, 16, 7, 1);
      p.ball(amber, 0, 0, 23, 1.6);
    } else if (id === 'chamber') {
      p.box(steel, 0, 0, 20, 2, 17, 2);
      p.box(cold, 0, 0, 21, 1, 13, 0.5);
    } else if (id === 'forge') {
      for (let i = 0; i < 5; i++)
        p.box(
          graphite,
          7 * Math.cos((2 * pi * i) / 5),
          7 * Math.sin((2 * pi * i) / 5),
          17,
          5,
          5,
          2,
        );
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
  group.name = 'Bay interiors';
  group.add(stationFrame(bays, true));
  group.add(design ? assembly('Crew quarters', quarters) : livingDeck(aftLength(bays)));
  for (const name of ['Callum', 'Ellie'])
    for (const occupied of [false, true]) {
      const quilt = assembly(name + (occupied ? ' asleep' : ' awake'), (p) =>
        quiltCover(p, name === 'Ellie', occupied));
      quilt.visible = !occupied;
      group.add(quilt);
    }
  if (!design) {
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
      }).translateX(-aftLength(bays)),
    );
  }
  for (const [i, id] of slots.entries()) {
    if (i < 2 && !bays[i]?.built && !id && !bays.slice(2).some((b) => b.root === i)) continue;
    const vertical = hasLift(bays, i) ? Math.sign(bays[i]?.deck ?? 0) : 0;
    const { x, y, z } = bayPoint(i, design, bays);
    const core = axial(bays[i]);
    const link = bays[i]?.via !== undefined;
    const room = assembly(
      'Room ' + i + ' ' + id + ' ' + vertical + ' ' + Math.sign(y) + ' ' + core + ' ' + link,
      (p) => {
        const s = Math.sign(y) || 1;
        const half = core ? 19 : i === 2 ? 22 : 19;
        if (core) {
          // The open inner doorway faces the unobstructed centre aisle.
          p.box(dark, 0, 0, 0.32, 70, 38, 1.45);
          for (const a of twoSides) {
            p.line(steel, 1.6, [a * 34, -s * 18, 8], [a * 34, s * 18, 8]);
            p.box(graphite, a * 34, 0, 4, 3, 38, 8);
            p.box(graphite, a * 23, -s * 19, 6, 23, 4, 10);
            p.box(steel, a * 23, -s * 19, 11, 22, 3, 1.3);
            p.box(amber, a * 16, -s * 19, 12, 7, 1.3, 1);
            p.disc(brass, a * 11, -s * 19, 6, 1.45, 11);
          }
          p.box(steel, 0, -s * 19, 1.42, 18, 7, 0.45);
          for (const j of [-6, -3, 0, 3, 6]) p.box(dark, j, -s * 19, 1.74, 1, 6, 0.31);
          bayLife(p, id, s, half, false);
          return;
        }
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
        if (!vertical && !link) p.box(graphite, 0, -s * 26, -2, 24, 42, 5);
        p.box(dark, 0, 0, -2, 60, half * 2 - 4, 6);
        perimeter(p, outline, 9);
        bayLife(p, id, s, half, !!vertical);
        if (vertical) {
          if (vertical > 0)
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
        if (link) return;
        // Raised threshold bridges both coamings, with illuminated guide strips.
        p.box(graphite, 0, -s * 24, 9.5, 20, 20, 3);
        for (let y = 16; y <= 32; y += 4) p.box(dark, 0, -s * y, 11.25, 17, 1, 0.8);
        for (const side of twoSides) p.box(amber, side * 9, -s * 24, 12, 1, 12, 1);
        for (const side of twoSides) {
          p.line(steel, 2.2, [side * 12, -s * half, 8], [side * 12, -s * 38, 8]);
          p.box(amber, side * 20, s * (half - 1), 10, 8, 1.6, 1.8);
        }
      },
    );
    room.name = 'Room ' + i;
    room.position.set(x, y, z);
    room.userData.bay = i;
    group.add(room);
    if (!id) continue;
    const device = machine(id)
      ? productionLine(id, Math.min(3, level[id]))
      : facility(id, Math.min(3, level[id]), true);
    device.name = 'Machine ' + id;
    if (id === 'garden') {
      device.add(
        assembly('Tomatoes', (p) => {
          for (const side of twoSides)
            for (const x of [-9, 4, 17]) p.ball(rust, x, side * 6, 15, 1.6);
        }),
      );
      device.add(
        assembly('Irrigation', (p) => {
          for (const side of twoSides)
            for (let j = 0; j < 12; j++)
              p.ball(
                cold,
                j * 3 - 16,
                side * (6 + Math.cos(j)),
                17 + Math.sin(j * 5) * 1.45,
                0.38,
                0.38,
                0.85,
              );
        }),
      );
      for (const part of device.children)
        if (part instanceof Mesh && part.material === materialLeaf) part.name = 'Crops';
    }
    const drive = device.getObjectByName('Drive ' + id);
    if (drive) drive.userData.bay = i;
    device.position.set(x, y, z);
    device.userData.bay = i;
    group.add(device);
  }
  return group;
}

export function cockpit() {
  return assembly('Flight controls', (p) => {
    bridgeLife(p);
    p.box(graphite, 151, 0, -2, 78, 69, 4);
    // Ellie's booster with a brass footrest and a little star sewn into the headrest.
    p.disc(steel, 128, -21, 5, 6, 9);
    p.box(brass, 128, -21, 10, 12, 12, 2);
    p.box(rust, 128, -21, 12, 11, 11, 3);
    p.box(dark, 122, -21, 16, 3, 12, 14);
    p.box(rust, 123, -21, 21, 3, 11, 6);
    p.box(brass, 134, -21, 7, 6, 10, 1.6);
    for (const s of twoSides) {
      p.line(brass, 0.8, [131, -21 + s * 5, 8], [131, -21 + s * 5, 15], [124, -21 + s * 5, 15]);
      p.box(cold, 131, -21 + s * 5, 15, 3, 1, 0.7);
    }
    p.disc(amber, 125, -21, 23, 1.3, 1.8);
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
      if (s < 0)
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

// The outer rails hold the rig against the rock while the inner spindle feeds forward.
class DrillRig extends Group {
  readonly contact = new Group();
  private readonly spindle = assembly('Carbide twin helix', (p) => {
    p.barrel(dark, 9, 0, 0, 10, 5.3);
    p.rim(steel, 12, 0, 0, 5, 1);
    p.barrel(steel, 18, 0, 0, 12, 4.5, 0.75);
    for (const s of twoSides) {
      const thread: P[] = [];
      for (let i = 0; i <= 28; i++) {
        const a = i * 0.46,
          r = 4.7 - i * 0.14;
        thread.push([12 + i * 0.42, s * r * Math.cos(a), s * r * Math.sin(a)]);
      }
      p.line(brass, 0.94, ...thread);
    }
  });
  private readonly anchors = assembly('Hydraulic rock shoes', (p) => {
    for (const s of twoSides) {
      const y = s * 12;
      p.barrel(steel, 11, y, 0, 13, 1.6);
      p.barrel(brass, 16, y, 0, 5, 2.2);
      p.disc(graphite, 18, y, 0, 2.8, 5);
      p.disc(steel, 18, y, 2.6, 1.35, 0.6);
      p.line(graphite, 1.9, [18, y, 0], [23, s * 10, -3], [24, s * 6, -6]);
      p.line(steel, 1.25, [24, s * 6, -6], [23, s * 4, -9]);
      p.box(amber, 21, y * 0.9, 0, 2, 2, 1.2);
    }
  });
  constructor() {
    super();
    this.contact.position.x = 20;
    this.spindle.add(this.contact);
    this.add(
      this.spindle,
      this.anchors,
      assembly('Drill pressure housing', (p) => {
        p.barrel(dark, -3, 0, 0, 22, 7, 9);
        p.barrel(rust, -4, 0, 0, 14, 8, 9);
        for (const x of [-11, -8, 1, 4]) p.rim(steel, x, 0, 0, 8.2, 0.8);
        p.barrel(brass, 6, 0, 0, 6, 9, 6.5);
        p.rim(dark, 9, 0, 0, 6, 1);
        p.box(graphite, -3, 0, 8.4, 12, 9, 1.5);
        for (let i = 0; i < 5; i++) p.box(steel, -7 + 2 * i, 0, 9.3, 0.85, 6, 0.65);
        for (const s of twoSides) {
          const y = s * 12;
          p.barrel(graphite, -6, y, 0, 18, 4.6, 4);
          p.barrel(steel, -14, y, 0, 5, 4.2, 4.6);
          p.barrel(cold, -16.7, y, 0, 1, 2.8);
          p.barrel(brass, 1, y, 0, 15, 4.8, 3.1);
          for (const x of [-5, -2, 7]) p.rim(dark, x, y, 0, x === 7 ? 3.2 : 4.6, 0.75);
          p.box(dark, 2, y, 4, 6, 2.8, 1.1);
          p.box(amber, 2, y, 4.65, 4.6, 1.2, 0.45);
          p.line(steel, 0.85, [-12, y, 3], [-10, s * 7, 6], [0, s * 6, 7], [5, y, 3]);
        }
      }),
    );
  }
  animate(working: boolean, elapsed: number, cargo: number, time: number) {
    const grip = working ? (cargo ? 1 : Math.min(1, elapsed * 5)) : 0;
    this.anchors.position.x = -14 * (1 - grip);
    this.spindle.rotation.x = working ? time * 18 : 0;
    this.spindle.position.x = -9 + grip * (10 + Math.sin(time * 21));
  }
}

// Both nacelles, their exhaust and the sliding cutter sled share local X as forward.
export class Prospector extends Group {
  readonly tips = [new Group(), new Group()];
  private readonly sled = assembly('Prospector cutters', (p) => {
    const lens = new MeshBasicMaterial({ color: miners.drone.color });
    for (const side of twoSides) {
      const y = side * 5;
      p.box(graphite, 5, y, 0, 11, 2.4, 3);
      p.box(brass, 7, y, 1.55, 6, 1.4, 0.65);
      p.barrel(steel, 11, y, 0, 4, 2, 1.65);
      p.barrel(dark, 13, y, 0, 2, 2.1);
      p.barrel(lens, 14.15, y, 0, 1.4, 1.7, 1.25);
    }
  });
  private readonly jets = assembly('Prospector jets', (p) => {
    const blue = new MeshBasicMaterial({
      color: 0x418fff,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    });
    for (const s of twoSides) {
      p.barrel(blue, -6, 10 * s, 0, 12, 0.08, 2.35);
      p.barrel(cold, -3, 10 * s, 0, 6, 0.1, 1.48);
    }
  });
  private readonly load = assembly('Prospector sample case', (p) => {
    p.box(foil, -3, 0, 6.2, 9, 8, 3);
    for (const x of [-6, 0]) p.box(dark, x, 0, 7.8, 1, 8.3, 0.7);
    p.box(amber, -3, 0, 7.9, 2, 5, 0.5);
  });
  private readonly drill?: DrillRig;
  get contact() {
    return this.drill?.contact;
  }
  constructor(driller = false) {
    super();
    if (driller) {
      this.drill = new DrillRig();
      this.add(this.drill);
      this.load.position.z = 3.1;
      this.jets.scale.y = 1.2;
    } else
      this.add(
        assembly('Prospector hull', (p) => {
          // Tapered pressure shell, hooded forward scanner and recessed sample rack.
          p.barrel(graphite, -2, 0, 0, 17, 6, 7);
          p.barrel(brass, 8, 0, 0, 6, 7, 4);
          p.barrel(glass, 11, 0, 0, 3.5, 4, 2.5);
          p.box(cold, 11, 0, 3.6, 1.2, 4, 1.4);
          p.box(dark, -3, 0, 5.9, 11, 9, 1.8);
          for (let i = 0; i < 5; i++) p.box(steel, -7 + i * 2, 0, 6.95, 1, 6, 0.55);
          p.barrel(steel, -11, 0, 0, 2, 5, 6);
          p.barrel(dark, -12.5, 0, 0, 2, 3.5, 4.5);
          for (const s of twoSides) {
            const y = 10 * s;
            p.box(graphite, -3, 7 * s, 0, 13, 7, 4);
            p.barrel(dark, -6, y, 0, 15, 4.1, 3.6);
            p.barrel(foil, -4, y, 0, 10, 4.25, 3.7);
            p.barrel(steel, 3, y, 0, 5, 3.7, 1.5);
            p.barrel(graphite, -13, y, 0, 6, 3.65, 3);
            p.barrel(steel, -15.6, y, 0, 1.1, 3.85);
            p.barrel(cold, -16.45, y, 0, 1, 2.45);
            p.box(dark, -5, y, 4, 6, 2.7, 0.9);
            p.box(amber, -5, y, 4.6, 4, 0.88, 0.5);
            p.line(steel, 0.85, [-10, s * 4, 4], [1, s * 5, 5], [7, s * 4, 4], [10, s * 2, 3]);
            p.line(brass, 0.85, [-10, y, 3], [-9, s * 6, 4], [-3, s * 5, 5]);
          }
        }),
      );
    this.rotation.order = 'ZXY';
    this.jets.position.x = -16.8;
    this.tips.forEach((tip, i) => {
      tip.position.set(14.9, i === 0 ? -5 : 5, 0);
      this.sled.add(tip);
    });
    this.add(this.load, this.jets);
    if (!this.drill) this.add(this.sled);
  }

  animate(phase: 'out' | 'work' | 'home', elapsed: number, cargo: number, time: number) {
    const working = phase === 'work';
    this.drill?.animate(working, elapsed, cargo, time);
    this.jets.visible = !(working && this.drill);
    this.sled.position.x = working ? 5 * Math.min(1, elapsed * 6) : 0;
    this.load.visible = cargo > 0;
    this.jets.scale.x = working ? 0.14 : 0.86 + 0.14 * Math.sin(time * 28);
    this.rotation.x = working ? 0 : 0.1 * Math.sin(time * 4);
  }
}

export function flyingModel(kind: FlightTool) {
  if (kind === 'drone') return new Prospector();
  return assembly('Mining flight ' + kind, (p) => {
    const glow = new MeshBasicMaterial({ color: miners[kind].color });
    switch (kind) {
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
