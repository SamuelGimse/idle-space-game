export const workTabs = [
    { id: 'work', label: 'Work' },
    { id: 'production', label: 'Production' },
    { id: 'construction', label: 'Construction' },
    { id: 'upgrade', label: 'Upgrade' },
];
export const settingsTabs = [
    { id: 'game', label: 'Game' },
    { id: 'display', label: 'Display' },
    { id: 'test', label: 'Test controls' },
];
export function stationPanelFor(id) {
    switch (id) {
        case 'desk': return 'computer';
        case 'constructionPc': return 'construction';
        case 'furnace': return 'production';
        case 'coffin': return 'inventory';
        case 'pilotSeat': return 'cockpit';
        case 'foodFridge':
        case 'foodCultivator': return 'food';
        default: return 'station';
    }
}
export function targetAction(kind) {
    if (kind === 'wreck')
        return 'Salvage wreck';
    if (kind === 'planet')
        return 'Collect in orbit';
    return 'Mine iron ore';
}
export function furnitureName(id) {
    if (id === 'chest')
        return 'Cockpit chest';
    if (id === 'locker')
        return 'Equipment locker';
    return 'Furniture';
}
