import {
  CatmullRomCurve3,
  DodecahedronGeometry,
  Group,
  IcosahedronGeometry,
  type Material,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three';

import {
  metalFinish,
} from './finish.ts';
import {
  Workshop,
} from './odyssey.ts';
import {
  type Enemy,
  type EnemyType,
  stone,
} from './survival.ts';

export const colors = {
  hound: '#ff694c',
  ray: '#ed75ff',
  brood: '#ff4679',
  ram: '#ffbb54',
  warden: '#ff9d46',
};
const templates = new Map<EnemyType, Group>();
type Joint = [number, number, number];
function bulb(
  p: Workshop,
  m: Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  p.add(m, new SphereGeometry(1, 10, 7).scale(w, h, d), x, y, z);
}
// Taper each ring of a curved horn or tendril, including the terminal spine.
function taper(p: Workshop, m: Material, r: number, ...joints: Joint[]) {
  const path = new CatmullRomCurve3(joints.map((pt) => new Vector3(...pt)));
  const n = joints.length * 3;
  const tube = new TubeGeometry(path, n, r, 6);
  const pos = tube.getAttribute('position');
  for (let i = 0; i <= n; i++) {
    const center = path.getPointAt(i / n);
    for (let j = 0; j <= 6; j++) {
      const index = i * 7 + j;
      const v = new Vector3().fromBufferAttribute(pos, index).lerp(center, (0.94 * i) / n);
      pos.setXYZ(index, v.x, v.y, v.z);
    }
  }
  tube.computeVertexNormals();
  p.add(m, tube);
}
function creature(kind: EnemyType) {
  const ray = kind === 'ray',
    mother = kind === 'brood';
  const shell = metalFinish(ray ? 0x945498 : mother ? 0xab334c : 0xc45837, 0.15, 0.49);
  const hide = new MeshStandardMaterial({ color: ray ? 0x362645 : 0x421e2d, roughness: 0.48 });
  const tooth = metalFinish(0xe7c7a0, 0.1, 0.52);
  const blood = new MeshBasicMaterial({ color: colors[kind] });
  const head = new Workshop();
  bulb(head, hide, 0, 0, 0, 12, 8, 6);
  for (let i = 0; i < 4; i++) {
    const s = 1 - i * 0.15;
    bulb(head, shell, 2 - 4 * i, 0, 2, 5 * s, 8 * s, 6 * s);
    bulb(head, blood, 1 - 4 * i, 0, 2 + 6 * s, 1.15 * s, 2.6 * s, 0.6);
  }
  bulb(head, hide, 8, 0, 2, 5, 6, 5);
  for (const side of [-1, 1]) {
    bulb(head, blood, 10, side * 3, 5.5, 2.6, 1.3, 1.25);
    taper(head, tooth, 1.75, [8, side * 4, 0], [14, side * 6, 1], [18, side * 2, 2]);
    taper(head, shell, 2.5, [5, side * 5, 0], [8, side * 9, 2], [15, side * 10, 4]);
    if (mother) {
      for (let j = 0; j < 4; j++) {
        taper(
          head,
          tooth,
          1.2,
          [7 - j * 4, side * 5, 3],
          [5 - j * 4, side * 9, 7],
          [1 - j * 4, side * 11, 9],
        );
        bulb(head, blood, 6 - j * 4, side * 5, 6, 1, 1, 1);
      }
    }
  }
  const root = head.finish();
  for (const side of [-1, 1]) {
    const limb = new Workshop();
    if (ray || mother) {
      for (let i = 0; i < 5; i++) {
        const len = 16 - 1.95 * i;
        taper(
          limb,
          i === 0 ? shell : hide,
          3.1,
          [5 - i * 3, 0, 0],
          [1 - i * 3, side * len * 0.62, 1.5],
          [-11 - i * 1.6, side * len, 3],
        );
        taper(
          limb,
          blood,
          0.62,
          [5 - i * 3, 0, 3],
          [1 - i * 3, side * len * 0.62, 3.3],
          [-11 - i * 1.6, side * len, 3],
        );
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const x = 3 - i * 4;
        taper(
          limb,
          shell,
          1.6,
          [x, 0, 0],
          [x - 2, side * (8 - i), 1],
          [x - 9, side * (11 - i * 2), -1],
        );
        bulb(limb, blood, x - 2, side * (8 - i), 1, 1, 1, 1);
      }
    }
    const fin = limb.finish();
    fin.position.y = side * 5;
    root.add(fin);
  }
  const tail = new Workshop();
  for (let i = 0; i < (mother ? 9 : 3); i++) {
    const t = mother ? i - 4 : (i - 1) * 1.5;
    const len = mother ? 23 + (i % 3) * 3 : ray ? 19 : 13;
    taper(
      tail,
      i % 2 ? shell : hide,
      mother ? 1.7 : 1.28,
      [0, t, 0],
      [-len * 0.32, t * 1.6, 1],
      [-len * 0.65, 2 * t + 2, 0],
      [-len, 2.5 * t - 1, -2],
    );
    bulb(tail, blood, -len * 0.65, 2 * t + 2, 0, 0.95, 0.75, 0.8);
  }
  const fan = tail.finish();
  fan.position.x = -8;
  root.add(fan);
  return root;
}

function guardian(kind: EnemyType) {
  const giant = kind === 'warden';
  const basalt = metalFinish(0x554c55, 0.06, 0.94);
  const sand = metalFinish(0xb08a61, 0.09, 0.88);
  const gold = new MeshBasicMaterial({ color: colors[kind] });
  const heart = new Workshop();
  heart.add(basalt, new DodecahedronGeometry(11, 0).rotateY(0.6));
  const ember = new MeshStandardMaterial({
    color: 0xffab35,
    emissive: 0xc84b15,
    roughness: 0.5,
    flatShading: true,
  });
  heart.add(ember, new IcosahedronGeometry(5.6, 1), 0, 0, 9);
  bulb(heart, basalt, 0, 0, 14.3, 1.35, 3.7, 0.75);
  bulb(heart, gold, 0.3, 1.4, 15, 0.55, 1, 0.35);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    heart.add(
      i % 2 ? sand : basalt,
      new DodecahedronGeometry(4).scale(1.2, 0.7, 0.9).rotateZ(a + 0.35),
      8 * Math.cos(a),
      8 * Math.sin(a),
      7,
    );
  }
  for (const side of [-1, 1]) {
    taper(heart, sand, 3.4, [5, side * 6, 0], [11, side * 9, 1], [18, side * 4, 4]);
    taper(heart, gold, 0.72, [4, side * 6, 3], [10, side * 9, 3], [15, side * 6, 4]);
  }
  const root = heart.finish();
  const shards = new Workshop();
  const count = giant ? 10 : 5;
  for (let i = 0; i < count; i++) {
    const a = (i * Math.PI * 2) / count;
    const radius = giant ? 16 : 13;
    const x = Math.cos(a) * radius,
      y = Math.sin(a) * radius;
    const glyph = (dx: number, dy: number): Joint => [
      x + Math.cos(a) * dx - Math.sin(a) * dy,
      y + Math.sin(a) * dx + Math.cos(a) * dy,
      7.55,
    ];
    shards.add(
      i % 3 ? basalt : sand,
      new DodecahedronGeometry(4).scale(0.86, 1.22, 1.6).rotateZ(a),
      x,
      y,
      1,
    );
    shards.line(gold, 0.42, glyph(1.1, -2), glyph(-1.1, 0), glyph(1.1, 2));
    if (giant) {
      shards.add(sand, new IcosahedronGeometry(1.55).rotateX(a), x * 1.36, y * 1.36, 1);
      shards.add(
        basalt,
        new DodecahedronGeometry(1.2),
        x * 1.14 - 3 * Math.sin(a),
        y * 1.14 + 3 * Math.cos(a),
        4,
      );
    }
  }
  root.add(shards.finish());
  return root;
}
export function alien(kind: EnemyType) {
  let model = templates.get(kind);
  if (!model) {
    model = stone(kind) ? guardian(kind) : creature(kind);
    templates.set(kind, model);
  }
  return model.clone();
}
export function animateAlien(model: Group, e: Enemy, time: number) {
  const phase = e.id * 2.4 + time * (e.kind === 'brood' ? 3 : 6.5);
  const size = e.radius / (e.kind === 'warden' ? 21 : 18);
  model.rotation.set(0.1 * Math.sin(phase), 0, -e.heading, 'ZXY');
  model.scale.setScalar(size);
  const tail = model.children.at(-1);
  if (!tail) return;
  if (stone(e.kind)) {
    tail.rotation.z = time * (e.kind === 'ram' ? -0.58 : 0.38) + e.id;
    tail.position.z = 2 * Math.sin(time * 2 + e.id);
    tail.scale.setScalar(e.cool > 0 && e.cool < 0.72 ? 1.13 : 1);
  } else {
    const left = model.children.at(-3),
      right = model.children.at(-2);
    const beat = 0.34 + 0.53 * Math.sin(phase);
    if (left) left.rotation.x = -beat;
    if (right) right.rotation.x = beat;
    tail.rotation.z = 0.34 * Math.sin(phase - 0.9);
    model.scale.y *= 1 + 0.08 * Math.cos(phase);
  }
}
