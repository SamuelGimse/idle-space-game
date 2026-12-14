const advancedLightingKey = 'idle-space-game:advanced-lighting';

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
