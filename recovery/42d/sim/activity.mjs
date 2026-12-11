import { findBedRoute, } from '@game/sim/path.ts';
// A null route means the request is waiting. Only cancellation clears the activity.
function planRest(world, target) {
    return {
        kind: 'rest',
        target,
        route: findBedRoute(world, world.astronaut.position, target),
    };
}
export function requestRest(world, bed) {
    if (!world.fixtures.includes(bed) ||
        bed.id !== 'bed' ||
        world.astronaut.activity?.target === bed) {
        return false;
    }
    world.astronaut.activity = planRest(world, bed);
    return true;
}
export function refreshRest(world) {
    const { activity } = world.astronaut;
    if (activity) {
        world.astronaut.activity = planRest(world, activity.target);
    }
}
export function cancelRest(world) {
    world.astronaut.activity = null;
}
