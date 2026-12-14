// Presentation scale: one 16-world-pixel deck tile represents one metre.
// Physics and saved velocities stay in world pixels; camera zoom does not affect units.
const worldPixelsPerMetre = 16;

export function metresPerSecond(worldSpeed: number): number {
  return worldSpeed / worldPixelsPerMetre;
}

export function worldSpeed(metresPerSecond: number): number {
  return metresPerSecond * worldPixelsPerMetre;
}
