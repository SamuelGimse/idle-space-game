import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  type Material,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import {
  RoundedBoxGeometry,
} from 'three/addons/geometries/RoundedBoxGeometry.js';

import type {
  Room,
} from './equipment.ts';
import {
  metalFinish,
} from './finish.ts';
import type {
  Workshop,
} from './odyssey.ts';

type XYZ = [number, number, number];
const matte = metalFinish(0xffffff, 0.02, 0.92);
matte.vertexColors = true;
matte.side = DoubleSide;
const metal = new MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.5 });
const lit = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
const silk = new MeshBasicMaterial({
  name: 'Cobweb silk',
  color: 0xc7d2d5,
  transparent: true,
  opacity: 0.45,
  depthWrite: false,
  side: DoubleSide,
});
const ink = 0x211e21,
  walnut = 0x74442d,
  oak = 0xae7045,
  cream = 0xebce9f,
  iron = 0x41464d,
  brass = 0xc58b4b,
  teal = 0x346663,
  amber = 0xffc079;
const books = [0x904434, 0xe1b779, 0x517782, 0x674052, 0x40563e];
// Use per-vertex paint so all the small fittings share just three draw calls per assembly.
class Props {
  readonly p: Workshop;
  constructor(p: Workshop) {
    this.p = p;
  }
  paint(
    color: number,
    geo: BufferGeometry,
    x: number,
    y: number,
    z: number,
    material: Material = matte,
  ) {
    const tint = new Color(color);
    const n = geo.getAttribute('position').count;
    const rgb = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) tint.toArray(rgb, i * 3);
    geo.setAttribute('color', new Float32BufferAttribute(rgb, 3));
    this.p.add(material, geo, x, y, z);
  }
  block(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    r = 0,
    a = 0,
    m: Material = matte,
  ) {
    const box = r ? new RoundedBoxGeometry(w, d, h, 2, r) : new BoxGeometry(w, d, h);
    this.paint(c, box.rotateZ(a), x, y, z, m);
  }
  oval(c: number, x: number, y: number, z: number, w: number, d: number, h: number, a = 0) {
    this.paint(c, new SphereGeometry(1, 12, 8).scale(w, d, h).rotateZ(a), x, y, z);
  }
  round(
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    base = r,
    m: Material = matte,
  ) {
    this.paint(c, new CylinderGeometry(r, base, h, 18).rotateX(Math.PI / 2), x, y, z, m);
  }
  cord(c: number, radius: number, ...points: XYZ[]) {
    const path = new CatmullRomCurve3(points.map((pt) => new Vector3(...pt)));
    this.paint(
      c,
      new TubeGeometry(path, points.length === 2 ? 1 : points.length * 3, radius, 5),
      0,
      0,
      0,
    );
  }
  // Folded blades have a raised midrib and a tip that curls below the supporting stem.
  leaf(base: XYZ, a: number, length: number, width: number, rise: number, color: number) {
    const leaf = new PlaneGeometry(1, 1, 2, 6);
    const v = leaf.getAttribute('position');
    for (let j = 0; j < v.count; j++) {
      const u = v.getY(j) + 0.5,
        t = v.getX(j) * 2;
      const edge = Math.sin(Math.PI * Math.pow(u, 0.83));
      v.setXYZ(
        j,
        u * length,
        edge * width * t,
        rise * u + edge * (0.31 * length - 0.42 * width * Math.abs(t)),
      );
    }
    leaf.computeVertexNormals();
    this.paint(color, leaf.rotateZ(a), ...base);
  }
  vine(nodes: XYZ[], size: number) {
    this.cord(0x566837, 0.31, ...nodes);
    const stem = new CatmullRomCurve3(nodes.map((n) => new Vector3(...n)));
    const pairs = Math.ceil(stem.getLength() / (size * 0.53));
    for (let i = 0; i < pairs; i++) {
      const t = i / pairs;
      const pt = stem.getPointAt(t),
        dir = stem.getTangentAt(t);
      const spread = size * (1 - 0.55 * t);
      for (const s of [-1, 1])
        this.leaf(
          [pt.x, pt.y, pt.z],
          Math.atan2(dir.y, dir.x) + s * (0.92 + 0.26 * Math.sin(i * 1.71)),
          spread,
          spread * 0.38,
          0.9 * Math.cos(i),
          i % 3 === 1 ? 0x85ad4d : s < 0 ? 0x3e7958 : 0x699144,
        );
    }
  }
  bloom(x: number, y: number, z: number) {
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 0.4;
      this.oval(0xe49460, x + Math.cos(a), y + Math.sin(a), z, 1.12, 0.63, 0.6, a);
    }
    this.oval(0xffda88, x, y, z + 0.55, 0.65, 0.65, 0.58);
  }
  lamp(x: number, y: number, z: number) {
    this.round(ink, x, y, z + 0.5, 3, 1);
    this.round(brass, x, y, z + 4, 0.7, 7);
    this.round(amber, x, y, z + 8, 2.6, 4.6, 4, lit);
    this.round(cream, x, y, z + 10.5, 2.4, 0.5, 2.6, lit);
    this.round(brass, x, y, z + 11, 0.7, 0.8);
  }
  mug(x: number, y: number, z: number) {
    this.round(cream, x, y, z + 1.8, 1.9, 3.6, 1.65);
    this.round(0x452a21, x, y, z + 3.63, 1.54, 0.16);
    this.paint(
      cream,
      new TorusGeometry(1.13, 0.36, 5, 12).rotateX(Math.PI / 2),
      x + 1.85,
      y,
      z + 1.9,
    );
  }
  papers(x: number, y: number, z: number) {
    this.block(teal, x, y, z + 0.42, 11, 8, 0.8, 0.2, -0.24);
    this.block(cream, x + 1, y, z + 1, 9, 7, 0.45, 0.1, 0.14);
    for (let j = 0; j < 4; j++)
      this.block(
        j ? iron : 0xaa492b,
        x + 0.6,
        y + 1.9 - j * 1.25,
        z + 1.26,
        j === 3 ? 3 : 6,
        0.36,
        0.12,
        0,
        0.14,
      );
    this.block(0xe9a235, x + 4.8, y, z + 1.55, 0.56, 7, 0.55, 0.16, 0.38);
  }
  bear(x: number, y: number, z: number) {
    const fur = 0xc88643;
    this.oval(fur, x, y, z + 2.6, 2.65, 2.05, 3);
    for (const s of [-1, 1]) {
      this.oval(fur, x + 2.6 * s, y - 1, z + 3, 1, 1.4, 1.8, s * 0.5);
      this.oval(cream, x + s * 1.65, y - 1.9, z + 1, 1.35, 1.65, 1.2);
      this.oval(fur, x + 2.3 * s, y, z + 8, 1.4, 1, 1.45);
    }
    this.oval(fur, x, y - 0.6, z + 6.5, 3.1, 2.6, 2.9);
    this.oval(cream, x, y - 2.7, z + 6.5, 1.8, 1.4, 1.45);
    this.oval(ink, x, y - 3.82, z + 7.2, 0.69, 0.5, 0.52);
    for (const s of [-1, 1]) this.oval(ink, x + s * 1.38, y - 2.47, z + 7.95, 0.42, 0.42, 0.48);
  }
  web(origin: XYZ, a: XYZ, b: XYZ) {
    const o = new Vector3(...origin);
    const span = (u: number, r: number) =>
      new Vector3(...a)
        .lerp(new Vector3(...b), u)
        .sub(o)
        .multiplyScalar(r * (1 - 0.22 * Math.sin(Math.PI * u)))
        .add(o);
    const strands: number[] = [];
    const strand = (v: Vector3, w: Vector3, width: number) => {
      const side = w
        .clone()
        .sub(v)
        .cross(new Vector3(0, 0, 1))
        .normalize()
        .multiplyScalar(width);
      for (const [pt, s] of [
        [v, 1],
        [v, -1],
        [w, 1],
        [v, -1],
        [w, -1],
        [w, 1],
      ] as const)
        strands.push(...pt.clone().addScaledVector(side, s).toArray());
    };
    for (let i = 0; i <= 7; i++) {
      strand(o, span(i / 7, 1), 0.105);
      if (i === 7) break;
      for (const r of [0.24, 0.42, 0.62, 0.83, 1]) {
        if (i === 2 && r > 0.8) continue;
        const mid = span((i + 0.5) / 7, r - 0.035);
        mid.z -= 0.42;
        strand(span(i / 7, r), mid, 0.079);
        strand(mid, span((i + 1) / 7, r), 0.079);
      }
    }
    const web = new BufferGeometry();
    web.setAttribute('position', new Float32BufferAttribute(strands, 3));
    web.computeVertexNormals();
    this.p.add(silk, web);
  }
}

function berth(d: Props, x: number, child: boolean) {
  d.block(ink, x, 33, 6, 25, 31, 8, 2);
  d.block(walnut, x, 33, 9.6, 24.8, 30, 3.4, 1.5);
  d.block(cream, x, 33, 12, 23, 29, 4, 1.7);
  d.block(walnut, x, 47, 13.8, 24, 3, 11, 1);
  d.block(0xffe6bc, x - 0.3, 41, 15.1, 17, 8.4, 4.5, 2, child ? 0.09 : -0.06);
  d.oval(0xf5dab4, x, 41, 16.9, 7, 3.3, 0.71);
  for (const s of [-1, 1]) {
    d.block(oak, x + s * 12, 33, 11, 1.15, 30, 3.5, 0.5);
    d.round(brass, x + s * 11.4, 18, 10, 0.87, 7);
  }
}
export function quiltCover(p: Workshop, child: boolean, occupied: boolean) {
  const d = new Props(p),
    x = child ? 15 : 43;
  const cloth = child ? 0x28716e : 0x7b495f,
    border = child ? 0x81b5a0 : 0xcd8e8a;
  // A slack quilt stitched down in diamonds, with the edges tucked around the mattress.
  const quilt = new PlaneGeometry(24, 21, 36, 32);
  const pos = quilt.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i),
      v = pos.getY(i);
    const tuck = 3.9 * Math.pow(u / 12, 8) + 2.9 * Math.pow(Math.max(0, -v) / 10.5, 8);
    const seam = Math.abs(Math.sin((u + v) * 0.49) * Math.sin((u - v) * 0.49));
    const lift = occupied
      ? (child ? 9.3 : 13.9) *
        (1 - Math.pow(u / 12, child ? 4 : 6)) *
        (1 - 0.26 * Math.pow((v - 3) / 14, 2))
      : 0;
    pos.setXYZ(
      i,
      u,
      v + 0.39 * Math.cos(u * 0.65) - (occupied ? (child ? 3 : 4) : 0),
      15.3 + seam * 1.25 + 0.4 * Math.sin(u * 0.55 + v * 0.18) - tuck + lift,
    );
  }
  quilt.computeVertexNormals();
  d.paint(cloth, quilt, x, 27.8, 0);
  if (occupied) {
    const z = child ? 25.2 : 29.2;
    d.cord(
      border,
      1.12,
      [x - 11, 33, 15],
      [x - 7, 33, z - 2.7],
      [x, 33, z],
      [x + 7, 33, z - 2.7],
      [x + 11, 33, 15],
    );
  } else {
    d.block(border, x, 36, 16.1, 22.8, 3.6, 2.2, 1, -0.046);
    d.cord(cream, 0.25, [x - 10, 35.5, 17.18], [x, 35, 17.3], [x + 10, 34.65, 17.1]);
    if (!child) d.block(0xb88150, x - 6, 23, 16.4, 5, 3.9, 0.42, 0.16, 0.21);
  }
  if (child) d.bear(x + 6, 29, occupied ? 24 : 16.1);
}
export function quarters(p: Workshop) {
  const d = new Props(p);
  berth(d, 15, true);
  berth(d, 43, false);
  // A little walnut writing desk, bolted down between the pantry and the bunks.
  d.block(iron, -33, 40, 6, 30, 11, 11, 1);
  d.block(walnut, -33, 36, 11.7, 33, 18, 2.8, 1.2);
  d.block(0x925935, -33, 36, 13, 32, 17, 0.66, 0.32);
  for (let i = 0; i < 14; i++)
    d.block(
      i % 4 ? walnut : oak,
      -33 + Math.sin(i * 1.4) * 8,
      28 + i * 1.18,
      13.35,
      7 + 6 * Math.cos(i),
      0.13,
      0.06,
    );
  d.paint(0x5e3426, new TorusGeometry(1.9, 0.22, 4, 20), -23, 32, 13.38);
  d.papers(-33, 34, 13.4);
  d.mug(-24, 37, 13.4);
  d.lamp(-44, 40, 13.5);
  d.round(iron, -35, 21, 4, 3, 7);
  d.round(0x70372b, -35, 21, 8, 5.8, 2.9);
  d.round(0x8d4c32, -35, 21, 9.5, 5.1, 1.35);
  d.oval(0x66372d, -36, 22, 10.15, 1.65, 1, 0.27);
  d.block(walnut, -10, 33, 9, 17, 28, 15, 1.2);
  d.block(oak, -10, 33, 16.8, 18, 29, 1.8, 0.7);
  // The shelf holds a plumbed nursery. A grow strip spans both mounting rails.
  d.block(iron, -12, 41, 19, 22, 10, 3.3, 1.3);
  d.block(ink, -12, 41, 20.6, 20, 8.5, 1.1, 0.45);
  for (const x of [-22, -2]) {
    d.block(brass, x, 45.5, 23, 1.2, 1.3, 12, 0.4);
    d.block(iron, x, 46.5, 17, 3, 2.5, 8, 0.4);
  }
  d.block(iron, -12, 45, 29, 23, 2.3, 2.1, 0.7);
  d.block(0xffe4a0, -12, 43.8, 29, 18, 1.15, 1.2, 0.44, 0, lit);
  d.cord(0x516e64, 0.69, [-23, 41, 19], [-27, 42, 19], [-30, 46, 16], [-54, 46, 11], [-59, 39, 8]);
  for (let i = 0; i < 22; i++) {
    const x = -21 + (i % 10) * 2,
      y = 40.6 + Math.cos(i * 5) * 1.5;
    d.leaf(
      [x, y, 21],
      -1.4 + Math.sin(4 * i) * 1.5,
      4.4 + Math.sin(i) * 2,
      1.44,
      2.4 + Math.cos(i * 3) * 2,
      i % 2 ? 0x477549 : 0x86aa4e,
    );
  }
  d.vine(
    [
      [-6, 40, 23],
      [-14, 37, 24],
      [-20, 35, 21],
      [-22, 30, 17],
      [-19, 24, 13],
      [-17, 21, 8],
    ],
    5.2,
  );
  d.vine(
    [
      [-19, 42, 24],
      [-26, 45, 21],
      [-33, 46, 19],
      [-40, 44, 18],
    ],
    4.2,
  );
  d.bloom(-16, 41, 26.2);
  d.bloom(-9, 38, 25);
  for (let j = 0; j < 4; j++) {
    d.block(books[j] ?? teal, -10, 25, 18.7 + j * 1.45, 10, 7, 1.45, 0.24, Math.sin(j) * 0.24);
    d.block(cream, -10, 25, 19 + j * 1.45, 9.7, 7.1, 0.6, 0, Math.sin(j) * 0.24);
  }
  // The children's drawings hang from bent wire inside the hull.
  d.cord(0x362822, 0.3, [-3, 48, 27], [20, 47, 23], [56, 48, 27]);
  for (let i = 0; i < 6; i++) {
    const x = 2 + i * 9.5,
      z = 21 + 0.004 * (x - 24) ** 2;
    const pin = (c: number, u: number, v: number, w: number, h: number, depth: number) => {
      d.paint(
        c,
        new BoxGeometry(w, h, 0.4).rotateX(0.79),
        x + u,
        46 + v * 0.7 - depth,
        z + v * 0.71 + depth,
      );
    };
    pin(cream, 0, 0, 7.6, 8, 0);
    pin(books[i % 5] ?? iron, 0, 0.4, 6, 5.4, 0.31);
    pin(0xffd884, 1, 1, 2.3, 2.1, 0.58);
    pin(iron, 0, 3.9, 0.9, 2, 0.52);
  }
  d.block(walnut, 67, 41, 7, 16, 13, 13, 1);
  d.block(oak, 67, 41, 13, 17, 14, 1.7, 0.65);
  d.lamp(64, 41, 14);
  d.mug(71, 39, 14);

  // Roll-up woven runner, with fringe and two faded geometric borders.
  d.block(0x713328, 32, 0, 1.49, 65, 17, 0.47, 0.18);
  for (const s of [-1, 1]) {
    d.block(0xe1a15b, 32, s * 6.9, 1.79, 62, 0.75, 0.1);
    d.block(0xcd8050, 32, s * 5.7, 1.79, 62, 0.36, 0.1);
    for (let i = 0; i < 16; i++)
      d.block(0xc09a64, 32 + 33 * s, i - 7.5, 1.54, 2.7 + (i % 3), 0.44, 0.3);
  }
  for (let i = 0; i < 7; i++) {
    d.block(0xb67247, 5 + i * 9, 0, 1.82, 5.4, 5.4, 0.14, 0, Math.PI / 4);
    d.block(i % 2 ? teal : 0x74352a, 5 + i * 9, 0, 1.97, 3.8, 3.8, 0.14, 0, Math.PI / 4);
    d.block(cream, 5 + i * 9, 0, 2.11, 1.8, 1.8, 0.14, 0, Math.PI / 4);
  }

  d.web([-152, 37, 11], [-118, 44, 13], [-149, 14, 12]);
  d.web([86, -61, 13], [65, -49, 15], [87, -37, 11]);
  // Patch plates on the water tank, grime under its bands, a tool roll and a pair of boots.
  d.block(0x4d3322, 7, -32, 16.94, 6.7, 6.9, 0.8, 0.27);
  d.block(0xe2cf9b, 7, -32, 17.46, 5, 5.9, 0.45, 0.15);
  for (const y of [-33, -32, -31]) d.block(iron, 7, y, 17.74, 3.2, 0.41, 0.2);
  for (const s of [-1, 1]) {
    d.oval(0x292024, 62 + 3.6 * s, 21, 2.4, 2.9, 4.2, 1.4, s * 0.13);
    d.oval(0x82472a, 62 + 3.6 * s, 21, 3.8, 2.68, 4.1, 1.68, s * 0.13);
    d.round(0x633120, 62 + 3.6 * s, 22.5, 5.4, 2.49, 2.34);
    d.round(ink, 62 + 3.6 * s, 22.5, 6.6, 1.84, 0.3);
  }
  d.block(0x725446, -74, 31, 17, 14, 12, 2, 0.56, 0.13);
  for (let i = 0; i < 4; i++) {
    const x = -79 + 3 * i;
    d.block(iron, x, 30, 18.46, 1.2, 9 + i, 1.1, 0.22, -0.13, metal);
    d.block(i % 2 ? 0xb58647 : 0x9d3924, x + 0.4, 34, 19.2, 1.9, 5, 1.4, 0.64, -0.13);
  }
  // Service area, bundled hoses, a hanging extension lead and taped spares.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      d.cord(
        [iron, 0x8e4e30, 0x776c58][i] ?? iron,
        0.94,
        [-149, 17 * s, 10 + i * 2],
        [-137, 27 * s, 13 + i * 2],
        [-108, 26 * s, 14 + i * 2],
        [-96, 16 * s, 9 + i * 2],
      );
    }
    d.block(ink, -75, s * 37, 2, 11, 12, 1, 0.4);
  }
  for (let j = 0; j < 3; j++)
    d.paint(
      j === 2 ? 0xb3612e : iron,
      new TorusGeometry(7 - j * 0.4, 0.87, 6, 28),
      -70,
      -33,
      3 + j * 1.6,
    );
  d.cord(0xbb6533, 0.99, [-64, -33, 5], [-57, -29, 4], [-69, -20, 3], [-76, -18, 3]);
  d.block(iron, -77, -18, 3.4, 4, 3.3, 3.6, 0.65);
  d.block(0x885331, 37, -34, 6.3, 18, 15, 10, 1.6, -0.13);
  d.block(0xc39966, 37, -34, 11.5, 4, 15, 0.55, 0, -0.13);
  d.papers(37, -34, 11.9);
}

export function bridgeLife(p: Workshop) {
  const d = new Props(p);
  for (const s of [-1, 1]) {
    d.block(0x262029, 127, s * 10, 19, 15, 3.5, 2.2, 0.96);
    d.cord(0x15181d, 1, [130, s * 9, 20], [134, s * 10, 25], [137, s * 10, 26]);
    d.oval(0x984634, 137, s * 10, 26, 2.45, 1.95, 1.39);
    d.block(0x97472b, 125, s * 5.6, 15.6, 12.7, 5.1, 3, 1.45);
    d.cord(
      iron,
      0.72,
      [101, s * 15, 2.8],
      [108, s * 20, 3],
      [142, s * 16, 3],
      [155, s * 10, 4],
      [168, s * 17, 8],
    );
  }
  d.block(0xa85e38, 123, 0, 21, 5.7, 16, 9, 2.3);
  d.block(0x4b2f28, 121, 0, 25, 6.4, 13, 4.3, 2);
  d.block(walnut, 150, -20, 10, 17, 9, 2.5, 0.95, -0.22);
  d.round(iron, 149, -20, 5.5, 2.2, 8);
  d.mug(145, -21, 11.5);
  d.papers(153, -19, 11.4);
  // The port console recess doubles as a curved, irrigated fern bed along the glazing.
  const rail = (offset: number, z: number): XYZ[] => [
    [95, 53 + offset, z],
    [104, 51 + offset, z],
    [121, 45 + offset, z],
    [137, 39 + offset, z],
    [151, 33 + offset, z],
  ];
  d.cord(iron, 6, ...rail(0, 8));
  d.cord(0x253e2d, 4.6, ...rail(0, 11));
  d.cord(0x936b46, 1.3, ...rail(-5, 13));
  d.cord(iron, 1.8, ...rail(5, 15));
  d.cord(0xa9d9cb, 0.55, ...rail(5, 16.7));
  for (let i = 0; i < 10; i++) {
    const x = 98 + i * 5.35,
      y = 53.2 - (x - 98) * 0.365;
    for (let k = 0; k < 7; k++) {
      const a = i * 1.81 + k * 2.4;
      d.leaf(
        [x, y, 14],
        a,
        4.75 + 2.6 * Math.sin(a),
        1.73,
        3.8 + 3.6 * Math.cos(k * 1.83 + i),
        k % 3 === 1 ? 0x457653 : k % 3 === 2 ? 0x99b263 : 0x305d4c,
      );
    }
  }
  d.vine(
    [
      [140, 37, 16],
      [146, 33, 16],
      [155, 30, 17],
      [163, 27, 15],
      [170, 25, 16],
    ],
    4.5,
  );
  d.vine(
    [
      [108, 47, 17],
      [99, 45, 18],
      [95, 39, 14],
      [99, 32, 11],
      [96, 25, 6],
    ],
    5.9,
  );
  for (const x of [106, 111, 134]) d.bloom(x, 53 - (x - 98) * 0.37, 21);
  // Two analogue pressure dials beside the centre screen.
  for (const s of [-1, 1]) {
    d.round(iron, 181, s * 10.6, 10.8, 3.9, 8);
    d.round(cream, 181, s * 10.6, 15, 3.1, 0.6);
    d.block(0x882723, 181, s * 10.6, 15.42, 4, 0.62, 0.38, 0, 0.8 * s);
  }
  // Warm radar display in the centre, coolant gauges and rows of different switches.
  for (let i = 0; i < 3; i++) {
    const s = -1;
    const x = 105 + i * 15,
      y = s * (51 - i * 6);
    for (let j = -2; j <= 2; j++)
      d.round(
        j === 1 ? amber : 0x718491,
        x + j * 1.7,
        y - 5.3 * s,
        18.6,
        0.5,
        0.9,
        0.48,
        j === 1 ? lit : metal,
      );
  }
  d.round(ink, 181, 0, 17.7, 6.9, 1.56);
  d.round(0x195154, 181, 0, 18.6, 5.8, 0.6);
  for (const r of [2.5, 5]) d.paint(0x99d5b3, new TorusGeometry(r, 0.2, 4, 26), 181, 0, 19.1, lit);
  d.block(0xffb96d, 182, 1.3, 19.4, 0.7, 5, 0.3, 0, -0.52, lit);
  d.web([225, -18, 11], [203, -27, 13], [227, 9, 10]);
}

const pane = new MeshStandardMaterial({
  name: 'Extension glazing',
  color: 0x8cbbcd,
  metalness: 0.24,
  roughness: 0.12,
  transparent: true,
  opacity: 0.21,
  depthWrite: false,
  side: DoubleSide,
});
// Tangent frames follow the capsule. In the cutaway the same windows look out into the dark.
export function bayWindows(
  p: Workshop,
  side: number,
  interior: boolean,
  empty: boolean,
  half = 19,
) {
  const d = new Props(p);
  const angle = side * (interior ? -0.68 : 0.83);
  const radius = empty ? 22 : 19;
  const y = interior ? side * (half + 0.5) : radius * Math.sin(angle);
  const z = interior ? 11.3 : radius * Math.cos(angle) + (empty ? 0 : 2);
  const place = (u: number, v: number) =>
    [
      y + u * Math.cos(angle) + v * Math.sin(angle),
      z - u * Math.sin(angle) + v * Math.cos(angle),
    ] as const;
  const patch = (
    c: number,
    x: number,
    u: number,
    v: number,
    w: number,
    h: number,
    t: number,
    r: number,
    m: Material = metal,
  ) => {
    const [py, pz] = place(u, v);
    d.paint(c, new RoundedBoxGeometry(w, h, t, 1, r).rotateX(-angle), x, py, pz, m);
  };
  const night = 0x122a3a;
  for (const s of [-1, 1]) {
    const x = s * 13.4;
    patch(iron, x, 0, 0, 17.6, 11.2, 3.1, 1.48);
    patch(0xb2976c, x, 0, 1.62, 15.7, 9.5, 1.2, 0.57);
    patch(ink, x, 0, 2.2, 14.5, 8.2, 0.96, 0.46);
    patch(interior ? night : 0xc5743b, x, 0, 2.71, 13.3, 6.8, 0.25, 0.1, lit);
    for (let j = 0; j < 4; j++) {
      if (interior)
        patch(
          0xa6d7ef,
          x - 4 + j * 2.6,
          Math.sin(j * 4 + s) * 1.8,
          2.9,
          j === 2 ? 0.57 : 0.29,
          0.39,
          0.16,
          0.03,
          lit,
        );
      else {
        patch(j % 2 ? 0xffcb80 : 0xf8ad65, x - 4.5 + j * 3, 0.45, 2.91, 2.92, 5.5, 0.17, 0.06, lit);
        patch(0x583a31, x - 4.5 + j * 3, side * 2.3, 3, 2.8, 1.2 + (j % 3) * 0.63, 0.25, 0.08);
      }
    }
    const [py, pz] = place(0, 3.22);
    p.add(pane, new PlaneGeometry(13.4, 6.9).rotateX(-angle), x, py, pz);
    patch(iron, x + 1, 0, 3.4, 0.91, 7.8, 0.75, 0.24);
    patch(interior ? 0x71a9bc : cream, x, -2.55 * side, 3.38, 10.5, 0.49, 0.26, 0.1, lit);
    for (const j of [-1, 1]) patch(ink, x + 7.9 * j, 0, 1.66, 0.8, 1, 0.5, 0.22);
  }
}
export function bayLife(
  p: Workshop,
  id: Room | null,
  side: number,
  half: number,
  vertical: boolean,
) {
  const d = new Props(p);
  bayWindows(p, side, true, !id, half);
  for (const s of [-1, 1]) {
    d.cord(
      0x88502f,
      0.65,
      [s * 18, -side * 15, 6],
      [s * 27, -side * 10, 8],
      [s * 29, side * 9, 7],
      [s * 19, side * (half - 2), 7],
    );
    for (let j = 0; j < 4; j++)
      d.block(j % 2 ? 0xd2a059 : ink, s * (12.5 + j * 2.35), -side * 13, 4, 1.7, 3, 1, 0, 0.37);
  }
  if (!id) {
    // Spare rooms become overflow stores until a machine is fitted.
    d.block(walnut, 13, 4 * side, 6, 16, 15, 9, 1.5, -0.15);
    d.block(0xc89e65, 13, 4 * side, 10.9, 3, 15, 0.8, 0.3, -0.15);
    d.block(iron, -8, 6 * side, 5, 15, 12, 7, 1.1, 0.2);
    d.papers(-9, 6 * side, 8.7);

    d.web([-23, side * 17, 11], [-3, side * 18, 14], [-31, -side * 1, 8]);
  } else if (id === 'lab' || id === 'observatory' || id === 'freight') {
    if (!vertical) d.mug(-25, 0, 2);
  } else {
    d.round(ink, 24, side * 7, 8, 3.5, 12);
    d.round(brass, 24, side * 7, 13, 3.7, 1.2);
    d.round(0x839197, 24, side * 7, 15, 2.1, 2.3);
    if (!vertical) d.paint(0xb35329, new TorusGeometry(3.7, 0.92, 6, 17), -25, -5 * side, 4.5);
  }
}
