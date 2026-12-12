"""Build and reload an explicit-cell corridor through both real game adapters."""

import json
import runpy
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
BASE = runpy.run_path(str(Path(__file__).with_name('browser-mining.py')))
button = BASE['button']
close = BASE['close']
export = BASE['export']
import_save = BASE['import_save']
until = BASE['until']


def run(context, url, output, offline):
    errors = []
    context.add_init_script(BASE['RESTORATION']['WORK_EFFECTS_PROBE'])
    page = BASE['open_game'](context, url + '?mining=1', errors, offline)
    seed = export(page, offline)
    # Explicit boundary fixture from a genuine export: commissioned construction
    # terminal and one stored bar. The pickup, travel and build are real.
    restored = {'storage', 'smelter', 'collection', 'makerLab'}
    seed['restoration']['locked'] = [name for name in seed['restoration']['locked']
                                     if name not in restored]
    for door in seed['doors']:
        rooms = json.loads(door['id'])
        if not set(rooms).intersection(seed['restoration']['locked']):
            door['open'] = True
    seed['production']['stock']['ironBar'] = 1
    import_save(page, seed)
    BASE['clock'](page, offline)
    button(page, 'Construction PC').click()
    for label in ('Straight corridor', 'Corner corridor', 'T-junction corridor', 'Cross corridor'):
        expect(button(page, 'Queue ' + label)).to_be_enabled()
    button(page, 'Queue Cross corridor').click()
    button(page, 'Place build-1' if offline else 'Place').click()
    expect(button(page, 'Confirm blueprint')).to_be_enabled()
    button(page, 'Swap lane').click()
    expect(button(page, 'Confirm blueprint')).to_be_enabled()
    button(page, 'Rotate 90°').click()
    expect(button(page, 'Confirm blueprint')).to_be_enabled()
    button(page, 'Mirror').click()
    expect(button(page, 'Confirm blueprint')).to_be_enabled()
    button(page, 'Confirm blueprint').click()
    expect(page.get_by_text('Construction site placed', exact=True)).to_be_visible()
    progress = page.get_by_role('progressbar', name='Construction progress · Cross corridor')
    expect(progress).to_have_count(0)
    until(page, lambda: progress.is_visible() and float(progress.get_attribute('value') or 0) > 0,
          seconds=300, increment=1)
    assert 0 < float(progress.get_attribute('value')) < 1
    assert page.evaluate('window.workEffects.progress') > 0
    assert page.evaluate('window.workEffects.weld') == 0
    until(page, lambda: page.get_by_text('No build orders', exact=True).is_visible(), seconds=300)
    expect(progress).to_have_count(0)
    close(page, offline)
    built = export(page, offline)
    modules = built['construction']['completed']
    assert len(modules) == 1 and modules[0]['kind'] == 'corridor-cross'
    assert modules[0]['rotation'] == 90 and modules[0]['mirrored']
    assert modules[0]['lane'] == 1
    assert built['production']['stock']['ironBar'] == 0
    assert len(built['doors']) == len(seed['doors']) + 1
    import_save(page, built)
    loaded = export(page, offline)
    assert loaded['construction']['completed'] == modules
    assert loaded['production']['stock']['ironBar'] == 0
    assert loaded['doors'] == built['doors']
    page.screenshot(path=str(output / ('corridors-offline.png' if offline else 'corridors-vue.png')))
    assert not errors, errors
    print('PASS live corridor construction and reload:', 'standalone' if offline else 'Vue')


def main():
    offline = '--offline' in sys.argv
    output = ROOT / 'qa-output'
    output.mkdir(exist_ok=True)
    directory = ROOT if offline else ROOT / 'dist'
    server = ThreadingHTTPServer(('127.0.0.1', 0),
                                 partial(SimpleHTTPRequestHandler, directory=directory))
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    url = f'http://127.0.0.1:{server.server_port}/'
    if offline:
        url += 'Idle-Space-Game-Steg-42c.html'
    try:
        with TemporaryDirectory() as profile, sync_playwright() as playwright:
            context = playwright.chromium.launch_persistent_context(
                profile, headless=True, accept_downloads=True,
                viewport={'width': 1440, 'height': 900},
            )
            try:
                run(context, url, output, offline)
            finally:
                context.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
