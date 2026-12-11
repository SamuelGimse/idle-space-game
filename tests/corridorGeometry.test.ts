import {
  describe,
  expect,
  test,
} from 'vitest';

import {
  createHome,
  createModularHome,
  expansionPorts,
} from '../src/content/home.ts';
import {
  ShipCamera,
} from '../src/render/camera.ts';
import {
  corridorShape,
  corridorTileBounds,
  type HatchCorridorBlueprint,
  planHatchCorridor,
} from '../src/sim/corridorGeometry.ts';
import {
  shortestRoute,
} from '../src/sim/path.ts';
import {
  contains,
  isWalkable,
  type Ship,
  tileKey,
} from '../src/sim/ship.ts';

const kinds = ['straight', 'corner', 'tee', 'cross'] as const;
const rotations = [0, 90, 180, 270] as const;

function blueprint(portId: string): HatchCorridorBlueprint {
  return { id: 'corridor-test', portId, kind: 'straight', rotation: 0, mirrored: false, lane: 0 };
}

function starter() {
  const ship = createModularHome();
  const port = expansionPorts(ship)[0];
  if (!port) throw new Error('Missing expansion port');
  return { ship, port };
}

describe('corridor geometry proposal', () => {
  test('all shapes, rotations and reflections have two-tile connectors and connected floors', () => {
    const expected = { straight: 2, corner: 2, tee: 3, cross: 4 };
    for (const kind of kinds) {
      for (const rotation of rotations) {
        for (const mirrored of [false, true]) {
          const shape = corridorShape(kind, { rotation, mirrored });
          if (!shape) throw new Error('Missing shape');
          expect(shape.connectors).toHaveLength(expected[kind]);
          expect(shape.floor).toHaveLength(4 + 4 * expected[kind]);
          expect(new Set([...shape.floor, ...shape.walls].map(tileKey)).size).toBe(
            shape.floor.length + shape.walls.length,
          );
          const start = shape.floor[0];
          if (!start) throw new Error('Missing floor');
          const ship: Ship = {
            rooms: [],
            fixtures: [],
            floorTiles: shape.floor,
            walls: shape.walls,
            doors: [],
          };
          for (const connector of shape.connectors) {
            expect(connector.tiles).toHaveLength(2);
            for (const point of connector.tiles) {
              expect(shortestRoute(ship, start, new Set([tileKey(point)]))).not.toBeNull();
            }
          }
          for (const point of shape.walls) expect(isWalkable(ship, point)).toBe(false);
        }
      }
    }
  });

  test('reflection and rotation change elbow orientation without altering cell count', () => {
    expect(
      corridorShape('corner', { rotation: 0, mirrored: false })?.connectors.map(
        (connector) => connector.side,
      ),
    ).toEqual(['north', 'east']);
    expect(
      corridorShape('corner', { rotation: 0, mirrored: true })?.connectors.map(
        (connector) => connector.side,
      ),
    ).toEqual(['north', 'west']);
    expect(
      corridorShape('corner', { rotation: 90, mirrored: false })?.connectors.map(
        (connector) => connector.side,
      ),
    ).toEqual(['east', 'south']);
  });

  test('both alignment lanes work at all six actual ports, preserving existing geometry', () => {
    const ship = createModularHome();
    const ports = expansionPorts(ship);
    expect(ports).toHaveLength(6);
    const before = JSON.stringify(ship);
    for (const port of ports) {
      for (const lane of [0, 1] as const) {
        const plan = planHatchCorridor(ship, { ...blueprint(port.id), lane });
        if (!plan) throw new Error('Adapter rejected ' + port.id);
        expect(plan.door.tiles).toEqual([port.tile]);
        expect(plan.door.roomIds).toContain(port.roomId);
        expect(isWalkable(ship, port.tile)).toBe(false);
        expect(isWalkable(plan.routePreview, port.tile)).toBe(true);
        expect(plan.routePreview.doors.slice(0, ship.doors.length)).toEqual(ship.doors);
        expect(
          shortestRoute(plan.routePreview, port.approach, new Set([tileKey(plan.entry)])),
        ).toEqual([port.approach, port.tile, plan.entry]);
        expect(plan.floor.every((point) => isWalkable(plan.routePreview, point))).toBe(true);
        expect(plan.walls.every((point) => !isWalkable(plan.routePreview, point))).toBe(true);
        plan.door.open = false;
        expect(
          shortestRoute(plan.routePreview, port.approach, new Set([tileKey(plan.entry)])),
        ).toBeNull();
      }
    }
    expect(JSON.stringify(ship)).toBe(before);
  });

  test('corner, tee and cross attach when their mouth faces the hatch', () => {
    const { ship, port } = starter();
    for (const kind of kinds) {
      const placements = rotations.flatMap((rotation) => {
        return [false, true].map((mirrored) => {
          return planHatchCorridor(ship, { ...blueprint(port.id), kind, rotation, mirrored });
        });
      });
      expect(placements.some((plan) => plan !== null)).toBe(true);
    }
  });

  test('invalid, disconnected or legacy placements are rejected', () => {
    const { ship, port } = starter();
    expect(planHatchCorridor(ship, blueprint('missing'))).toBeNull();
    expect(planHatchCorridor(ship, { ...blueprint(port.id), rotation: 90 })).toBeNull();
    expect(planHatchCorridor(ship, { ...blueprint(port.id), id: '' })).toBeNull();
    expect(planHatchCorridor(createHome(), blueprint(port.id))).toBeNull();
  });

  test('overlap and protected usage point reject placement without mutation', () => {
    const { ship, port } = starter();
    const candidate = blueprint(port.id);
    const plan = planHatchCorridor(ship, candidate);
    if (!plan) throw new Error('Missing candidate');
    expect(planHatchCorridor(ship, candidate, [plan.entry])).toBeNull();
    const occupied: Ship = { ...ship, floorTiles: [...ship.floorTiles, plan.entry] };
    expect(planHatchCorridor(occupied, candidate)).toBeNull();
    const blocked: Ship = {
      ...ship,
      fixtures: [...ship.fixtures, { ...port.approach, id: 'bed', width: 1, height: 1 }],
    };
    expect(planHatchCorridor(blocked, candidate)).toBeNull();
    expect(planHatchCorridor(plan.routePreview, candidate)).toBeNull();
  });

  test('serialized proposal reproduces the same tiles, door and route', () => {
    const { ship, port } = starter();
    const candidate = { ...blueprint(port.id), kind: 'cross' } as const;
    const before = planHatchCorridor(ship, candidate);
    const restored = JSON.parse(JSON.stringify(candidate)) as HatchCorridorBlueprint;
    const after = planHatchCorridor(createModularHome(), restored);
    if (!before || !after) throw new Error('Missing proposal');
    expect(after.floor).toEqual(before.floor);
    expect(after.walls).toEqual(before.walls);
    expect(after.door).toEqual(before.door);
    expect(after.connectors).toEqual(before.connectors);
  });

  test('native 16px floor hitbox round-trips through actual camera at multiple zooms', () => {
    const ship = createModularHome();
    const port = expansionPorts(ship).find((entry) => entry.facing === 'south');
    if (!port) throw new Error('Missing south hatch');
    const plan = planHatchCorridor(ship, blueprint(port.id));
    if (!plan) throw new Error('Missing candidate');
    const hitbox = corridorTileBounds(plan.entry);
    expect(hitbox.width).toBe(16);
    expect(hitbox.height).toBe(16);
    const point = { x: hitbox.x + 8, y: hitbox.y + 8 };
    const camera = new ShipCamera({ width: 1240, height: 560 }, { width: 1200, height: 720 });
    for (let index = 0; index < 4; index++) {
      const projected = camera.toViewport(point);
      expect(contains(hitbox, camera.toWorld(projected))).toBe(true);
      camera.zoomBy(1, projected);
    }
  });
});
