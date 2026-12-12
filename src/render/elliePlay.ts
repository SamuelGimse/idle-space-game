import type {
  ElliePlayVisual,
} from '../sim/elliePlay.ts';
import type {
  FloorTile,
  Ship,
} from '../sim/ship.ts';
import {
  sourceTileSize,
  tilePosition,
} from '../sim/shipGeometry.ts';
import type {
  EquipmentArt,
} from './crew.ts';
import type {
  ActorPose,
  Facing,
} from './crewMotion.ts';
import {
  actorFeet,
} from './hull.ts';
import {
  approvedWalkFrames,
  drawActor,
} from './people.ts';
import {
  block,
  type Surface,
} from './pixels.ts';

const stepDirections: readonly Facing[] = ['south', 'east', 'north', 'west'];
const paper = '#f7e5b7';
const yellow = '#f9ca79';
const mint = '#8edfc0';
const pink = '#ea9ba6';
const ink = '#383144';

export function elliePlayAnchor(ship: Ship, feet: FloorTile, play?: ElliePlayVisual) {
  if (play?.id === 'jump-bunk') {
    const bunk = ship.fixtures.find((item) => item.id === 'bunk');
    if (bunk) {
      const { x, y } = tilePosition(bunk);
      return {
        x: x + bunk.width * sourceTileSize * 0.58,
        y: y + bunk.height * sourceTileSize * 0.65,
        depth: y + bunk.height * sourceTileSize + 0.5,
      };
    }
  }
  const { x, y } = actorFeet(feet);
  return { x, y, depth: y };
}

function bounce(seconds: number, period: number, height: number): number {
  return Math.round(Math.sin(((seconds % period) / period) * Math.PI) * height);
}

export function elliePlayLift(play: ElliePlayVisual | undefined, reduced: boolean): number {
  if (!play || reduced) return 0;
  switch (play.id) {
    case 'jump-bunk':
      return bounce(play.elapsed, 0.73, 8);
    case 'hopscotch':
      return bounce(play.elapsed, 0.88, 5);
    case 'fly':
      return 3 + bounce(play.elapsed, 1.25, 4);
    case 'dance':
      return bounce(play.elapsed, 0.48, 3);
    default:
      return 0;
  }
}

export function elliePlayShift(play: ElliePlayVisual | undefined, reduced: boolean): number {
  return play?.id === 'hopscotch' && !reduced ? bounce(play.elapsed, 1.76, 10) : 0;
}

function musicNote(c: Surface, x: number, y: number, color: string): void {
  block(c, x, y + 5, 4, 2, color);
  block(c, x + 3, y, 1, 5, color);
  block(c, x + 4, y + 1, 2, 1, color);
  block(c, x + 5, y + 2, 1, 1, color);
}

function drawCrayons(c: Surface, x: number, y: number, seconds: number): void {
  block(c, x + 4, y - 4, 12, 8, ink);
  block(c, x + 5, y - 4, 10, 7, paper);
  block(c, x + 7, y, 5, 1, '#a97580');
  if (seconds >= 2) {
    block(c, x + 8, y - 2, 2, 2, '#bb735d');
    block(c, x + 11, y - 3, 1, 1, '#bc8b52');
  }
  if (seconds >= 5) {
    block(c, x + 12, y + 1, 2, 1, '#527e77');
    block(c, x + 13, y, 1, 1, '#527e77');
  }
  block(c, x + 6 + (Math.floor(seconds * 5) % 5), y - 6, 3, 1, pink);
}

export function drawPlayingEllie(
  c: Surface,
  art: EquipmentArt,
  { x, y }: FloorTile,
  pose: ActorPose,
  play: ElliePlayVisual,
  reduced: boolean,
): void {
  const seconds = reduced ? 0.34 : play.elapsed;
  const liftedY = y - elliePlayLift(play, reduced);
  const frame = Math.floor(seconds * 9) % approvedWalkFrames;
  const turn = stepDirections[Math.floor(seconds * 2) % stepDirections.length] ?? 'south';
  const step = (direction: Facing, moving = true): ActorPose => ({
    direction,
    moving: moving && !reduced,
    frame,
  });
  switch (play.id) {
    case 'football': {
      const cycle = (seconds % 2.3) / 2.3;
      const distance = 7 + Math.sin(Math.PI * cycle) * 10;
      const ballY = y - 2 - bounce(seconds, 2.3, 3);
      block(c, x + distance, y + 2, 4, 1, '#222434');
      block(c, x + distance, ballY, 5, 3, ink);
      block(c, x + distance + 1, ballY - 1, 3, 5, paper);
      block(c, x + distance + 2, ballY, 2, 2, '#63586a');
      drawActor(c, art, 'ellie', x, liftedY, step('east', cycle < 0.28));
      break;
    }
    case 'draw':
      drawCrayons(c, x, y, reduced ? 7 : seconds);
      drawActor(c, art, 'ellie', x, liftedY + 1, step('east', seconds % 1.7 < 0.21));
      break;
    case 'sing':
      drawActor(c, art, 'ellie', x, liftedY, step(seconds % 3 < 1.5 ? 'south' : 'east', false));
      for (const [index, color] of [yellow, pink, mint].entries()) {
        const phase = (seconds + index * 0.68) % 2.1;
        if (phase < 1.65) musicNote(c, x - 9 + index * 8, y - 17 - phase * 6, color);
      }
      break;
    case 'dance':
      drawActor(c, art, 'ellie', x, liftedY, step(turn));
      musicNote(c, x + 7, y - 13 - bounce(seconds, 0.96, 3), mint);
      break;
    case 'run-circle':
      if (pose.moving && !reduced && frame % 2 === 0) {
        block(c, x + (pose.direction === 'east' ? -7 : 6), y + 1, 2, 1, '#b0a890');
      }
      drawActor(c, art, 'ellie', x, y, pose);
      break;
    case 'paper-plane': {
      const phase = (seconds % 2.6) / 2.6;
      const planeX = x + 6 + phase * 14;
      const planeY = y - 4 - bounce(seconds, 2.6, 7);
      block(c, planeX, planeY, 6, 1, paper);
      block(c, planeX + 1, planeY + 1, 4, 1, '#a7b6bf');
      block(c, planeX + 2, planeY + 2, 2, 1, paper);
      drawActor(c, art, 'ellie', x, y, step('east', phase < 0.24));
      break;
    }
    case 'jump-bunk':
      drawActor(c, art, 'ellie', x, liftedY, step('south'));
      break;
    case 'fly':
      if (!reduced) {
        block(c, x - 7, liftedY - 2, 2, 1, mint);
        block(c, x + 5, liftedY - 1, 2, 1, yellow);
      }
      drawActor(c, art, 'ellie', x, liftedY, pose);
      break;
    case 'bubbles':
      drawActor(c, art, 'ellie', x, y, step('east', false));
      block(c, x + 4, y - 7, 3, 1, yellow);
      for (let index = 0; index < 3; index++) {
        const phase = (seconds + index * 0.75) % 2.3;
        const bubbleX = x + 7 + phase * 5;
        const bubbleY = y - 8 - phase * 6;
        block(c, bubbleX + 1, bubbleY, 2, 1, '#c4eee5');
        block(c, bubbleX, bubbleY + 1, 1, 2, mint);
        block(c, bubbleX + 3, bubbleY + 1, 1, 2, '#94bacb');
        block(c, bubbleX + 1, bubbleY + 3, 2, 1, '#94bacb');
      }
      break;
    case 'teddy-tea':
      block(c, x + 4, y - 1, 14, 5, '#805975');
      block(c, x + 9, y - 5, 7, 6, '#c18a5f');
      block(c, x + 9, y - 6, 2, 2, '#b17a55');
      block(c, x + 14, y - 6, 2, 2, '#b17a55');
      block(c, x + 11, y - 3, 3, 2, '#ecbc8a');
      block(c, x + 6, y + 1, 3, 2, paper);
      drawActor(c, art, 'ellie', x, y, step('east', seconds % 2.4 < 0.3));
      break;
    case 'hopscotch':
      for (const [index, color] of [yellow, pink, mint].entries()) {
        block(c, x - 4 + index * 7, y - 2, 6, 6, color);
        block(c, x - 3 + index * 7, y - 1, 4, 4, '#444055');
      }
      drawActor(c, art, 'ellie', x + elliePlayShift(play, reduced), liftedY, step('south'));
      break;
  }
}
