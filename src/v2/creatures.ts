import {
  CatmullRomCurve3,
  DodecahedronGeometry,
  Group,
  IcosahedronGeometry,
  type Material,
  MeshBasicMaterial,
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
  hound: '#d88865',
  ray: '#a8c3c4',
  brood: '#d88865',
  ram: '#dbaf74',
  warden: '#e7a463',
};
const templates = new Map<EnemyType, Group>();
type Joint = [number, number, number];
// Taper each ring of a curved horn or tendril, including the terminal spine.
function horn(detailed: boolean, p: Workshop, m: Material, r: number, ...joints: Joint[]) {
  const path = new CatmullRomCurve3(joints.map((pt) => new Vector3(...pt)));
  const n = joints.length * (detailed ? 3 : 1);
  const sides = detailed ? 6 : 4;
  const tube = new TubeGeometry(path, n, r, sides);
  const pos = tube.getAttribute('position');
  for (let i = 0; i <= n; i++) {
    const center = path.getPointAt(i / n);
    for (let j = 0; j <= sides; j++) {
      const index = i * (sides + 1) + j;
      const v = new Vector3().fromBufferAttribute(pos, index).lerp(center, (0.94 * i) / n);
      pos.setXYZ(index, v.x, v.y, v.z);
    }
  }
  tube.computeVertexNormals();
  p.add(m, tube);
}
// A keeled, overlapping plate. The swept rear edge breaks up the outline
// and leaves a narrow gap between the costal ridges.
function shellPlate(
  detailed: boolean,
  p: Workshop,
  m: Material,
  center: Joint,
  size: Joint,
  yaw = 0,
) {
  const geo = new SphereGeometry(1, detailed ? 14 : 7, detailed ? 9 : 4);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const edge = Math.abs(y);
    pos.setXYZ(
      i,
      x - 0.72 * edge * edge,
      y * (1 + x * 0.24),
      z * (1 - 0.48 * edge) + 0.26 * (1 - edge) - 0.17 * x,
    );
  }
  geo
    .scale(...size)
    .rotateZ(yaw)
    .computeVertexNormals();
  p.add(m, geo, ...center);
}
function creature(kind: EnemyType) {
  const ray = kind === 'ray',
    mother = kind === 'brood';
  const taper = horn.bind(null, mother);
  const plate = shellPlate.bind(null, mother);
  const shell = metalFinish(ray ? 0x70858a : mother ? 0x897060 : 0x9a6850, 0.17, 0.67);
  const hide = metalFinish(0x382f30, 0.05, 0.66);
  const bone = metalFinish(ray ? 0xb8c5bd : 0xcab498, 0.07, 0.73);
  const ember = new MeshBasicMaterial({ color: mother ? 0xff8954 : 0xeab171 });
  const head = new Workshop();
  plate(head, hide, [0, 0, 0], [12, 6, 4]);
  for (let i = 0; i < 5; i++) {
    const x = 4 - i * 3.6,
      s = 1 - i * 0.12;
    plate(head, shell, [x, 0, 2], [3.7 * s, 8 * s, 5 * s]);
    taper(
      head,
      bone,
      0.75 * s,
      [x + 1, 0, 2 + 5.6 * s],
      [x - 1.5, 0, 2 + 6.5 * s],
      [x - 5, 0, 2 + 7.4 * s],
    );
    for (const side of [-1, 1]) {
      taper(
        head,
        i === 0 ? bone : shell,
        1.45 * s,
        [x, side * 4 * s, 4],
        [x - 2, side * 7 * s, 3.5],
        [x - 6, side * 10 * s, 5],
      );
      if (i < 4)
        taper(
          head,
          ember,
          0.48,
          [x - 2, side * 3 * s, 2 + 3.7 * s],
          [x - 3, side * 5 * s, 2 + 2 * s],
          [x - 5, side * 7 * s, 2],
        );
    }
  }
  plate(head, hide, [9, 0, 1], [5, 4, 3]);
  for (const side of [-1, 1]) {
    // Recessed sensory slit between the brow and articulated jaw.
    plate(head, shell, [8, side * 2.4, 3], [5.8, 2.7, 2.7], -side * 0.26);
    taper(head, ember, 0.72, [12, side * 2.4, 4.2], [10, side * 4.6, 4.9], [7, side * 5.4, 4]);
    taper(head, bone, 1.55, [9, side * 3, 1], [14, side * 4, 2], [18, side * 1, 3]);
    taper(head, shell, 2.2, [5, side * 5, 1], [10, side * 7, 1], [15, side * 6, 3]);
    if (mother) {
      for (let i = 0; i < 6; i++) {
        const x = 7 - i * 3;
        taper(
          head,
          bone,
          1.05,
          [x, side * 4, 3],
          [x - 2, side * 8, 7],
          [x - 7, side * (13 - i * 0.8), 10 - i],
        );
      }
    }
  }
  const root = head.finish();
  for (const side of [-1, 1]) {
    const limb = new Workshop();
    if (ray || mother) {
      // Swept, fluted fins with a bony leading edge.
      for (let i = 0; i < 6; i++) {
        const len = (ray ? 21 : 17) - 1.85 * i;
        const x = 6 - i * 2.7;
        plate(
          limb,
          i % 2 ? hide : shell,
          [x - 6, side * len * 0.42, 0],
          [len * 0.65, 2.7, 1.6],
          -side * 0.94,
        );
        taper(
          limb,
          i % 3 ? shell : bone,
          1.12,
          [x, 0, 1],
          [x - 4, side * len * 0.54, 2],
          [x - 13, side * len, 1],
        );
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const x = 5 - i * 3.5,
          y = side * (7 - i * 0.95);
        taper(
          limb,
          shell,
          1.7,
          [x, 0, 1],
          [x + 2 - i, y * 0.68, 2],
          [x - 2 - i, y, 0],
          [x - 6 - i, y * 1.13, -3],
        );
        taper(
          limb,
          bone,
          0.63,
          [x + 2 - i, y * 0.68, 3.3],
          [x - 2 - i, y, 0.7],
          [x - 9 - i, y * 1.3, -3],
        );
      }
    }
    const fin = limb.finish();
    fin.position.y = side * 4;
    root.add(fin);
  }
  const tail = new Workshop();
  const count = mother ? 11 : ray ? 3 : 5;
  for (let i = 0; i < count; i++) {
    const t = i - (count - 1) / 2;
    const len = (mother ? 28 : ray ? 22 : 14) - Math.abs(t) * 2 + Math.sin(i * 8) * 2;
    taper(
      tail,
      i % 2 ? hide : shell,
      mother ? 1.1 : 0.92,
      [0, t, 0],
      [-len * 0.34, t * 1.35, 1],
      [-len * 0.7, t * 2 + 2, 0],
      [-len, t * 2 - 1, -2],
    );
  }
  const fan = tail.finish();
  fan.position.x = -9;
  root.add(fan);
  return root;
}

function guardian(kind: EnemyType) {
  const giant = kind === 'warden';
  const taper = horn.bind(null, giant);
  const basalt = metalFinish(0x494846, 0.12, 0.86);
  const shale = metalFinish(0x807975, 0.14, 0.8);
  const ash = metalFinish(0xbaa687, 0.08, 0.81);
  const ember = new MeshBasicMaterial({ color: 0xe89048 });
  const heart = new Workshop();
  heart.add(basalt, new DodecahedronGeometry(10, 1).scale(1.05, 0.9, 0.8));
  // Opposing fault faces around a recessed seam of heat.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = 9 - i * 3.2,
        w = 1 - Math.abs(2 - i) * 0.11;
      const y = side * (4.2 * w + 0.8 + 0.5 * Math.cos(i * 5));
      heart.add(
        i % 3 ? shale : basalt,
        new IcosahedronGeometry(1, 1)
          .scale(2.9, 4.6 * w, 4 * w)
          .rotateX(side * 0.46)
          .rotateZ(-side * 0.42),
        x,
        y,
        6,
      );
      taper(
        heart,
        ash,
        0.68,
        [x + 1, y * 0.68, 6 + 3.5 * w],
        [x, y, 6 + 4.1 * w],
        [x - 4, y * 2, 5],
      );
      taper(heart, basalt, 1.6, [x, y, 4], [x - 2, y * 1.7, 6], [x - 6, y * 2.4, 7]);
    }
    taper(heart, shale, 3.6, [5, side * 4, 1], [12, side * 7, 2], [19, side * 3, 5]);
    taper(heart, ash, 1.15, [9, side * 6, 5], [13, side * 7, 4], [19, side * 3, 5]);
  }
  taper(heart, ember, 1.06, [9, 0, 6], [5, 0.4, 8.5], [1, -0.3, 8.2], [-3, 0.6, 8.2], [-9, 0, 6]);
  const root = heart.finish();
  const shards = new Workshop();
  const count = giant ? 21 : 8;
  for (let i = 0; i < count; i++) {
    const a = (i * Math.PI * 2) / count;
    const radius = (giant ? 16 : 14) + Math.sin(i * 3.4) * 1.6;
    const x = Math.cos(a) * radius,
      y = Math.sin(a) * radius;
    const k = 1 + Math.cos(i * 8) * 0.34;
    shards.add(
      i % 3 ? basalt : shale,
      new DodecahedronGeometry(1)
        .scale(2 * k, 2.5 * k, 4.6 * k)
        .rotateY(0.5)
        .rotateZ(a + 0.55),
      x,
      y,
      Math.sin(i * 4) * 2,
    );
    if (giant) {
      shards.add(
        i % 4 ? shale : ash,
        new IcosahedronGeometry(1).scale(0.78, 1.5, 2).rotateZ(a),
        x * 1.23,
        y * 1.23,
        2,
      );
      shards.add(
        basalt,
        new DodecahedronGeometry(0.78),
        x * 1.12 - 2 * Math.sin(a),
        y * 1.12 + 2 * Math.cos(a),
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
  const phase = e.id * 2.4 + time * (e.kind === 'brood' ? 2.2 : 4.9);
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
    const beat = 0.17 + 0.39 * Math.sin(phase);
    if (left) left.rotation.x = -beat;
    if (right) right.rotation.x = beat;
    tail.rotation.z = 0.23 * Math.sin(phase - 0.9);
    model.scale.y *= 1 + 0.08 * Math.cos(phase);
  }
}
