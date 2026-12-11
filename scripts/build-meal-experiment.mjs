import {
  Buffer,
} from 'node:buffer';
import {
  readFile,
  writeFile,
} from 'node:fs/promises';
import {
  URL,
} from 'node:url';

import {
  patchHtml,
} from '../experiments/42e-meals/apply.mjs';

const importMapPattern = /(<script type="importmap">)([\s\S]*?)(<\/script>)/;
const prefix = 'data:text/javascript;base64,';

function replaceOnce(source, before, after) {
  if (source.split(before).length !== 2) {
    throw new Error('Unexpected build anchor: ' + before);
  }
  return source.replace(before, () => after);
}

const source = await readFile(new URL('../docs/index.html', import.meta.url), 'utf8');
const mealModule = await readFile(
  new URL('../experiments/42e-meals/domesticMeals.mjs', import.meta.url),
  'utf8',
);
const patched = patchHtml(source, mealModule);
const match = patched.match(importMapPattern);

if (!match) {
  throw new Error('Missing patched import map');
}

const mapping = JSON.parse(match[2]);
const saveKey = '@game/sim/saveSlot.ts';
const saveUrl = mapping.imports[saveKey];

if (typeof saveUrl !== 'string' || !saveUrl.startsWith(prefix)) {
  throw new Error('Missing save module');
}

const saveModule = Buffer.from(saveUrl.slice(prefix.length), 'base64').toString('utf8');
const replacements = [
  [
    'const databaseName = \'idle-space-game\';',
    'const databaseName = \'idle-space-game-42e-meals\';',
  ],
  [
    'const journalKey = \'idle-space-game:home-checkpoint-v1\';',
    'const journalKey = \'idle-space-game:42e-meals:home-checkpoint-v1\';',
  ],
  [
    'const writerLock = \'idle-space-game:home-writer\';',
    'const writerLock = \'idle-space-game:42e-meals:home-writer\';',
  ],
];
const isolatedSave = replacements.reduce(
  (module, [before, after]) => replaceOnce(module, before, after),
  saveModule,
);

mapping.imports[saveKey] = prefix + Buffer.from(isolatedSave, 'utf8').toString('base64');

const isolated = patched.replace(importMapPattern, () =>
  match[1] + JSON.stringify(mapping) + match[3]);
const output = replaceOnce(
  isolated,
  '<title>Idle Space · Operations</title>',
  '<title>Idle Space · 42e Meal Experiment</title>',
);

await writeFile(new URL('../docs/42e-meals.html', import.meta.url), output, 'utf8');
