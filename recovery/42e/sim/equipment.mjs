export const computer = {
    maxLevel: 5,
    baseCapacity: 3,
    slotsPerLevel: 2,
    baseSprite: 'shipComputer',
};
export function computerCapacity(level) {
    if (!Number.isSafeInteger(level) || level < 1 || level > computer.maxLevel) {
        throw new Error('Invalid computer level');
    }
    return computer.baseCapacity + computer.slotsPerLevel * (level - 1);
}
export function computerSprite(level) {
    computerCapacity(level);
    return `${computer.baseSprite}L${level}`;
}
