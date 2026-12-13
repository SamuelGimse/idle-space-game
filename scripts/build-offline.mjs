import {
  Buffer,
} from 'node:buffer';
import {
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import {
  join,
  posix,
} from 'node:path';

import {
  default as typescript,
} from 'typescript';

const root = new URL('../src/', import.meta.url);
function files(directory) {
  return readdirSync(new URL(directory + '/', root), { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name).replaceAll('\\', '/');
    return entry.isDirectory() ? files(path) : [path];
  });
}
const approvedCrewAtlas = '../docs/characters/assets/walk-approved.png';
const approvedCrewAsset = approvedCrewAtlas + '?inline';
const paths = [
  ...['assets', 'content', 'render', 'sim', 'preview', 'platform'].flatMap(files),
  '../docs/characters/assets/sprites.json',
  '../docs/design/Idle_Space_Ship_Systems_v0.2.json',
];
const imports = {};
const assets = Object.fromEntries(
  paths
    .filter((path) => path.endsWith('.png'))
    .map((path) => [
      '../' + path,
      'data:image/png;base64,' + readFileSync(new URL(path, root)).toString('base64'),
    ]),
);
function moduleUrl(code) {
  return 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
}
for (const path of paths.filter((entry) => entry.endsWith('.svg'))) {
  const url = 'data:image/svg+xml;base64,' + readFileSync(new URL(path, root)).toString('base64');
  imports['@game/' + path] = moduleUrl('export default ' + JSON.stringify(url) + ';');
}
const crewData =
  'data:image/png;base64,' + readFileSync(new URL(approvedCrewAtlas, root)).toString('base64');
imports['@game/' + approvedCrewAsset] = moduleUrl(
  'export default ' + JSON.stringify(crewData) + ';',
);
for (const path of paths.filter((entry) => entry.endsWith('.ts') || entry.endsWith('.json'))) {
  let source = readFileSync(new URL(path, root), 'utf8');
  if (path === 'platform/shipAudio.ts') {
    const pattern = source.match(
      /import\.meta\.glob<string>\(\s*'\.\.\/assets\/audio\/\{([^}]+)\}\.ogg'/,
    );
    if (!pattern?.[1]) throw new Error('Audio glob must list the active sound IDs');
    const activePaths = new Set(pattern[1].split(',').map((id) => 'assets/audio/' + id + '.ogg'));
    const audio = Object.fromEntries(
      paths
        .filter((entry) => activePaths.has(entry))
        .map((entry) => [
          '../' + entry,
          'data:audio/ogg;base64,' + readFileSync(new URL(entry, root)).toString('base64'),
        ]),
    );
    if (Object.keys(audio).length !== activePaths.size)
      throw new Error('Missing active sound asset');
    source = source.replace(
      /import\.meta\.glob<string>\([\s\S]*?\n\s*\}\s*,?\s*\);/,
      JSON.stringify(audio) + ';',
    );
    if (source.includes('import.meta.glob')) throw new Error('Audio loader was not bundled');
  }
  if (path === 'render/crew.ts') {
    source = source.replace(
      /import\.meta\.glob<string>\([\s\S]*?\n\s*\}\s*,?\s*\);/,
      JSON.stringify(assets) + ';',
    );
    if (source.includes('import.meta.glob')) throw new Error('Sprite loader was not bundled');
  }
  if (path.endsWith('.json')) source = 'export default ' + source + ';';
  else
    source = typescript.transpileModule(source, {
      compilerOptions: {
        target: typescript.ScriptTarget.ES2022,
        module: typescript.ModuleKind.ESNext,
      },
    }).outputText;
  // JSON is embedded as a JavaScript module in this import map, not fetched as JSON.
  source = source.replace(
    /(\bfrom\s+['"][^'"]+\.json['"])\s+with\s*\{\s*type:\s*['"]json['"]\s*\}/g,
    '$1',
  );
  source = source.replace(
    /(\bfrom\s+['"])(\.\.?\/[^'"]+)(['"])/g,
    (_match, prefix, relative, suffix) => {
      const target = posix.normalize(posix.join(posix.dirname(path), relative));
      if (target !== approvedCrewAsset && !paths.includes(target))
        throw new Error('Unknown module: ' + target);
      return prefix + '@game/' + target + suffix;
    },
  );
  imports['@game/' + path] = moduleUrl(source);
}
const template = readFileSync(new URL('preview/index.html', root), 'utf8');
const output = template.replace(
  '<!-- OFFLINE_IMPORT_MAP -->',
  '<script type="importmap">' + JSON.stringify({ imports }) + '</script>',
);
writeFileSync(new URL('../Idle-Space-Game-Steg-42c.html', root), output);
writeFileSync(
  new URL('../Idle-Space-Game-Steg-42c-Legacy.html', root),
  output.replace('<html lang="en">', '<html lang="en" data-layout="legacy">'),
);
