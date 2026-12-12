"""Verify a candidate against an explicitly selected source and optional GitHub evidence.

Read-only: no generation, deployment, promotion, or save import into real profiles.
"""

import argparse
import hashlib
import json
import re
import subprocess
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread


ROOT = Path(__file__).resolve().parents[2]
REPO = 'SamuelGimse/idle-space-game'
NAMESPACE = 'idle-space-game-candidate'
JOURNAL = f'{NAMESPACE}:home-checkpoint-v1'
LOCK = f'{NAMESPACE}:home-writer'


def require(condition, message):
    if not condition:
        raise ValueError(message)


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def blob_sha(data):
    return hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest()


def validate_manifest(manifest, html, lock, expected_source):
    require(re.fullmatch(r'[0-9a-f]{40}', expected_source), 'Expected full source SHA')
    require(manifest.get('sourceCommit') == expected_source, 'Stale or different source')
    require(manifest.get('status') == 'preview-not-stable', 'Invalid candidate status')
    require(manifest.get('browserSmoke') == 'passed', 'Missing browser evidence')
    require(manifest.get('persistenceNamespace') == NAMESPACE, 'Wrong save namespace')
    require(re.fullmatch(r'v24\.\d+\.\d+', str(manifest.get('nodeVersion'))), 'Wrong Node version')
    require(re.fullmatch(r'\d+\.\d+\.\d+', str(manifest.get('npmVersion'))), 'Missing npm version')
    for name in ('sourceCiRun', 'buildRun'):
        require(re.fullmatch(r'[1-9]\d*', str(manifest.get(name))), f'Invalid {name}')
    require(manifest['sourceCiRun'] != manifest['buildRun'], 'Source and build runs must differ')
    require(manifest.get('artifactGitBlob') == blob_sha(html), 'Artifact blob mismatch')
    require(manifest.get('artifactSha256') == sha256(html), 'Artifact SHA-256 mismatch')
    require(manifest.get('packageLockSha256') == sha256(lock), 'Source lockfile mismatch')
    for marker in (NAMESPACE, f'{NAMESPACE}:home-checkpoint-v1', f'{NAMESPACE}:home-writer'):
        require(marker.encode() in html, f'Missing isolated marker: {marker}')
    for marker in (
        'idle-space-game:home-checkpoint-v1',
        'idle-space-game:home-writer',
        'idle-space-game:42e-meals:home-checkpoint-v1',
        'idle-space-game:42e-meals:home-writer',
    ):
        require(marker.encode() not in html, f'Foreign persistence marker: {marker}')


def git_bytes(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)


def gh_json(endpoint):
    return json.loads(subprocess.check_output(['gh', 'api', endpoint], cwd=ROOT))


def check_run(run, workflow, source=None):
    require(run.get('path') == workflow, f'Unexpected workflow: {run.get("path")}')
    require(run.get('status') == 'completed' and run.get('conclusion') == 'success',
            'CI run is not successful')
    if source is not None:
        require(run.get('head_sha') == source, 'CI tested a different source commit')


def verify_github(manifest, html):
    """Verify remote run identities and compare the actual retained artifact bytes."""
    source = manifest['sourceCommit']
    prefix = f'repos/{REPO}/actions/runs/'
    source_run = gh_json(prefix + manifest['sourceCiRun'])
    check_run(source_run, '.github/workflows/phase4.yml', source)
    require(source_run.get('event') == 'push' and source_run.get('head_branch') == 'main',
            'Source CI is not a main push')
    build_run = gh_json(prefix + manifest['buildRun'])
    check_run(build_run, '.github/workflows/pages-candidate.yml')
    comparison = gh_json(f'repos/{REPO}/compare/{source}...{build_run["head_sha"]}')
    require(comparison.get('status') in ('ahead', 'identical'), 'Build source diverged')
    require(all(file['filename'] == '.github/workflows/pages-candidate.yml'
                for file in comparison.get('files', [])), 'Build checkout changed source files')
    jobs = gh_json(prefix + manifest['buildRun'] + '/jobs?per_page=100')
    successful = {step['name'] for job in jobs['jobs'] if job['conclusion'] == 'success'
                  for step in job.get('steps', []) if step['conclusion'] == 'success'}
    require('Test generated isolated candidate' in successful, 'No candidate browser test evidence')
    require('Verify candidate does not open or write stable or experimental save slots' in successful,
            'No candidate isolation evidence')
    with TemporaryDirectory() as directory:
        # A missing/expired artifact is a blocker, never silently accepted as proof.
        subprocess.run(
            ['gh', 'run', 'download', manifest['buildRun'], '--repo', REPO,
             '--name', 'candidate-publication-evidence', '--dir', directory],
            cwd=ROOT, check=True,
        )
        evidence = Path(directory)
        require((evidence / 'dist/index.html').read_bytes() == html, 'CI artifact bytes differ')
        recorded = json.loads((evidence / 'docs/candidate-build.json').read_text(encoding='utf-8'))
        require(recorded == manifest, 'CI artifact manifest differs')


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


def browser_check(suffix):
    """Serve real repository Pages paths in a disposable Chromium context."""
    from playwright.sync_api import expect, sync_playwright

    server = ThreadingHTTPServer(
        ('127.0.0.1', 0), partial(NoCacheHandler, directory=ROOT),
    )
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    origin = f'http://127.0.0.1:{server.server_port}'
    foreign_keys = [
        'idle-space-game:home-checkpoint-v1',
        'idle-space-game:home-checkpoint-v1:modular',
        'idle-space-game:42e-meals:home-checkpoint-v1',
        'idle-space-game:42e-meals:home-checkpoint-v1:modular',
        'idle-space-game:home-checkpoint-v1:modular:bridge-v2',
        'idle-space-game:home-checkpoint-v1:42e-meals:modular:bridge-v2',
    ]
    if suffix == ':modular:bridge-v2':
        foreign_keys.append(JOURNAL + ':modular')
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            context = browser.new_context()
            page = context.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(origin + '/')
            for entry in ('candidate.html', 'index.html', '42e-meals.html', 'legacy.html'):
                link = page.locator(f'a[href="./docs/{entry}"]')
                expect(link).to_be_visible()
                require(context.request.get(origin + '/docs/' + entry).ok, f'Missing {entry}')
            page.evaluate('(keys) => keys.forEach(key => localStorage.setItem(key, key))', foreign_keys)
            # Track every database open and lock request before any application JS runs.
            page.add_init_script("""(() => {
              window.databaseNames = [];
              window.lockNames = [];
              const open = IDBFactory.prototype.open;
              IDBFactory.prototype.open = function(name, ...args) {
                window.databaseNames.push(name);
                return open.call(this, name, ...args);
              };
              const request = LockManager.prototype.request;
              LockManager.prototype.request = function(name, ...args) {
                window.lockNames.push(name);
                return request.call(this, name, ...args);
              };
            })()""")
            page.get_by_role('link', name='Play current Vue test build').click()
            expect(page.locator('canvas.deck')).to_be_visible()
            page.get_by_role('button', name='Settings', exact=True).click()
            page.get_by_role('button', name='Game', exact=True).click()
            page.get_by_role('button', name='Save', exact=True).click()
            expect(page.get_by_text('Game saved locally', exact=True)).to_be_visible()
            require(set(page.evaluate('window.databaseNames')) == {NAMESPACE}, 'Foreign DB access')
            require(set(page.evaluate('window.lockNames')) == {LOCK + suffix}, 'Foreign lock access')
            require(page.evaluate('(key) => !!localStorage.getItem(key)', JOURNAL + suffix), 'Missing candidate journal')
            for key in foreign_keys:
                require(page.evaluate('(key) => localStorage.getItem(key)', key) == key,
                        f'Foreign journal overwritten: {key}')
            require(not errors, str(errors))
            context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--expected-source', required=True, help='Explicit intended 40-character source SHA')
    parser.add_argument('--github', action='store_true', help='Require green runs and retained exact CI artifact')
    parser.add_argument('--browser', action='store_true', help='Run disposable HTTP Chromium checks')
    args = parser.parse_args()
    require(re.fullmatch(r'[0-9a-f]{40}', args.expected_source), 'Expected full source SHA')
    manifest = json.loads((ROOT / 'docs/candidate-build.json').read_text(encoding='utf-8'))
    html = (ROOT / 'docs/candidate.html').read_bytes()
    lock = git_bytes('show', args.expected_source + ':package-lock.json')
    validate_manifest(manifest, html, lock, args.expected_source)
    if args.github:
        verify_github(manifest, html)
    if args.browser:
        source = git_bytes('show', args.expected_source + ':src/sim/saveSlot.ts')
        suffix = ':modular:bridge-v2' if b':modular:bridge-v2' in source else ':modular'
        browser_check(suffix)
    print(f'PASS candidate integrity for {args.expected_source}')
    print(f'GitHub artifact evidence: {"checked" if args.github else "NOT CHECKED"}')
    print(f'HTTP browser isolation: {"checked" if args.browser else "NOT CHECKED"}')
    print('Not release approval; #2 and explicit Planner/user promotion remain required.')


if __name__ == '__main__':
    main()
