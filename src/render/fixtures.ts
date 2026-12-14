import {
  default as manifest,
} from '../assets/sprites.json';
import {
  expansionPorts,
} from '../content/home.ts';
import {
  starterRoomStations,
} from '../content/starterDeck.ts';
import {
  computerSprite,
  terminalAvailable,
} from '../sim/equipment.ts';
import type {
  SpaceTargetId,
} from '../sim/exploration.ts';
import {
  contains,
  type Door,
  type Fixture,
  type FloorTile,
  type Rectangle,
  roundedBowRight,
} from '../sim/ship.ts';
import type {
  BowCannonId,
} from '../sim/shipGeometry.ts';
import {
  solarPositionFor,
} from '../sim/shipGeometry.ts';
import {
  type GameState,
} from '../sim/world.ts';
import {
  type EquipmentArt,
} from './crew.ts';
import {
  position,
  tile,
} from './deck.ts';
import {
  railCenters,
} from './hull.ts';
import {
  buildRegionLighting,
  type Light,
} from './light.ts';
import {
  block,
  type Surface,
} from './pixels.ts';
import {
  bedAreas,
} from './selection.ts';

export const lightControls = [
  { id: 'ceiling', label: 'Ceiling', key: 'T' },
  { id: 'bed', label: 'Reading lamp', key: 'B' },
  { id: 'furnace', label: 'Furnace', key: 'F' },
  { id: 'terminal', label: 'Work lights', key: 'C' },
  { id: 'bridge', label: 'Cockpit', key: 'V' },
  { id: 'torch', label: 'Torch', key: 'P' },
  { id: 'reactor', label: 'Reactor', key: 'Q' },
  { id: 'coffin', label: 'Storage', key: 'K' },
] as const;
export type Circuit = (typeof lightControls)[number]['id'];
export type Power = Record<Circuit, boolean>;
export type Hotspot = Rectangle & { label?: string } & (
    | { action: Circuit }
    | { action: 'solar' }
    | { action: 'cannon'; cannonId?: BowCannonId }
    | { action: 'collector' }
    | { action: 'hatch'; door: Door }
    | { action: 'select'; fixture: Fixture }
    | { action: 'actor'; actorId: 'callum' | 'ellie' | 'pip' | 'humanoid' }
    | { action: 'space-target'; targetId: SpaceTargetId }
    | { action: 'anomaly'; contactId: string }
    | { action: 'room'; roomId: string }
    | { action: 'expansion'; portId: string }
  );
export type Part = FloorTile & {
  fixture: Fixture;
  id: string;
  circuit: Circuit;
  image: HTMLCanvasElement;
  light: Light;
};
type Mount = readonly [string, Circuit, number, number];
const starterFurnaceMount: Mount = ['starterFurnace', 'furnace', 0, 0];
const mounts: Partial<Record<Fixture['id'], Mount>> = {
  bed: ['bed', 'bed', 2, 10],
  bath: ['toilet', 'ceiling', 11, 0],
  desk: ['shipComputer', 'terminal', 10, -2],
  coffee: ['coffeeMachine', 'terminal', 1, 0],
  furnace: ['furnace', 'furnace', 1, 0],
  pilotSeat: ['pilotSeat', 'bridge', 1, -2],
  reactor: ['driveReactor', 'reactor', 1, 0],
  coffin: ['blackHoleStorageCoffin', 'coffin', 4, 2],
};

export function placeParts(world: GameState, art: EquipmentArt): Part[] {
  return world.fixtures.flatMap((fixture) => {
    if (world.starterDeck && fixture.id === 'coffin') return [];
    const mount =
      world.starterDeck && fixture.id === 'furnace' ? starterFurnaceMount : mounts[fixture.id];
    if (!mount) return [];
    const [id, circuit, dx, dy] = mount;
    const sprite = manifest.files.find((s) => s.id === id);
    const image = art[id];
    if (!image || !sprite?.light || !sprite.relativeRgb || !sprite.radius)
      throw new Error('Missing art for ' + id);
    const origin = position(fixture);
    const x = origin.x + (fixture.id === 'desk' && fixture.width === 2 ? 2 : dx);
    const y = origin.y + dy;
    const [r = 0, g = 0, b = 0] = sprite.relativeRgb;
    const compactLamp = world.starterDeck && fixture.id === 'bed';
    const lightX = x + (sprite.light[0] ?? 0);
    const lightY = y + (sprite.light[1] ?? 0);
    const light: Light = {
      x: compactLamp ? origin.x + 4 : lightX,
      y: compactLamp ? origin.y + 4 : lightY,
      radius: sprite.radius,
      rgb: [r, g, b],
      pulse: circuit === 'furnace',
      ...(circuit === 'furnace' ? {} : { driftPhase: (x * 0.039 + y * 0.071) % (2 * Math.PI) }),
    };
    return [{ fixture, id, image, x, y, circuit, light }];
  });
}

export function interactiveAreas(world: GameState, parts: Part[]) {
  const areas: Hotspot[] = [];
  for (const port of expansionPorts(world)) {
    if (port.undeveloped && !port.roomId.startsWith('cross-')) continue;
    areas.push({
      ...position(port.tile),
      width: 16,
      height: 16,
      action: 'expansion',
      portId: port.id,
    });
  }
  for (const room of world.rooms) {
    if (
      world.lockedRooms?.has(room.id) ||
      (world.layoutId === 'home-v4' && !world.starterDeck && room.id === 'storage')
    )
      areas.push({
        ...position(room),
        width: room.width * tile,
        height: room.height * tile,
        action: 'room',
        roomId: room.id,
      });
  }
  if (world.layoutId === 'home-v4')
    areas.push({ ...solarPositionFor(world), width: 164, height: 62, action: 'solar' });
  for (const door of world.doors) {
    if (door.passage) continue;
    const locked = door.roomIds.find((id) => world.lockedRooms?.has(id));
    const tileAt = door.tiles[0];
    if (tileAt) {
      const { x, y } = position(tileAt);
      areas.push({
        x: x - 1,
        y: y - 1,
        width: 18,
        height: 18,
        ...(locked
          ? { action: 'room' as const, roomId: locked }
          : { action: 'hatch' as const, door }),
      });
    }
  }
  for (const fixture of world.fixtures) {
    const { x, y } = position(fixture);
    const part = parts.find((p) => p.fixture === fixture);
    if (fixture.id === 'bed' && part) {
      areas.push(...bedAreas(fixture, part.light));
      continue;
    }
    areas.push({
      x,
      y,
      width: fixture.width * tile,
      height: fixture.height * tile,
      action: 'select',
      fixture,
    });
  }
  for (const room of world.rooms) {
    const { x, y } = position(room);
    for (const off of railCenters(room)) {
      areas.push({ x: x + off - 9, y: y - 11, width: 18, height: 11, action: 'ceiling' });
    }
    if (room.id === 'engine' && world.layoutId !== 'home-v4') {
      for (const offset of [-68, 114]) {
        areas.push({ x, y: y + offset, width: 161, height: 34, action: 'solar' });
      }
    }
    if (room.roundedBow) {
      for (let row = -16; row < room.height * tile + 16; row++)
        areas.push({
          x: x + roundedBowRight(room, row) - 16,
          y: y + row,
          width: 16,
          height: 1,
          action: 'bridge',
        });
    } else if (room.id === 'cockpit')
      areas.push({ x: x + 112, y: y - 16, width: 24, height: 112, action: 'bridge' });
  }
  for (const room of world.rooms) {
    const localControls =
      room.id.startsWith('module-build-') ||
      (world.starterDeck &&
        (room.id === 'storage' || starterRoomStations[room.moduleKind ?? room.id]));
    if (!localControls || world.lockedRooms?.has(room.id)) continue;
    areas.push({
      ...position(room),
      width: room.width * tile,
      height: room.height * tile,
      action: 'room',
      roomId: room.id,
    });
  }
  return areas;
}

export function barriers(world: GameState): Rectangle[] {
  const rows = new Map<number, Set<number>>();
  for (const point of [
    ...world.walls,
    ...world.doors.filter((door) => !door.open).flatMap((door) => door.tiles),
  ]) {
    const row = rows.get(point.y) ?? new Set<number>();
    row.add(point.x);
    rows.set(point.y, row);
  }
  const blocks: Rectangle[] = [];
  const columns = new Map<string, { x: number; y: number; width: number; height: number }>();
  for (const [y, row] of [...rows].sort(([a], [b]) => a - b)) {
    const xs = [...row].sort((a, b) => a - b);
    let start = xs[0];
    let end = start;
    if (start === undefined || end === undefined) continue;
    for (const x of [...xs.slice(1), Infinity]) {
      if (x === end + 1) {
        end = x;
        continue;
      }
      const key = `${start}:${end}`;
      const previous = columns.get(key);
      const point = position({ x: start, y });
      if (previous && previous.y + previous.height === point.y) previous.height += tile;
      else {
        const wall = { ...point, width: (end - start + 1) * tile, height: tile };
        columns.set(key, wall);
        blocks.push(wall);
      }
      start = x;
      end = x;
    }
  }
  for (const obj of world.fixtures) {
    if (obj.walkable) continue;
    const { x, y } = position(obj);
    blocks.push({ x: x + 2, y: y + 2, width: obj.width * tile - 4, height: obj.height * tile - 5 });
  }
  return blocks;
}
export function lightingDefinition(
  world: GameState,
  parts: Part[],
  power: Power,
  width: number,
  height: number,
  blocks: Rectangle[],
  resolution = 1,
) {
  const sources = parts
    .filter(
      (p) =>
        power[p.circuit] &&
        terminalAvailable(world, p.fixture.id) &&
        !world.rooms.some((room) => world.lockedRooms?.has(room.id) && contains(room, p.fixture)),
    )
    .map((p) => p.light);
  for (const room of world.rooms) {
    const { x, y } = position(room);
    if (power.ceiling && !world.lockedRooms?.has(room.id)) {
      if (room.corridor) {
        sources.push({ x: x + 48, y: y + 48, radius: 55, rgb: [1.1, 0.7, 0.4] });
        continue;
      }
      for (const off of railCenters(room)) {
        sources.push({
          x: x + off,
          y: y + (world.starterDeck ? 4 : -3),
          radius: 59,
          rgb: [1.8, 1.05, 0.47],
          driftPhase: (x * 0.039 + y * 0.071 + off * 0.13) % (2 * Math.PI),
        });
      }
      sources.push({
        x: x + room.width * 8,
        y: y + room.height * 16 - 1,
        radius: 48,
        rgb: [0.79, 0.51, 0.32],
      });
      if (room.id === 'kitchen')
        sources.push({ x: x + 17, y: y + 39, radius: 55, rgb: [1.22, 0.71, 0.36] });
      if (world.starterDeck && room.id === 'kitchen') {
        for (const off of [16, 44, 70]) {
          sources.push({ x: x + off, y: y + 4, radius: 51, rgb: [0.48, 0.95, 0.79] });
        }
      }
      if (world.starterDeck && room.id === 'main-corridor') {
        for (let off = 20; off < room.width * tile; off += 68) {
          sources.push({ x: x + off, y: y + 6, radius: 42, rgb: [0.85, 0.6, 0.42] });
        }
      }
    }
    if (room.id === 'cockpit') {
      const center = room.roundedBow ? y + room.height * 8 : y + 40;
      if (power.bridge) sources.push({ x: x + 96, y: center, radius: 68, rgb: [0.21, 1.45, 1.06] });
      sources.push({ x: x + 114, y: center, radius: 86, rgb: [0.69, 0.53, 0.51] });
      if (world.starterDeck && power.bridge) {
        for (const row of [4, 6, 8]) {
          sources.push({ x: x + 78, y: y + row * tile, radius: 49, rgb: [0.28, 0.84, 0.92] });
        }
      }
    }
  }
  for (const door of world.doors) {
    const first = door.tiles[0];
    if (!first) continue;
    const { x, y } = position(first);
    sources.push({
      x: x + 8,
      y: y + 8,
      radius: 22,
      rgb: door.open ? [0.23, 0.6, 0.47] : [2.3, 0.39, 0.15],
    });
  }
  return {
    width: Math.ceil(width * resolution),
    height: Math.ceil(height * resolution),
    sources: sources.map((source) => ({
      ...source,
      x: source.x * resolution,
      y: source.y * resolution,
      radius: source.radius * resolution,
    })),
    blockers: blocks.map((block) => ({
      x: block.x * resolution,
      y: block.y * resolution,
      width: block.width * resolution,
      height: block.height * resolution,
    })),
  };
}
export function illuminate(...args: Parameters<typeof lightingDefinition>) {
  const { width, height, sources, blockers } = lightingDefinition(...args);
  return buildRegionLighting(width, height, sources, blockers);
}

export function emit(
  c: Surface,
  part: Part,
  time: number,
  art: EquipmentArt,
  pcLevel = 1,
  reducedEffects = false,
) {
  c.save();
  c.translate(part.x, part.y);
  switch (part.id) {
    case 'furnace':
      glow(c, part, time, art);
      break;
    case 'starterFurnace': {
      const heat = art.starterFurnaceEmit;
      c.globalAlpha = reducedEffects ? 1 : 0.94 + Math.sin(time * 8) * 0.06;
      if (heat) c.drawImage(heat, 0, 0);
      break;
    }
    case 'shipComputer':
      {
        const screen = art[computerSprite(pcLevel) + 'Emit'];
        if (screen) c.drawImage(screen, 0, 0);
      }
      break;
    case 'coffeeMachine':
      block(c, 24, 6, 2, 2, '#6effc7');
      for (let i = 0; i < 3; i++) {
        const k = (Math.floor(time * 6) + i * 3) % 10;
        block(c, 8 + Math.sin(k + i), 8 - k, 1, 2, '#ffe3c798');
      }
      break;
    case 'bed':
      block(c, 7, 7, 4, 2, '#ffac30');
      block(c, 8, 7, 3, 1, '#fff4ae');
      block(c, 6, 8, 2, 1, '#ffdb66');
      block(c, 19, 5, 5, 1, '#ffb342');
      break;
    case 'toilet':
      block(c, 15, 5, 2, 1, '#5dfcc9');
      break;
    case 'blackHoleStorageCoffin':
    case 'driveReactor':
      glow(c, part, time, art);
      break;
    case 'pilotSeat':
      block(c, 22, 14, 3, 3, '#7cf7dc');
      block(c, 22, 17, 3, 1, '#67e4c6');
      block(c, 25, 21, 1, 1, '#e8672e');
      break;
  }
  c.restore();
}

function glow(c: Surface, p: Part, time: number, art: EquipmentArt) {
  const emission = art.furnaceEmit;
  if (p.id === 'furnace' && emission) {
    c.globalAlpha = 0.91 + Math.sin(time * 10) * 0.09;
    c.drawImage(emission, 0, 0);
    for (let j = 0; j < 4; j++) {
      const k = (time * 11 + j * 5) % 21;
      block(c, 16 + j * 2 + Math.sin(k * 0.33) * 3, 20 - k, 1, 1, k < 10 ? '#fff792' : '#f59532');
    }
  } else {
    const purple = p.id === 'blackHoleStorageCoffin';
    const x = p.light.x - p.x;
    const y = p.light.y - p.y;
    if (purple) {
      for (let k = 0; k < 88; k++) {
        const theta = (k * Math.PI) / 44;
        const color = Math.sin(theta * 3 - time * 2) > 0.51 ? '#f6bdff' : '#9a45ee';
        block(c, x + Math.cos(theta) * 10, y + Math.sin(theta) * 7, 1, 1, color);
        block(
          c,
          x + Math.cos(theta) * 17,
          y + Math.sin(theta) * 2 - Math.cos(theta) * 2,
          1,
          1,
          '#a063eb',
        );
      }
      for (let v = -5; v <= 5; v++) {
        const h = Math.floor(Math.sqrt(32 - v * v) * 1.42);
        block(c, x - h, y + v, 2 * h, 1, '#05020e');
      }
    }
    for (let n = 0; n < 14; n++) {
      const angle = n * 0.45 + time * (purple ? -1 : 1.3);
      block(
        c,
        x + Math.cos(angle) * (purple ? 11 : 9),
        y + Math.sin(angle) * (purple ? 7 : 8),
        n % 4 === 0 ? 2 : 1,
        1,
        purple ? '#efbbff' : '#99ffe7',
      );
    }
  }
}
