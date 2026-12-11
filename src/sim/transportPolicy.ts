export const transportModes = ['auto', 'pip', 'callum'] as const;
export type TransportMode = (typeof transportModes)[number];
export type TransportWorker = Exclude<TransportMode, 'auto'>;
export const transportModeLabels: Record<TransportMode, string> = {
  auto: 'Auto',
  pip: 'Pip',
  callum: 'Callum',
};

export function isTransportMode(value: unknown): value is TransportMode {
  return transportModes.some((mode) => mode === value);
}

/** Explicit assignments wait for their worker. Auto can fall back before a pickup. */
export function chooseTransportWorker(
  mode: TransportMode,
  pipReachable: boolean,
  callumReachable: boolean,
  current: TransportWorker,
): TransportWorker {
  if (mode !== 'auto') return mode;
  if (pipReachable) return 'pip';
  if (callumReachable) return 'callum';
  return current;
}
