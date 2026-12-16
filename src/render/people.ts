import {
  default as crewAtlas,
} from '../../docs/characters/assets/sprites.json';
import type {
  MaterialId,
} from '../sim/inventory.ts';
import {
  paintCelActor,
} from './celArt.ts';
import type {
  EquipmentArt,
} from './crew.ts';
import {
  type ActorPose,
  directionRow,
  type Facing,
} from './crewMotion.ts';
import {
  block,
  type Surface,
} from './pixels.ts';

export type CrewActor = 'callum' | 'ellie';
const width = 24;
const height = 32;
const approvedFrames = new Map(
  crewAtlas.frames.map((frame) => [
    `${frame.character}:${frame.direction}:${frame.state}:${frame.frame}`,
    frame.rect,
  ]),
);

export const approvedWalkCycles = crewAtlas.walkCycleDistanceDisplayPx;
export const approvedWalkFrames = crewAtlas.walkFrames;

export function drawActor(
  c: Surface,
  art: EquipmentArt,
  actor: CrewActor,
  x: number,
  y: number,
  pose: ActorPose,
): void {
  if (actor === 'callum' && paintCelActor(c, art, x, y, pose)) return;
  const approved = art.approvedCrew;
  const state = pose.moving ? 'walk' : 'idle';
  const frame = approvedFrames.get(
    `${actor}:${pose.direction}:${state}:${pose.moving ? pose.frame : 0}`,
  );
  if (approved && frame) {
    const [sourceX, sourceY, sourceWidth, sourceHeight] = frame;
    const [anchorX, anchorY] = crewAtlas.anchor;
    if (
      sourceX === undefined ||
      sourceY === undefined ||
      sourceWidth === undefined ||
      sourceHeight === undefined ||
      anchorX === undefined ||
      anchorY === undefined
    ) {
      throw new Error('Invalid approved crew atlas');
    }
    // Scale onto the current deck's sprite grid without smoothing or moving the feet.
    const scale = actor === 'callum' ? height / sourceHeight : 19 / sourceHeight;
    c.drawImage(
      approved,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      Math.round(x - anchorX * scale),
      Math.round(y - anchorY * scale),
      Math.round(sourceWidth * scale),
      Math.round(sourceHeight * scale),
    );
    return;
  }
  const image = art[actor + (pose.moving ? 'Walk' : 'Idle')];
  if (!image) throw new Error('Missing character atlas for ' + actor);
  c.drawImage(
    image,
    (pose.moving ? pose.frame % 4 : pose.frame) * width,
    directionRow(pose.direction) * height,
    width,
    height,
    Math.round(x) - width / 2,
    Math.round(y) - height,
    width,
    height,
  );
}

// The temporary source includes closed-eye idle poses, not dedicated sleep poses.
export function restingHead(c: Surface, art: EquipmentArt, x: number, y: number): void {
  const image = art.callumIdle;
  if (!image) throw new Error('Missing Callum idle atlas');
  c.drawImage(image, width, 0, width, 12, x - width / 2, y, width, 12);
}

/** Temporary cargo overlay, independent of the character animation atlas. */
export function drawCarriedMaterial(
  c: Surface,
  x: number,
  y: number,
  facing: Facing,
  material: MaterialId,
): void {
  const left = x + (facing === 'west' ? -12 : facing === 'east' ? 3 : -4);
  const top = y - 15;
  if (material === 'servoMotor') {
    block(c, left, top + 2, 10, 7, '#211c27');
    block(c, left + 1, top + 3, 6, 5, '#7b9198');
    block(c, left + 2, top + 4, 4, 3, '#3b525f');
    block(c, left + 6, top + 4, 5, 2, '#c58d55');
    return;
  }
  if (material === 'controlCore') {
    block(c, left, top, 10, 9, '#211c27');
    block(c, left + 1, top + 1, 8, 7, '#345e59');
    block(c, left + 3, top + 2, 4, 4, '#77b9ba');
    for (const x of [2, 5, 8]) block(c, left + x, top + 7, 1, 2, '#b58c58');
    return;
  }
  if (material === 'metalPlate') {
    block(c, left, top + 2, 10, 5, '#21191a');
    block(c, left + 1, top + 3, 8, 2, '#9daaa8');
    block(c, left + 2, top + 3, 6, 1, '#d8d7c8');
    block(c, left + 1, top + 5, 8, 1, '#526468');
    return;
  }
  if (material === 'mechanicalPart') {
    block(c, left + 2, top, 5, 8, '#21191a');
    block(c, left, top + 2, 9, 4, '#21191a');
    block(c, left + 2, top + 1, 5, 6, '#8b6740');
    block(c, left + 1, top + 3, 7, 2, '#b59254');
    block(c, left + 3, top + 3, 3, 2, '#3f3434');
    return;
  }
  if (material === 'metalRod') {
    block(c, left, top + 1, 10, 3, '#21191a');
    block(c, left + 1, top + 2, 8, 1, '#b5c4c1');
    block(c, left, top + 5, 10, 3, '#21191a');
    block(c, left + 1, top + 6, 8, 1, '#849995');
    return;
  }
  const ore = material.endsWith('Ore');
  const copper = material.startsWith('copper');
  const titanium = material.startsWith('titanium');
  const tint = copper ? '#ba774b' : titanium ? '#7793ac' : ore ? '#786353' : '#929b9b';
  const highlight = copper ? '#edba80' : titanium ? '#c8e1e4' : ore ? '#bf9270' : '#e5ddd0';
  block(c, left + 1, top, 7, 1, '#21191a');
  block(c, left, top + 1, 9, 5, '#21191a');
  block(c, left + 1, top + 1, 7, 4, tint);
  block(c, left + 2, top + 1, 5, 1, highlight);
  block(c, left + 1, top + 4, 7, 1, ore ? '#513b31' : '#545e62');
  if (ore) {
    block(c, left + 2, top + 2, 2, 1, '#a27b5e');
    block(c, left + 6, top + 3, 1, 1, '#d5a477');
  }
}

/** Prototype sitting pose, anchored to the east-facing seat's cushion. */
export function drawSeatedPilot(c: Surface, art: EquipmentArt, x: number, y: number): void {
  const image = art.callumIdle;
  const seat = art.pilotSeat;
  if (!image || !seat) return;
  c.drawImage(image, 0, directionRow('east') * height, width, 22, x + 2, y - 6, width, 22);
  // Bent legs and the original seat front/controls sit in front of the torso.
  block(c, x + 14, y + 15, 9, 5, '#383238');
  block(c, x + 19, y + 19, 6, 3, '#785438');
  c.drawImage(seat, 21, 13, 9, 13, x + 21, y + 13, 9, 13);
  c.drawImage(seat, 10, 26, 20, 8, x + 10, y + 26, 20, 8);
}
