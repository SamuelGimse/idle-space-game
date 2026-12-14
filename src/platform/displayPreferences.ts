const advancedLightingKey = 'idle-space-game:advanced-lighting';
const workQueueHudKey = 'idle-space-game:work-queue-hud';
const shipRoofKey = 'idle-space-game:ship-roof';

export function loadShipRoof(): boolean {
  try {
    return window.localStorage.getItem(shipRoofKey) !== 'off';
  } catch {
    return true;
  }
}

export function saveShipRoof(enabled: boolean): void {
  try {
    window.localStorage.setItem(shipRoofKey, enabled ? 'on' : 'off');
  } catch {
    // Keep the chosen roof for this session when browser storage is unavailable.
  }
}

export function loadWorkQueueHud(): boolean {
  try {
    return window.localStorage.getItem(workQueueHudKey) === 'on';
  } catch {
    return false;
  }
}

export function saveWorkQueueHud(enabled: boolean): void {
  try {
    window.localStorage.setItem(workQueueHudKey, enabled ? 'on' : 'off');
  } catch {
    // Keep the chosen layout for this session when browser storage is unavailable.
  }
}

export function loadAdvancedLighting(): boolean {
  try {
    return window.localStorage.getItem(advancedLightingKey) !== 'off';
  } catch {
    return true;
  }
}

export function saveAdvancedLighting(enabled: boolean): void {
  try {
    window.localStorage.setItem(advancedLightingKey, enabled ? 'on' : 'off');
  } catch {
    // The setting still applies for this session when browser storage is unavailable.
  }
}
