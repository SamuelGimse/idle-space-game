import {
  createStarterHome,
  expansionPorts,
} from '../content/home.ts';
import {
  type PlacedBlueprint,
  planConstruction,
} from './constructionLayout.ts';
import type {
  Journey,
} from './journey.ts';
import {
  shortestRoute,
} from './path.ts';
import type {
  CrewSession,
} from './session.ts';
import {
  contains,
  type FloorTile,
  type Ship,
  tileKey,
} from './ship.ts';

type Snapshot = ReturnType<CrewSession['snapshot']>;
type Movement = ReturnType<Journey['snapshot']>;

/** Translate completed branches as rigid units, replaying the real placement checks. */
export function migrateStarterPassages(saved: Snapshot, previous: Ship): Snapshot {
  const result = JSON.parse(JSON.stringify(saved)) as Snapshot;
  let oldShip: Ship = createStarterHome(false, 4);
  let newShip: Ship = createStarterHome(false);
  const shifts = new Map<string, FloorTile>();
  const doorIds = new Map<string, string>();
  function placement(blueprint: PlacedBlueprint): PlacedBlueprint {
    const oldPlan = planConstruction(oldShip, blueprint);
    if (!oldPlan) throw new Error('Invalid previous expansion');
    const neighbor = oldPlan.door.roomIds.find((id) => id !== oldPlan.room.id);
    let shift = neighbor ? shifts.get(neighbor) : undefined;
    if (!shift) {
      const port = expansionPorts(oldShip).find((port) =>
        oldPlan.door.tiles.some((tile) => tileKey(tile) === tileKey(port.tile)));
      const replacement = expansionPorts(newShip).find((entry) => entry.id === port?.id);
      if (!port || !replacement) throw new Error('Missing previous expansion hatch');
      shift = { x: replacement.tile.x - port.tile.x, y: replacement.tile.y - port.tile.y };
    }
    return { ...blueprint, x: blueprint.x + shift.x, y: blueprint.y + shift.y };
  }
  result.construction.completed = (saved.construction.completed ?? []).map((blueprint) => {
    const translated = placement(blueprint);
    const oldPlan = planConstruction(oldShip, blueprint);
    const newPlan = planConstruction(newShip, translated);
    if (!oldPlan || !newPlan) throw new Error('Expansion cannot move safely');
    shifts.set(oldPlan.room.id, {
      x: newPlan.room.x - oldPlan.room.x,
      y: newPlan.room.y - oldPlan.room.y,
    });
    doorIds.set(oldPlan.door.id, newPlan.door.id);
    oldShip = oldPlan.ship;
    newShip = newPlan.ship;
    return translated;
  });
  if (!result.construction.completed.length) delete result.construction.completed;
  result.construction.orders = saved.construction.orders.map((order) => {
    if (!order.placement) return { ...order };
    const { x, y } = placement({ ...order.placement, id: order.id, kind: order.kind });
    return { ...order, placement: { ...order.placement, x, y } };
  });
  const oldDoors = new Map(saved.doors.map((door) => [doorIds.get(door.id) ?? door.id, door.open]));
  result.doors = newShip.doors.map((door) => ({
    id: door.id,
    open: oldDoors.get(door.id) ?? door.open,
  }));
  function point(point: FloorTile): FloorTile {
    const door = previous.doors.find((door) =>
      door.tiles.some((tile) => tileKey(tile) === tileKey(point)));
    if (door) {
      const index = door.tiles.findIndex((tile) => tileKey(tile) === tileKey(point));
      const replacement = newShip.doors.find(
        (entry) => entry.id === (doorIds.get(door.id) ?? door.id),
      );
      const tile = replacement?.tiles[index];
      if (!tile) throw new Error('Missing migrated doorway');
      return { ...tile };
    }
    const room = previous.rooms.find((room) => contains(room, point));
    const replacement = newShip.rooms.find((entry) => entry.id === room?.id);
    if (room && replacement && room.id !== 'main-corridor')
      return { x: point.x + replacement.x - room.x, y: point.y + replacement.y - room.y };
    // Insert two transverse lanes without moving the aft section or the world anchor.
    return { x: point.x + (point.x >= 18 ? 6 : point.x >= 12 ? 3 : 0), y: point.y };
  }
  function movement(travel: Movement): void {
    travel.position = point(travel.position);
    if (travel.order) travel.order = { ...travel.order, tiles: travel.order.tiles.map(point) };
    if (travel.stepEnd) {
      travel.stepEnd = point(travel.stepEnd);
      // A step across an inserted lane is resumed by the normal pathfinder.
      if (
        Math.abs(travel.position.x - travel.stepEnd.x) +
          Math.abs(travel.position.y - travel.stepEnd.y) !==
        1
      ) {
        travel.stepEnd = null;
        travel.progress = 0;
      }
    }
  }
  movement(result.callum);
  movement(result.ellie.travel);
  movement(result.pip.travel);
  for (const unit of result.industryRobots ?? []) movement(unit.state.travel);
  for (const machine of result.industry?.machines ?? []) {
    const before = { ...machine.point };
    machine.point = point(machine.point);
    machine.approach = point(machine.approach);
    if (machine.mount)
      machine.mount = {
        ...machine.mount,
        x: machine.mount.x + (machine.point.x - before.x) * 16,
        y: machine.mount.y + (machine.point.y - before.y) * 16,
      };
  }
  if (result.industry) {
    const preview = {
      ...newShip,
      fixtures: [
        ...newShip.fixtures,
        ...result.industry.machines
          .filter((machine) => machine.id.startsWith('machine:'))
          .map((machine) => ({
            id: machine.id,
            ...machine.point,
            width: machine.width,
            height: machine.height,
          })),
      ],
    };
    for (const pipe of result.industry.machines.filter(
      (machine) => machine.kind === 'Pipe' && machine.pipeRoute,
    )) {
      const from = result.industry.machines.find((machine) => machine.id === pipe.links[0]);
      const to = result.industry.machines.find((machine) => machine.id === pipe.links[1]);
      const route =
        from && to ? shortestRoute(preview, from.approach, new Set([tileKey(to.approach)])) : null;
      if (!route) throw new Error('Pipe cannot move safely with its room');
      pipe.pipeRoute = route;
    }
  }
  if (result.humanoid) movement(result.humanoid.travel);
  if (result.ellie.play) result.ellie.play.origin = point(result.ellie.play.origin);
  result.bridgeRevision = 5;
  return result;
}
