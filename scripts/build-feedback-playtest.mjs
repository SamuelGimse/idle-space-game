import {
  Buffer,
} from 'node:buffer';
import {
  execFileSync,
} from 'node:child_process';
import {
  createHash,
} from 'node:crypto';
import {
  readFileSync,
  writeFileSync,
} from 'node:fs';

const root = new URL('../', import.meta.url);
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
if (git('status', '--porcelain', '--', 'src', 'package.json', 'package-lock.json'))
  throw new Error('Commit the checked source before building its publication.');
const source = git('rev-parse', 'HEAD');
let html = readFileSync(new URL('dist/index.html', root), 'utf8');
const anchor = '<html lang="en">';
if (
  html.split(anchor).length !== 2 ||
  !html.includes('Salvage complete') ||
  !html.includes('Level up!')
)
  throw new Error('The Vite output must contain the tested game feedback implementation.');
html = html.replace(anchor, '<html lang="en" data-layout="starter" data-feedback-build="1">');
html = html.replace(
  '<title>Idle Space Game</title>',
  '<title>Idle Space Game · Feedback Playtest</title>',
);
const boot =
  '<script>(function(){var url=new URL(window.location.href);if(!url.searchParams.has("renderer")){url.searchParams.set("renderer","auto");window.history.replaceState(null,"",url.href);}})();</script>';
html = html.replace(
  '<head>',
  '<head><meta name="feedback-source" content="' + source + '">' + boot,
);
const bytes = Buffer.from(html, 'utf8');
const hash = (value) => createHash('sha256').update(value).digest('hex');
const blob = createHash('sha1')
  .update('blob ' + bytes.length + '\0')
  .update(bytes)
  .digest('hex');
const metadata = {
  status: 'feedback-playtest-not-stable',
  sourceCommit: source,
  sourceTree: git('rev-parse', 'HEAD^{tree}'),
  sourceBranch: 'codex/game-feel-playtest',
  artifact: 'game-feel-playtest.html',
  artifactGitBlob: blob,
  artifactSha256: hash(bytes),
  artifactBytes: bytes.length,
  packageLockSha256: hash(readFileSync(new URL('package-lock.json', root))),
  nodeVersion: process.version,
  saveNamespace: 'idle-space-game-feedback-test',
  defaultRenderer: 'auto',
  auditionExamples: 30,
  browserSmoke: 'pending-exact-artifact-check',
  sourceCiRun: null,
  publicationAuthorized: '2026-12-14',
};
writeFileSync(new URL('docs/game-feel-playtest.html', root), bytes);
writeFileSync(
  new URL('docs/game-feel-playtest-build.json', root),
  JSON.stringify(metadata, null, 2) + '\n',
);
console.log(JSON.stringify(metadata));
