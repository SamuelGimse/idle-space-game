import {
    deepEqual,
    equal,
    ok,
    throws,
} from 'node:assert/strict';
import {
    test,
} from 'node:test';
import {
    DomesticMeals,
} from './domesticMeals.mjs';

const points = {
    foodFridge: { x: 1, y: 1 },
    foodCultivator: { x: 2, y: 1 },
    diningChair: { x: 3, y: 1 },
    childStool: { x: 4, y: 1 },
    garden: { x: 5, y: 1 },
};

function stationFor(id) {
    return points[id] ? { id, tiles: [points[id]], facing: 'south' } : null;
}

function journey() {
    return {
        ship: {},
        active: null,
        position: { x: 0, y: 0 },
        state: 'idle',
        yielded: false,
        blocked: new Set(),
        canReach(target) {
            return !this.blocked.has(target.id);
        },
        go(target) {
            this.active = target;
            this.state = 'walking';
        },
        arrive() {
            this.position = { ...this.active.tiles[0] };
            this.state = 'arrived';
        },
        cancel() {
            this.active = null;
            this.state = 'idle';
        },
    };
}

function fixture(tomatoes = 1, cultured = 2) {
    const food = { active: true, tomatoes, cultured };
    const travel = journey();
    const child = {
        travel: journey(),
        goal: 'garden',
        get arrived() {
            return this.travel.state === 'arrived';
        },
        canReach(id) {
            return this.travel.canReach(stationFor(id));
        },
        setActivity(id) {
            if (this.goal !== id) {
                this.goal = id;
                this.travel.go(stationFor(id));
            }
        },
    };
    const meals = new DomesticMeals(food, stationFor);
    return { food, travel, child, meals };
}

function begin({ meals, travel, child }, minute = 421, elapsed = 1) {
    const offer = meals.offer(minute, elapsed, travel, child);
    ok(offer);
    meals.begin(offer, travel, child);
}

function pickup({ meals, travel, child }, elapsed = 2) {
    travel.arrive();
    meals.advance(0.1, elapsed, travel, child);
}

function eat({ meals, travel, child }, elapsed = 10) {
    travel.arrive();
    if (child.goal === 'childStool') {
        child.travel.arrive();
    }
    meals.advance(5, elapsed, travel, child);
}

test('garden food comes first; mixed meal requires two physical pickups', () => {
    const f = fixture();
    begin(f);
    equal(f.travel.active.id, 'meal:foodFridge');
    equal(f.food.tomatoes, 1);
    f.meals.advance(10, 2, f.travel, f.child);
    equal(f.food.tomatoes, 1);
    pickup(f);
    equal(f.food.tomatoes, 0);
    equal(f.meals.held('tomato'), 1);
    equal(f.travel.active.id, 'meal:foodCultivator');
    pickup(f);
    equal(f.food.cultured, 1);
    equal(f.meals.held('cultured'), 1);
    equal(f.travel.active.id, 'meal:diningChair');
    equal(f.meals.multiplier('ellie', 4), 1);
    eat(f);
    deepEqual(f.meals.consumed, { ellie: 1, callum: 1 });
    equal(f.meals.multiplier('ellie', 10), 1.1);
    equal(f.meals.multiplier('callum', 10), 1.05);
    equal(f.meals.multiplier('ellie', 70), 1);
    equal(f.meals.active, false);
    equal(f.meals.held('tomato'), 0);
});

test('no eating if Ellie is walking, yielded, or not at her actual stool', () => {
    const f = fixture(2, 0);
    begin(f);
    pickup(f);
    f.travel.arrive();
    f.meals.advance(10, 3, f.travel, f.child);
    equal(f.meals.order.progress, 0);
    f.child.travel.arrive();
    f.child.travel.yielded = true;
    f.meals.advance(10, 4, f.travel, f.child);
    equal(f.meals.order.progress, 0);
    f.child.travel.yielded = false;
    f.child.travel.position = { x: 99, y: 99 };
    f.meals.advance(10, 5, f.travel, f.child);
    equal(f.meals.order.progress, 0);
    eat(f);
    deepEqual(f.meals.consumed, { ellie: 1, callum: 1 });
});

test('one portion serves Ellie first; Callum can eat later in the same slot', () => {
    const f = fixture(1, 0);
    begin(f);
    pickup(f);
    eat(f);
    deepEqual(f.meals.consumed, { ellie: 1, callum: 0 });
    equal(f.meals.offer(430, 11, f.travel, f.child), null);
    f.food.cultured = 1;
    begin(f, 430, 12);
    pickup(f, 13);
    eat(f, 18);
    deepEqual(f.meals.consumed, { ellie: 1, callum: 1 });
    f.food.cultured = 2;
    equal(f.meals.offer(431, 20, f.travel, f.child), null);
});

test('cancel after pickup refunds once and grants no bonus', () => {
    const f = fixture(1, 2);
    begin(f);
    pickup(f);
    pickup(f);
    equal(f.food.tomatoes, 0);
    equal(f.food.cultured, 1);
    f.meals.cancel(f.travel, f.child, 4);
    f.meals.cancel(f.travel, f.child, 4);
    equal(f.food.tomatoes, 1);
    equal(f.food.cultured, 2);
    equal(f.meals.multiplier('callum', 4), 1);
    equal(f.meals.offer(424, 4.5, f.travel, f.child), null);
    ok(f.meals.offer(425, 5, f.travel, f.child));
});

test('save/load with held food preserves all portions and progress', () => {
    const f = fixture(1, 2);
    begin(f);
    pickup(f);
    pickup(f);
    f.travel.arrive();
    f.child.travel.arrive();
    f.meals.advance(2, 4, f.travel, f.child);
    const saved = f.meals.snapshot();
    const restored = fixture(f.food.tomatoes, f.food.cultured);
    restored.meals.restore(saved);
    restored.meals.resume(restored.travel, restored.child);
    equal(restored.meals.held('tomato'), 1);
    equal(restored.meals.held('cultured'), 1);
    equal(restored.meals.order.progress, 2);
    restored.travel.arrive();
    restored.child.travel.arrive();
    restored.meals.advance(3, 7, restored.travel, restored.child);
    deepEqual(restored.meals.consumed, { ellie: 1, callum: 1 });
    equal(restored.food.tomatoes, 0);
    equal(restored.food.cultured, 1);
    restored.meals.advance(5, 8, restored.travel, restored.child);
    deepEqual(restored.meals.consumed, { ellie: 1, callum: 1 });
});

test('save/load rejects duplicate recipients, invalid source and completed active order', () => {
    const f = fixture(2, 0);
    begin(f);
    pickup(f);
    const saved = f.meals.snapshot();
    const duplicate = JSON.parse(JSON.stringify(saved));
    duplicate.order.diners = ['ellie', 'ellie'];
    throws(() => f.meals.restore(duplicate));
    const badSource = JSON.parse(JSON.stringify(saved));
    badSource.order.plates[0].source = 'ironBar';
    throws(() => f.meals.restore(badSource));
    const completed = JSON.parse(JSON.stringify(saved));
    completed.served[0] = 1;
    throws(() => f.meals.restore(completed));
    deepEqual(f.meals.snapshot(), saved);
});

test('old saves default to empty meal history, and legacy stays inactive', () => {
    const f = fixture();
    f.meals.restore(undefined);
    deepEqual(f.meals.consumed, { ellie: 0, callum: 0 });
    equal(f.meals.active, false);
    f.food.active = false;
    equal(f.meals.offer(421, 1, f.travel, f.child), null);
});

test('blocked access falls back to reachable food; closed routes stop progress', () => {
    const f = fixture(1, 2);
    f.travel.blocked.add('meal:foodFridge');
    begin(f);
    equal(f.travel.active.id, 'meal:foodCultivator');
    f.travel.state = 'blocked';
    equal(f.meals.canContinue(421, 1, f.travel, f.child), false);
    f.meals.cancel(f.travel, f.child, 1);
    equal(f.food.cultured, 2);
});

test('new day opens fresh meal slots, clock rewind cannot double-feed within the day', () => {
    const f = fixture(2, 2);
    begin(f);
    pickup(f);
    eat(f);
    equal(f.meals.offer(421, 20, f.travel, f.child), null);
    ok(f.meals.offer(670, 250, f.travel, f.child));
    ok(f.meals.offer(421, 1441, f.travel, f.child));
});

test('meal cannot continue beyond its own window or after midnight', () => {
    const f = fixture();
    begin(f);
    equal(f.meals.canContinue(539, 119, f.travel, f.child), true);
    equal(f.meals.canContinue(540, 120, f.travel, f.child), false);
    equal(f.meals.canContinue(421, 1441, f.travel, f.child), false);
});
