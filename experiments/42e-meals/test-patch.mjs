import {
    deepEqual,
    equal,
    ok,
    throws,
} from 'node:assert/strict';
import {
    readFile,
} from 'node:fs/promises';
import {
    test,
} from 'node:test';
import {
    patchAnchors,
    patchHtml,
} from './apply.mjs';

const prefix = 'data:text/javascript;base64,';
const moduleSource = await readFile(new URL('./domesticMeals.mjs', import.meta.url), 'utf8');

function encoded(source) {
    return prefix + Buffer.from(source, 'utf8').toString('base64');
}

function fixture() {
    const imports = Object.fromEntries(Object.entries(patchAnchors()).map(([name, anchors]) => [
        `@game/${name}`,
        encoded(anchors.join('\n/* separator */\n')),
    ]));
    imports['@game/assets/unchanged.ts'] = encoded('export const original = true;');
    return { imports };
}

function html(mapping) {
    return '<!doctype html><html><script type="importmap">' + JSON.stringify(mapping) +
        '</script><p>Existing markup</p></html>';
}

function importsFrom(source) {
    return JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(source)[1]).imports;
}

test('patch changes only the five target modules, adds meal service and preserves markup', () => {
    const mapping = fixture();
    const input = html(mapping);
    const output = patchHtml(input, moduleSource);
    const imports = importsFrom(output);
    equal(imports['@game/assets/unchanged.ts'], mapping.imports['@game/assets/unchanged.ts']);
    equal(imports['@game/sim/domesticMeals.ts'], encoded(moduleSource));
    for (const name of Object.keys(patchAnchors())) {
        ok(imports[`@game/${name}`] !== mapping.imports[`@game/${name}`]);
    }
    ok(output.endsWith('</script><p>Existing markup</p></html>'));
    deepEqual(importsFrom(input), mapping.imports);
});

test('patch rejects already patched HTML', () => {
    const input = html(fixture());
    const output = patchHtml(input, moduleSource);
    throws(() => patchHtml(output, moduleSource), /already installed/);
});

test('patch rejects an unexpected source version or duplicate anchor', () => {
    const mapping = fixture();
    const name = 'sim/domesticFood.ts';
    const key = `@game/${name}`;
    const anchors = patchAnchors()[name];
    mapping.imports[key] = encoded(anchors.slice(1).join('\n/* separator */\n'));
    throws(() => patchHtml(html(mapping), moduleSource), /Expected one exact anchor; found 0/);
    mapping.imports[key] = encoded([...anchors, anchors[0]].join('\n/* separator */\n'));
    throws(() => patchHtml(html(mapping), moduleSource), /Expected one exact anchor; found 2/);
});
