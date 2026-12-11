const inspection = { duration: 7, requirement: 'available', effect: 'none' };
// Job rules are data, not UI commands. Production recipes can be added here in step 11+.
const definitions = {
    garden: { duration: 7, requirement: 'garden-ready', effect: 'harvest' },
    ellie: { duration: 7, requirement: 'child-awake', effect: 'family' },
};
export function workDefinition(stationId) {
    return definitions[stationId] ?? inspection;
}
