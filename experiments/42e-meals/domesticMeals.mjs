const dayMinutes = 1440;
const mealWindows = [
    { start: 420, end: 540, label: 'Breakfast' },
    { start: 660, end: 750, label: 'Lunch' },
    { start: 960, end: 1050, label: 'Dinner' },
];
const recipients = ['ellie', 'callum'];
const sources = ['tomato', 'cultured'];
const sourceStations = {
    tomato: 'foodFridge',
    cultured: 'foodCultivator',
};
const seatStation = 'diningChair';
const childStation = 'childStool';
const eatingSeconds = 5;
const bonusMinutes = 60;
const bonusFactors = {
    tomato: 1.1,
    cultured: 1.05,
};

function mealSlot(minute) {
    return mealWindows.findIndex((window) => minute >= window.start && minute < window.end);
}

function mealDay(elapsed) {
    return Math.floor((elapsed + 420) / dayMinutes);
}

function bitFor(recipient) {
    return 1 << recipients.indexOf(recipient);
}

function arrived(travel, destination) {
    return destination && travel.active?.id === destination.id &&
        travel.state === 'arrived' && !travel.yielded &&
        destination.tiles.some((point) => point.x === travel.position.x && point.y === travel.position.y);
}

function validCount(value) {
    return Number.isSafeInteger(value) && value >= 0;
}

function validBonus(bonus) {
    return bonus === null || (bonus && sources.includes(bonus.source) &&
        Number.isFinite(bonus.until) && bonus.until >= 0);
}

export class DomesticMeals {
    constructor(food, stationFor) {
        this.food = food;
        this.stationFor = stationFor;
        this.day = 0;
        this.served = [0, 0, 0];
        this.order = null;
        this.retryAt = 0;
        this.bonuses = { ellie: null, callum: null };
        this.consumed = { ellie: 0, callum: 0 };
    }

    get active() {
        return this.order !== null;
    }

    held(source) {
        return this.order?.plates.filter((plate) => plate.source === source).length ?? 0;
    }

    available(source) {
        return source === 'tomato' ? this.food.tomatoes : this.food.cultured;
    }

    setStock(source, amount) {
        if (source === 'tomato') {
            this.food.tomatoes = amount;
        } else {
            this.food.cultured = amount;
        }
    }

    destination(stationId, travel) {
        const station = this.stationFor(stationId, travel.ship);
        return station ? { ...station, id: `meal:${stationId}` } : null;
    }

    nextSource(travel) {
        return sources.find((source) => {
            const destination = this.destination(sourceStations[source], travel);
            return this.available(source) > 0 && destination && travel.canReach(destination);
        });
    }

    offer(minute, elapsed, travel, child) {
        if (!this.food.active || this.active || !child || elapsed < this.retryAt) {
            return null;
        }
        const day = mealDay(elapsed);
        if (day !== this.day) {
            this.day = day;
            this.served = [0, 0, 0];
        }
        const slot = mealSlot(minute);
        const available = this.food.tomatoes + this.food.cultured;
        if (slot < 0 || available === 0 || this.served[slot] === 3) {
            return null;
        }
        const pending = recipients.filter((recipient) => !(this.served[slot] & bitFor(recipient)));
        const diners = pending.slice(0, available);
        const chair = this.destination(seatStation, travel);
        const source = this.nextSource(travel);
        if (!source || !chair || !travel.canReach(chair) ||
            (diners.includes('ellie') && !child.canReach(childStation))) {
            this.retryAt = elapsed + 1;
            return null;
        }
        return { slot, diners, plates: [], target: sourceStations[source], progress: 0 };
    }

    begin(offer, travel, child) {
        this.order = offer;
        this.resume(travel, child);
    }

    canContinue(minute, elapsed, travel, child) {
        return this.active && this.day === mealDay(elapsed) &&
            this.order.slot === mealSlot(minute) &&
            travel.state !== 'blocked' &&
            (!this.order.diners.includes('ellie') || child?.travel.state !== 'blocked');
    }

    resume(travel, child) {
        if (!this.order) {
            return;
        }
        const target = this.destination(this.order.target, travel);
        if (target && travel.active?.id !== target.id) {
            travel.go(target);
        }
        if (this.order.diners.includes('ellie')) {
            child.setActivity(childStation);
        }
    }

    release(travel, child) {
        this.order = null;
        if (travel.active?.id.startsWith('meal:')) {
            travel.cancel();
        }
        if (child?.goal === childStation) {
            child.setActivity('garden');
        }
    }

    cancel(travel, child, elapsed) {
        if (!this.order) {
            return;
        }
        for (const source of sources) {
            this.setStock(source, this.available(source) + this.held(source));
        }
        this.release(travel, child);
        this.retryAt = elapsed + 1;
    }

    collect(source, travel, child, elapsed) {
        const order = this.order;
        const remaining = order.diners.slice(order.plates.length);
        const count = Math.min(this.available(source), remaining.length);
        for (const recipient of remaining.slice(0, count)) {
            order.plates.push({ recipient, source });
        }
        this.setStock(source, this.available(source) - count);
        const next = order.plates.length < order.diners.length ? this.nextSource(travel) : undefined;
        if (next) {
            order.target = sourceStations[next];
        } else if (order.plates.length) {
            order.diners = order.plates.map((plate) => plate.recipient);
            order.target = seatStation;
        } else {
            this.cancel(travel, child, elapsed);
            return;
        }
        this.resume(travel, child);
    }

    advance(delta, elapsed, travel, child) {
        const order = this.order;
        if (!order || !Number.isFinite(delta) || delta <= 0) {
            return;
        }
        if (!arrived(travel, this.destination(order.target, travel))) {
            return;
        }
        if (order.target !== seatStation) {
            const source = sources.find((item) => sourceStations[item] === order.target);
            this.collect(source, travel, child, elapsed);
            return;
        }
        const stool = this.stationFor(childStation, child?.travel.ship);
        if (order.diners.includes('ellie') &&
            (child.goal !== childStation || !arrived(child.travel, stool))) {
            return;
        }
        order.progress = Math.min(eatingSeconds, order.progress + delta);
        if (order.progress < eatingSeconds - 1e-8) {
            return;
        }
        for (const plate of order.plates) {
            const { recipient, source } = plate;
            this.served[order.slot] |= bitFor(recipient);
            this.consumed[recipient]++;
            this.bonuses[recipient] = { source, until: elapsed + bonusMinutes };
        }
        this.release(travel, child);
    }

    multiplier(recipient, elapsed) {
        const bonus = this.bonuses[recipient];
        return bonus && elapsed < bonus.until ? bonusFactors[bonus.source] : 1;
    }

    readout(elapsed) {
        const order = this.order;
        const label = order ? mealWindows[order.slot].label : 'No active meal';
        const state = !order ? label : order.target === seatStation ? `${label} · Serving meal` : `${label} · Collecting food`;
        return {
            state,
            heldTomatoes: this.held('tomato'),
            heldCultured: this.held('cultured'),
            consumed: { ...this.consumed },
            callumBonus: this.multiplier('callum', elapsed),
            ellieBonus: this.multiplier('ellie', elapsed),
        };
    }

    snapshot() {
        return JSON.parse(JSON.stringify({
            day: this.day,
            served: this.served,
            order: this.order,
            retryAt: this.retryAt,
            bonuses: this.bonuses,
            consumed: this.consumed,
        }));
    }

    restore(saved) {
        const state = saved ?? new DomesticMeals(this.food, this.stationFor).snapshot();
        const { day, served, order, retryAt, bonuses, consumed } = state;
        if (!validCount(day) || !Array.isArray(served) || served.length !== mealWindows.length ||
            !served.every((mask) => Number.isSafeInteger(mask) && mask >= 0 && mask <= 3) ||
            !Number.isFinite(retryAt) || retryAt < 0 ||
            !recipients.every((recipient) => validBonus(bonuses?.[recipient]) && validCount(consumed?.[recipient]))) {
            throw new Error('Invalid saved meals');
        }
        if (order !== null) {
            const { slot, diners, plates, target, progress } = order;
            if (!validCount(slot) || slot >= mealWindows.length || !Array.isArray(diners) ||
                !diners.length || diners.length > recipients.length || new Set(diners).size !== diners.length ||
                !diners.every((recipient) => recipients.includes(recipient) && !(served[slot] & bitFor(recipient))) ||
                !Array.isArray(plates) || plates.length > diners.length ||
                !plates.every((plate, index) => plate && plate.recipient === diners[index] && sources.includes(plate.source)) ||
                ![...Object.values(sourceStations), seatStation].includes(target) ||
                !Number.isFinite(progress) || progress < 0 || progress >= eatingSeconds ||
                (target === seatStation ? plates.length !== diners.length : progress !== 0 || plates.length >= diners.length)) {
                throw new Error('Invalid saved meal order');
            }
        }
        const detached = JSON.parse(JSON.stringify(state));
        this.day = detached.day;
        this.served = detached.served;
        this.order = detached.order;
        this.retryAt = detached.retryAt;
        this.bonuses = detached.bonuses;
        this.consumed = detached.consumed;
    }
}
