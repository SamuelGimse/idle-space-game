import {
  Mesh,
  Raycaster,
  Vector3,
} from 'three';
import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  exhaust,
} from '../src/v2/exhaust.ts';
import {
  fracture,
} from '../src/v2/fracture.ts';
import {
  newGame,
  order,
  restore,
  tick,
} from '../src/v2/game.ts';
import {
  buildShip,
  engineMounts,
  release,
} from '../src/v2/models.ts';
import {
  exhaustX,
} from '../src/v2/odyssey.ts';
describe('V2 deck and engine layout', () => {
  it('has a single floor height with no competing deck faces under the bridge or bays', () => {
    const ship = buildShip(newGame());
    ship.updateMatrixWorld(true);
    const ray = new Raycaster(new Vector3(), new Vector3(0, 0, -1), 0, 0.5);
    for (const x of [-103.8, -63.6, -30.3, 19.7, 42.7, 87.1, 99.4, 119.4, 141.5, 165.1]) {
      for (const y of [-36.1, 4.3, 39.8]) {
        ray.ray.origin.set(x, y, 1.25);
        const hits = ray.intersectObject(ship, true);
        expect(hits.map((h) => h.object.name)).toEqual(['Deck floor']);
      }
    }
    release(ship);
  });
  it('shows one central engine until the first upgrade is installed', () => {
    const g = newGame();
    expect(engineMounts(g.level.engine)).toEqual([0]);
    g.credits = 100;
    expect(order(g, 'engine', 0)).toBe(true);
    for (let i = 0; i < 360; i++) {
      expect(engineMounts(g.level.engine)).toEqual([0]);
      tick(g, { turn: 0, throttle: 0, brake: false }, 1 / 30);
    }
    tick(g, { turn: 0, throttle: 0, brake: false }, 1 / 30);
    expect(engineMounts(g.level.engine)).toEqual([-39, 39]);
  });
});

import {
  Box3,
} from 'three';

import {
  designs,
} from '../src/v2/designs.ts';
import {
  bayPoint,
} from '../src/v2/models.ts';
import {
  podPhase,
  podPort,
} from '../src/v2/pod.ts';

it('builds ten separate hulls around a dedicated internal launch room', () => {
  const g = newGame();
  const boxes = new Set<string>();
  for (const [i, d] of designs.entries()) {
    g.design = i;
    const ship = buildShip(g);
    expect(ship.getObjectByName('Outer skin')?.visible, d.name).toBe(true);
    for (const who of ['Callum', 'Ellie'])
      for (const state of ['awake', 'asleep']) {
        expect(ship.getObjectByName(who + ' ' + state), d.name).toBeDefined();
      }
    const box = new Box3().setFromObject(ship, true);
    expect(box.containsPoint(new Vector3(podPort.x, podPort.y, 14))).toBe(true);
    boxes.add(JSON.stringify(box));
    release(ship);
  }
  expect(boxes.size).toBe(10);
  for (const i of [0, 1, 2])
    expect(Math.hypot(podPort.x - bayPoint(i).x, podPort.y - bayPoint(i).y)).toBeGreaterThan(70);
});
it('opens before ignition, closes while away, and reopens on approach', () => {
  expect(podPhase(0, 0)).toEqual({ open: 0, travel: 0, thrust: 0 });
  expect(podPhase(11.75, 12).open).toBeGreaterThan(0);
  expect(podPhase(11.75, 12).travel).toBe(0);
  expect(podPhase(11, 12)).toEqual(podPhase(1, 12));
  expect(podPhase(11, 12).thrust).toBe(1);
  expect(podPhase(38, 40).travel).toBeLessThan(0.25);
  expect(podPhase(36, 40).travel).toBeCloseTo(0.57);
  expect(podPhase(36, 40)).toEqual(podPhase(4, 40));
  expect(podPhase(6, 40).travel).toBeLessThan(1);
  expect(podPhase(7, 15).travel).toBe(1);
  expect(podPhase(1.5, 3).travel).toBe(1);
  expect(podPhase(6, 12).open).toBe(0);
});

it('keeps the Odyssey cutaway, modules and solar upgrades on the same frame', () => {
  const g = newGame();
  g.slots = ['smelter', 'press', 'assembly'];
  Object.assign(g.level, { room: 1, smelter: 3, press: 1, assembly: 1, solar: 6, cells: 3 });
  const ship = buildShip(g);
  ship.updateMatrixWorld(true);
  const skin = ship.getObjectByName('Outer skin');
  const cabin = ship.getObjectByName('Cabin');
  for (const [i, id] of g.slots.entries()) {
    const { x, y } = bayPoint(i);
    for (const component of [
      skin?.getObjectByName('Lock ' + i),
      cabin?.getObjectByName('Room ' + i),
      cabin?.getObjectByName('Machine ' + id),
    ]) {
      const point = component?.getWorldPosition(new Vector3());
      expect([point?.x, point?.y]).toEqual([x, y]);
    }
  }
  const panels =
    ship
      .getObjectByName('Solar wing')
      ?.children.filter((c) => c.name === 'Photovoltaic blanket 3') ?? [];
  expect(new Set(panels.map((p) => p.position.toArray().join(','))).size).toBe(7);
  for (const part of [
    'Flight controls',
    'Cockpit glazing',
    'Directional antenna',
    'Freight lock 0',
  ]) {
    expect(ship.getObjectByName(part)).toBeDefined();
    expect(skin?.getObjectByName(part)).toBeUndefined();
    expect(cabin?.getObjectByName(part)).toBeUndefined();
  }
  release(ship);
});
it('adopts Odyssey once for an older flight while keeping supplies and later hull choices', () => {
  const old = newGame();
  delete old.odysseyEdition;
  old.design = 5;
  old.stock.iron = 13;
  old.credits = 720;
  const loaded = restore(JSON.stringify(old));
  expect(loaded.design).toBe(0);
  expect(loaded.stock.iron).toBe(13);
  expect(loaded.credits).toBe(720);
  loaded.design = 4;
  expect(restore(JSON.stringify(loaded)).design).toBe(4);
});

it('starts with a compact array and unfolds it away from the same hinge as efficiency increases', () => {
  const g = newGame();
  let width = 0;
  for (let cells = 0; cells <= 3; cells++) {
    g.level.cells = cells;
    const ship = buildShip(g);
    const panel = ship.getObjectByName('Photovoltaic blanket ' + cells);
    if (!panel) throw new Error('Panel missing');
    const box = new Box3().setFromObject(panel, true);
    const size = box.getSize(new Vector3());
    expect(box.min.y).toBeCloseTo(112.3, 0);
    expect(size.y).toBeGreaterThan(width);
    if (!cells) {
      expect(size.x).toBeLessThan(25);
      expect(size.y).toBeLessThan(37);
    }
    width = size.y;
    release(ship);
  }
  expect(width).toBeGreaterThan(140);
});

it('centres depth-tested flames inside the bell for single and twin drives', () => {
  const g = newGame(),
    drive = exhaust();
  drive.update(g);
  expect(drive.group.visible).toBe(false);
  for (const engine of [0, 1, 5]) {
    g.level.engine = engine;
    g.thrust = 1;
    drive.update(g);
    const jets = drive.group.children.filter((o) => o.visible);
    expect(jets.map((o) => o.position.y)).toEqual(engineMounts(engine));
    for (const jet of jets) {
      expect(jet.position.z).toBe(0);
      expect(jet.position.x).toBeGreaterThan(exhaustX);
      const box = new Box3().setFromObject(jet, true);
      expect(box.min.x).toBeLessThan(exhaustX);
      expect(box.max.x).toBeGreaterThan(exhaustX);
      expect(jet instanceof Mesh && jet.material.depthTest).toBe(true);
    }
  }
  drive.dispose();
});
it('renders magnet cargo as matte, non-emissive rock fragments', () => {
  const g = newGame(),
    debris = fracture();
  g.fragments.push({ item: 'iron', x: 210, y: 110 }, { item: 'copper', x: 183, y: 100 });
  debris.update(g);
  expect(debris.mesh.count).toBe(2);
  expect(debris.mesh.material.roughness).toBe(1);
  expect(debris.mesh.material.metalness).toBe(0);
  expect(debris.mesh.material.emissive.getHex()).toBe(0);
  debris.dispose();
});

import {
  baseBay,
} from '../src/v2/layout.ts';
it('matches stacked and outboard pressure shells to their cutaways on every hull', () => {
  const g = newGame();
  g.bays.push(
    { root: 0, deck: 1, row: 0 },
    { root: 0, deck: 1, row: 1 },
    { root: 0, deck: 2, row: 1 },
    baseBay(4),
    baseBay(5),
    baseBay(6),
  );
  g.slots = ['workshop', 'lab', 'observatory', 'smelter', 'press', 'hangar', 'assembly', 'freight'];
  g.level.room = 6;
  for (const id of g.slots) if (id) g.level[id] = 3;
  for (let d = 0; d < designs.length; d++) {
    g.design = d;
    const ship = buildShip(g);
    ship.updateMatrixWorld(true);
    const coords = new Set<string>();
    for (const [i, id] of g.slots.entries()) {
      const { x, y, z } = bayPoint(i, d, g.bays);
      coords.add([x, y, z].join(','));
      for (const part of ['Lock ' + i, 'Room ' + i, 'Machine ' + id]) {
        const location = ship.getObjectByName(part)?.getWorldPosition(new Vector3());
        expect(location?.toArray()).toEqual([x, y, z]);
      }
    }
    expect(coords.size).toBe(8);
    release(ship);
  }
});

import {
  createCrew,
} from '../src/v2/crew.ts';

it('keeps two glazed windows in each module through fitting, stacking and changing the roof', () => {
  const g = newGame();
  g.bays.push({ root: 0, row: 0, deck: 1 }, { root: 0, row: 1, deck: 1 });
  g.slots = ['lab', 'smelter', null, 'workshop'];
  g.level.lab = g.level.smelter = g.level.workshop = 1;
  const ship = buildShip(g);
  for (const [i, b] of g.bays.entries()) {
    for (const prefix of ['Room ', 'Lock ']) {
      const room = ship.getObjectByName(prefix + i);
      let panes = 0;
      room?.traverse((o) => {
        if (o instanceof Mesh && o.material.name === 'Extension glazing') {
          panes += o.geometry.getAttribute('position').count / 6;
        }
      });
      expect(panes).toBe(2);
      expect(room?.position.z).toBe(b.deck * 61);
      if (prefix === 'Room ') expect(room?.userData.bay).toBe(i);
    }
  }
  release(ship);
});
it('shares detailed crew geometry but keeps each pose independent', () => {
  for (const name of ['Callum', 'Ellie', 'Pip'] as const) {
    const a = createCrew(name),
      b = createCrew(name);
    const pieces = (model: typeof a.model) => {
      const parts: Mesh[] = [];
      model.traverse((o) => {
        if (o instanceof Mesh) parts.push(o);
      });
      return parts;
    };
    const before = pieces(b.model);
    a.animate(16, 1);
    const posed = pieces(a.model);
    expect(posed.length).toBeGreaterThan(2);
    for (const [i, m] of posed.entries()) {
      expect(m.geometry).toBe(before[i]?.geometry);
      expect(m).not.toBe(before[i]);
      expect(m.geometry.getAttribute('uv').count).toBe(m.geometry.getAttribute('position').count);
      m.geometry.computeBoundingSphere();
      expect(m.geometry.boundingSphere?.radius).toBeGreaterThan(0);
    }
  }
});

it('keeps late upgrades within the deployed equipment footprint', () => {
  const g = newGame();
  g.slots = ['smelter', 'workshop'];
  Object.assign(g.level, { solar: 14, engine: 5, cells: 3, reactor: 5, smelter: 3, workshop: 3 });
  const initial = buildShip(g);
  Object.assign(g.level, { engine: 30, cells: 25, reactor: 30, smelter: 25, workshop: 25 });
  const upgraded = buildShip(g);
  const size = (ship: typeof initial) =>
    new Box3().setFromObject(ship, true).getSize(new Vector3());
  expect(size(upgraded).toArray()).toEqual(size(initial).toArray());
  expect(upgraded.getObjectByName('Solar wing')?.children).toHaveLength(16);
  release(initial);
  release(upgraded);
});
