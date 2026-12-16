import {
  Float32BufferAttribute,
} from 'three';
import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PointLight,
  SphereGeometry,
} from 'three';
import {
  RoundedBoxGeometry,
} from 'three/addons/geometries/RoundedBoxGeometry.js';

import {
  hashCoordinates,
} from '../sim/spaceCoordinates.ts';
import type {
  Game,
} from './game.ts';
import {
  goods,
} from './industry.ts';
import {
  type Body,
  isOre,
} from './space.ts';

const cube = new BoxGeometry();
const soft = new RoundedBoxGeometry(1, 1, 1, 1, 0.105);
const drum = new CylinderGeometry(0.5, 0.5, 1, 24).rotateX(Math.PI / 2);
const sphere = new SphereGeometry(0.5, 20, 12);
const steel = new MeshStandardMaterial({ metalness: 0.29, roughness: 0.58 });
const lit = new MeshBasicMaterial();
const black = 0x171d29,
  edge = 0x434653,
  metal = 0x898892,
  copper = 0xe07a2c,
  gold = 0xffbc50,
  cyan = 0x61faff,
  white = 0xe3dece;
const tau = Math.PI * 2;
class Parts {
  group = new Group();
  pieces = new Map<BufferGeometry, Object3D[]>();
  colors = new Map<BufferGeometry, Color[]>();
  part(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    color: number,
    geo: BufferGeometry = cube,
    angle = 0,
  ) {
    const o = new Object3D();
    o.position.set(x, y, z);
    o.scale.set(w, d, h);
    o.rotation.z = angle;
    if (!this.pieces.has(geo)) {
      this.pieces.set(geo, []);
      this.colors.set(geo, []);
    }
    this.pieces.get(geo)?.push(o);
    this.colors.get(geo)?.push(new Color(color));
    return o;
  }
  finish() {
    for (const [geometry, parts] of this.pieces) {
      const mesh = new InstancedMesh(geometry, geometry === lamp ? lit : steel, parts.length);
      parts.forEach((p, i) => {
        p.updateMatrix();
        mesh.setMatrixAt(i, p.matrix);
        mesh.setColorAt(i, this.colors.get(geometry)?.[i] ?? new Color());
      });
      mesh.castShadow = geometry !== lamp;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }
    return this.group;
  }
}
const lamp = new BoxGeometry();
export function release(group: Group) {
  group.traverse((o) => {
    if (o instanceof InstancedMesh) o.dispose();
  });
  group.clear();
}
export function bayPoint(index: number) {
  return { x: index === 0 ? -84 : index === 1 ? 0 : 84, y: index === 2 ? -121 : -54 };
}
function niceLight(
  p: Parts,
  x: number,
  y: number,
  z: number,
  color: number,
  intensity: number,
  distance: number,
) {
  const light = new PointLight(color, intensity, distance, 1.6);
  light.position.set(x, y, z);
  p.group.add(light);
}
export function buildShip(g: Game) {
  const p = new Parts(),
    b = p.part.bind(p);
  // The raised hull, its ribs and the open deck share a single rotating frame.
  b(-20, 0, -12, 400, 184, 26, black, soft);
  b(-19, 0, -5, 400, 178, 10, edge, soft);
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 7; j++) {
      const x = -204 + i * 24,
        y = (j - 3) * 24;
      b(
        x,
        y,
        0,
        23.48,
        23.48,
        2,
        j === 3 ? 0x56545a : (i + j) % 3 === 0 ? 0x414853 : 0x454e58,
        cube,
      );
      if (j !== 3) for (const a of [-1, 1]) b(x + 10 * a, y - 10, 1.2, 1.2, 1.2, 0.3, black);
    }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const x = -198 + i * 34;
      b(x, sign * 89, -3, 33, 12, 42, edge, soft);
      b(x, sign * 89, 18, 33, 10, 3, i % 4 === 0 ? copper : metal, soft);
      b(x, sign * 95, 0, 23, 1.6, 15, i % 3 ? 0x323642 : copper);
      for (let j = 0; j < 3; j++) b(x - 6 + j * 6, sign * 96, 0, 2.5, 1, 9, black);
      b(x + 13, sign * 89, 19.65, 2.3, 2.3, 0.5, black);
    }
    for (const x of [-126, -42, 42, 126]) {
      b(x, sign * 52, 10, 7, 71, 20, black, soft);
      b(x, sign * 52, 20, 6, 71, 3, metal, soft);
      b(x, sign * 18, 12, 10, 10, 24, edge, soft);
      b(x, sign * 18, 24, 8, 8, 1, copper);
      b(x, sign * 18, 25, 4, 4, 1, gold, lamp);
    }
    for (const x of [-84, 0, 84]) {
      for (const s of [-1, 1]) {
        b(x + s * 26, sign * 17, 8, 28, 5, 14, edge, soft);
        b(x + s * 26, sign * 17, 15, 28, 5, 2, metal);
        b(x + s * 14, sign * 17, 10, 4, 7, 20, copper, soft);
      }
      b(x, sign * 82, 19, 22, 4, 2, 0xffce61, lamp);
      b(x, sign * 17, 1.1, 21, 6, 1, black);
      b(x, sign * 17, 1.7, 17, 1.2, 0.5, gold, lamp);
      b(x, sign * 83, 13, 30, 6, 10, black, soft);
      b(x, sign * 80, 14, 20, 2, 4, 0xffd372, lamp);
      niceLight(p, x, sign * 70, 17, 0xff9225, 1000, 87);
    }
    // Engine nozzles
    const y = sign * 39;
    for (const [x, w, r, col] of [
      [-218, 19, 52, edge],
      [-232, 18, 46, metal],
      [-244, 10, 45, copper],
      [-251, 7, 38, black],
      [-256, 4, 32, cyan],
    ] as const)
      b(x, y, -4, r, r, w, col, drum).rotation.y = Math.PI / 2;
    for (const k of [-1, 1]) b(-231, y + 12 * k, 13, 30, 4, 4, black);
    b(-214, sign * 45, 8, 9, 87, 25, edge, soft);
    b(-214, sign * 45, 21, 9, 87, 3, metal);
  }
  // Faceted wraparound glass bridge
  b(154, 0, -10, 152, 178, 21, black, drum);
  b(154, 0, 0, 146, 171, 2, 0x485462, drum);
  for (let i = -4; i <= 4; i++) {
    const a = (i * Math.PI) / 9,
      x = 154 + 74 * Math.cos(a),
      y = 88 * Math.sin(a),
      rot = Math.atan2(74 * Math.sin(a), 88 * Math.cos(a));
    b(x, y, -9, 13, 31, 27, edge, soft, rot);
    b(x, y, 12, 7, 29, 22, 0x29b3d4, soft, rot);
    b(x - 4 * Math.cos(rot), y - 4 * Math.sin(rot), 19, 1, 25, 1.5, cyan, lamp, rot);
    b(x, y, 24, 9, 30, 3, 0x6cbed9, soft, rot);
    b(x - 14 * Math.sin(rot), y + 14 * Math.cos(rot), 14, 9, 2.5, 24, black, cube, rot);
  }
  niceLight(p, 202, 0, 24, 0x39dcff, 1350, 115);
  for (let i = -1; i <= 1; i++) {
    b(197 - 5 * Math.abs(i), i * 21, 7, 15, 20, 12, black, soft, -i * -0.3);
    b(195 - 5 * Math.abs(i), i * 21, 14, 9, 15, 2, 0x4ddcec, lamp, i * 0.3);
  }
  b(160, 0, 6, 18, 19, 11, black, soft);
  b(153, 0, 13, 6, 19, 20, metal, soft);
  // Reactor and coolant lines
  for (const sign of [-1, 1]) {
    b(-168, sign * 48, 5, 10, 55, 8, black, soft);
    b(-168, sign * 48, 8, 6, 55, 5, 0x268f9c, soft);
    b(-168, sign * 65, 10, 36, 26, 17, edge, soft);
    for (let i = -1; i <= 1; i++) b(-168 + i * 8, sign * 65, 19, 4, 17, 1, black);
  }
  b(-168, 0, 7, 60, 60, 13, black, drum);
  b(-168, 0, 15, 49, 49, 7, 0x339eae, drum);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    b(-168 + 22 * Math.cos(a), 22 * Math.sin(a), 18, 12, 8, 10, metal, soft, a);
  }
  b(-168, 0, 19, 34, 34, 5, black, drum);
  b(-168, 0, 22, 26, 26, 4, cyan, drum);
  b(-168, 0, 25, 15, 15, 2, 0xaaffff, lamp);
  niceLight(p, -168, 0, 33, 0x23eeff, 1530, 110);
  // Cargo rack and living quarters
  for (let k = 0; k < 2; k++)
    for (let j = 0; j < 2; j++) {
      const x = -106 + 24 * k,
        y = 42 + j * 24;
      b(x, y, 10, 22, 22, 18, k ? copper : metal, soft);
      for (const u of [-1, 1]) b(x + 7 * u, y, 19, 2, 21, 1.5, black);
      b(x, y, 19, 6, 9, 1, edge);
    }
  for (let i = 0; i < 2; i++) {
    const x = 62 + i * 35;
    b(x, 54, 5, 28, 48, 9, 0x5c3431, soft);
    b(x, 54, 11, 25, 44, 6, white, soft);
    b(x, 46, 15, 26, 27, 6, i ? 0xcc533a : 0xc7884e, soft);
    b(x, 69, 16, 20, 10, 6, 0xffedc9, soft);
  }
  b(-24, 54, 9, 16, 49, 16, metal, soft);
  b(-24, 64, 18, 12, 14, 2, black);
  b(10, 52, 9, 26, 30, 7, 0xaa7054, soft);
  b(10, 53, 14, 13, 13, 2, white, drum);
  for (const y of [32, 72]) b(10, y, 6, 16, 11, 10, copper, soft);
  for (let n = 0; n <= g.level.solar; n++) {
    const row = Math.floor(n / 3),
      x = -160 + (n % 3) * 110,
      y = -119 - row * 47;
    b(x, y + 27, -11, 11, 26, 9, metal);
    b(x, y, -11, 105, 43, 6, copper, soft);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 3; j++) b(x + (i - 2) * 20, y + (j - 1) * 12, -7, 19, 11, 2, 0x25538c);
  }
  for (let i = 0; i < g.slots.length; i++) {
    const { x, y } = bayPoint(i);
    if (i === 2) {
      b(x, y, -10, 79, 72, 22, edge, soft);
      b(x, y, 2, 68, 62, 3, 0x33323b, soft);
      for (const s of [-1, 1]) b(x + 36 * s, y, 10, 6, 68, 21, metal, soft);
      b(x, y - 33, 10, 78, 6, 21, copper, soft);
    }
    const id = g.slots[i];
    if (!id) continue;
    b(x, y, 5, 48, 45, 8, black, soft);
    b(x, y, 18, 38, 36, 22, metal, soft);
    const color = id === 'smelter' ? 0xff932b : id === 'press' ? 0x6effdc : 0xaf8bff;
    b(x, y, 30, 30, 27, 6, edge, soft);
    b(x, y, 34, 22, 18, 3, color, lamp);
    for (const s of [-1, 1]) b(x + 17 * s, y, 28, 5, 32, 12, copper, soft);
  }
  return p.finish();
}

export function actor(kind: 'callum' | 'ellie' | 'bot' | 'mechanic' | 'pod' | 'service' | 'miner') {
  const p = new Parts(),
    b = p.part.bind(p);
  if (kind === 'pod' || kind === 'service') {
    b(0, 0, 0, 41, 26, 22, black, soft);
    b(1, 0, 3, 36, 27, 19, kind === 'pod' ? copper : 0xe8e3cc, soft);
    b(12, 0, 9, 10, 22, 10, edge, soft);
    b(13, 0, 15, 6, 16, 1, cyan, lamp);
    for (const s of [-1, 1]) {
      b(-5, s * 14, 0, 26, 6, 9, metal, soft);
      b(-19, s * 14, 0, 3, 6, 6, cyan, lamp);
      b(s * 6, 0, 12, 2, 27, 2, black);
    }
  } else if (kind === 'miner') {
    b(0, 0, 4, 25, 25, 10, black, drum);
    b(0, 0, 11, 18, 18, 8, copper, drum);
    b(12, 0, 13, 28, 9, 8, edge, soft);
    b(25, 0, 13, 4, 10, 10, gold, soft);
  } else if (kind === 'bot' || kind === 'mechanic') {
    for (const s of [-1, 1]) b(0, s * 7, 4, 13, 5, 8, black, soft);
    b(0, 0, 9, 15, 14, 14, kind === 'bot' ? white : gold, soft);
    b(4, -4, 13, 10, 10, 7, black, soft);
    b(5, -6, 16, 6, 4, 2, cyan, lamp);
    b(-4, 0, 17, 3, 10, 1, copper);
  } else {
    const hair = kind === 'callum' ? 0x542e20 : 0xa44922;
    for (const s of [-1, 1]) {
      b(s * 3, 0, 6, 5, 6, 12, black, soft);
      b(s * 7, 0, 14, 4, 6, 11, white, soft);
    }
    b(0, 0, 15, 12, 10, 13, kind === 'callum' ? 0xb96432 : 0xe96060, soft);
    b(0, 0, 26, 14, 13, 13, 0xffbe88, soft);
    b(0, 2, 31, 16, 14, 8, hair, soft);
    for (const s of [-1, 1]) {
      b(3 * s, -6.5, 27, 2, 1, 2, black);
      b(s * 6, 0, 30, 6, 13, 6, hair, soft);
    }
  }
  const group = p.finish();
  if (kind === 'ellie') group.scale.setScalar(0.68);
  if (kind === 'service') group.scale.setScalar(1.7);
  return group;
}
export function spaceModel(body: Body) {
  const p = new Parts(),
    b = p.part.bind(p);
  if (body.kind === 'wreck') {
    for (let j = 0; j < 6; j++)
      b(
        j * 0.29 - 0.76,
        0,
        0,
        0.28,
        0.6 + 0.36 * Math.cos(j),
        0.45,
        j % 2 ? edge : metal,
        soft,
        j * 0.12,
      );
    b(0.7, 0.25, 0.28, 0.2, 0.12, 0.05, 0xff7958, lamp);
  } else if (body.kind === 'planet') {
    const world = new SphereGeometry(1, 56, 36);
    const pos = world.getAttribute('position');
    const colors = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i);
      const wave =
        0.29 * Math.sin(25 * z + 3 * x + Math.sin(y * 7)) +
        0.15 * Math.sin(81 * z + 6 * y + Math.sin(11 * x));
      const col = new Color(body.name.includes('volcanic') ? 0xef7042 : 0x5caabe).lerp(
        new Color(0xe3d4b8),
        0.4 + wave,
      );
      colors.push(col.r, col.g, col.b);
    }
    world.setAttribute('color', new Float32BufferAttribute(colors, 3));
    const globe = new Mesh(world, planetMaterial);
    globe.rotation.z = 0.39;
    p.group.add(globe);
  } else if (isOre(body.kind)) {
    const geo = new IcosahedronGeometry(1, 2);
    const vertices = geo.getAttribute('position');
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i),
        y = vertices.getY(i),
        z = vertices.getZ(i);
      const size =
        0.72 +
        (hashCoordinates(Math.round(x * 50), Math.round(y * 50), Math.round(z * 50 + body.x)) %
          29) /
          100;
      vertices.setXYZ(i, x * size, y * size * 0.92, z * size);
    }
    geo.computeVertexNormals();
    p.group.add(new Mesh(geo, stone));
    const ore = new Color(goods[body.kind].color);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        rad = 0.12 + i * 0.045;
      const x = rad * Math.cos(a),
        y = rad * Math.sin(a);
      b(
        x,
        y,
        Math.sqrt(0.86 - rad * rad) - 0.08,
        0.1 + (i % 3) * 0.06,
        0.09,
        0.1,
        ore.getHex(),
        cube,
        a + 1.4,
      ).rotation.x = y * -1.4;
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      b(0.65 * Math.cos(a), 0.65 * Math.sin(a), 0, 0.12, 0.25, 0.28, 0xbf91ff, lamp, a);
    }
    b(0, 0, 0, 0.65, 0.65, 0.65, 0xab75ee, sphere);
  }
  return p.finish();
}
const planetMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
const stone = new MeshStandardMaterial({ color: 0x948178, flatShading: true });
