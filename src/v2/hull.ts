import {
  BufferGeometry,
  CatmullRomCurve3,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  type Material,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Shape,
  TubeGeometry,
  Vector3,
} from 'three';
import {
  mergeGeometries,
} from 'three/addons/utils/BufferGeometryUtils.js';

import {
  type Design,
  outline,
} from './designs.ts';
import {
  metalFinish,
  metalUV,
} from './finish.ts';
type XY = [number, number];
type XYZ = [number, number, number];
const graphite = metalFinish(0x242a30, 0.6, 0.49);
const titanium = metalFinish(0x72797d, 0.72, 0.41);
const visor = new MeshPhysicalMaterial({
  color: 0x214054,
  roughness: 0.14,
  metalness: 0.49,
  clearcoat: 1,
  transparent: true,
  opacity: 0.83,
  side: DoubleSide,
  envMapIntensity: 1.6,
  emissive: 0x03111c,
});
const white = new MeshStandardMaterial({ color: 0xc7c3b3, emissive: 0x929588 });

const cache = new Map<Design, Group>();
function buildHull(d: Design) {
  const enamel = metalFinish(d.paint, 0.26, 0.61);
  const trim = new MeshStandardMaterial({ color: d.trim, metalness: 0.34, roughness: 0.55 });
  const batches = new Map<Material, BufferGeometry[]>();
  function add(mat: Material, geo: BufferGeometry) {
    const parts = batches.get(mat) ?? [];
    const flat = geo.index ? geo.toNonIndexed() : geo;
    flat.computeVertexNormals();
    metalUV(flat);
    parts.push(flat);
    batches.set(mat, parts);
  }
  function plate(points: XY[], z: number, h: number, m: Material, bevel = 2) {
    const shape = new Shape();
    for (const [i, [x, y]] of points.entries())
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    shape.closePath();
    add(
      m,
      new ExtrudeGeometry(shape, {
        depth: h,
        bevelSize: bevel,
        bevelThickness: bevel,
        bevelSegments: 1,
      }).translate(0, 0, z),
    );
  }
  function pipe(m: Material, r: number, ...points: XYZ[]) {
    add(
      m,
      new TubeGeometry(
        new CatmullRomCurve3(points.map((p) => new Vector3(...p))),
        points.length * 4,
        r,
        8,
      ),
    );
  }
  const plan = outline(d);
  plate(plan, -39, 33, graphite, 5);
  plate(plan, -36, 10, enamel, 6);
  plate(plan, -18, 7, titanium, 3);
  // A break in the gunwale leads directly from the recessed cargo lock to space.
  for (const [i, [x, y]] of plan.entries()) {
    const [u, v] = plan[(i + 1) % plan.length] ?? [x, y];
    if (i === 2) continue;
    const bow = i >= 5 && i <= 9;
    const dx = u - x,
      dy = v - y,
      len = Math.hypot(dx, dy);
    const ox = dy / len,
      oy = -dx / len;
    const rail = (a: number, b: number, z: number, h: number, m: Material) =>
      plate(
        [
          [x + ox * a, y + oy * a],
          [u + ox * a, v + oy * a],
          [u + ox * b, v + oy * b],
          [x + ox * b, y + oy * b],
        ],
        z,
        h,
        m,
        1,
      );
    rail(-3, 6, -8, bow ? 15 : 25, graphite);
    rail(5, 9, -4, bow ? 9 : 15, enamel);
    if (!bow) {
      rail(-2, 6, 17, 2, titanium);
      continue;
    }
    function pane(px: number, py: number, z: number): XYZ {
      const t = (z - 6) / 29;
      return [px - (px - 120) * t * 0.135, py * (1 - 0.18 * t), z];
    }
    const a = pane(x, y, 6),
      b = pane(u, v, 6),
      c = pane(u, v, 35),
      e = pane(x, y, 35);
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      'position',
      new Float32BufferAttribute([...a, ...b, ...c, ...c, ...e, ...a], 3),
    );
    add(visor, geometry);
    pipe(enamel, 2.3, e, c);
    pipe(titanium, 1.7, a, e);
    pipe(titanium, 1.7, b, c);
    if (i === 7) pipe(white, 0.7, [x + 7, y * 0.65, -8], [u + 7, v * 0.65, -8]);
  }
  for (const s of [-1, 1]) {
    const side = (xy: XY[], z: number, h: number, m: Material, b = 2) =>
      plate(
        xy.map(([x, y]) => [x, s * y]),
        z,
        h,
        m,
        b,
      );
    // The load-bearing spine and exposed service lines carry into each outrigger.
    side(
      [
        [-224, 51],
        [-185, 39],
        [-133, 61],
        [-98, 90],
        [-176, 97],
        [-223, 76],
      ],
      -32,
      39,
      graphite,
      4,
    );
    side(
      [
        [-212, 55],
        [-170, 55],
        [-120, 88],
        [-176, 91],
        [-212, 74],
      ],
      8,
      7,
      enamel,
    );
    side(
      [
        [-199, 54],
        [-190, 54],
        [-190, 87],
        [-199, 83],
      ],
      15,
      2,
      trim,
      0.7,
    );
    for (let i = 0; i < 8; i++) {
      const x = -178 + i * 4;
      side(
        [
          [x, 67],
          [x + 2, 68],
          [x + 2, 83],
          [x, 82],
        ],
        16,
        2,
        graphite,
        0.45,
      );
    }
    pipe(
      titanium,
      2.2,
      [-215, 48 * s, 2],
      [-180, 48 * s, 21],
      [-153, 62 * s, 21],
      [-111, 86 * s, 21],
      [-78, 86 * s, 14],
    );
    pipe(trim, 1.6, [-221, 51 * s, 1], [-187, 52 * s, 18], [-150, 68 * s, 20], [-121, 88 * s, 18]);
  }
  function merge(name: string) {
    const shell = new Group();
    shell.name = name;
    for (const [m, parts] of batches) {
      const mesh = new Mesh(mergeGeometries(parts), m);
      mesh.castShadow = m !== visor;
      mesh.receiveShadow = true;
      shell.add(mesh);
    }
    batches.clear();
    return shell;
  }
  const shell = merge('Pressure hull');
  return shell;
}
export function outerHull(d: Design) {
  let model = cache.get(d);
  if (!model) {
    model = buildHull(d);
    cache.set(d, model);
  }
  return model.clone();
}
