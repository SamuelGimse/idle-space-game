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

export type BlueprintVisual = {
  room: Room;
  door?: Door | undefined;
  valid: boolean;
  framing?: number;
};

export function expandedSceneSize(
  rooms: readonly Room[],
  blueprints: readonly BlueprintVisual[],
  compact = false,
) {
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
  if (modular) height = Math.max(height, compact ? 544 : 480);
  return { width, height };
}

function paintRoomFrame(c: Surface, blueprint: BlueprintVisual, progress: number): void {
  const { room, door } = blueprint;
  const start = position(room);
  const width = room.width * tile;
  const height = room.height * tile;
  c.save();
  c.translate(start.x, start.y);
  c.strokeStyle = '#715b55';
  c.lineWidth = 3;
  c.strokeRect(0, 0, width, height);
  c.strokeStyle = '#af9d84';
  c.lineWidth = 1;
  c.strokeRect(1, 1, width - 2, height - 2);
  for (let x = tile; x < width; x += tile) {
    block(c, x - 1, 0, 2, height, '#79695b');
    block(c, x, 2, 1, height - 4, '#ad957a');
  }
  for (let y = tile; y < height; y += tile) block(c, 1, y, width - 2, 1, '#655950');
  for (const [index, y] of [0, height - 2].entries()) {
    for (let x = 4; x < width - 3; x += 10) {
      block(c, x, y, 3, 2, (x / width) <= progress ? '#92cbb1' : '#bd9365');
      if (index === 0) block(c, x + 1, y + 1, 1, 1, '#e4bc83');
    }
  }
  c.restore();
  for (const point of door?.tiles ?? []) {
    const at = position(point);
    block(c, at.x + 4, at.y + 4, 8, 8, '#c99765');
  }
}

export function paintBlueprint(c: Surface, blueprint: BlueprintVisual): void {
  if (blueprint.framing !== undefined) {
    paintRoomFrame(c, blueprint, blueprint.framing);
    return;
  }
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
