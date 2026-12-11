export const stackLimit = 99;
export const slotsPerPage = 24;
export const materialIds = ['ironOre', 'ironBar', 'scrap'];
export const materialNames = {
    ironOre: 'Iron ore',
    ironBar: 'Iron bar',
    scrap: 'Scrap',
};
/** Virtual stacks are a projection of the existing ledger, not a second inventory. */
export function inventoryPage(stock, requestedPage) {
    const emptyStock = { total: 0, reserved: 0, available: 0 };
    const used = materialIds.reduce((sum, id) => sum + Math.ceil((stock[id] ?? emptyStock).total / stackLimit), 0);
    const pages = Math.max(1, Math.ceil((used + 1) / slotsPerPage));
    const page = Math.max(0, Math.min(pages - 1, Number.isSafeInteger(requestedPage) ? requestedPage : 0));
    const slots = Array.from({ length: slotsPerPage }, (_, offset) => {
        const index = page * slotsPerPage + offset;
        let relative = index;
        for (const material of materialIds) {
            const value = stock[material] ?? emptyStock;
            const count = Math.ceil(value.total / stackLimit);
            if (relative >= count) {
                relative -= count;
                continue;
            }
            const start = relative * stackLimit;
            const quantity = Math.min(stackLimit, value.total - start);
            const reserved = Math.min(quantity, Math.max(0, value.reserved - start));
            return { index, material, quantity, reserved, available: quantity - reserved };
        }
        return { index, material: null, quantity: 0, reserved: 0, available: 0 };
    });
    return { page, pages, used, slots };
}
export function slotDescription(slot) {
    if (!slot.material)
        return 'Empty slot';
    return `${materialNames[slot.material]} · ${slot.quantity} total · ${slot.reserved} reserved · ${slot.available} available`;
}
