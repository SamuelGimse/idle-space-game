import {
  BackSide,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  MeshToonMaterial,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import {
  mergeGeometries,
} from 'three/addons/utils/BufferGeometryUtils.js';

import {
  type Design,
} from './designs.ts';
import {
  metalFinish,
  metalUV,
} from './finish.ts';

type XY = [number, number];
type XYZ = [number, number, number];
const cache = new Map<Design, Group>();
export function exterior(d: Design) {
  let template = cache.get(d);
  if (!template) {
    template = construct(d);
    cache.set(d, template);
  }
  return template.clone();
}
function construct(d: Design) {
  const toon = d.name === 'Vector';
  const parts = new Map<Material, BufferGeometry[]>();
  const coat = (color: number, m = 0.34, r = 0.54) =>
    toon ? new MeshToonMaterial({ color }) : metalFinish(color, m, r);
  const dark = coat(0x21242a),
    iron = coat(0x6b727b, 0.72, 0.41),
    white = coat(0xd8d6ca, 0.19),
    brass = coat(0xd49941, 0.7, 0.35);
  const glass = new MeshPhysicalMaterial({
    color: 0x102a40,
    metalness: 0.62,
    roughness: 0.08,
    clearcoat: 1,
    envMapIntensity: 2.9,
  });
  const light = (color: number) => new MeshBasicMaterial({ color });
  const amber = light(0xffb66a),
    blue = light(0x84d8e4);
  function add(m: Material, g: BufferGeometry, x = 0, y = 0, z = 0) {
    const geo = g.index ? g.toNonIndexed() : g;
    geo.translate(x, y, z);
    metalUV(geo);
    const batch = parts.get(m) ?? [];
    batch.push(geo);
    parts.set(m, batch);
  }
  function shell(m: Material, xy: XY[], z: number, h: number, b = 2) {
    const s = new Shape();
    for (const [i, [x, y]] of xy.entries())
      if (i) s.lineTo(x, y);
      else s.moveTo(x, y);
    s.closePath();
    add(
      m,
      new ExtrudeGeometry(s, { depth: h, bevelSize: b, bevelThickness: b, bevelSegments: 1 }),
      0,
      0,
      z,
    );
  }
  function tube(m: Material, r: number, ...pts: XYZ[]) {
    add(
      m,
      new TubeGeometry(
        new CatmullRomCurve3(pts.map((p) => new Vector3(...p))),
        pts.length === 2 ? 1 : pts.length * 5,
        r,
        8,
      ),
    );
  }
  function ball(m: Material, x: number, y: number, z: number, w: number, h: number, k: number) {
    add(m, new SphereGeometry(1, 36, 20).scale(w, h, k), x, y, z);
  }
  function tank(
    m: Material,
    x: number,
    y: number,
    z: number,
    len: number,
    r: number,
    end = r,
    n = 32,
  ) {
    add(m, new CylinderGeometry(end, r, len, n).rotateZ(-Math.PI / 2), x, y, z);
  }
  function ring(
    m: Material,
    x: number,
    y: number,
    z: number,
    r: number,
    t: number,
    ax = 0,
    ay = Math.PI / 2,
  ) {
    add(m, new TorusGeometry(r, t, 10, 72).rotateX(ax).rotateY(ay), x, y, z);
  }
  function straps(x: number, y: number, z: number, r: number, span: number, n: number) {
    for (let i = 0; i < n; i++) {
      const a = x - span / 2 + (i * span) / (n - 1);
      ring(dark, a, y, z, r, 2.1);
      ring(iron, a + 3, y, z, r, 1);
    }
  }
  function portholes(x: number, y: number, z: number, n: number, step = 8, m: Material = amber) {
    for (let i = 0; i < n; i++) ball(m, x + i * step, y, z, 2.1, 1.8, 2.2);
  }
  const sides = [-1, 1];
  switch (d.name) {
    case 'Odyssey': {
      // Fabric insulation, service truss and gold foil tanks.
      tank(white, -112, 0, 1, 118, 61, 61, 16);
      straps(-112, 0, 1, 61, 103, 5);
      tank(iron, -165, 0, 1, 22, 37, 61, 16);
      tank(white, 90, 0, 0, 89, 70, 70, 16);
      straps(90, 0, 0, 70, 82, 3);
      tank(white, 171, 0, 0, 77, 68, 34, 12);
      tank(dark, 220, 0, 0, 26, 33, 24, 12);
      ring(iron, 232, 0, 0, 23, 3);
      tank(glass, 234, 0, 0, 5, 21);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const anchor = (x: number, r: number, t = a): XYZ => [x, r * Math.cos(t), r * Math.sin(t)];
        tube(iron, 2, anchor(-53, 56), anchor(47, 63));
        tube(iron, 1.6, anchor(-53, 56), anchor(0, 62, a + Math.PI / 4), anchor(47, 63));
        tube(dark, 2.3, anchor(131, 69), anchor(211, 35));
        tube(glass, 7, anchor(161, 55), anchor(188, 43));
      }
      for (const s of sides) {
        add(brass, new IcosahedronGeometry(38, 2), -5, 34 * s, 0);
        tank(iron, -95, s * 69, 0, 72, 12);
        straps(-95, s * 69, 0, 12, 55, 3);
        tube(brass, 2, [-140, s * 59, 20], [-70, s * 68, 20], [40, s * 71, 22], [75, s * 64, 30]);
        portholes(59, 66 * s, 21, 4);
      }
      tank(iron, -5, 0, 0, 140, 18);
      tube(iron, 3, [-75, 0, 55], [-80, 0, 95]);
      add(
        white,
        new SphereGeometry(31, 30, 12, 0, Math.PI * 2, 0, 1.1).scale(1, 0.38, 1).rotateX(0.97),
        -80,
        0,
        89,
      );
      tube(iron, 1.2, [-80, 0, 95], [-80, -35, 68]);
      break;
    }
    case 'Rustbelt': {
      const oxide = coat(0xc54a1f, 0.24, 0.8),
        rubber = coat(0x211e1b);
      tank(oxide, -8, 0, 0, 282, 87);
      ball(oxide, 130, 0, 0, 81, 87, 86);
      ball(rubber, -143, 0, 0, 47, 81, 80);
      straps(-14, 0, 0, 88, 257, 6);
      ball(glass, 184, 0, 15, 51, 65, 52);
      for (const s of sides) {
        tube(rubber, 6, [121, s * 78, 39], [197, s * 69, 41], [237, s * 44, 35], [241, 0, 35]);
        tube(iron, 3, [121, s * 82, -12], [215, s * 66, -13], [247, 0, -13]);
        for (const x of [-122, -72, 30, 74]) {
          tube(brass, 2.3, [x, 83 * s, -20], [x, 93 * s, 33], [x, 55 * s, 84], [x, 0, 92]);
        }
        tank(rubber, -20, 89 * s, -19, 210, 21);
        straps(-20, 89 * s, -19, 22, 196, 6);
        portholes(53, s * 84, 26, 5, 9);
        for (let i = 0; i < 3; i++)
          tube(
            iron,
            1.7,
            [-161, s * (24 + i * 6), 76],
            [-120, s * (24 + i * 6), 91],
            [40, s * (24 + i * 6), 89],
            [92, s * (24 + i * 6), 77],
          );
      }
      for (let i = -2; i <= 2; i++)
        tube(rubber, 2.4, [171, i * 22, 69], [231, i * 22, 45], [245, i * 20, -18]);
      shell(
        oxide,
        [
          [-105, -37],
          [-64, -37],
          [-52, 0],
          [-64, 37],
          [-105, 37],
        ],
        81,
        23,
      );
      for (let i = 0; i < 5; i++) tube(amber, 1.2, [-99 + i * 7, -40, 98], [-96 + i * 7, -40, 98]);
      break;
    }
    case 'Monolith': {
      const stone = coat(0x414549, 0.12, 0.92),
        ash = coat(0x17191c, 0.1, 0.96);
      shell(
        ash,
        [
          [-181, -60],
          [140, -60],
          [186, 50],
          [-139, 64],
        ],
        -53,
        80,
      );
      for (const s of sides) {
        const poly: XY[] = [
          [-192, 9 * s],
          [224, 9 * s],
          [162, 98 * s],
          [-128, 98 * s],
        ];
        shell(stone, poly, -58, s > 0 ? 157 : 101, 1.1);
        tube(amber, 1.2, [-126, s * 99, 5], [144, s * 99, 5]);
        tube(amber, 1.2, [-173, 9 * s, s > 0 ? 99 : 43], [219, 9 * s, s > 0 ? 99 : 43]);
        for (let i = 0; i < 14; i++)
          tube(ash, 0.75, [i * 4 + 42, s * 99, 2], [i * 4 + 42, s * 99, 10]);
      }
      shell(
        amber,
        [
          [-178, -6],
          [206, -6],
          [203, 6],
          [-174, 6],
        ],
        23,
        2,
        0.6,
      );
      shell(
        ash,
        [
          [-166, 23],
          [-77, 23],
          [-99, 96],
          [-123, 96],
        ],
        98,
        29,
        0.4,
      );
      break;
    }
    case 'Deco': {
      const enamel = new MeshPhysicalMaterial({
        color: 0x124248,
        metalness: 0.45,
        clearcoat: 1,
        roughness: 0.24,
      });
      const gold = new MeshStandardMaterial({ color: 0xeeb561, metalness: 0.74, roughness: 0.24 });
      ball(enamel, 24, 0, 0, 217, 88, 59);
      ball(gold, 74, 0, 45, 126, 50, 14);
      ball(glass, 93, 0, 51, 103, 43, 15);
      for (const s of sides) {
        for (let i = 0; i < 4; i++) {
          const y = (58 + i * 7) * s;
          tube(
            gold,
            1.7,
            [-197, y, -19 + i * 6],
            [-72, (82 - i * 2) * s, 4 + i * 5],
            [39, (90 - i * 2) * s, 4 + i * 5],
            [173, (65 - i * 1.7) * s, 4 + i * 5],
            [237, 0, 5 + i * 5],
          );
        }
        tube(
          amber,
          1.25,
          [-102, 75 * s, 16],
          [-37, 86 * s, 15],
          [115, 83 * s, 15],
          [186, s * 56, 15],
        );
        for (let i = 0; i < 4; i++) {
          const a = -254 + i * 22;
          shell(
            i % 2 ? gold : enamel,
            [
              [a, s * (123 - i * 10)],
              [-116, s * 31],
              [38, s * 44],
              [-146, s * (99 - i * 10)],
            ],
            i * 9,
            6,
            2,
          );
        }
      }
      for (let i = -3; i <= 3; i++) {
        tube(gold, 1.2, [-126, i * 6, 42], [-65, i * 8, 56], [10, i * 8, 60]);
      }
      break;
    }
    case 'Nautilus': {
      const bone = coat(0xd9c6a1, 0.06, 0.74),
        skin = new MeshPhysicalMaterial({ color: 0x204944, roughness: 0.36, clearcoat: 1 });
      ball(skin, 8, 0, 0, 190, 91, 62);
      ball(glass, 139, 0, 0, 81, 55, 49);
      for (const s of sides) {
        ball(skin, -32, s * 76, -9, 122, 67, 28);
        for (let i = 0; i < 12; i++) {
          const x = -146 + i * 26;
          const w = Math.sqrt(1 - (x / 196) ** 2);
          tube(
            bone,
            6 * w,
            [x, 0, 67 * w],
            [x + 26, s * 61 * w, 50 * w],
            [x + 6, 99 * s * w, 12],
            [x - 39, s * (148 + i * 2) * w, -12],
            [x - 72, s * (154 + i * 2) * w, -21],
          );
          ball(blue, x + 16, s * 83 * w, 36 * w, 2.3, 2.3, 3.4);
        }
        for (let i = 0; i < 4; i++)
          tube(
            bone,
            4 - i * 0.55,
            [120, 65 * s, 9],
            [195, (64 - i * 7) * s, 27 - i * 10],
            [239 + i * 7, 34 * s, 5 - i * 5],
          );
      }
      tube(bone, 8, [-188, 0, 4], [-83, 0, 67], [47, 0, 69], [167, 0, 39], [232, 0, 1]);
      break;
    }

    case 'Vector': {
      const red = coat(0xf1492d),
        frost = coat(0xf4f3ea),
        navy = coat(0x273858);
      shell(
        navy,
        [
          [-177, -60],
          [49, -83],
          [271, -10],
          [271, 10],
          [49, 83],
          [-177, 60],
        ],
        -26,
        42,
      );
      shell(
        frost,
        [
          [-161, -29],
          [75, -47],
          [289, -7],
          [289, 7],
          [75, 47],
          [-161, 29],
        ],
        13,
        26,
        6,
      );
      for (const s of sides) {
        const wing = (m: Material, poly: XY[], z: number, h: number) =>
          shell(
            m,
            poly.map(([x, y]) => [x, y * s]),
            z,
            h,
          );
        wing(
          frost,
          [
            [-197, 167],
            [-142, 54],
            [128, 26],
            [-55, 132],
          ],
          -12,
          16,
        );
        wing(
          red,
          [
            [-184, 161],
            [-166, 120],
            [-11, 99],
            [-53, 132],
          ],
          5,
          2,
        );
        wing(
          navy,
          [
            [-165, 53],
            [17, 48],
            [51, 91],
            [-178, 98],
          ],
          8,
          19,
        );
        wing(
          frost,
          [
            [-181, 49],
            [-3, 51],
            [-42, 84],
            [-153, 88],
          ],
          26,
          18,
        );
        wing(
          red,
          [
            [-155, 59],
            [-115, 62],
            [-94, 88],
            [-132, 88],
          ],
          43,
          3,
        );
        wing(
          navy,
          [
            [-187, 80],
            [-82, 74],
            [-24, 39],
            [-154, 41],
          ],
          45,
          5,
        );
        for (let i = 0; i < 6; i++)
          tube(white, 1.6, [-98 + i * 8, s * 55, 54], [-105 + i * 8, s * 71, 54]);
      }
      shell(
        navy,
        [
          [22, -20],
          [134, -19],
          [213, 0],
          [134, 19],
          [22, 20],
        ],
        40,
        13,
        4,
      );
      shell(
        red,
        [
          [13, -19],
          [42, -19],
          [74, 19],
          [45, 19],
        ],
        54,
        2,
      );
      tube(blue, 2.3, [72, -14, 56], [143, -10, 56], [171, -4, 56]);
      break;
    }
    case 'Reliquary': {
      for (const s of sides)
        for (let i = 0; i < 7; i++) {
          const x = -135 + i * 38;
          tube(brass, 2.2, [x, 62 * s, 32], [x, 54 * s, 61], [x + 3, 33 * s, 77], [x + 14, 0, 103]);
          tube(amber, 1.1, [x + 7, s * 39, 43], [x + 7, s * 39, 60]);
          tube(amber, 1.1, [x + 14, s * 39, 43], [x + 14, s * 39, 60]);
        }
      const copper = coat(0x697968, 0.61, 0.74),
        base = coat(0x493a31, 0.57, 0.59);
      shell(
        base,
        [
          [-177, -61],
          [136, -61],
          [217, 0],
          [136, 61],
          [-177, 61],
        ],
        -42,
        76,
      );
      shell(
        copper,
        [
          [-163, -38],
          [118, -38],
          [205, 0],
          [118, 38],
          [-163, 38],
        ],
        34,
        33,
      );
      for (let i = 0; i < 9; i++) {
        const x = -143 + i * 35;
        for (const s of sides) {
          const y = 52 * s;
          tube(brass, 2, [x, y, 26], [x, 34 * s, 69], [x + 5, 0, 96]);
          tube(copper, 5, [x, 94 * s, -26], [x, 92 * s, 8], [x, 50 * s, 34], [x, 36 * s, 79]);
          const h = i === 2 || i === 7 ? 128 : 57;
          const needle = new CylinderGeometry(0, 10, h, 7).rotateX(Math.PI / 2);
          add(copper, needle, x, 92 * s, h / 2);
          ring(brass, x, 92 * s, 6, 11, 1.6, 0, 0);
          for (const a of [9, 16, 23])
            tube(amber, 1.45, [x + a, 62 * s, -21], [x + a, 62 * s, 14], [x + a + 2, 62 * s, 19]);
        }
      }
      for (let i = 0; i < 3; i++) {
        const x = -77 + i * 75,
          h = i === 1 ? 117 : 67;
        add(brass, new CylinderGeometry(3, 24, h, 8).rotateX(Math.PI / 2), x, 0, 71 + h / 2);
        ring(copper, x, 0, 86, 23, 4, 0, 0);
      }
      break;
    }
    case 'Helios': {
      tank(iron, -32, 0, 0, 282, 38);
      straps(-31, 0, 0, 39, 262, 11);
      ball(white, 110, 0, 0, 86, 61, 57);
      ball(glass, 171, 0, 0, 48, 49, 40);
      const foil = new MeshPhysicalMaterial({
        color: 0xf1a447,
        metalness: 0.84,
        roughness: 0.28,
        side: DoubleSide,
        envMapIntensity: 2.4,
      });
      for (const s of sides) {
        const tip: XYZ = [-63, 203 * s, 110];
        tube(iron, 2, [-169, 0, 0], tip, [116, 0, 0]);
        for (let i = 0; i < 5; i++) {
          const x = -174 + i * 57;
          const start: XYZ = [x, 16 * s, 0],
            end: XYZ = [x + 52, 16 * s, 0];
          const positions: number[] = [];
          const point = (u: number, v: number) => {
            const t = 1 - v;
            return [
              (x + 52 * u) * t + tip[0] * v,
              16 * s * t + tip[1] * v,
              tip[2] * v + 14 * Math.sin(u * Math.PI) * t + Math.cos(v * 43 + u * 10) * 1.1 * t,
            ];
          };
          for (let j = 0; j < 12; j++)
            for (let k = 0; k < 16; k++) {
              const a = j / 12,
                b = k / 16,
                c = (j + 1) / 12,
                e = (k + 1) / 16;
              positions.push(
                ...point(a, b),
                ...point(c, b),
                ...point(c, e),
                ...point(a, b),
                ...point(c, e),
                ...point(a, e),
              );
            }
          const sail = new BufferGeometry();
          sail.setAttribute('position', new Float32BufferAttribute(positions, 3));
          sail.computeVertexNormals();
          add(foil, sail);
          tube(dark, 1, start, tip, end);
        }
        ball(blue, -63, s * 203, 110, 4, 4, 4);
      }
      break;
    }
    case 'Drifter': {
      const orange = coat(0xbd5a27),
        olive = coat(0x727040),
        aqua = coat(0x41818c);
      const patches = [orange, olive, white, aqua, iron];
      shell(
        dark,
        [
          [-180, -65],
          [117, -72],
          [196, -24],
          [163, 66],
          [-180, 66],
        ],
        -44,
        66,
      );
      for (const s of sides) {
        for (let i = 0; i < 4; i++) {
          const x = -177 + 74 * i,
            h = 25 + Math.sin(i + 3 * s) * 12;
          const m = patches[(i + (s > 0 ? 1 : 0)) % 5] ?? iron;
          shell(
            m,
            [
              [x, 6 * s],
              [x + 65, 6 * s],
              [x + 73, s * 74],
              [x + 3, s * 81],
            ],
            20,
            h,
          );
          for (let j = 0; j < 9; j++)
            tube(
              i === 1 ? iron : m,
              1.9,
              [x + 7 + j * 7, 9 * s, 22 + h],
              [x + 10 + j * 7, 70 * s, 22 + h],
            );
        }
      }
      tank(orange, -48, -89, 0, 217, 28);
      straps(-48, -89, 0, 28, 201, 7);
      tank(olive, -84, 88, -3, 151, 22);
      straps(-84, 88, -3, 23, 142, 4);
      shell(
        aqua,
        [
          [94, -46],
          [171, -39],
          [202, 5],
          [176, 49],
          [99, 57],
        ],
        9,
        43,
        5,
      );
      shell(
        dark,
        [
          [124, -48],
          [176, -41],
          [206, 3],
          [180, 49],
          [122, 56],
        ],
        32,
        13,
        1,
      );
      portholes(126, -49, 39, 7, 6);
      for (let i = 0; i < 5; i++)
        tube(amber, 2.4, [176 + i * 5, -40 + i * 8, 38], [180 + i * 5, -34 + i * 8, 38]);
      tube(iron, 5, [-107, 23, 46], [-109, 34, 97], [-133, 145, 114]);
      tube(brass, 2, [-170, 0, 34], [-108, 39, 117], [-133, 145, 114], [-132, 145, 68]);
      tube(dark, 2, [68, 2, 40], [79, 3, 105]);
      ball(amber, 79, 3, 105, 3, 3, 3);
      break;
    }
    case 'Orrery': {
      const ceramic = new MeshPhysicalMaterial({
        color: 0xf6fbff,
        metalness: 0.2,
        roughness: 0.16,
        clearcoat: 1,
        envMapIntensity: 2.3,
      });
      const mirror = new MeshStandardMaterial({
        color: 0xb6cadd,
        metalness: 1,
        roughness: 0.08,
        envMapIntensity: 2.2,
      });
      ball(glass, 22, 0, 0, 135, 74, 71);
      tank(mirror, -125, 0, 0, 112, 32);
      for (let i = 0; i < 3; i++) {
        const r = 191 - i * 32,
          a = [0.35, -0.75, 1.12][i] ?? 0,
          b = i * 0.33;
        ring(ceramic, 0, 0, 0, r, 11, a, b);
        ring(mirror, 0, 0, 0, r + 12, 4, a, b);
        ring(blue, 0, 0, 0, r - 12, 1.2, a, b);
      }
      ring(ceramic, 33, 0, 0, 74, 6);
      ring(mirror, 69, 0, 0, 71, 4);
      break;
    }
  }
  // Recessed docking collar connects the cargo doors to narrow pressure shells.
  shell(
    dark,
    [
      [-72, -83],
      [-13, -83],
      [-20, -18],
      [-68, -18],
    ],
    -7,
    24,
    1,
  );
  for (const x of [-70, -15]) tube(iron, 2.5, [x, -80, 17], [x, -62, 22], [x, -27, 15]);
  const result = new Group();
  result.name = 'Outer skin';
  const ink = new MeshBasicMaterial({ color: 0x090e18, side: BackSide });
  for (const [m, batch] of parts) {
    const geometry = mergeGeometries(batch);
    const mesh = new Mesh(geometry, m);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    result.add(mesh);
    if (toon) {
      const border = geometry.clone(),
        p = border.getAttribute('position'),
        n = border.getAttribute('normal');
      for (let i = 0; i < p.count; i++)
        p.setXYZ(
          i,
          p.getX(i) + 1.25 * n.getX(i),
          p.getY(i) + 1.25 * n.getY(i),
          p.getZ(i) + 1.25 * n.getZ(i),
        );
      result.add(new Mesh(border, ink));
    }
  }
  return result;
}
