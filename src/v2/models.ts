import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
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
import {
  oreTint,
} from './fracture.ts';
import type {
  Game,
} from './game.ts';
import {
  outerHull,
} from './hull.ts';
import {
  mountPoint,
} from './miners.ts';
import {
  type Body,
  isOre,
} from './space.ts';

const mineral = new MeshStandardMaterial({
  metalness: 0,
  roughness: 1,
  flatShading: true,
  envMapIntensity: 0.07,
});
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
      const mesh = new InstancedMesh(
        geometry,
        geometry === lamp ? lit : geometry === shard ? mineral : steel,
        parts.length,
      );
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
import {
  aftLength,
  bayPoint,
} from './layout.ts';
export { bayPoint };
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
  antenna,
  canopy,
  cargoLock,
  cockpit,
  machinery,
  plant,
  propulsion,
  solarWing,
} from './odyssey.ts';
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
  if (!g.design) {
    p.group.add(deckFloor(design, aftLength(g.bays)), machinery(g.level, g.slots, g.bays));
    const dish = antenna();
    if (g.bays.some((b) => b.root === 4)) dish.position.set(-7, -28, 0);
    external.group.add(dish, cockpit(), canopy(), cargoLock(g.level.pod));
    niceLight(external, 147, 8, 34, 0xff9a42, 1510, 76);
    niceLight(external, 162, -24, 29, 0xffad59, 790, 60);
    niceLight(p, -126 - aftLength(g.bays), 0, 31, 0x83bed1, 460, 60);
    niceLight(p, 60, 37, 32, 0xffb05e, 650, 61);
    niceLight(p, -39, 38, 32, 0xffb466, 640, 69);
    niceLight(p, -58, -21, 26, 0xf5954c, 515, 59);
  } else {
    p.group.add(outerHull(design), deckFloor(design, aftLength(g.bays)));
    for (const sign of [-1, 1]) {
      for (const x of [-84, 84]) {
        b(x, sign * 51, 9, 5, 68, 18, design.paint, soft);
        b(x, sign * 51, 17, 6, 68, 4, white, soft);
        b(x, sign * 19, 11, 8, 8, 22, edge, drum);
        b(x, sign * 19, 22.4, 7, 7, 2, metal, drum);
        b(x, sign * 19, 23.7, 4, 4, 1, gold, drum);
      }
      for (const x of [-42, 42]) {
        if (x === -42 && sign < 0) continue;
        b(x, sign * 82, 19, 22, 4, 2, workLight, lamp);
        b(x, sign * 17, 1.1, 21, 6, 1, black);
        b(x, sign * 17, 1.7, 17, 1.2, 0.5, gold, lamp);
        b(x, sign * 83, 13, 30, 6, 10, black, soft);
        b(x, sign * 80, 14, 20, 2, 4, workLight, lamp);
        niceLight(p, x, sign * 70, 17, workLight, 410, 68);
      }
      b(-172 - aftLength(g.bays), sign * 45, 8, 9, 87, 25, edge, soft);
      b(-172 - aftLength(g.bays), sign * 45, 21, 9, 87, 3, metal);
    }
  }
  b = external.part.bind(external);
  if (!g.design) {
    const engine = propulsion(g.level.engine);
    engine.position.x = -aftLength(g.bays);
    external.group.add(engine);
  } else
    for (const y of engineMounts(g.level.engine)) {
      for (const [x, w, r, col] of [
        [-218, 19, 52, edge],
        [-232, 18, 46, metal],
        [-244, 10, 45, copper],
        [-251, 7, 38, black],
        [-256, 4, 32, cyan],
      ] as const)
        b(x + 42 - aftLength(g.bays), y, -4, r, r, w, col, drum).rotation.y = Math.PI / 2;
      for (const [x, r, w, col] of [
        [-224, 54, 4, 0x90969c],
        [-240, 49, 3, 0x424656],
        [-254, 42, 5, 0x707583],
        [-258, 34, 2, black],
      ] as const)
        b(x + 42 - aftLength(g.bays), y, -4, r, r, w, col, ring).rotation.y = Math.PI / 2;
      b(-218 - aftLength(g.bays), y, -4, 1, 27, 27, 0x81daff, lamp);
      for (let i = 0; i < 12; i++) {
        const a = (i * tau) / 12;
        b(
          -190 - aftLength(g.bays),
          y + 24 * Math.cos(a),
          -4 + 24 * Math.sin(a),
          14,
          3,
          6,
          0x424655,
          soft,
        ).rotation.x = a;
      }
      for (const k of [-1, 1]) b(-189 - aftLength(g.bays), y + 12 * k, 13, 30, 4, 4, black);
    }
  b = p.part.bind(p);
  if (g.design) {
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
    // Both seats use the same attachment points as the family animation.
    for (const [x, y, w] of [
      [126, 0, 17],
      [128, -21, 12],
    ] as const) {
      b(x, y, 6, w - 1, w, 10, black, drum);
      b(x, y, 12, w, w, 4, 0x904834, soft);
      b(x - 7, y, 17, 5, w, 14, 0x773725, soft);
      b(x + 5, y, 7, 7, w, 2, copper, soft);
      for (const side of [-1, 1]) b(x, y + (side * w) / 2, 15, w, 1.4, 2, gold, soft);
    }
    const aft = aftLength(g.bays);
    const reactor = -126 - aft;
    // Reactor and coolant lines
    for (const sign of [-1, 1]) {
      b(reactor, sign * 48, 5, 10, 55, 8, black, soft);
      b(reactor, sign * 48, 8, 6, 55, 5, 0x268f9c, soft);
      b(reactor, sign * 65, 10, 36, 26, 17, edge, soft);
      for (let i = -1; i <= 1; i++) b(reactor + i * 8, sign * 65, 19, 4, 17, 1, black);
    }
    b(reactor, 0, 7, 60, 60, 13, black, drum);
    b(reactor, 0, 15, 49, 49, 7, 0x339eae, drum);
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      b(reactor + 22 * Math.cos(a), 22 * Math.sin(a), 18, 12, 8, 10, metal, soft, a);
    }
    b(reactor, 0, 19, 34, 34, 5, black, drum);
    b(reactor, 0, 22, 26, 26, 4, cyan, drum);
    b(reactor, 0, 25, 19, 19, 11, 0x42c2d7, sphere);
    b(reactor, 0, 30, 11, 11, 1, 0x95faff, lamp);
    niceLight(p, reactor, 0, 33, 0x69b5dc, 505, 83);
    // Compact vertical storage alongside the reactor.
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        b(-99 - aft, side * (35 + k * 17), 12, 17, 16, 21, k === 1 ? copper : edge, soft);
        b(-99 - aft, side * (35 + k * 17), 23, 12, 6, 1, metal);
      }
    }
    p.group.add(machinery(g.level, g.slots, g.bays, g.design));
  }
  external.group.add(solarWing(g.level, g.bays, g.solarSides));
  const pressure = p.finish();
  pressure.name = 'Cabin';
  const whole = external.finish();
  const skin = exterior(design);
  skin.add(plant(g.level, g.slots, g.bays, g.design));
  for (const [i, id] of [null, ...g.mounts].entries()) {
    if (i && (!id || (g.survival && g.bays.some((b) => b.tower === i - 1)))) continue;
    const { x, y } = mountPoint(i - 1, g.design);
    const ray = new Raycaster(new Vector3(x, y, 255), new Vector3(0, 0, -1));
    skin.updateMatrixWorld(true);
    const hit = ray.intersectObject(skin, true).find((h) => h.point.z < 120);
    const z = Math.max(30, hit?.point.z ?? 44) + 3;
    const pad = new Group();
    pad.name = 'Pad ' + (i - 1);
    pad.position.set(x, y, z);
    const mounts = new Parts();
    mounts.part(0, 0, -z / 2, 13, 13, z, edge, drum);
    mounts.part(0, 0, -3, 26, 26, 6, metal, drum);
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      mounts.part(12 * Math.cos(a), 12 * Math.sin(a), 0, 2, 2, 2, black, drum);
    }
    mounts.part(0, -y / 2, -z + 3, 12, Math.abs(y) + 3, 10, edge, soft);
    pad.add(mounts.finish());
    skin.add(pad);
  }
  whole.add(pressure, skin);
  return whole;
}

export function actor(kind: 'gate' | 'mechanic') {
  const p = new Parts(),
    b = p.part.bind(p);
  if (kind === 'gate') {
    b(0, 0, 6, 27, 6, 24, edge, soft);
    b(0, -3, 6, 24, 2, 12, black, soft);
    for (let i = -1; i <= 1; i++) b(i * 7, -4, 6, 3, 2, 9, copper, soft, 0.1);
    b(0, 0, 18, 20, 1, 1, 0xffb76c, lamp);
  } else {
    // Pressurised service drone. Two thrusters flank the central inspection lens.
    b(0, 0, 6, 17, 17, 11, black, drum);
    b(0, 0, 11, 16, 16, 3, metal, drum);
    b(0, 0, 13, 13, 13, 2, edge, drum);
    b(2, 0, 15, 9, 9, 3, black, drum);
    b(2, 0, 17, 6, 6, 1, copper, drum);
    b(2, 0, 18, 3.4, 3.4, 1, 0x9fd7ed, lamp);
    for (const s of [-1, 1]) {
      b(-2, s * 8, 6, 6, 6, 15, edge, drum).rotation.y = Math.PI / 2;
      for (const x of [-7, 2]) b(x, s * 8, 6, 6.6, 6.6, 1.3, metal, drum).rotation.y = Math.PI / 2;
      b(-10, s * 8, 6, 1.5, 4, 4, 0xffb76c, lamp);
      b(-1, s * 8, 9, 5, 3, 1, copper, soft);
      b(8, s * 7, 7, 10, 2, 2, metal, cube, s * 0.34);
      b(12, s * 8, 7, 4, 4, 3, black, drum);
      b(14, s * 6, 8, 2, 6, 2, white, cube, s * 0.55);
      b(15, s * 4, 9, 2, 2, 2, copper);
    }
    for (let i = -1; i <= 1; i++) b(-4, 2 * i, 14, 2, 1, 1, black);
  }
  return p.finish();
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
    if (body.gold) {
      // Colour whole facets along warped seams, leaving pockets of dark host rock.
      const colors = new Float32Array(vertices.count * 3);
      const tint = new Color();
      for (let i = 0; i < vertices.count; i += 3) {
        const x = (vertices.getX(i) + vertices.getX(i + 1) + vertices.getX(i + 2)) / 3;
        const y = (vertices.getY(i) + vertices.getY(i + 1) + vertices.getY(i + 2)) / 3;
        const z = (vertices.getZ(i) + vertices.getZ(i + 1) + vertices.getZ(i + 2)) / 3;
        const vein = Math.abs(
          Math.sin(5 * x + 3 * y + 1.1 * Math.sin(6 * y + 3 * z) + 0.5 * Math.cos(9 * z)),
        );
        tint.set(
          vein < 0.28 ? 0xffdf6b : vein < 0.57 ? 0xe99b23 : vein < 0.76 ? 0x94510e : 0x393439,
        );
        for (let j = i; j < i + 3; j++) tint.toArray(colors, 3 * j);
      }
      geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
    }
    p.group.add(new Mesh(geo, body.gold ? goldStone : stone));
    const ore = new Color(body.gold ? 0xffdb67 : oreTint[body.kind]);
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
  } else if (body.name === 'Ancient ruins') {
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8,
        x = 0.7 * Math.cos(a),
        y = 0.7 * Math.sin(a);
      b(x, y, 0, 0.24, 0.44, 0.45 + i * 0.04, i % 3 ? edge : metal, soft, a);
      b(x, y, 0.29 + i * 0.02, 0.04, 0.31, 0.04, 0xceb384, lamp, a);
    }
    for (const x of [-0.2, 0.2]) b(x, 0, 0, 0.23, 0.56, 1.1, 0x826749, shard);
  } else if (body.name !== 'Signal anomaly') {
    b(0.12, 0, 0, 1.25, 0.46, 0.48, 0x4a656c, sphere);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const u = i / 7;
        b(
          0.36 - u * 0.93,
          s * (0.17 + u * 0.17),
          0.13 * (1 - u),
          0.2,
          1.5 * (1 - u),
          0.088,
          i % 2 ? 0x628690 : 0x344b60,
          sphere,
          -0.6 * s,
        );
        b(
          -0.36 - 0.14 * i,
          s * (0.12 + Math.sin(u * 6) * 0.06),
          0,
          0.22,
          0.09 - u * 0.06,
          0.07,
          0x768699,
          sphere,
        );
      }
      b(0.53, 0.12 * s, 0.15, 0.13, 0.07, 0.07, 0x92dce4, lamp);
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
const goldStone = new MeshStandardMaterial({
  vertexColors: true,
  metalness: 0.35,
  roughness: 0.48,
  flatShading: true,
  envMapIntensity: 0.6,
});
const stone = new MeshStandardMaterial({
  color: 0x645c55,
  flatShading: true,
  roughness: 0.94,
  envMapIntensity: 0.18,
});
