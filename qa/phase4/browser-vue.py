"""Smoke the actual built Vue game over loopback HTTP, using synthetic saves."""

import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
JOURNAL = 'idle-space-game:home-checkpoint-v1'
LOCK = 'idle-space-game:home-writer'
READ_IDB = """async (slot) => new Promise((resolve, reject) => {
  const open = indexedDB.open('idle-space-game', 1);
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const db = open.result;
    const tx = db.transaction('sessions', 'readonly');
    const request = tx.objectStore('sessions').get(slot);
    tx.oncomplete = () => { db.close(); resolve(request.result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  };
})"""


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def open_game(context, origin, errors, legacy=False):
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(origin + ('/#legacy' if legacy else '/'), wait_until='load')
    expect(page.locator('canvas.deck')).to_be_visible()
    expect(button(page, 'Settings')).to_be_visible()
    assert page.evaluate('window.isSecureContext && Boolean(navigator.locks)')
    return page


def settings(page):
    button(page, 'Settings').click()
    button(page, 'Game').click()


def save(page, suffix, layout):
    button(page, 'Save').click()
    expect(page.get_by_text('Game saved locally', exact=True)).to_be_visible()
    record = page.evaluate(READ_IDB, 'home-checkpoint-v1' + suffix)
    assert record['current']['layout'] == layout, record
    journal = page.evaluate('(key) => JSON.parse(localStorage.getItem(key))', JOURNAL + suffix)
    assert journal['revision'] >= record['revision']
    assert journal['current']['layout'] == layout


def run(context, origin, output):
    errors = []
    first = open_game(context, origin, errors)
    expect(button(first, 'Construction PC')).to_be_visible()
    button(first, 'Construction PC').click()
    expect(first.get_by_text('Construction PC is offline.', exact=False)).to_be_visible()
    button(first, 'Close panel').click()
    settings(first)
    save(first, ':modular:bridge-v2', 'home-v4')
    with first.expect_download() as download:
        button(first, 'Save file').click()
    exported = json.loads(Path(download.value.path()).read_text(encoding='utf-8'))
    assert exported['version'] == 1 and exported['layout'] == 'home-v4'
    file_input = first.locator('input[type=file]')
    file_input.set_input_files({
        'name': 'invalid.json', 'mimeType': 'application/json', 'buffer': b'{"version":99}',
    })
    expect(first.get_by_text('Invalid save file:', exact=False)).to_be_visible()
    file_input.set_input_files({
        'name': 'valid.json', 'mimeType': 'application/json',
        'buffer': json.dumps(exported).encode(),
    })
    expect(first.get_by_text('Save file loaded', exact=True)).to_be_visible()

    second = open_game(context, origin, errors)
    settings(second)
    button(second, 'Save').click()
    expect(second.get_by_text('Local save locked or unavailable.', exact=False)).to_be_visible()
    locks = second.evaluate('async () => (await navigator.locks.query()).held.map(lock => lock.name)')
    assert locks.count(LOCK + ':modular:bridge-v2') == 1, locks

    legacy = open_game(context, origin, errors, legacy=True)
    settings(legacy)
    save(legacy, '', 'home-v3')
    legacy.close()
    second.close()
    first.close()

    reopened = open_game(context, origin, errors)
    expect(reopened.get_by_text('Saved game resumed', exact=True)).to_be_visible()
    settings(reopened)
    save(reopened, ':modular:bridge-v2', 'home-v4')
    reopened.screenshot(path=str(output / 'vue-reopened.png'))
    reopened.close()
    assert not errors, errors
    print('PASS Vue: locked construction, IndexedDB, portable import/export, two-tab writer and legacy isolation')


def main():
    output = ROOT / 'qa-output'
    output.mkdir(exist_ok=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT / 'dist'))
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    origin = f'http://127.0.0.1:{server.server_port}'
    try:
        with TemporaryDirectory() as profile, sync_playwright() as playwright:
            context = playwright.chromium.launch_persistent_context(
                profile, headless=True, accept_downloads=True, viewport={'width': 1440, 'height': 900},
            )
            context.tracing.start(screenshots=True, snapshots=True, sources=True)
            try:
                run(context, origin, output)
            finally:
                context.tracing.stop(path=str(output / 'vue-trace.zip'))
                context.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
