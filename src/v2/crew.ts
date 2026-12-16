import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import {
  RoundedBoxGeometry,
} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  mergeGeometries,
} from 'three/addons/utils/BufferGeometryUtils.js';

export type CrewId = 'Callum' | 'Ellie' | 'Pip';
const padded = new RoundedBoxGeometry(1, 1, 1, 1, 0.23);
const hard = new RoundedBoxGeometry(1, 1, 1, 1, 0.085);
const face = new RoundedBoxGeometry(1, 1, 1, 2, 0.33);
const orb = new SphereGeometry(0.5, 18, 12);
const stitch = new SphereGeometry(0.5, 8, 5);
const seam = 0x202631,
  liner = 0x47515c,
  trim = 0xb5b2a5,
  boot = 0x292a30,
  trousers = 0x353844;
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
const botAlloy = new MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.61 });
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
      piece.deleteAttribute('uv');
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
    id === 'Pip lamp' || id === 'Pip eyes' ? indicators : id.startsWith('Pip') ? botAlloy : fabric,
  );
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

function human(name: 'Callum' | 'Ellie') {
  const child = name === 'Ellie';
  const suit = child ? 0x98512f : 0x495664,
    accent = child ? 0xd0b489 : 0xb56136;
  const hair = child ? 0xd59b53 : 0x4f3024,
    highlight = child ? 0xf5c787 : 0x734733;
  const model = new Group(),
    upper = new Group();
  const hip = child ? 8.8 : 14.5;
  model.add(upper);
  upper.position.z = hip;
  upper.add(
    bone(name + ' torso', (b) => {
      // Tailored flight coveralls, raised seals, webbing and a zipped utility pocket.
      b(trousers, 0, 0, 0, 10.8, 8.5, 5);
      b(suit, 0, 0, 7, 13.6, 10, 14, face);
      b(seam, 0, 0, 2, 13.6, 10.6, 2.3, padded);
      b(trim, 0, -5.45, 2, 3.1, 0.8, 1.85, hard);
      b(accent, 0, 0, 12.5, 13.7, 10.1, 3, padded);
      b(seam, 0, 0, 13.6, 11.6, 10.6, 2.3, disc);
      b(trim, 0, 0, 14.35, 11.8, 10.7, 0.74, disc);
      b(skin, 0, 0, 14.4, 6.4, 6.5, 3, disc);
      b(trim, 0, -5, 7.4, 0.4, 0.35, 8, hard);
      b(liner, 0, 5.1, 8, 9, 3, 10, hard);
      b(seam, 0, 6.7, 8, 7, 1, 8, hard);
      for (let i = -2; i <= 2; i++) b(trim, 0, 7.3, 8 + i * 1.3, 5, 0.3, 0.45, hard);
      for (const s of [-1, 1]) {
        b(seam, s * 4.6, 0, 12.8, 1.9, 10.7, 2.8, padded);
        b(seam, s * 4.6, -4.7, 8.4, 1.9, 1.3, 9.5, hard, s * 0.055);
        b(trim, s * 4.65, -5.5, 10.5, 1.96, 0.54, 1.15, hard);
        b(accent, s * 5.7, -2.9, 2.2, 2.9, 4.8, 3.2, hard);
        b(liner, s * 5.7, -5, 2.2, 2.4, 0.9, 2, hard);
      }
      if (child) b(0xffd398, 0, -5.26, 8, 7, 1.2, 6.7, emblem());
      else {
        b(seam, 0, -5.2, 8, 6.4, 1.4, 4.3, hard);
        b(liner, 0, -6.01, 8, 5.6, 0.4, 3.4, hard);
        b(0x90cfdd, -0.6, -6.3, 8.6, 3.3, 0.35, 0.97, hard);
        for (let i = -1; i <= 1; i++)
          b(i === 1 ? brass : trim, i * 1.5, -6.3, 7.4, 0.85, 0.3, 0.5, hard);
      }
    }),
  );
  const head = bone(name + ' head', (b) => {
    b(skin, 0, 0, 0, 15.8, 14, 15, new SphereGeometry(0.5, 32, 24));
    b(skin, 0, -1.8, -1.2, 13.7, 11.6, 11, face);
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
    // Ear cups and a curved communications band follow the crown in the overhead view.
    b(
      seam,
      0,
      0,
      0,
      1,
      1,
      1,
      curl(
        [
          [-9.5, 1, 0],
          [-9.5, 1, 6],
          [-6, 1, 10.4],
          [0, 1, 11.6],
          [6, 1, 10.4],
          [9.5, 1, 6],
          [9.5, 1, 0],
        ],
        1.55,
      ),
    );
    for (const s of [-1, 1]) {
      b(seam, 9.1 * s, 0, -0.5, 8.2, 8.2, 3.4, disc, Math.PI / 2);
      b(accent, 10.8 * s, 0, -0.5, 6.9, 6.9, 2, disc, Math.PI / 2);
      b(liner, 11.94 * s, 0, -0.5, 4.6, 4.6, 0.65, disc, Math.PI / 2);
      b(trim, 12.34 * s, 0, 0.1, 1, 3, 0.48, disc, Math.PI / 2);
    }
    if (!child) {
      b(
        seam,
        0,
        0,
        0,
        1,
        1,
        1,
        curl(
          [
            [10.9, -1, -1],
            [10, -7, -2.2],
            [7, -9, -3.5],
            [4, -9, -3.5],
          ],
          0.48,
        ),
      );
      b(boot, 3.9, -9, -3.5, 3.4, 1.8, 1.8, padded);
    }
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
  head.scale.setScalar(child ? 0.92 : 0.72);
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
    const arm = bone(name + ' sleeve', (b) => {
      b(suit, 0, 0, -2.3, 6.5, 8.2, 10, orb);
      b(accent, 0, 0, 0.6, 6.8, 8.1, 5.4, padded);
      b(trim, 0, 0, -1.2, 6.85, 8.17, 0.95, hard);
      b(seam, s * 3.1, -0.5, 0.6, 0.8, 4, 3.7, hard);
      b(child ? brass : trim, s * 3.61, -0.5, 0.6, 0.3, 2.8, 1.2, hard);
      b(liner, 0, 0, -5.4, 6.15, 7.7, 4.5, padded);
      b(seam, 0, 0, -7.4, 6.2, 7.4, 1.5, hard);
      b(accent, 0, 0, -6.5, 6.3, 7.8, 0.67, hard);
      const glove = child ? skin : boot;
      b(glove, 0, -0.3, -9.5, 4, 5, 5, face);
      for (let i = -1; i <= 1; i++) b(glove, i * 1.1, -1.28, -10.5, 1.3, 2.6, 2.9, orb);
      b(glove, -s * 1.42, -2.25, -9.43, 2.25, 2.2, 2.86, orb);
    });
    arm.position.set(7.5 * s, 0, 10);
    arm.rotation.y = -s * 0.13;
    upper.add(arm);
    const leg = bone(name + ' boot', (b) => {
      b(trousers, 0, 0, -5.5, 5.7, 7.4, 12, padded);
      b(liner, 0, -3.4, -6.1, 4.8, 1.55, 4.1, face);
      b(accent, 0, 0, -8.2, 6.1, 7.7, 0.85, hard);
      b(seam, s * 2.6, 0, -3.9, 1.4, 5, 4.2, hard);
      b(boot, 0, -0.24, -11, 6, 7.7, 5.5, padded);
      b(0x181b24, 0, -0.24, -9.38, 6.1, 7.8, 0.98, hard);
      b(0x454644, 0, -2.8, -12.2, 6.1, 7.4, 4.1, face);
      for (let i = 0; i < 3; i++)
        b(0x888578, 0, -4.4 - i * 0.32, -10.14 - i * 0.4, 3.6, 0.51, 0.48, padded, 0.12);
      b(0x16191c, 0, -1.4, -14, 6.5, 10, 1, hard);
    });
    leg.position.set(3.05 * s, 0, hip);
    leg.scale.z = hip / 14.5;
    model.add(leg);
    return { s, arm, leg };
  });
  model.scale.setScalar(child ? 0.56 : 0.91);
  const animate = (time: number, pace: number) => {
    const t = time + (child ? 1.5 : 0),
      stride = Math.sin(t * 6.8) * pace;
    upper.position.z = hip + 0.24 * Math.sin(2.65 * t) + Math.abs(stride) * 0.48;
    head.rotation.z = Math.sin(t * 1.3) * 0.23;
    head.rotation.x = -0.13 + Math.sin(t * 2.2) * 0.04;
    eyes.scale.z = Math.max(0.09, Math.min(1, Math.abs(Math.sin(t * 0.84)) * 16));
    for (const { s, arm, leg } of limbs) {
      leg.rotation.x = stride * s * 0.41;
      arm.rotation.x = -0.12 - stride * s * 0.32 + Math.sin(2 * t) * 0.06;
    }
  };
  return { model, animate };
}

function pip() {
  const model = new Group();
  model.add(
    bone('Pip chassis', (b) => {
      b(slate, 0, 0, 5, 13, 10, 9);
      b(rust, 0, -4, 6, 8, 3, 5);
      b(cream, 0, -5.8, 6, 4, 1, 1, hard);
      b(0x76352b, 7, -0.3, 5.3, 5.2, 13.5, 2.6, padded);
      for (const y of [-4.3, 4.3]) {
        b(0x482724, 7, y, 2.6, 4.5, 4.5, 4.3, disc, Math.PI / 2);
        b(cream, 9.3, y, 2.6, 2.1, 2.1, 0.62, disc, Math.PI / 2);
      }
      for (const s of [-1, 1]) {
        if (s > 0) continue;
        b(night, 7 * s, 0, 4, 8, 8, 4.2, disc, Math.PI / 2);
        b(0x647491, 9 * s, 0, 4, 5, 5, 1.4, disc, Math.PI / 2);
        b(brass, s * 9.8, 0, 4, 2.6, 2.6, 0.6, disc, Math.PI / 2);
      }
    }),
  );
  const head = bone('Pip head', (b) => {
    b(0x47515d, 0, 0, 0, 16.5, 13, 12, padded);
    b(0xb49a78, 0, 0, 3.9, 16.8, 13.3, 2.6, padded);
    b(0x313a4b, 0, 0, 6.9, 7.7, 2, 1.7, hard);
    for (const s of [-1, 1]) {
      b(brass, 6.6 * s, -6.36, -3.35, 1.3, 0.85, 1.3, orb);
      b(0x434c51, 3 * s, 0, 6.1, 1.5, 2, 2.4, hard);
    }
    b(0x777774, 0, 0, 5.25, 15, 12, 1.7, hard);
    for (let i = -2; i <= 2; i++) b(night, 2 * i, 3, 6.2, 1, 3, 0.7, hard);
    for (const s of [-1, 1]) {
      b(0x989388, 6.5 * s, 0, 6.2, 1.2, 10, 0.9, hard);
      b(brass, 6.5 * s, -4, 6.8, 1, 1, 0.5, disc);
      b(slate, 8.5 * s, -5, -4, 2, 7, 2, hard);
      b(brass, 8.5 * s, -8, -4, 2.5, 2.5, 2.5, disc);
      b(0x969699, 7 * s, -9, -4, 4.5, 1.6, 2, hard);
    }
    for (const s of [-1, 1]) {
      b(rust, 8.2 * s, 0, 0, 2.8, 10, 8, hard);
      b(0xada996, 8.2 * s, 0, 4.7, 2.7, 10, 1.3, hard);
      b(brass, 8.2 * s, 2, 5.5, 2.9, 2, 0.6, hard);
    }
    b(0x091622, 0, -5.8, 0, 14, 3.4, 9, padded);
    b(slate, 5, 3, 8, 0.85, 0.85, 6, disc);
    b(brass, 5, 3, 11, 3, 3, 3, orb);
    for (const s of [-1, 1]) b(rust, 8 * s, 0, -1, 4.4, 4.4, 2, disc, Math.PI / 2);
  });
  head.position.z = 14;
  model.add(head);
  const eyes = bone('Pip eyes', (b) => {
    for (const s of [-1, 1]) b(0xbceeff, s * 3, 0, 0, 2, 1, 5, padded);
  });
  const lamp = bone('Pip lamp', (b) => {
    b(0xffb164, 5, 3, 12, 2.4, 2.4, 2.4, orb);
    b(0xffca80, 0, -3.5, 6.5, 6, 1.15, 0.9, hard);
    for (const s of [-1, 1]) b(0xbceaff, 3 * s, -6.95, 3.3, 2.2, 1.6, 1.1, hard);
  });

  head.add(eyes, lamp);
  eyes.position.y = -7.65;
  const animate = (time: number, pace: number) => {
    head.rotation.z = 0.32 * Math.sin(time * 1.45);
    head.rotation.y = Math.sin(time * 2.5) * 0.11;
    head.rotation.x = -0.23;
    head.position.z = 14 + 0.45 * Math.sin(time * (3 + pace * 4));
    eyes.scale.z = Math.max(0.08, Math.min(1, Math.abs(Math.sin(time * 0.9)) * 17));
  };
  return { model, animate };
}
export function createCrew(id: CrewId) {
  const figure = id === 'Pip' ? pip() : human(id);
  figure.model.name = id;
  return figure;
}
