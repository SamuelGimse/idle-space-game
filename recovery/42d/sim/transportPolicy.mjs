export const transportModes = ['auto', 'pip', 'callum'];
export const transportModeLabels = {
    auto: 'Auto',
    pip: 'Pip',
    callum: 'Callum',
};
export function isTransportMode(value) {
    return transportModes.some((mode) => mode === value);
}
/** Explicit assignments wait for their worker. Auto can fall back before a pickup. */
export function chooseTransportWorker(mode, pipReachable, callumReachable, current) {
    if (mode !== 'auto')
        return mode;
    if (pipReachable)
        return 'pip';
    if (callumReachable)
        return 'callum';
    return current;
}
