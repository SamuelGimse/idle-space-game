import {
  findBedRoute,
} from './path.ts';
import {
  type Fixture,
  type FloorTile,
} from './ship.ts';
import {
  type GameState,
} from './world.ts';

export type RestActivity = {
  readonly kind: 'rest';
  readonly target: Fixture;
  readonly route: FloorTile[] | null;
};

// A null route means the request is waiting. Only cancellation clears the activity.
function planRest(world: GameState, target: Fixture): RestActivity {
  return {
    kind: 'rest',
    target,
    route: findBedRoute(world, world.astronaut.position, target),
  };
}

export function requestRest(world: GameState, bed: Fixture): boolean {
  if (
    !world.fixtures.includes(bed) ||
    bed.id !== 'bed' ||
    world.astronaut.activity?.target === bed
  ) {
    return false;
  }
  world.astronaut.activity = planRest(world, bed);
  return true;
}

export function refreshRest(world: GameState): void {
  const { activity } = world.astronaut;
  if (activity) {
    world.astronaut.activity = planRest(world, activity.target);
  }
}

export function cancelRest(world: GameState): void {
  world.astronaut.activity = null;
}
