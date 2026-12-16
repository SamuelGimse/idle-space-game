import {
  default as crewUrl,
} from '../../docs/characters/assets/walk-approved.png?inline';
import {
  default as pipUrl,
} from '../assets/robots/pip-v2.png?inline';
import {
  directionRow,
  type Facing,
} from '../render/crewMotion.ts';
import {
  approvedWalkFrames,
  drawActor,
} from '../render/people.ts';
import {
  layer,
} from '../render/pixels.ts';
import type {
  CrewId,
} from './crew.ts';

export function facing(angle: number): Facing {
  if (Math.abs(Math.sin(angle)) > Math.abs(Math.cos(angle)))
    return Math.sin(angle) > 0 ? 'east' : 'west';
  return Math.cos(angle) > 0 ? 'south' : 'north';
}

async function sheet(url: string) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const c = layer(img.width, img.height);
  c.drawImage(img, 0, 0);
  return c.canvas;
}

// Decode only when pixel art is requested. Keep the live models while the atlas loads.
let art: { approvedCrew: HTMLCanvasElement; pip: HTMLCanvasElement } | undefined;
let loading = false;
export function spritesReady() {
  if (!art && !loading) {
    loading = true;
    void Promise.all([sheet(crewUrl), sheet(pipUrl)])
      .then(([approvedCrew, pip]) => {
        art = { approvedCrew, pip };
      })
      .catch(() => {
        // The embedded resource is fixed. Leave the models in place on decode failure.
      });
  }
  return !!art;
}

const cache = new Map<string, HTMLCanvasElement>();
function sprite(id: CrewId, direction: Facing, time: number, moving: boolean, carrying: boolean) {
  if (!art) return;
  const robot = id === 'Pip';
  const frame = robot
    ? Math.floor(time * 4) % 4
    : moving
      ? Math.floor(time * 9) % approvedWalkFrames
      : 0;
  const key = [id, direction, frame, moving, carrying].join('/');
  let image = cache.get(key);
  if (!image) {
    const detail = robot ? 1 : 2;
    const tile = layer(24 * detail, 32 * detail);
    tile.scale(detail, detail);
    if (robot) {
      const row = (carrying ? 12 : moving ? 8 : 0) + directionRow(direction);
      tile.drawImage(art.pip, frame * 24, row * 24, 24, 24, 0, 8, 24, 24);
    } else {
      tile.imageSmoothingEnabled = true;
      tile.imageSmoothingQuality = 'high';
      drawActor(tile, art, id === 'Callum' ? 'callum' : 'ellie', 12, 32, {
        direction,
        frame,
        moving,
      });
    }
    image = tile.canvas;
    cache.set(key, image);
  }
  return image;
}

export function paintSprite(
  c: CanvasRenderingContext2D,
  id: CrewId,
  foot: { x: number; y: number },
  size: number,
  angle: number,
  time: number,
  moving = false,
  carrying = false,
  sit = 0,
) {
  const img = sprite(id, facing(angle), time, moving, carrying);
  if (!img) return;
  c.save();
  c.imageSmoothingEnabled = false;
  c.translate(Math.round(foot.x), Math.round(foot.y));
  c.scale(size, size);
  c.fillStyle = '#05061199';
  c.fillRect(-6, -2, 12, 3);
  const height = 32 - Math.round(sit * (id === 'Callum' ? 6 : 3));
  c.drawImage(img, 0, 0, img.width, (img.height * height) / 32, -12, -height, 24, height);
  c.restore();
}
