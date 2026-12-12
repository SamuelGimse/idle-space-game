import {
  type HatchCorridorBlueprint,
  type HatchCorridorPlan,
  planHatchCorridor,
} from './corridorGeometry.ts';
import {
  type FloorTile,
  type Ship,
  tileKey,
} from './ship.ts';

export type CorridorModule = {
  readonly blueprint: HatchCorridorBlueprint;
  readonly origin: FloorTile;
  readonly entry: FloorTile;
  readonly approach: FloorTile;
  readonly door: HatchCorridorPlan['door'];
  readonly floor: readonly FloorTile[];
  readonly walls: readonly FloorTile[];
  readonly connectors: readonly {
    readonly side: HatchCorridorPlan['connectors'][number]['side'];
    readonly tiles: readonly FloorTile[];
    readonly sealed: boolean;
  }[];
};

export type CorridorTopology = {
  readonly version: 1;
  readonly modules: readonly CorridorModule[];
};

export type CorridorReplay = {
  readonly topology: CorridorTopology;
  /** Explicit-cell routing projection only; never install into a live CrewSession. */
  readonly routeShip: Ship;
};

export type CorridorProposal = {
  readonly basis: string;
  readonly module: CorridorModule;
  readonly routePreview: Ship;
};

const neighbors = [
  { x: -1, y: 0 },
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
] as const;

export function emptyCorridorTopology(): CorridorTopology {
  return { version: 1, modules: [] };
}

function sortedTiles(points: readonly FloorTile[]): string[] {
  return points.map(tileKey).sort();
}

function moduleFromPlan(plan: HatchCorridorPlan, open = true): CorridorModule {
  return structuredClone({
    blueprint: plan.blueprint,
    origin: plan.origin,
    entry: plan.entry,
    approach: plan.approach,
    door: { ...plan.door, open },
    floor: plan.floor,
    walls: plan.walls,
    connectors: plan.connectors.map((connector) => ({
      ...connector,
      sealed: !connector.tiles.some((tile) => tileKey(tile) === tileKey(plan.entry)),
    })),
  });
}

// Compare the serializable geometry, independent of object property order.
// Replaying the blueprint is authoritative; stored geometry is a consistency check.
function moduleKey(module: CorridorModule): string {
  const { blueprint, door } = module;
  return JSON.stringify([
    blueprint.id,
    blueprint.portId,
    blueprint.kind,
    blueprint.rotation,
    blueprint.mirrored,
    blueprint.lane,
    tileKey(module.origin),
    tileKey(module.entry),
    tileKey(module.approach),
    door.id,
    door.roomIds,
    sortedTiles(door.tiles),
    door.open,
    door.passage ?? false,
    sortedTiles(module.floor),
    sortedTiles(module.walls),
    module.connectors.map((connector) => [
      connector.side,
      sortedTiles(connector.tiles),
      connector.sealed,
    ]),
  ]);
}

function basisKey(ship: Ship, protectedTiles: readonly FloorTile[]): string {
  return JSON.stringify([
    ship.layoutId ?? null,
    ship.rooms,
    ship.fixtures,
    sortedTiles(ship.floorTiles),
    sortedTiles(ship.walls),
    ship.doors.map((door) => [
      door.id,
      door.roomIds,
      sortedTiles(door.tiles),
      door.open,
      door.passage ?? false,
    ]),
    [...(ship.lockedRooms ?? [])].sort(),
    sortedTiles(protectedTiles),
  ]);
}

function checkedPlan(
  ship: Ship,
  blueprint: HatchCorridorBlueprint,
  protectedTiles: readonly FloorTile[] = [],
): HatchCorridorPlan | null {
  const plan = planHatchCorridor(ship, blueprint, protectedTiles);
  if (!plan) return null;
  // No implicit attachment through a second mouth or adjacent room floor.
  // Closed doors also count as existing geometry: reopening cannot create a bypass.
  const occupied = new Set([
    ...ship.floorTiles.map(tileKey),
    ...ship.doors.flatMap((door) => door.tiles.map(tileKey)),
  ]);
  const touchesExisting = plan.floor.some((point) =>
    neighbors.some((offset) =>
      occupied.has(tileKey({ x: point.x + offset.x, y: point.y + offset.y })),
    ));
  return touchesExisting ? null : plan;
}

/** Rebuild detached topology from the actual base geometry and exact saved modules. */
export function replayCorridorTopology(base: Ship, saved: CorridorTopology): CorridorReplay | null {
  if (base.layoutId !== 'home-v4' || saved?.version !== 1 || !Array.isArray(saved.modules)) {
    return null;
  }
  // Current contract only permits attachment at the six original expansion ports.
  if (saved.modules.length > 6) return null;
  try {
    let routeShip: Ship = structuredClone(base);
    const modules: CorridorModule[] = [];
    for (const module of saved.modules) {
      if (!module || typeof module.door?.open !== 'boolean') return null;
      const plan = checkedPlan(routeShip, module.blueprint);
      if (!plan) return null;
      const canonical = moduleFromPlan(plan, module.door.open);
      if (moduleKey(canonical) !== moduleKey(module)) return null;
      plan.door.open = canonical.door.open;
      routeShip = plan.routePreview;
      modules.push(canonical);
    }
    return { topology: { version: 1, modules }, routeShip };
  } catch {
    return null;
  }
}

/** Preview a new attachment without mutating any base geometry or saved module. */
export function previewCorridor(
  base: Ship,
  saved: CorridorTopology,
  blueprint: HatchCorridorBlueprint,
  protectedTiles: readonly FloorTile[] = [],
): CorridorProposal | null {
  const replay = replayCorridorTopology(base, saved);
  if (!replay) return null;
  const plan = checkedPlan(replay.routeShip, blueprint, protectedTiles);
  if (!plan) return null;
  return {
    basis: basisKey(replay.routeShip, protectedTiles),
    module: moduleFromPlan(plan),
    routePreview: plan.routePreview,
  };
}

/** Revalidate at commit time; stale or tampered previews cannot install geometry. */
export function commitCorridor(
  base: Ship,
  saved: CorridorTopology,
  proposal: CorridorProposal,
  protectedTiles: readonly FloorTile[] = [],
): CorridorReplay | null {
  try {
    const fresh = previewCorridor(base, saved, proposal.module.blueprint, protectedTiles);
    if (
      !fresh ||
      proposal.basis !== fresh.basis ||
      moduleKey(proposal.module) !== moduleKey(fresh.module)
    ) {
      return null;
    }
    return replayCorridorTopology(base, {
      version: 1,
      modules: [...saved.modules, fresh.module],
    });
  } catch {
    return null;
  }
}
