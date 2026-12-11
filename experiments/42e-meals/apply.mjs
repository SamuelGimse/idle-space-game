import {
    readFile,
    writeFile,
} from 'node:fs/promises';
import {
    resolve,
} from 'node:path';
import {
    pathToFileURL,
} from 'node:url';

const prefix = 'data:text/javascript;base64,';
const importMapPattern = /(<script type="importmap">)([\s\S]*?)(<\/script>)/;
const changes = {
    'sim/domesticFood.ts': [
        [
            'import { stationFor, } from \'@game/content/home.ts\';',
            'import { stationFor, } from \'@game/content/home.ts\';\nimport {\n    DomesticMeals,\n} from \'@game/sim/domesticMeals.ts\';',
        ],
        [
            '        this.active = ship.layoutId === \'home-v4\';',
            '        this.active = ship.layoutId === \'home-v4\';\n        this.meals = new DomesticMeals(this, stationFor);',
        ],
        [
            'this.tomatoes < fridgeCapacity',
            'this.tomatoes + this.meals.held(\'tomato\') < fridgeCapacity',
        ],
        [
            'if (this.tomatoes >= fridgeCapacity)',
            'if (this.tomatoes + this.meals.held(\'tomato\') >= fridgeCapacity)',
        ],
        [
            '!powered || this.cultured >= cultureCapacity',
            '!powered || this.cultured + this.meals.held(\'cultured\') >= cultureCapacity',
        ],
        [
            '&& this.cultured < cultureCapacity) {',
            '&& this.cultured + this.meals.held(\'cultured\') < cultureCapacity) {',
        ],
        [
            'if (this.cultured >= cultureCapacity)\n            this.progress = 0;',
            'if (this.cultured + this.meals.held(\'cultured\') >= cultureCapacity)\n            this.progress = 0;',
        ],
        [
            'this.cultured >= cultureCapacity ? \'Tray full\'',
            'this.cultured + this.meals.held(\'cultured\') >= cultureCapacity ? \'Tray full\'',
        ],
        [
            'this.cultured < cultureCapacity ? cultureWatts',
            'this.cultured + this.meals.held(\'cultured\') < cultureCapacity ? cultureWatts',
        ],
        [
            '            progress: this.progress,\n        };',
            '            progress: this.progress,\n            meals: this.meals.snapshot(),\n        };',
        ],
        [
            '        this.tomatoes = saved.tomatoes;',
            '        this.meals.restore(saved.meals);\n        if (saved.tomatoes + Number(saved.carrying) + this.meals.held(\'tomato\') > fridgeCapacity ||\n            saved.cultured + this.meals.held(\'cultured\') > cultureCapacity ||\n            (saved.cultured + this.meals.held(\'cultured\') === cultureCapacity && saved.progress !== 0)) {\n            throw new Error(\'Invalid reserved meal capacity\');\n        }\n        this.tomatoes = saved.tomatoes;',
        ],
    ],
    'sim/crewDirector.ts': [
        [
            'harvest = () => true) {',
            'harvest = () => true, meals = null, mayEat = () => true) {',
        ],
        [
            '        this.harvest = harvest;',
            '        this.harvest = harvest;\n        this.meals = meals;\n        this.mayEat = mayEat;',
        ],
        [
            '        this.child?.tick(delta);\n        if (this.phase !== \'work\') {',
            '        this.child?.tick(delta);\n        if (this.meals?.active && this.phase === \'work\') {\n            this.meals.advance(delta, this.elapsed, this.travel, this.child);\n            return;\n        }\n        if (this.phase !== \'work\') {',
        ],
        [
            '        this.activeJob.order = {\n            ...this.activeJob.order,\n            progressSeconds: Math.min(definition.duration, this.activeJob.order.progressSeconds + delta),',
            '        const productive = definition.effect !== \'family\' && [\'manual\', \'maintenance\', \'harvest\'].includes(this.activeJob.source);\n        const multiplier = productive ? (this.meals?.multiplier(\'callum\', this.elapsed) ?? 1) : 1;\n        this.activeJob.order = {\n            ...this.activeJob.order,\n            progressSeconds: Math.min(definition.duration, this.activeJob.order.progressSeconds + delta * multiplier),',
        ],
        [
            '        if (phase !== \'work\') {\n            if (phase === \'sleep\') {',
            '        if (this.meals?.active && (phase !== \'work\' || this.childPhase === \'sleep\' || !this.mayEat() ||\n            !this.meals.canContinue(this.minute, this.elapsed, this.travel, this.child))) {\n            this.meals.cancel(this.travel, this.child, this.elapsed);\n        }\n        if (phase !== \'work\') {\n            if (phase === \'sleep\') {',
        ],
        [
            '        if (this.prioritizeExternal()) {',
            '        if (this.meals?.active) {\n            this.meals.resume(this.travel, this.child);\n            return;\n        }\n        if (this.meals && !this.activeTransport && this.childPhase !== \'sleep\' && this.mayEat()) {\n            const offer = this.meals.offer(this.minute, this.elapsed, this.travel, this.child);\n            if (offer) {\n                this.suspendJob();\n                this.meals.begin(offer, this.travel, this.child);\n                return;\n            }\n        }\n        if (this.prioritizeExternal()) {',
        ],
        [
            '        if (this.family.active)\n            return;\n        if (this.childPhase',
            '        if (this.family.active || this.meals?.active)\n            return;\n        if (this.childPhase',
        ],
        [
            'this.nextChildChoice = this.elapsed + 18;',
            'this.nextChildChoice = this.elapsed + 18 * (this.meals?.multiplier(\'ellie\', this.elapsed) ?? 1);',
        ],
        [
            '        if (this.phase !== \'work\' || this.activeTransport)\n            return;',
            '        if (this.phase !== \'work\' || this.activeTransport || this.meals?.active)\n            return;',
        ],
    ],
    'sim/ellieRoutine.ts': [
        [
            '    wash: { id: \'wash\',',
            '    childStool: { id: \'childStool\', tiles: [], facing: \'south\' },\n    wash: { id: \'wash\',',
        ],
        [
            '            case \'garden\': return \'Tending her plants\';',
            '            case \'childStool\': return \'At the dining table\';\n            case \'garden\': return \'Tending her plants\';',
        ],
        [
            '    destination(id) {\n        const room',
            '    destination(id) {\n        if (id === \'childStool\') {\n            const station = stationFor(id, this.travel.ship);\n            if (!station) {\n                throw new Error(\'Missing dining stool\');\n            }\n            return station;\n        }\n        const room',
        ],
    ],
    'sim/session.ts': [
        [
            '() => this.food.harvest());',
            '() => this.food.harvest(), this.food.meals, () => !this.callumCargo && !this.food.carryingHarvest && !this.systems.manualRequested);',
        ],
        [
            '        return this.food.readout(this.foodPowered);',
            '        return { ...this.food.readout(this.foodPowered), meals: this.food.meals.readout(this.director.elapsedMinutes) };',
        ],
        [
            '        if (this.travel.active?.id === \'food-delivery\')\n            return \'Delivering garden food to the refrigerator\';',
            '        if (this.travel.active?.id === \'food-delivery\')\n            return \'Delivering garden food to the refrigerator\';\n        if (this.food.meals.active)\n            return this.food.meals.readout(this.director.elapsedMinutes).state;',
        ],
        [
            '            food.tomatoes,\n            food.cultured,',
            '            food.tomatoes,\n            food.cultured,\n            food.meals,',
        ],
    ],
    'preview/main.ts': [
        [
            '        container.append(block(\'small\', \'Automatic meals and food bonuses are planned.\'));',
            '        const meals = food.meals;\n        container.append(\n            block(\'div\', meals.state),\n            block(\'small\', `Served: Callum ${meals.consumed.callum} · Ellie ${meals.consumed.ellie}`),\n            block(\'small\', `Held for meals: ${meals.heldTomatoes} garden / ${meals.heldCultured} cultured`),\n            block(\'small\', `Callum work bonus: +${Math.round((meals.callumBonus - 1) * 100)}% · Ellie activity bonus: +${Math.round((meals.ellieBonus - 1) * 100)}%`),\n        );',
        ],
    ],
};

function replaceOnce(source, before, after) {
    const count = source.split(before).length - 1;
    if (count !== 1) {
        throw new Error(`Expected one exact anchor; found ${count}: ${before.slice(0, 100)}`);
    }
    return source.replace(before, () => after);
}

export function patchHtml(source, mealModule) {
    const match = importMapPattern.exec(source);
    if (!match) {
        throw new Error('Offline import map not found');
    }
    const mapping = JSON.parse(match[2]);
    const imports = mapping.imports;
    const mealKey = '@game/sim/domesticMeals.ts';
    if (Object.hasOwn(imports, mealKey)) {
        throw new Error('Meal patch already installed');
    }
    for (const [name, replacements] of Object.entries(changes)) {
        const key = `@game/${name}`;
        if (!imports[key]?.startsWith(prefix)) {
            throw new Error(`Missing or unexpected module: ${key}`);
        }
        let moduleSource = Buffer.from(imports[key].slice(prefix.length), 'base64').toString('utf8');
        for (const [before, after] of replacements) {
            moduleSource = replaceOnce(moduleSource, before, after);
        }
        imports[key] = prefix + Buffer.from(moduleSource, 'utf8').toString('base64');
    }
    imports[mealKey] = prefix + Buffer.from(mealModule, 'utf8').toString('base64');
    return source.slice(0, match.index) + match[1] + JSON.stringify(mapping) + match[3] +
        source.slice(match.index + match[0].length);
}

export function patchAnchors() {
    return Object.fromEntries(Object.entries(changes).map(([name, pairs]) => [name, pairs.map(([before]) => before)]));
}

async function main() {
    const [sourcePath, outputPath = 'game42e-meals.html'] = process.argv.slice(2);
    if (!sourcePath || resolve(sourcePath) === resolve(outputPath)) {
        throw new Error('Usage: node apply.mjs game42d.html game42e-meals.html (new output file)');
    }
    const source = await readFile(sourcePath, 'utf8');
    const mealModule = await readFile(new URL('./domesticMeals.mjs', import.meta.url), 'utf8');
    const result = patchHtml(source, mealModule);
    await writeFile(outputPath, result, { encoding: 'utf8', flag: 'wx' });
    process.stdout.write(`Created ${outputPath}; original unchanged. Browser verification still required.\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    main().catch((error) => {
        process.stderr.write(`Patch not applied: ${error.message}\n`);
        process.exitCode = 1;
    });
}
