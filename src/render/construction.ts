import type {
  Door,
  Room,
} from '../sim/ship.ts';
import {
  homeSceneSize,
  position,
  tile,
} from './deck.ts';
import {
  block,
  type Surface,
} from './pixels.ts';

export type BlueprintVisual = { room: Room; door?: Door | undefined; valid: boolean };

export function expandedSceneSize(rooms: readonly Room[], blueprints: readonly BlueprintVisual[]) {
  let width: number = homeSceneSize.width;
  let height: number = homeSceneSize.height;
  const modular = rooms.some((room) => room.id === 'main-corridor');
  for (const room of [
    ...rooms.filter((entry) => modular || entry.id.startsWith('module-')),
    ...blueprints.map((entry) => entry.room),
  ]) {
    const end = position({ x: room.x + room.width + 2, y: room.y + room.height + 2 });
    width = Math.max(width, end.x);
    height = Math.max(height, end.y);
  }
  if (modular) height = Math.max(height, 480);
  return { width, height };
}

export function paintBlueprint(c: Surface, blueprint: BlueprintVisual): void {
  const { room, door, valid } = blueprint;
  const start = position(room);
  const color = valid ? '#65d6e6' : '#e16d65';
  const width = room.width * tile;
  const height = room.height * tile;
  c.save();
  if (room.corridor) {
    c.globalAlpha = 0.22;
    for (const point of [...room.corridor.floor, ...room.corridor.walls]) {
      const at = position(point);
      block(c, at.x, at.y, tile, tile, color);
      c.strokeStyle = color;
      c.strokeRect(at.x + 0.5, at.y + 0.5, tile - 1, tile - 1);
    }
    c.globalAlpha = 1;
    for (const point of door?.tiles ?? []) {
      const at = position(point);
      block(c, at.x + 4, at.y + 4, 8, 8, '#f9d77d');
    }
    c.restore();
    return;
  }
  c.globalAlpha = 0.18;
  block(c, start.x, start.y, width, height, color);
  c.globalAlpha = 1;
  c.strokeStyle = color;
  c.lineWidth = 1;
  c.setLineDash([4, 3]);
  c.strokeRect(start.x - 8.5, start.y - 8.5, width + 16, height + 16);
  c.setLineDash([]);
  c.globalAlpha = 0.42;
  for (let col = 1; col < room.width; col++)
    block(c, start.x + col * tile, start.y, 1, height, color);
  for (let row = 1; row < room.height; row++)
    block(c, start.x, start.y + row * tile, width, 1, color);
  c.globalAlpha = 1;
  for (const point of door?.tiles ?? []) {
    const hatch = position(point);
    block(c, hatch.x + 4, hatch.y + 4, 8, 8, '#f9d77d');
  }
  c.restore();
}
