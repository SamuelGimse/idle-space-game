import {
  error,
} from 'node:console';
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

const patterns = ['**/*.{js,mjs,ts,vue,css,html,json}', '.prettierrc.json'];
const exclude = [
  'node_modules/**',
  'dist/**',
  'coverage/**',
  'package-lock.json',
  'Idle-Space-Game-Steg-*.html',
];
for await (const path of glob(patterns, { exclude })) {
  await checkSource(path);
}
