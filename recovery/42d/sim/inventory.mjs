export class Inventory {
    stock;
    reservations = new Map();
    constructor(stock) {
        for (const quantity of Object.values(stock)) {
            if (!Number.isSafeInteger(quantity) || quantity < 0) {
                throw new Error('Invalid stock quantity');
            }
        }
        this.stock = { scrap: 0, ...stock };
    }
    snapshot() {
        const { scrap, ...stock } = this.stock;
        return scrap ? { ...stock, scrap } : stock;
    }
    restore(stock) {
        for (const material of ['ironOre', 'ironBar']) {
            if (!Number.isSafeInteger(stock[material]) || stock[material] < 0) {
                throw new Error('Invalid saved stock');
            }
        }
        if (stock.scrap !== undefined && (!Number.isSafeInteger(stock.scrap) || stock.scrap < 0))
            throw new Error('Invalid saved scrap');
        this.stock.scrap = stock.scrap ?? 0;
        this.stock.ironOre = stock.ironOre;
        this.stock.ironBar = stock.ironBar;
        this.reservations.clear();
    }
    view(material) {
        const total = this.stock[material];
        let reserved = 0;
        for (const reservation of this.reservations.values()) {
            if (reservation.material === material)
                reserved += reservation.quantity;
        }
        return { total, reserved, available: total - reserved };
    }
    reserve(id, material, quantity) {
        if (!id.trim() || !Number.isSafeInteger(quantity) || quantity <= 0) {
            throw new Error('Invalid reservation');
        }
        const existing = this.reservations.get(id);
        if (existing) {
            if (existing.material !== material || existing.quantity !== quantity) {
                throw new Error('Reservation ID already used for different materials');
            }
            return true;
        }
        if (this.view(material).available < quantity)
            return false;
        this.reservations.set(id, { material, quantity });
        return true;
    }
    withdraw(id, material, quantity) {
        const reservation = this.reservations.get(id);
        if (!reservation || reservation.material !== material || reservation.quantity !== quantity) {
            return false;
        }
        if (this.stock[material] < quantity)
            throw new Error('Reservation exceeds stock');
        this.stock[material] -= quantity;
        this.reservations.delete(id);
        return true;
    }
    deposit(material, quantity) {
        const total = this.stock[material] + quantity;
        if (!Number.isSafeInteger(quantity) || quantity <= 0 || !Number.isSafeInteger(total)) {
            throw new Error('Invalid deposit');
        }
        this.stock[material] = total;
    }
    release(id) {
        return this.reservations.delete(id);
    }
}
