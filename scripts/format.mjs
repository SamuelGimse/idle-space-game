import {
  error,
} from 'node:console';
import {
  createHash,
} from 'node:crypto';
import {
  glob,
  readFile,
  writeFile,
} from 'node:fs/promises';
import {
  default as process,
} from 'node:process';

import {
  ESLint,
} from 'eslint';
import {
  format,
  resolveConfig,
} from 'prettier';

const writeChanges = process.argv.includes('--write');
const layout = new ESLint({ fix: true, fixTypes: ['layout'] });

async function formatSource(path, original) {
  const options = await resolveConfig(path);
  const formatted = await format(original, { ...options, filepath: path });

  if (!/\.(?:[cm]?js|ts|vue)$/.test(path)) {
    return formatted;
  }

  // Prettier folds short imports. Apply the project's multiline layout last.
  const [result] = await layout.lintText(formatted, { filePath: path });
  return result.output ?? formatted;
}

async function checkSource(path) {
  const original = await readFile(path, 'utf8');
  const formatted = await formatSource(path, original);
  if (original === formatted) {
    return;
  }

  if (writeChanges) {
    await writeFile(path, formatted);
    return;
  }

  error('Run npm run format for', path);
  process.exitCode = 1;
}

// Published builds and recovered graphics are immutable byte-for-byte artifacts,
// not editable source. Validate their original Git blob hashes instead of
// rewriting them with Prettier. Updating a release requires explicit review.
const immutableArtifacts = {
  'docs/flight-v2-survival.html': '65dac3daabebdc345f3471d670808c091f5f9855',
  'docs/flight-v2.html': '5c4775ab7ccc0ec8bb8c4623a9aac631511b6699',
  'docs/game-feel-playtest.html': '2dc456be5f06c0a1875e410e59bbd6cdbdb106d6',
  'docs/starter-deck.html': '1f0122ea784c16a81074675d8311803aad9cca70',
  'docs/starter-deck-v3.html': 'e8402abff73c7670213c9d9e1b87442ee0378c45',
  'docs/candidate.html': 'e955a1037c11e5dc06675f1a43b3bec5ca7a47aa',
  'docs/42e-meals.html': '8950cc33948829828f2340b1f20aad94e44506e0',
  'docs/index.html': '50b782823727bb5e69f3ef2c82278f5f2eba3ec6',
  'docs/legacy.html': '78584222e6dd46fd095ec1f1cf43f3e39ce89c06',
  'docs/characters/assets/Review.html': '214e246fa1a4e9692d11f3901f573767bfb12182',
  'docs/characters/assets/actions.json': '4baf017e5a4c9f361f8711119ec0f5549a687fa1',
  'docs/characters/assets/sprites.json': '5cc04f9e5723111792653fe410ff5c98648c0f5a',
  'docs/design/assets/art-v2.1/Idle-Space-Art-Book.html':
    '24bcc14cd32d8353f1bd412e959814601df039d5',
  'docs/characters/assets/walk-approved.png': 'e7433bc70fb7231ca6660d117e9814201755af09',
  'docs/characters/assets/action-drafts.png': '6bccc35507d44a8b3628db9d71036eedaacaba9b',
  'docs/design/assets/art-v2.1/atlas.png': '2597fa1ad27daec3045b3b25e14b14d44081fa2a',
};

for (const [path, expected] of Object.entries(immutableArtifacts)) {
  const bytes = await readFile(path);
  const actual = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
  if (actual !== expected) {
    error('Unexpected change to immutable artifact:', path);
    process.exitCode = 1;
  }
}

const patterns = ['**/*.{js,mjs,ts,vue,css,html,json}', '.prettierrc.json'];
const exclude = [
  'node_modules/**',
  'dist/**',
  'coverage/**',
  'qa-output/**',
  'package-lock.json',
  'Idle-Space-Game-Steg-*.html',
  ...Object.keys(immutableArtifacts),
];
for await (const path of glob(patterns, { exclude })) {
  await checkSource(path);
}
