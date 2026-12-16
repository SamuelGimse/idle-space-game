import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import {
  RoundedBoxGeometry,
} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  mergeGeometries,
} from 'three/addons/utils/BufferGeometryUtils.js';

import type {
  LifePose,
} from './family.ts';
import {
  metalFinish,
  metalUV,
} from './finish.ts';
export type CrewId = 'Callum' | 'Ellie' | 'Pip';
const padded = new RoundedBoxGeometry(1, 1, 1, 1, 0.23);
const hard = new RoundedBoxGeometry(1, 1, 1, 1, 0.085);
const face = new RoundedBoxGeometry(1, 1, 1, 2, 0.33);
const orb = new SphereGeometry(0.5, 18, 12);
const stitch = new SphereGeometry(0.5, 8, 5);
const seam = 0x382d29,
  boot = 0x71432e,
  trousers = 0x353844;
// Tailored sections with a varying radius, from hem to shoulders.
function profile(sections: [number, number][]) {
  return new LatheGeometry(
    sections.map(([r, z]) => new Vector2(r, z)),
    28,
  ).rotateX(Math.PI / 2);
}
const jumper = profile([
  [0, 1],
  [5.8, 1],
  [6.45, 1.6],
  [6.5, 2.8],
  [7, 3.5],
  [6.85, 4.2],
  [7.2, 6],
  [7.42, 10],
  [7.17, 11.8],
  [6.3, 12.8],
  [4.4, 13.7],
  [0, 13.7],
]);
function emblem() {
  const shape = new Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      r = i % 2 ? 0.21 : 0.48;
    if (!i) shape.moveTo(0, r);
    else shape.lineTo(Math.sin(a) * r, Math.cos(a) * r);
  }
  shape.closePath();
  return new ExtrudeGeometry(shape, {
    depth: 0.1,
    bevelSegments: 2,
    bevelSize: 0.02,
    bevelThickness: 0.02,
  }).rotateX(Math.PI / 2);
}
// A taper along the centreline keeps the tips of the locks separate as the head turns.
function curl(points: number[][], radius: number) {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
  const tube = new TubeGeometry(curve, 12, radius, 8, false);
  const pos = tube.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const t = Math.floor(i / 9) / 12,
      center = curve.getPointAt(t);
    const v = new Vector3()
      .fromBufferAttribute(pos, i)
      .sub(center)
      .multiplyScalar(0.01 + Math.sin(Math.pow(t, 1.38) * Math.PI) ** 0.7)
      .add(center);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  tube.computeVertexNormals();
  return tube;
}
const disc = new CylinderGeometry(0.5, 0.5, 1, 12).rotateX(Math.PI / 2);
const fabric = new MeshStandardMaterial({ vertexColors: true, roughness: 0.76, metalness: 0.04 });
const botAlloy = metalFinish(0xffffff, 0.55, 0.54);
botAlloy.vertexColors = true;
const knit = metalFinish(0xffffff, 0, 0.96);
knit.vertexColors = true;
knit.bumpMap = knit.map;
knit.bumpScale = 0.07;
const indicators = new MeshBasicMaterial({ vertexColors: true });
const night = 0x162335,
  slate = 0x334760,
  cream = 0xffeac9,
  rust = 0x96502e,
  brass = 0xbb834a,
  skin = 0xffc192,
  cocoa = 0x44262a;
const library = new Map<string, BufferGeometry>();

// Bake solid-colour pieces per articulated body part. Clones share the same GPU buffers.
function bone(
  id: string,
  draw: (
    add: (
      color: number,
      x: number,
      y: number,
      z: number,
      w: number,
      d: number,
      h: number,
      shape?: BufferGeometry,
      lean?: number,
      pitch?: number,
      yaw?: number,
    ) => void,
  ) => void,
) {
  let geometry = library.get(id);
  if (!geometry) {
    const pieces: BufferGeometry[] = [];
    draw((color, x, y, z, w, d, h, shape = padded, lean = 0, pitch = 0, yaw = 0) => {
      const piece = shape.index ? shape.toNonIndexed() : shape.clone();
      const pose = new Object3D();
      pose.position.set(x, y, z);
      pose.scale.set(w, d, h);
      pose.rotation.set(pitch, lean, yaw);
      pose.updateMatrix();
      piece.applyMatrix4(pose.matrix);
      metalUV(piece);
      const uv = piece.getAttribute('uv');
      for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * 3, uv.getY(j) * 3);
      const count = piece.getAttribute('position').count;
      const tint = new Color(color);
      const colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) tint.toArray(colors, i * 3);
      piece.setAttribute('color', new Float32BufferAttribute(colors, 3));
      pieces.push(piece);
    });
    geometry = mergeGeometries(pieces);
    library.set(id, geometry);
    for (const p of pieces) p.dispose();
  }
  const mesh = new Mesh(
    geometry,
    id === 'Pip lamp' || id === 'Pip eyes'
      ? indicators
      : id.startsWith('Pip')
        ? botAlloy
        : /torso|boot|sleeve/.test(id)
          ? knit
          : fabric,
  );
  mesh.name = id;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

function human(name: 'Callum' | 'Ellie') {
  const child = name === 'Ellie';
  const wool = child ? 0xf0d4a2 : 0xd5b88f,
    rib = child ? 0xc4946c : 0xab835d;
  const hair = child ? 0xd59b53 : 0x4f3024,
    highlight = child ? 0xf5c787 : 0x734733;
  const model = new Group(),
    upper = new Group();
  const hip = child ? 8.8 : 14.5;
  model.add(upper);
  upper.position.z = hip;
  upper.add(
    bone(name + ' torso', (b) => {
      b(trousers, 0, 0, 0, 11.3, 8.4, 5, orb);
      b(wool, 0, 0, 0, 1, 0.73, 1, jumper);
      b(skin, 0, 0, 14, 6.4, 6, 4, disc);
      b(seam, 0, 0, 13.6, 9.8, 8.1, 1.7, disc);
      for (const z of [1.62, 2.37, 13.1])
        b(rib, 0, 0, z, z > 10 ? 10.9 : 13.15, z > 10 ? 8.5 : 9.78, 0.48, disc);
      if (child) b(0x31435b, 0, -5.38, 8, 8.7, 2.0, 8.6, emblem());
      else
        for (let i = 0; i < 18; i++) {
          const a = (i * Math.PI) / 9;
          for (const s of [-1, 1])
            b(
              rib,
              7.13 * Math.sin(a),
              5.25 * Math.cos(a),
              7.8 + s * 0.6,
              1.1,
              0.5,
              1.94,
              padded,
              s * 0.67,
              0,
              -a,
            );
        }
    }),
  );
  const head = bone(name + ' head', (b) => {
    b(skin, 0, 0, 0, 15.8, 14, 15, new SphereGeometry(0.5, 32, 24));
    b(skin, 0, -1.86, -1.2, 14.65, 12.1, 12.1, orb);
    b(hair, 0, 2.45, 2, 18.2, 14, 17, orb);
    for (const s of [-1, 1]) {
      b(skin, s * 7.1, -1, -1.3, 3.6, 3.5, 4.5, orb);
      b(0xe59164, s * 7.61, -2.1, -1.15, 1.8, 1.6, 2.5, orb);
      b(0xf69b74, s * 4.6, -7.25, -2, 2.1, 0.48, 1.1, orb);
      b(hair, s * 3.22, -7.48, 2.47, 3, 0.6, 0.66, padded, -s * 0.11);
      for (let i = 0; i < 3; i++)
        b(
          0xc47651,
          s * (3.8 + i * 0.56),
          -7.47 + i * 0.11,
          -1.65 - (i % 2) * 0.33,
          0.26,
          0.24,
          0.28,
          stitch,
        );
    }
    // Layered crown, swept fringe and loose locks around the ears.
    b(hair, 0, -0.3, 5.9, 18.8, 15.5, 9, orb);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2,
        d = Math.sin(a),
        s = Math.cos(a),
        front = d < -0.4;
      const reach = front ? 7.9 : 9.8 + Math.cos(i * 2.3);
      const end = front
        ? 4.4 + s * 1.4
        : child
          ? -4.7 + Math.cos(i * 2.2) * 1.7
          : 0.6 + Math.sin(i * 2.2) * 2.1;
      const path = [
        [s * 1.7, d * 2, 9],
        [s * 5.4, d * 5.4, 9.2 + Math.sin(i) * 0.7],
        [s * 8.1, d * 7.3, 6],
        [s * reach - 1.4, d * reach, end],
      ];
      b(i % 3 === 0 ? highlight : hair, 0, 0, 0, 1, 1, 1, curl(path, 1.85));
    }
    for (const s of [-1, 1])
      for (let j = 0; j < 5; j++) {
        const z = (child ? -5 : -2) + j * 1.94;
        b(
          j % 2 ? highlight : hair,
          0,
          0,
          0,
          1,
          1,
          1,
          curl(
            [
              [4 * s, 3, z + 3],
              [7 * s, 1, z + 1],
              [9 * s, 0, z],
              [(10.8 + Math.sin(j * 3.7)) * s, 1.8, z + (child ? -0.4 : 1.35)],
            ],
            1.45,
          ),
        );
      }
    for (let j = 0; j < 4; j++) {
      const path = [
        [4, 0, 8.4],
        [2 - j, -4, 8.5 - j * 0.5],
        [-3 - j * 0.4, -6.7, 6.7 - j * 0.7],
        [-7 - j * 0.28, -5.8, 4.3 - j * 1.25],
      ];
      b(j % 2 ? hair : highlight, 0, 0, 0, 1, 1, 1, curl(path, 1.34));
    }
    for (const s of [-1, 1]) {
      b(
        hair,
        0,
        0,
        0,
        1,
        1,
        1,
        curl(
          [
            [s * 5, -2, 7],
            [s * 7.4, -3, 4],
            [s * 7.3, -3.4, -1.5],
          ],
          1.26,
        ),
      );
    }
    if (child) {
      b(0x74442a, 0, 1.2, 10, 4.4, 4.4, 1.5, disc);
      for (let i = -1; i <= 1; i++)
        b(
          i === 0 ? highlight : hair,
          0,
          0,
          0,
          1,
          1,
          1,
          curl(
            [
              [0, 1, 9],
              [0.6 + i, 1.5, 13],
              [3 + i, 2, 15 + i * 0.4],
              [6 + i, 1, 14],
              [7 + i, 1, 11],
            ],
            1.17,
          ),
        );
    }
    // A few broader swept locks break up the radial crown from the flight camera.
    for (let i = -2; i <= 2; i++)
      b(
        i === 1 ? highlight : hair,
        0,
        0,
        0,
        1,
        1,
        1,
        curl(
          [
            [6, 3 + i, 6],
            [3, 1 + i * 1.8, 8.8],
            [-1, -1 + i * 1.78, 10],
            [-5, -3 + i * 1.55, 8.9],
            [-9, -2 + i * 1.6, 5.4],
          ],
          1.6,
        ),
      );
    b(0xf6a16e, 0, -7.66, -1.2, 1.6, 1.7, 1.3, orb);
    b(
      0x833e2c,
      0,
      0,
      0,
      1,
      1,
      1,
      new TubeGeometry(
        new CatmullRomCurve3([
          new Vector3(-1.92, -7.59, -2.68),
          new Vector3(0, -7.76, -3.27),
          new Vector3(1.92, -7.59, -2.68),
        ]),
        16,
        0.215,
        6,
      ),
    );
  });
  head.position.z = 20.5;
  head.scale.setScalar(child ? 0.91 : 0.69);
  upper.add(head);
  const eyes = bone(name + ' eyes', (b) => {
    for (const s of [-1, 1]) {
      b(cocoa, s * 3.26, 0, 0, child ? 2.25 : 2, 1, child ? 3.25 : 2.85, face);
      b(0x190f17, s * 3.26, -0.42, 0.18, 1.67, 0.43, 2.77, face);
      b(0xfff8e7, s * 3.26 - 0.36, -0.67, 0.82, 0.69, 0.32, 0.69, stitch);
    }
  });
  head.add(eyes);
  eyes.position.set(0, -7.54, 0.02);
  const limbs = [-1, 1].map((s) => {
    const arm = bone(name + ' shoulder ' + s, (b) => {
      b(wool, 0, 0, -1.76, 6.2, 7.4, 8.55, orb);
      b(wool, 0, 0, -3.5, 5.3, 6.4, 3.2, disc);
      b(rib, s * 2.46, 0.7, -3.44, 1.04, 3.84, 3.4, orb);
    });
    const elbow = bone(name + ' cuff ' + s, (b) => {
      b(wool, 0, 0, -1.48, 5.58, 6.18, 6.17, orb);
      for (const z of [-2.15, -2.73, -3.35])
        b(z === -3.35 ? rib : wool, 0, 0, z, 5.18, 5.87, 0.63, disc);
      b(skin, 0, -0.3, -5.45, 4.32, 4.81, 5, orb);
      for (let j = -1; j <= 1; j++) b(skin, j * 1.1, -1.22, -6.8, 1.3, 2.64, 2.87, orb);
      b(skin, -s * 1.54, -2.18, -5.67, 2.31, 2.17, 2.89, orb);
    });
    arm.position.set(s * 7.4, 0, 10.6);
    elbow.position.z = -4.05;
    if (s > 0) {
      const grip = new Object3D();
      grip.name = 'Grip';
      grip.position.set(-1, -2.6, -5.55);
      elbow.add(grip);
    }
    arm.add(elbow);
    upper.add(arm);
    const leg = bone(name + ' thigh ' + s, (b) => {
      b(trousers, 0, 0, -3.3, 5.95, 7.1, 6.63, disc);
      b(trousers, 0, 0, -5.95, 6, 7.2, 5.8, orb);
      b(0x53515a, s * 2.77, 0, -3.1, 0.51, 1.3, 6.2, orb);
      b(0x986849, 0, -3.27, -6.1, 4, 1.4, 3.8, orb);
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2;
        b(
          0xcfa676,
          1.55 * Math.sin(a),
          -3.78,
          -6.1 + 1.47 * Math.cos(a),
          0.22,
          0.3,
          0.56,
          stitch,
          a,
        );
      }
    });
    const knee = bone(name + ' boot ' + s, (b) => {
      b(trousers, 0, 0, -1.23, 5.21, 6.4, 3.4, disc);
      b(boot, 0, -0.18, -4.7, 5.85, 7.18, 5, disc);
      b(0x4b3229, 0, -0.18, -2.55, 6.04, 7.46, 1, disc);
      b(boot, 0, -2.8, -5.6, 6.6, 8.76, 4.7, orb);
      for (let i = 0; i < 3; i++)
        b(0xb99d7b, 0, -4.4 - i * 0.32, -3.54 - i * 0.4, 3.6, 0.51, 0.48, padded, 0.12);
      b(0x2d211d, 0, -1.6, -7.31, 6.5, 10.55, 1.46, disc);
    });
    knee.position.z = -6.6;
    leg.add(knee);
    leg.position.set(s * 3.12, 0, hip);
    const hips = new Group();
    hips.scale.z = hip / 14.5;
    leg.position.z = 14.5;
    hips.add(leg);
    model.add(hips);
    return { arm, elbow, leg, knee, s };
  });
  model.scale.setScalar(child ? 0.56 : 0.91);
  function animate(time: number, pace: number, pose?: LifePose) {
    const rest = pose?.rest ?? 0,
      sit = pose?.sit ?? 0,
      act = pose?.act;
    const t = time + (child ? 1.5 : 0),
      f = t * (child ? 9.7 : 6.28),
      stride = Math.sin(f) * pace;
    const wave = Math.sin(t * 4.7),
      slow = Math.sin(t * 1.77);
    const pilot = act === 'pilot';
    const crouch =
      act === 'kneel' || act === 'build' || act === 'play' || act === 'help' || act === 'pick';
    const reading = act === 'read' || act === 'knit' || act === 'draw';
    const handling =
      act === 'work' ||
      act === 'plant' ||
      act === 'wash' ||
      act === 'inspect' ||
      act === 'water' ||
      act === 'eat';
    const dance = act === 'dance',
      fly = act === 'fly';
    const kick =
      act === 'football' ? Math.pow(Math.max(0, Math.cos(((pose?.phase ?? 0) % 3) * 2.09)), 8) : 0;
    const bend = sit > 0.5 ? 0 : crouch ? 0.8 : act === 'rest' ? 0.4 : handling ? 0.34 : 0;
    const awake = 1 - rest;
    const bob = (0.27 * Math.sin(t * 2.36) + 0.59 * Math.cos(f * 2) * pace) * awake;
    upper.position.z = hip + bob - bend * 3.9;
    upper.rotation.z = -stride * 0.128 + slow * (dance ? 0.34 : 0.075) * awake;
    upper.rotation.y = (dance ? wave * 0.19 : stride * 0.084) + slow * 0.028;
    upper.rotation.x = (pilot ? 0.09 : bend * 0.56) + (reading ? 0.16 : 0) + pace * 0.12;
    head.rotation.z = awake * (0.17 * Math.sin(t * 1.13) + 0.12 * Math.sin(t * 0.41));
    head.rotation.x =
      awake * ((reading || handling ? 0.35 : act === 'rest' ? 0.51 : -0.11) + slow * 0.07);
    head.rotation.y = awake * Math.cos(t * 1.3) * 0.09;
    eyes.scale.z = Math.max(
      0.075,
      Math.min(act === 'rest' ? 0 : awake, Math.abs(Math.sin(t * 0.84)) * 17),
    );
    for (const { arm, elbow, leg, knee, s } of limbs) {
      const flex = Math.max(0, s * Math.cos(f)) * pace;
      leg.visible = rest < 0.93;
      leg.rotation.z = s * (0.09 + sit * 0.07);
      leg.rotation.x =
        -sit * 1.52 - bend + stride * s * 0.53 - flex * 0.36 - (s > 0 ? kick * 1.1 : 0);
      knee.rotation.x =
        sit * (1.52 + (child ? 0.32 * wave * s : 0)) +
        bend * 1.71 +
        flex * 0.83 +
        (pose?.hop ?? 0) * 0.054;
      leg.position.z = 14.5 - bend * 3.9;
      let reach = -0.04 - stride * s * 0.54,
        spread = 0.1,
        curlAmount = 0.22 + (1 - pace) * (s > 0 ? 0.23 : 0.08);
      if (act === 'eat') {
        const bite = 0.5 + 0.5 * Math.sin(t * 2);
        reach = s > 0 ? -0.84 + 0.6 * bite : -0.74;
        curlAmount = s > 0 ? 0.6 + 1.55 * bite : 0.81;
        spread = -0.13;
      }
      if (pilot) {
        reach = -0.94 + wave * 0.08 * s;
        curlAmount = 0.65 + s * 0.11 * slow;
      }
      if (
        reading ||
        act === 'drink' ||
        act === 'bubbles' ||
        act === 'sing' ||
        act === 'friend' ||
        act === 'teddy-tea'
      ) {
        reach = -0.53 + 0.1 * wave;
        curlAmount = reading ? 1.21 : 1.74 + 0.31 * slow;
        spread = -0.17;
      }
      if ((handling && act !== 'eat') || crouch) {
        reach = -0.88 + wave * s * 0.37;
        curlAmount = 0.81 + Math.cos(t * 4.7) * 0.46;
        spread = -0.06;
      }
      if (
        act === 'wave' ||
        act === 'point' ||
        act === 'paper-plane' ||
        act === 'reach' ||
        act === 'invite'
      ) {
        if (s > 0) {
          reach = act === 'wave' ? -2.36 : -1.64;
          spread = act === 'wave' ? 0.54 + 0.36 * wave : 0.12;
          curlAmount = 0.25 + 0.1 * slow;
        }
      }
      if (act === 'water' || act === 'plant') {
        reach = -1.12 + slow * 0.23;
        curlAmount = 0.46 + slow * 0.32;
        spread = -0.23;
      }
      if (dance || fly) {
        spread = fly ? 1.45 : 1.18 + wave * s * 0.69;
        curlAmount = 0.12;
        reach = 0;
      }
      if (act === 'lift' || act === 'carry' || (pose?.at === 1417 && !child && pose.phase < 1.6)) {
        reach = -1.24;
        curlAmount = 0.93;
      }
      arm.rotation.set(reach * awake, -s * spread, 0);
      elbow.rotation.x = -curlAmount * awake;
    }
  }
  return { model, animate };
}
// A low four-wheel cargo tug. The optics swivel independently of the sprung deck.
import {
  botAt,
  frameAt,
} from './bots.ts';
function pip(index: number) {
  const model = new Group(),
    deck = new Group();
  const enamel = 0xc9b995,
    rubber = 0x211e1e;
  model.add(deck);
  const base = bone('Pip undercarriage', (b) => {
    b(slate, 0, 0, 4, 13, 16, 4.4, padded);
    for (const s of [-1, 1]) {
      b(night, 0, s * 5.4, 3.2, 2.6, 2.6, 17, disc, Math.PI / 2);
      b(rust, s * 6, 0, 6, 1.3, 16.8, 2.7, hard);
      b(brass, s * 6.3, -7.2, 6, 2.1, 2.1, 1, disc);
    }
    b(0x665b4c, 0, 1, 6.1, 11.7, 14, 2.8, padded);
    b(0x27262a, 0, 3.6, 7.8, 10.4, 8.5, 1, hard);
    for (let i = -2; i <= 2; i++) b(0x807763, 2 * i, 4, 8.4, 0.61, 7, 0.55, hard);
    b(slate, 0, -3.83, 8.3, 8, 8, 3, disc);
    b(brass, 0, -3.83, 10.1, 6.8, 6.8, 1.1, disc);
    b(night, 0, -3.83, 11.4, 4.7, 4.7, 2.4, disc);
    for (const s of [-1, 1]) {
      b(enamel, 0, s * 8.6, 5.3, 14.8, 1.4, 2, padded);
      for (let i = -2; i <= 2; i++) b(0x463328, 2.5 * i, s * 9.33, 5.3, 1, 0.2, 2, hard, -0.4);
    }
  });
  deck.add(base);
  const wheels: Mesh[] = [];
  const forks: { s: number; clamp: Mesh }[] = [];
  for (const s of [-1, 1]) {
    for (const y of [-5.4, 5.4]) {
      const wheel = bone('Pip hub ' + s, (b) => {
        b(rubber, 0, 0, 0, 6.38, 6.38, 3.1, disc, Math.PI / 2);
        for (let i = 0; i < 14; i++) {
          const a = (i * Math.PI) / 7;
          b(0x302b2a, 0, 3.07 * Math.cos(a), 3.07 * Math.sin(a), 3.39, 0.53, 0.77, hard, 0, a);
        }
        b(enamel, s * 1.58, 0, 0, 4.91, 4.91, 0.6, disc, Math.PI / 2);
        b(slate, s * 1.92, 0, 0, 3.72, 3.72, 0.3, disc, Math.PI / 2);
        b(brass, s * 2.21, 0, 0, 1.86, 1.86, 0.64, disc, Math.PI / 2);
      });
      wheel.position.set(s * 7.56, y, 3.33);
      model.add(wheel);
      wheels.push(wheel);
    }
    const clamp = bone('Pip arm ' + s, (b) => {
      b(0x595956, 0, 0, 2, 1.49, 1.4, 6.4, padded);
      b(rust, -s * 0.91, 0, 5.4, 3.42, 6.4, 1.46, padded);
      b(brass, 0, 0, 0, 2.91, 2.91, 1.96, disc, Math.PI / 2);
    });
    clamp.position.set(s * 5.38, 4.3, 7.6);
    deck.add(clamp);
    forks.push({ s, clamp });
  }
  const camera = bone('Pip survey head', (b) => {
    b(0x3d4143, 0, 0, 0, 14, 10.6, 10.7, orb);
    b(
      enamel,
      0,
      0,
      0,
      1,
      0.77,
      1,
      profile([
        [0, -4.9],
        [4, -4.9],
        [6, -4],
        [7.16, -2.4],
        [7.13, 1.67],
        [6.49, 3.48],
        [5.01, 4.59],
        [3.6, 5.1],
        [0, 5.1],
      ]),
    );
    b(0x302d2b, 0, -3.7, 0, 12.7, 5.7, 8.3, face);
    for (const s of [-1, 1]) {
      b(rust, s * 6.72, 0, 0, 7.23, 7.23, 1.8, disc, Math.PI / 2);
      b(brass, s * 7.73, 0, 0, 4.33, 4.33, 0.63, disc, Math.PI / 2);
      b(slate, s * 8.15, 0, 0, 2.2, 2.2, 0.47, disc, Math.PI / 2);
    }
    b(brass, -1.1, -6.2, 0, 8.1, 8.1, 2.6, disc, 0, Math.PI / 2);
    b(night, -1.1, -7.6, 0, 7, 7, 1.44, disc, 0, Math.PI / 2);
    b(0x195375, -1.1, -8.41, 0, 6.1, 1.54, 6.1, orb);
    b(0x8b4626, 0, 0, 5, 5.92, 5, 0.77, disc);
    b(cream, -0.55, 0, 5.41, 0.87, 4, 0.14, hard);
    b(slate, -4.67, 1.52, 5.76, 0.56, 0.56, 6.41, disc);
    for (let i = 0; i < 3; i++) b(slate, 4.02, -0.24 + i, 4.32, 1.62, 0.5, 0.42, hard, 0.54);
  });
  const lens = bone('Pip eyes', (b) => {
    b(0x5ac8e2, 0, 0, 0, 3.48, 0.73, 3.48, orb);
    b(0xf6fffe, -0.43, -0.27, 0.5, 1.81, 0.32, 1.81, orb);
    b(0xe9fafe, 1.45, -0.22, 1.6, 0.64, 0.48, 0.64, orb);
  });
  lens.position.set(-1.1, -9, 0);
  const light = bone('Pip lamp', (b) => {
    b(0xffb25d, -4.67, 1.52, 9, 1.66, 1.66, 1.93, orb);
    for (let i = 0; i < 3; i++)
      b(i === 2 ? 0xffe699 : 0xff8e49, 4.21, -6.44, 1.38 - i * 1.3, 1.24, 0.36, 0.71, hard);
  });
  const role = botAt(index).role;
  if (index > 0) {
    const colors = {
      haulBot: 0xd69b54,
      repairBot: 0xdf6936,
      salvageDrone: 0xb3cfd8,
      researchBot: 0x77bed5,
      utilityBot: 0x86bc80,
      buildBot: 0xe8ac37,
      miningDrone: 0xb891c4,
    };
    const paint = colors[role];
    const kit = bone('Pip ' + role, (b) => {
      for (const s of [-1, 1]) {
        b(paint, 6.2 * s, -2, 10, 2.3, 7, 4.2, padded);
        if (role === 'salvageDrone' || role === 'miningDrone') {
          b(slate, s * 9, 0, 12, 6, 7, 4, disc);
          b(paint, s * 9, 0, 14, 5.2, 5.2, 2, disc);
          b(cream, s * 9, 0, 15, 3, 3, 1, disc);
          if (role === 'miningDrone') b(paint, s * 8, -5, 10, 3, 3, 8, disc, Math.PI / 2);
        }
        if (role === 'repairBot' || role === 'buildBot') {
          b(paint, s * 8, -4, 10, 2, 2, 10, disc, 1.2);
          b(
            role === 'buildBot' ? brass : cream,
            s * 8,
            -9,
            12,
            role === 'buildBot' ? 5 : 2,
            3,
            4,
            hard,
          );
        }
        if (role === 'utilityBot' || role === 'haulBot') {
          b(paint, s * 7, 5, 10, 3.5, 3.5, role === 'utilityBot' ? 9 : 4, disc);
          b(brass, s * 7, 5, 14, 2.5, 2.5, 1, disc);
        }
      }
      if (role === 'researchBot') {
        b(brass, 6, 4, 17, 1, 1, 11, disc);
        b(paint, 6, 4, 22, 7, 7, 2, disc, 0.38);
        b(cream, 6, 4, 24, 2, 2, 2, orb);
      }
    });
    deck.add(kit);
  }
  const frame = frameAt(index);
  if (frame) {
    const module = bone('Pip frame ' + frame, (b) => {
      for (const s of [-1, 1]) {
        if (frame === 'maintenance') {
          b(rust, s * 8, 4, 9, 3, 5, 9, hard);
          for (let j = 0; j < 3; j++) b(brass, s * 9.6, 4, 7 + j * 2, 0.5, 4, 0.8, hard);
        } else if (frame === 'survey') {
          b(cream, s * 9, 4, 19, 1, 1, 12, disc);
          b(0x78deff, s * 9, 4, 25, 2, 2, 2, orb);
        } else if (frame === 'courier') {
          b(slate, s * 9, 3, 9, 4, 13, 7, hard);
          b(brass, s * 9, 3, 13, 4, 12, 1, hard);
          b(cream, s * 9, -4, 10, 3, 1, 2, hard);
        } else if (frame === 'restored') {
          b(rust, s * 8, 5, 12, 3, 6, 5, padded);
          b(cream, s * 8, 5, 15, 3, 1.4, 1, hard);
        } else if (frame === 'universal') {
          b(slate, s * 9, -3, 10, 3, 9, 3, padded);
          b(brass, s * 9, -8, 10, 3, 3, 3, orb);
          b(0x79cc99, s * 9, -9, 10, 2, 4, 1, hard);
        } else {
          b(slate, s * 10, 1, 10, 5, 9, 8, disc);
          b(brass, s * 10, 1, 14, 6, 6, 1.5, disc);
          b(0x97ccea, s * 10, 1, 15, 3, 3, 1, disc);
        }
      }
    });
    deck.add(module);
  }
  camera.add(lens, light);
  deck.add(camera);
  const cargo = bone('Pip load', (b) => {
    b(0x865032, 0, 0, 0, 8.5, 7.4, 6.73, padded);
    for (const s of [-1, 1]) b(0xc09e6b, s * 2.74, 0, 0, 1.1, 7.62, 7.1, hard);
  });
  deck.add(cargo);
  let previous = 0,
    rotation = 0;
  function animate(time: number, pace: number) {
    const dt = Math.min(0.15, Math.max(0, time - previous));
    previous = time;
    const carrying = !!model.userData.carrying;
    const lift = carrying ? 1 : 0;
    cargo.visible = carrying;
    cargo.position.set(0, 4.82, 12.27);
    rotation += dt * pace * 14;
    for (const wheel of wheels) wheel.rotation.x = rotation;
    for (const { s, clamp } of forks)
      clamp.rotation.x = carrying ? -0.16 : -1.13 + 0.13 * Math.sin(time * 2.2 + s);
    if (model.userData.tending)
      for (const { s, clamp } of forks) {
        clamp.rotation.x = -0.45 + 0.42 * Math.sin(time * 7 + s);
      }
    camera.position.set(0, -3.82, 15.38 + 0.27 * Math.sin(time * 2.4) + lift * 0.64);
    camera.rotation.z = (pace ? 0.15 : 0.63) * Math.sin(time * 1.62);
    camera.rotation.x = -0.38 + 0.16 * Math.cos(time * 1.91) + pace * 0.24;
    deck.position.z = 0.17 * Math.cos(rotation * 2) * pace;
    lens.scale.setScalar(0.91 + 0.13 * Math.cos(time * 3.1));
    light.visible = carrying || time % 2.4 < 2;
  }
  animate(0, 0);
  return { model, animate };
}
export function createCrew(id: CrewId, index = 0) {
  const figure = id === 'Pip' ? pip(index) : human(id);
  figure.model.name = id;
  return figure;
}
