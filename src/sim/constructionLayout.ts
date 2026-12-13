import {
  expansionEquipment,
  type ExpansionRoomKind,
  isExpansionRoomKind,
} from '../content/expansionEquipment.ts';
import {
  expansionPorts,
  hatchDirections,
} from '../content/home.ts';
import {
  industryRooms,
  isIndustryRoomKind,
} from '../content/industryRooms.ts';
import {
  type BlueprintPlacement,
  validPlacement,
} from './blueprintPlacement.ts';
import {
  type CorridorKind,
  planHatchCorridor,
} from './corridorGeometry.ts';
import {
  commitCorridor,
  emptyCorridorTopology,
  previewCorridor,
} from './corridorTopology.ts';
import {
  droneDockExterior,
} from './droneDock.ts';
import {
  shortestRoute,
} from './path.ts';
import {
  buildShip,
  contains,
  type Door,
  type FloorTile,
  isWalkable,
  type Room,
  type Ship,
  shipIndex,
  tileKey,
} from './ship.ts';
import {
  solarPositionFor,
  tilePosition,
} from './shipGeometry.ts';

export type { BlueprintPlacement } from './blueprintPlacement.ts';
export { validPlacement } from './blueprintPlacement.ts';

export const corridorKinds = {
  'corridor-straight': 'straight',
  'corridor-corner': 'corner',
  'corridor-tee': 'tee',
  'corridor-cross': 'cross',
} as const satisfies Record<string, CorridorKind>;

export type CorridorBuildKind = keyof typeof corridorKinds;
export type ConstructionKind =
  'workshop' | 'storage' | 'hullRoom' | CorridorBuildKind | ExpansionRoomKind;

export const compactRoomLimit = 256;

export function compactRoomCount(ship: Ship): number {
  return ship.rooms.filter(
    (room) =>
      room.id !== 'main-corridor' &&
      room.id !== 'engine' &&
      room.id !== 'cockpit' &&
      !room.id.startsWith('cross-') &&
      !room.corridor,
  ).length;
}

export function isCorridorKind(kind: ConstructionKind): kind is CorridorBuildKind {
  return Object.hasOwn(corridorKinds, kind);
}

export type PlacedBlueprint = BlueprintPlacement & {
  readonly id: string;
  readonly kind: ConstructionKind;
};
export type ConstructionPlan = {
  readonly ship: Ship;
  readonly room: Room;
  readonly door: Door;
  readonly approach: FloorTile;
};

export function blueprintRoom(blueprint: PlacedBlueprint): Room {
  if (isCorridorKind(blueprint.kind)) {
    return { id: 'module-' + blueprint.id, x: blueprint.x, y: blueprint.y, width: 1, height: 1 };
  }
  const sideways = blueprint.rotation === 90 || blueprint.rotation === 270;
  const definition = isIndustryRoomKind(blueprint.kind) ? industryRooms[blueprint.kind] : null;
  const width = definition?.width ?? (blueprint.kind === 'workshop' ? 4 : 5);
  const moduleKind = isExpansionRoomKind(blueprint.kind) ? blueprint.kind : null;
  const height = definition?.height ?? (moduleKind || blueprint.kind === 'hullRoom' ? 5 : 3);
  return {
    id: 'module-' + blueprint.id,
    x: blueprint.x,
    y: blueprint.y,
    width: sideways ? height : width,
    height: sideways ? width : height,
    ...(moduleKind ? { moduleKind } : {}),
  };
}

function offsetsFor(ship: Ship): Record<string, number> {
  const offsets: Record<string, number> = {};
  for (const door of ship.doors) {
    const first = ship.rooms.find((room) => room.id === door.roomIds[0]);
    const second = ship.rooms.find((room) => room.id === door.roomIds[1]);
    const tile = door.tiles[0];
    if (first && second && tile)
      offsets[door.id] = first.y + first.height + 1 === second.y ? tile.x : tile.y;
  }
  return offsets;
}

// Existing exterior solar wings and mounts occupy physical space even though
// they are not walkable tiles. Test the proposed outer hull, not only its floor.
function clearsExterior(world: Ship, room: Room): boolean {
  const proposed = {
    ...tilePosition({ x: room.x - 1, y: room.y - 1 }),
    width: (room.width + 2) * 16,
    height: (room.height + 2) * 16,
  };
  if (
    world.exteriorEquipment?.some(
      (equipment) =>
        proposed.x < equipment.x + equipment.width &&
        proposed.x + proposed.width > equipment.x &&
        proposed.y < equipment.y + equipment.height &&
        proposed.y + proposed.height > equipment.y,
    )
  )
    return false;
  if (world.layoutId === 'home-v4') {
    const solar = solarPositionFor(world);
    const topLeft = tilePosition({ x: room.x - 1, y: room.y - 1 });
    const bottomRight = tilePosition({ x: room.x + room.width + 1, y: room.y + room.height + 1 });
    return !(
      topLeft.x < solar.x + 162 &&
      bottomRight.x > solar.x - 2 &&
      topLeft.y < solar.y + 61 &&
      bottomRight.y > solar.y
    );
  }
  const engine = world.rooms.find((entry) => entry.id === 'engine');
  if (!engine) return true;
  const left = room.x - 1;
  const right = room.x + room.width + 1;
  const top = room.y - 1;
  const bottom = room.y + room.height + 1;
  const overlaps = (x: number, y: number, width: number, height: number) =>
    left < x + width && right > x && top < y + height && bottom > y;
  return (
    !overlaps(engine.x - 1, engine.y - 5, 12, 5) && !overlaps(engine.x - 1, engine.y + 5, 12, 5)
  );
}

function corridorPlan(
  world: Ship,
  blueprint: PlacedBlueprint,
  kind: CorridorBuildKind,
): ConstructionPlan | null {
  const port = expansionPorts(world).find((entry) => tileKey(entry.tile) === tileKey(blueprint));
  if (!port) return null;
  const candidate = {
    id: blueprint.id,
    portId: port.id,
    kind: corridorKinds[kind],
    rotation: blueprint.rotation,
    mirrored: blueprint.mirrored,
    lane: blueprint.lane ?? 0,
  };
  // Reject occupied footprints before cloning and replaying the complete ship.
  // The canonical proposal/commit checks below remain authoritative.
  if (!planHatchCorridor(world, candidate)) return null;
  // The Vue world contains reactive objects. Copy only serializable ship geometry;
  // the topology planner must not clone actors or reactive door proxies.
  const base = JSON.parse(
    JSON.stringify({
      rooms: world.rooms,
      fixtures: world.fixtures,
      floorTiles: world.floorTiles,
      walls: world.walls,
      doors: world.doors,
      layoutId: world.layoutId,
      starterDeck: world.starterDeck,
      starterRevision: world.starterRevision,
    }),
  ) as Ship;
  if (world.lockedRooms) Object.assign(base, { lockedRooms: new Set(world.lockedRooms) });
  const topology = emptyCorridorTopology();
  const proposal = previewCorridor(base, topology, {
    id: blueprint.id,
    portId: port.id,
    kind: corridorKinds[kind],
    rotation: blueprint.rotation,
    mirrored: blueprint.mirrored,
    lane: blueprint.lane ?? 0,
  });
  if (!proposal) return null;
  const committed = commitCorridor(base, topology, proposal);
  const module = committed?.topology.modules[0];
  if (!module) return null;
  // Unused mouths become physical bulkheads within the original footprint.
  const caps = module.connectors
    .filter((connector) => connector.sealed)
    .flatMap((connector) => connector.tiles);
  const capKeys = new Set(caps.map(tileKey));
  const exits = world.starterDeck
    ? module.connectors
      .filter((connector) => connector.sealed)
      .flatMap((connector) => {
        const facing = connector.side;
        const delta = hatchDirections[facing];
        return connector.tiles.map((approach) => ({
          facing,
          approach,
          tile: { x: approach.x + delta.x, y: approach.y + delta.y },
        }));
      })
    : [];
  if (
    exits.some(
      ({ tile }) =>
        world.floorTiles.some((point) => tileKey(point) === tileKey(tile)) ||
        world.doors.some((door) => door.tiles.some((point) => tileKey(point) === tileKey(tile))),
    )
  )
    return null;
  const room: Room = {
    ...module.origin,
    id: 'module-' + blueprint.id,
    width: 6,
    height: 6,
    corridor: {
      floor: world.starterDeck
        ? module.floor
        : module.floor.filter((point) => !capKeys.has(tileKey(point))),
      walls: [...module.walls, ...(world.starterDeck ? exits.map((exit) => exit.tile) : caps)],
      attachment: module.door,
      ...(world.starterDeck ? { exits } : {}),
    },
  };
  try {
    const doors = world.starterDeck ? new Set(world.doors.map((door) => door.id)) : undefined;
    const geometry = buildShip([...world.rooms, room], world.fixtures, 1, offsetsFor(world), doors);
    const ship: Ship = {
      ...geometry,
      ...(world.starterDeck ? { starterDeck: true } : {}),
      ...(world.starterRevision ? { starterRevision: world.starterRevision } : {}),
      ...(world.lockedRooms ? { lockedRooms: new Set(world.lockedRooms) } : {}),
    };
    const door = ship.doors.find((entry) => entry.id === module.door.id);
    if (
      !door ||
      !room.corridor?.floor.every((point) =>
        shortestRoute(ship, module.approach, new Set([tileKey(point)])))
    )
      return null;
    return { ship, room, door, approach: module.approach };
  } catch {
    return null;
  }
}

function isExpansionConnection(world: Ship, room: Room, door: Door): boolean {
  return (
    door.roomIds.some((id) => id.startsWith('module-') && id !== room.id) ||
    expansionPorts(world).some(
      (port) =>
        door.roomIds.includes(port.roomId) &&
        (port.facing === 'north'
          ? room.y + room.height === port.tile.y
          : room.y === port.tile.y + 1),
    )
  );
}

function starterModulePlan(world: Ship, room: Room): ConstructionPlan | null {
  if (compactRoomCount(world) >= compactRoomLimit || !clearsExterior(world, room)) return null;
  if (
    world.rooms.some(
      (existing) =>
        !existing.corridor &&
        room.x <= existing.x + existing.width &&
        room.y <= existing.y + existing.height &&
        existing.x <= room.x + room.width &&
        existing.y <= room.y + room.height,
    )
  )
    return null;
  const equipment = expansionEquipment(room, world);
  const fixtures = equipment ? [...world.fixtures, equipment.fixture] : world.fixtures;
  const existingDoors = new Set(world.doors.map((door) => door.id));
  for (const port of expansionPorts(world)) {
    if (port.undeveloped || !isWalkable(world, port.approach)) continue;
    const corridor = world.rooms.find((entry) => entry.id === port.roomId)?.corridor;
    if (!corridor) continue;
    const delta = hatchDirections[port.facing];
    const interior = { x: port.tile.x + delta.x, y: port.tile.y + delta.y };
    if (!contains(room, interior) || contains(room, port.tile)) continue;
    const roomIds: Door['roomIds'] =
      delta.x + delta.y < 0 ? [room.id, port.roomId] : [port.roomId, room.id];
    const connection = { id: JSON.stringify(roomIds), roomIds, tiles: [port.tile], open: true };
    const layout = world.rooms.map((entry) =>
      entry.id === port.roomId
        ? {
          ...entry,
          corridor: { ...corridor, connections: [...(corridor.connections ?? []), connection] },
        }
        : entry);
    try {
      const geometry = buildShip([...layout, room], fixtures, 1, offsetsFor(world), existingDoors);
      const ship: Ship = {
        ...geometry,
        starterDeck: true,
        ...(world.starterRevision ? { starterRevision: world.starterRevision } : {}),
        ...(world.lockedRooms ? { lockedRooms: new Set(world.lockedRooms) } : {}),
      };
      const door = ship.doors.find((entry) => entry.id === connection.id);
      if (!door || !shortestRoute(ship, port.approach, new Set([tileKey(interior)]))) continue;
      if (
        equipment &&
        !shortestRoute(ship, interior, new Set(equipment.station.tiles.map(tileKey)))
      )
        continue;
      return { ship, room, door, approach: port.approach };
    } catch {
      continue;
    }
  }
  return null;
}

function computePlan(world: Ship, blueprint: PlacedBlueprint): ConstructionPlan | null {
  if (
    !validPlacement(blueprint, world.starterDeck) ||
    (blueprint.kind === 'hullRoom' && !world.starterDeck)
  )
    return null;
  if (isCorridorKind(blueprint.kind)) return corridorPlan(world, blueprint, blueprint.kind);
  const room = blueprintRoom(blueprint);
  if (!clearsExterior(world, room)) return null;
  if (room.moduleKind && !world.starterDeck) return null;
  if (world.starterDeck) return starterModulePlan(world, room);
  try {
    const offsets = offsetsFor(world);
    const layout = [...world.rooms, room];
    const equipment = expansionEquipment(room, world);
    const fixtures = equipment ? [...world.fixtures, equipment.fixture] : world.fixtures;
    const preview = buildShip(layout, fixtures, 1, offsets);
    const connections = preview.doors.filter(
      (door) =>
        door.roomIds.includes(room.id) &&
        (!world.starterDeck || isExpansionConnection(world, room, door)),
    );
    if (
      world.layoutId === 'home-v4' &&
      !world.starterDeck &&
      !connections.some((door) => isExpansionConnection(world, room, door))
    )
      return null;
    // One shared hatch per new module for this milestone. No extensions over engine exhaust or cockpit glazing.
    const connection = connections[0];
    if (
      connections.length !== 1 ||
      !connection ||
      connection.roomIds.includes('engine') ||
      connection.roomIds.includes('cockpit')
    )
      return null;
    const neighbor = world.rooms.find((entry) => connection.roomIds.includes(entry.id));
    if (!neighbor) return null;
    const vertical =
      neighbor.x + neighbor.width + 1 === room.x || room.x + room.width + 1 === neighbor.x;
    const start = vertical ? Math.max(neighbor.y, room.y) : Math.max(neighbor.x, room.x);
    const end = vertical
      ? Math.min(neighbor.y + neighbor.height, room.y + room.height)
      : Math.min(neighbor.x + neighbor.width, room.x + room.width);
    const facing = vertical ? (neighbor.x < room.x ? -1 : 1) : neighbor.y < room.y ? -1 : 1;
    const offsetsToTry = Array.from({ length: end - start }, (_, index) =>
      blueprint.mirrored ? end - 1 - index : start + index);
    const allowedDoors = world.starterDeck
      ? new Set([...world.doors.map((door) => door.id), connection.id])
      : undefined;
    for (const offset of offsetsToTry) {
      const geometry = buildShip(
        layout,
        fixtures,
        1,
        { ...offsets, [connection.id]: offset },
        allowedDoors,
      );
      const ship: Ship = {
        ...geometry,
        ...(world.starterDeck ? { starterDeck: true } : {}),
        ...(world.starterRevision ? { starterRevision: world.starterRevision } : {}),
        ...(world.lockedRooms ? { lockedRooms: new Set(world.lockedRooms) } : {}),
      };
      const door = ship.doors.find((entry) => entry.id === connection.id);
      if (
        world.layoutId === 'home-v4' &&
        connection.roomIds.some((id) => id.startsWith('cross-')) &&
        !expansionPorts(world).some((port) =>
          door?.tiles.some((tile) => tileKey(tile) === tileKey(port.tile)))
      )
        continue;
      const point = door?.tiles[0];
      if (!door || !point) continue;
      const approach = {
        x: point.x + (vertical ? facing : 0),
        y: point.y + (vertical ? 0 : facing),
      };
      const interior = {
        x: point.x - (vertical ? facing : 0),
        y: point.y - (vertical ? 0 : facing),
      };
      if (!isWalkable(world, approach) || !isWalkable(ship, interior)) continue;
      // Structural connectivity is checked independently of temporary closed doors.
      if (!shortestRoute(ship, approach, new Set([tileKey(interior)]))) continue;
      if (
        equipment &&
        !shortestRoute(ship, interior, new Set(equipment.station.tiles.map(tileKey)))
      )
        continue;
      return { ship, room, door, approach };
    }
  } catch {
    return null;
  }
  return null;
}

type PlanCache = {
  rooms: Ship['rooms'];
  walls: Ship['walls'];
  index: ReturnType<typeof shipIndex>;
  locks: string;
  exterior: Ship['exteriorEquipment'];
  plans: Map<string, ConstructionPlan | null>;
};

const planCache = new WeakMap<Ship, PlanCache>();

// Cached plans describe structure only. Present a fresh door/lock snapshot on
// every call so editing a preview cannot modify a live ship or the cache.
function previewPlan(world: Ship, plan: ConstructionPlan): ConstructionPlan {
  const previous = new Map(world.doors.map((door) => [door.id, door.open]));
  const doors = plan.ship.doors.map((door) => ({
    ...door,
    open: previous.get(door.id) ?? door.open,
  }));
  const door = doors.find((entry) => entry.id === plan.door.id);
  if (!door) throw new Error('Missing planned door');
  return {
    ...plan,
    ship: {
      ...plan.ship,
      ...(world.exteriorEquipment ? { exteriorEquipment: world.exteriorEquipment } : {}),
      doors,
      ...(world.lockedRooms ? { lockedRooms: new Set(world.lockedRooms) } : {}),
    },
    door,
  };
}

export function planConstruction(world: Ship, blueprint: PlacedBlueprint): ConstructionPlan | null {
  const index = shipIndex(world);
  const locks = JSON.stringify([...(world.lockedRooms ?? [])].sort());
  let cache = planCache.get(world);
  if (
    !cache ||
    cache.rooms !== world.rooms ||
    cache.walls !== world.walls ||
    cache.index !== index ||
    cache.locks !== locks ||
    cache.exterior !== world.exteriorEquipment
  ) {
    cache = {
      rooms: world.rooms,
      walls: world.walls,
      index,
      locks,
      exterior: world.exteriorEquipment,
      plans: new Map(),
    };
    planCache.set(world, cache);
  }
  const key = JSON.stringify(blueprint);
  if (!cache.plans.has(key)) {
    if (cache.plans.size >= 32) cache.plans.clear();
    const plan = computePlan(world, blueprint);
    const obstructedDock =
      plan?.ship.rooms.some((room) => room.moduleKind === 'droneDock') &&
      !droneDockExterior(plan.ship, { x: 0, y: 0 });
    cache.plans.set(key, obstructedDock ? null : plan);
  }
  const plan = cache.plans.get(key);
  return plan ? previewPlan(world, plan) : null;
}

export function suggestedPlacement(
  world: Ship,
  kind: PlacedBlueprint['kind'],
  id: string,
  available: (placement: BlueprintPlacement) => boolean = () => true,
): BlueprintPlacement | null {
  const valid = (placement: BlueprintPlacement) =>
    !!planConstruction(world, { ...placement, kind, id }) && available(placement);
  if (isCorridorKind(kind)) {
    for (const port of expansionPorts(world)) {
      for (const rotation of [0, 90, 180, 270] as const) {
        for (const lane of [0, 1] as const) {
          const placement = { ...port.tile, rotation, mirrored: false, lane };
          if (valid(placement)) return placement;
        }
      }
    }
    return null;
  }
  if (world.layoutId === 'home-v4') {
    for (const port of expansionPorts(world)) {
      if (port.undeveloped) continue;
      for (const rotation of [0, 90] as const) {
        const { width, height } = blueprintRoom({
          x: 0,
          y: 0,
          id,
          kind,
          rotation,
          mirrored: false,
        });
        const horizontal = port.facing === 'east' || port.facing === 'west';
        const span = horizontal ? height : width;
        for (let offset = 0; offset < span; offset++) {
          const placement = {
            x: horizontal
              ? port.facing === 'west'
                ? port.tile.x - width
                : port.tile.x + 1
              : port.tile.x - offset,
            y: horizontal
              ? port.tile.y - offset
              : port.facing === 'north'
                ? port.tile.y - height
                : port.tile.y + 1,
            rotation,
            mirrored: false,
          };
          if (valid(placement)) return placement;
        }
      }
    }
  }
  if (world.starterDeck) return null;
  for (let y = -2; y <= 32; y++) {
    for (let x = 0; x <= 96; x++) {
      const placement = { x, y, rotation: 0, mirrored: false } as const;
      if (valid(placement)) return placement;
    }
  }
  return null;
}

/** Keep the live ship reference held by journeys, actors, audio and UI. */
export function replaceGeometry(target: Ship, geometry: Ship): void {
  const previous = new Map(target.doors.map((door) => [door.id, door]));
  const doors = geometry.doors.map((door) => {
    const existing = previous.get(door.id);
    return existing &&
      existing.tiles.length === door.tiles.length &&
      existing.tiles.every((point, index) => tileKey(point) === tileKey(door.tiles[index] ?? point))
      ? existing
      : { ...door };
  });
  Object.assign(target, {
    rooms: geometry.rooms,
    fixtures: geometry.fixtures,
    floorTiles: geometry.floorTiles,
    walls: geometry.walls,
    doors,
  });
}
