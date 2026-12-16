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
  Raycaster,
  SphereGeometry,
  Vector3,
} from 'three';
import {
  RoundedBoxGeometry,
} from 'three/addons/geometries/RoundedBoxGeometry.js';

import {
  hashCoordinates,
} from '../sim/spaceCoordinates.ts';
import {
  deckFloor,
} from './deck.ts';
import {
  designAt,
} from './designs.ts';
import type {
  Game,
} from './game.ts';
import {
  outerHull,
} from './hull.ts';
import {
  goods,
} from './industry.ts';
import {
  type Miner,
  miners,
  points,
  primary,
  starter,
} from './miners.ts';
import {
  type Body,
  isOre,
} from './space.ts';

const shard = new IcosahedronGeometry(0.58, 0);
const cube = new BoxGeometry();
const soft = new RoundedBoxGeometry(1, 1, 1, 2, 0.145);
const drum = new CylinderGeometry(0.5, 0.5, 1, 24).rotateX(Math.PI / 2);
const sphere = new SphereGeometry(0.5, 20, 12);
const steel = new MeshStandardMaterial({ metalness: 0.48, roughness: 0.39 });
const ring = new CylinderGeometry(0.5, 0.5, 1, 40).rotateX(Math.PI / 2);
const lit = new MeshBasicMaterial();
const black = 0x171d29,
  edge = 0x434653,
  metal = 0x898892,
  copper = 0x9f5733,
  gold = 0xffbc50,
  cyan = 0x6594ae,
  white = 0xa3a39e;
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
export const engineMounts = (level: number) => (level > 0 ? [-39, 39] : [0]);
export function bayPoint(index: number) {
  return { x: index === 0 ? -42 : 42, y: index === 2 ? -133 : index === 0 ? 54 : -54 };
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
import {
  exterior,
} from './styles.ts';
export function buildShip(g: Game) {
  const p = new Parts(),
    external = new Parts();
  let b = p.part.bind(p);
  // The raised hull, its ribs and the open deck share a single rotating frame.
  const design = designAt(g.design);
  const workLight =
    [
      0xffc18a,
      0xff8a33,
      0xffc588,
      0xffdb87,
      0x5accc4,
      0x9ccfff,
      0xffa646,
      0xffdc84,
      0xed7a42,
      0x9ac7ec,
    ][g.design] ?? gold;
  p.group.add(outerHull(design), deckFloor(design));
  for (const pt of [primary, ...points]) {
    b(pt.x, pt.y, 17, 21, 21, 7, black, drum);
    b(pt.x, pt.y, 21, 15, 15, 2, metal, drum);
    b(pt.x, pt.y, 22.3, 11, 11, 1, edge, drum);
  }
  for (const sign of [-1, 1]) {
    for (const x of [-84, 0, 84]) {
      b(x, sign * 51, 9, 5, 68, 18, design.paint, soft);
      b(x, sign * 51, 17, 6, 68, 4, white, soft);
      b(x, sign * 19, 11, 8, 8, 22, edge, drum);
      b(x, sign * 19, 22.4, 7, 7, 2, metal, drum);
      b(x, sign * 19, 23.7, 4, 4, 1, gold, drum);
    }
    for (const x of [-42, 42]) {
      for (const s of [-1, 1]) {
        b(x + s * 27, sign * 17, 7, 26, 5, 12, 0x6f777a, soft);
        b(x + s * 27, sign * 17, 13, 26, 5.5, 3.1, white, soft);
        b(x + s * 14, sign * 17, 9, 5, 5, 17, edge, drum);
        b(x + s * 14, sign * 17, 18, 4, 4, 3, copper, drum);
      }
      if (x === -42 && sign < 0) continue;
      b(x, sign * 82, 19, 22, 4, 2, workLight, lamp);
      b(x, sign * 17, 1.1, 21, 6, 1, black);
      b(x, sign * 17, 1.7, 17, 1.2, 0.5, gold, lamp);
      b(x, sign * 83, 13, 30, 6, 10, black, soft);
      b(x, sign * 80, 14, 20, 2, 4, workLight, lamp);
      niceLight(p, x, sign * 70, 17, workLight, 410, 68);
    }
    b(-172, sign * 45, 8, 9, 87, 25, edge, soft);
    b(-172, sign * 45, 21, 9, 87, 3, metal);
  }
  b = external.part.bind(external);
  for (const y of engineMounts(g.level.engine)) {
    for (const [x, w, r, col] of [
      [-218, 19, 52, edge],
      [-232, 18, 46, metal],
      [-244, 10, 45, copper],
      [-251, 7, 38, black],
      [-256, 4, 32, cyan],
    ] as const)
      b(x + 42, y, -4, r, r, w, col, drum).rotation.y = Math.PI / 2;
    for (const [x, r, w, col] of [
      [-224, 54, 4, 0x90969c],
      [-240, 49, 3, 0x424656],
      [-254, 42, 5, 0x707583],
      [-258, 34, 2, black],
    ] as const)
      b(x + 42, y, -4, r, r, w, col, ring).rotation.y = Math.PI / 2;
    b(-218, y, -4, 1, 27, 27, 0xffd7a8, lamp);
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      b(-190, y + 24 * Math.cos(a), -4 + 24 * Math.sin(a), 14, 3, 6, 0x424655, soft).rotation.x = a;
    }
    for (const k of [-1, 1]) b(-189, y + 12 * k, 13, 30, 4, 4, black);
  }
  b = p.part.bind(p);
  // Dedicated pod lock inside the aft starboard compartment.
  for (const s of [-1, 1]) {
    b(-42 + s * 32, -52, 13, 7, 67, 25, edge, soft);
    b(-42 + s * 31, -52, 26, 5, 65, 2, metal, soft);
    b(-42 + s * 31, -62, 27.2, 2, 21, 1, 0xdba365, lamp);
    b(-42 + s * 17, -55, 2.5, 3, 56, 2, black);
    for (let j = 0; j < 5; j++)
      b(-42 + s * 23, -34 - j * 10, 2.1, 6, 3, 0.9, 0xae8237, cube, s * 0.39);
    b(-42 + s * 22, -19, 16, 28, 7, 30, black, soft);
    b(-42 + s * 22, -19, 30, 28, 7, 3, metal, soft);
  }
  b(-42, -19, 31, 22, 8, 4, edge, soft);
  b(-42, -23, 29, 14, 1, 2, 0xffad58, lamp);
  // Bridge console and pilot seat
  niceLight(p, 155, 0, 24, workLight, 450, 85);
  const consoleX = Math.min(164, design.reach - 28);
  for (let i = -1; i <= 1; i++) {
    const x = consoleX - 6 * Math.abs(i),
      a = i * 0.45;
    b(x, i * 18, 8, 14, 18, 14, black, soft, a);
    b(x - 2, i * 18, 16, 10, 15, 2, edge, soft, a).rotation.y = -0.33;
    for (const j of [-1, 0, 1])
      b(
        x - 3 - j * 2,
        i * 18 - j * 2 * a,
        17 - j * 0.62,
        1,
        10 - j * 2,
        0.5,
        j === 0 ? 0xf5bd89 : 0x78b4cf,
        lamp,
        a,
      );
  }
  b(118, 0, 6, 18, 19, 11, black, drum);
  b(111, 0, 13, 6, 19, 20, metal, soft).rotation.y = -0.18;
  // Reactor and coolant lines
  for (const sign of [-1, 1]) {
    b(-126, sign * 48, 5, 10, 55, 8, black, soft);
    b(-126, sign * 48, 8, 6, 55, 5, 0x268f9c, soft);
    b(-126, sign * 65, 10, 36, 26, 17, edge, soft);
    for (let i = -1; i <= 1; i++) b(-126 + i * 8, sign * 65, 19, 4, 17, 1, black);
  }
  b(-126, 0, 7, 60, 60, 13, black, drum);
  b(-126, 0, 15, 49, 49, 7, 0x339eae, drum);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    b(-126 + 22 * Math.cos(a), 22 * Math.sin(a), 18, 12, 8, 10, metal, soft, a);
  }
  b(-126, 0, 19, 34, 34, 5, black, drum);
  b(-126, 0, 22, 26, 26, 4, cyan, drum);
  b(-126, 0, 25, 19, 19, 11, 0x42c2d7, sphere);
  b(-126, 0, 30, 11, 11, 1, 0x95faff, lamp);
  niceLight(p, -126, 0, 33, 0x69b5dc, 505, 83);
  // Compact vertical storage alongside the reactor.
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      b(-99, side * (35 + k * 17), 12, 17, 16, 21, k === 1 ? copper : edge, soft);
      b(-99, side * (35 + k * 17), 23, 12, 6, 1, metal);
    }
  }
  for (let i = 0; i < 2; i++) {
    const x = 20 + i * 35;
    b(x, 54, 5, 28, 48, 9, 0x5c3431, soft);
    b(x, 54, 11, 25, 44, 6, white, soft);
    b(x, 46, 15, 26, 27, 6, i ? 0xcc533a : 0xc7884e, soft);
    b(x, 69, 16, 20, 10, 6, 0xffedc9, soft);
  }
  for (let n = 0; n <= g.level.solar; n++) {
    b = n === 0 && g.design !== 0 && g.design !== 8 ? p.part.bind(p) : external.part.bind(external);
    const clearance = design.wing === 'freight' ? 47 : 0;
    const row = Math.floor(n / 2),
      x = -130 + (n % 2) * 110,
      y = (n % 2 === 0 ? -1 : 1) * (131 + clearance + row * 47);
    b(x, y - Math.sign(y) * (27 + clearance / 2), -11, 11, 41 + clearance, 9, metal);
    if (row === 0) b(x, Math.sign(y) * 57, -11, 9, 76, 8, edge, soft);
    b(x, y, -11, 105, 43, 6, copper, soft);
    for (let j = -1; j <= 1; j++)
      for (let i = -7; i <= 7; i++) b(x + i * 6.5, y + j * 12, -5.8, 0.45, 10, 0.3, 0x53616e);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 3; j++) b(x + (i - 2) * 20, y + (j - 1) * 12, -7, 19, 11, 2, 0x263548);
  }
  b = p.part.bind(p);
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
  const pressure = p.finish();
  pressure.name = 'Cabin';
  const whole = external.finish();
  const skin = exterior(design);
  for (const [i, id] of [null, ...g.mounts].entries()) {
    if (i && !id) continue;
    const pt = points[i - 1] ?? primary;
    const x = pt.x * 0.75,
      y = pt.y * 0.46;
    const ray = new Raycaster(new Vector3(x, y, 255), new Vector3(0, 0, -1));
    const hit = ray.intersectObject(skin, true).find((h) => h.point.z < 120);
    const z = Math.max(30, hit?.point.z ?? 44) + 3;
    const pad = new Group();
    pad.name = 'Pad ' + (i - 1);
    pad.position.set(x, y, z);
    const mounts = new Parts();
    mounts.part(0, 0, -z / 2, 13, 13, z, edge, drum);
    mounts.part(0, 0, -3, 26, 26, 6, metal, drum);
    mounts.part(0, 0, -z + 3, 12, 2 * Math.abs(y) + 3, 10, edge, soft);
    pad.add(mounts.finish());
    skin.add(pad);
  }
  whole.add(pressure, skin);
  return whole;
}

export function actor(kind: 'gate' | 'mechanic' | 'pod' | 'service' | 'miner', id?: Miner) {
  const p = new Parts(),
    b = p.part.bind(p);
  if (kind === 'gate') {
    b(0, 0, 6, 27, 6, 24, metal, soft);
    b(0, -3, 6, 24, 2, 12, black, soft);
    for (let i = -1; i <= 1; i++) b(i * 7, -4, 6, 3, 2, 9, gold, soft, 0.1);
    b(0, 0, 18, 23, 4, 2, gold, lamp);
  } else if (kind === 'pod' || kind === 'service') {
    if (kind === 'pod') {
      b(-22, 0, 1, 15, 15, 9, edge, drum).rotation.y = Math.PI / 2;
      b(-26, 0, 1, 17, 17, 3, metal, drum).rotation.y = Math.PI / 2;
      b(-28, 0, 1, 1, 11, 11, 0xffc463, lamp);
    }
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
    const tool = id ? miners[id] : starter;
    const n = id ? Object.keys(miners).indexOf(id) + 1 : 0;
    const color = new Color(tool.color).getHex();
    for (let i = 0; i <= n % 3; i++) {
      const y = (i - (n % 3) / 2) * 7,
        len = 20 + Math.floor(n / 3) * 4;
      b(9, y, 15, 6, 6, len, edge, drum).rotation.y = Math.PI / 2;
      for (const x of [8, 12, 16]) b(x, y, 15, 7, 7, 2, metal, drum).rotation.y = Math.PI / 2;
      b(10 + len / 2, y, 15, 2, 5, 5, color, lamp);
    }
  } else {
    for (const s of [-1, 1]) b(0, s * 7, 4, 13, 5, 8, black, soft);
    b(0, 0, 9, 15, 14, 14, gold, soft);
    b(4, -4, 13, 10, 10, 7, black, soft);
    b(5, -6, 16, 6, 4, 2, cyan, lamp);
    b(-4, 0, 17, 3, 10, 1, copper);
  }
  const group = p.finish();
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
    p.group.add(planet(body));
  } else if (isOre(body.kind)) {
    const geo = new IcosahedronGeometry(1, 6);
    const vertices = geo.getAttribute('position');
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i),
        y = vertices.getY(i),
        z = vertices.getZ(i);
      const size =
        0.81 +
        0.11 * Math.sin(x * 5 + y * 2 + body.x) * Math.cos(z * 4) +
        0.05 * Math.sin(y * 10 + z * 5) +
        (hashCoordinates(Math.round(x * 50), Math.round(y * 50), Math.round(z * 50 + body.x)) %
          11) /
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
        shard,
        a + 1.4,
      ).rotation.x = y * -1.4;
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      b(0.65 * Math.cos(a), 0.65 * Math.sin(a), 0, 0.12, 0.25, 0.28, 0x8396a6, lamp, a);
    }
    b(0, 0, 0, 0.65, 0.65, 0.65, 0x535568, sphere);
  }
  return p.finish();
}
import {
  planet,
} from './planet.ts';
const stone = new MeshStandardMaterial({
  color: 0x645c55,
  flatShading: true,
  roughness: 0.94,
  envMapIntensity: 0.18,
});
