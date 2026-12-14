"""Verify Vue save, recovery, browser lifecycle, and clock behavior over HTTP."""

import json
from argparse import ArgumentParser
from datetime import datetime, timedelta, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
DAY_ONE = datetime(2026, 1, 1, tzinfo=timezone.utc)
JOURNAL = 'idle-space-game:home-checkpoint-v1'
LOCK = 'idle-space-game:home-writer'
MODULAR = ':modular:bridge-v2'
READ_IDB = """async (slot) => new Promise((resolve, reject) => {
  const open = indexedDB.open('idle-space-game', 1);
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const db = open.result;
    const tx = db.transaction('sessions', 'readonly');
    const request = tx.objectStore('sessions').get(slot);
    tx.oncomplete = () => { db.close(); resolve(request.result); };
    tx.onabort = () => { db.close(); reject(tx.error); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  };
})"""


def button(page, name):
    quick = page.get_by_role('navigation', name='Quick controls')
    if quick.is_visible():
        if name == 'Radar':
            return quick.get_by_role('button', name=name, exact=True)
        if name in ('Settings', 'Fit ship', 'Zoom in', 'Zoom out'):
            trigger = quick.get_by_role('button', name='Menu', exact=True)
            if trigger.get_attribute('aria-expanded') != 'true':
                trigger.click()
    return page.get_by_role('button', name=name, exact=True)


def pause_clock(context, instant):
    clock = context.new_page()
    clock.clock.install(time=instant - timedelta(seconds=1))
    clock.clock.pause_at(instant)
    clock.close()


def open_game(context, origin, errors, path='/'):
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(origin + path, wait_until='load')
    expect(page.locator('canvas.deck')).to_be_visible()
    expect(button(page, 'Settings')).to_be_visible()
    assert page.evaluate('window.isSecureContext && Boolean(navigator.locks)')
    return page


def settings(page):
    button(page, 'Settings').click()
    game = button(page, 'Game')
    if game.is_visible():
        game.click()
    else:
        page.get_by_text('Local saves', exact=True).click()


def close_panel(page):
    button(page, 'Close panel').click()


def journal(page, suffix=MODULAR):
    return page.evaluate('(key) => JSON.parse(localStorage.getItem(key))', JOURNAL + suffix)


def record(page, suffix=MODULAR):
    return page.evaluate(READ_IDB, 'home-checkpoint-v1' + suffix)


def save(page, suffix=MODULAR, layout='home-v4'):
    button(page, 'Save').click()
    expect(page.get_by_text('Game saved locally', exact=True)).to_be_visible()
    stored = record(page, suffix)
    assert stored['current']['layout'] == layout, stored
    assert journal(page, suffix) == stored
    return stored


def export_save(page):
    with page.expect_download() as download:
        button(page, 'Save file').click()
    exported = json.loads(Path(download.value.path()).read_text(encoding='utf-8'))
    assert exported['version'] == 1
    return exported


def upload(page, data):
    page.locator('input[type=file]').set_input_files({
        'name': 'save.json', 'mimeType': 'application/json',
        'buffer': json.dumps(data).encode(),
    })


def queue_cargo_restoration(page):
    button(page, 'Inventory').click()
    button(page, 'Restore Room').click()
    expect(button(page, 'Restoration queued')).to_be_disabled()
    close_panel(page)


def abort_next_db_save(page):
    # Fail an actual IndexedDB write after it has staged its data.
    page.evaluate("""(slot) => {
      window.abortedSave = false;
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (value, key) {
        const request = put.call(this, value, key);
        if (key === slot) {
          IDBObjectStore.prototype.put = put;
          request.addEventListener('success', () => {
            this.transaction.addEventListener('abort', () => { window.abortedSave = true; });
            this.transaction.abort();
          });
        }
        return request;
      };
    }""", 'home-checkpoint-v1' + MODULAR)
    button(page, 'Save').click()
    page.wait_for_function('window.abortedSave === true')
    expect(button(page, 'Save')).to_be_enabled()
    expect(page.get_by_text('Game saved locally', exact=True)).to_be_visible()


def day_one(context, origin, errors):
    pause_clock(context, DAY_ONE)
    first = open_game(context, origin, errors)
    expect(button(first, 'Construction PC')).to_be_visible()
    button(first, 'Construction PC').click()
    expect(first.get_by_text('Construction PC is offline.', exact=False)).to_be_visible()
    close_panel(first)
    settings(first)
    saved = save(first)
    close_panel(first)
    queue_cargo_restoration(first)
    settings(first)
    queued = export_save(first)
    assert queued['restoration']['orders']
    assert queued != saved['current']

    abort_next_db_save(first)
    assert record(first) == saved
    latest = journal(first)
    assert latest['current'] == queued
    assert latest['previous'] == saved['current']

    first.clock.run_for(2000)
    abort_next_db_save(first)
    assert record(first) == saved
    latest = journal(first)
    assert latest['current'] != queued
    assert latest['previous'] == queued

    # Recovery must try the previous valid checkpoint if the latest is unreadable.
    first.evaluate("""(key) => {
      const latest = JSON.parse(localStorage.getItem(key));
      latest.current.version = 99;
      localStorage.setItem(key, JSON.stringify(latest));
    }""", JOURNAL + MODULAR)
    button(first, 'Load').click()
    expect(first.get_by_text('Saved game loaded', exact=True)).to_be_visible()
    settings(first)
    assert export_save(first) == queued
    save(first)
    first.clock.run_for(2500)
    last_state = export_save(first)
    assert last_state['director']['elapsed'] > saved['current']['director']['elapsed']
    assert last_state != journal(first)['current'], 'Expected a change since the last autosave'

    second = open_game(context, origin, errors)
    settings(second)
    committed = record(second)
    button(second, 'Save').click()
    expect(second.get_by_text('Local save locked or unavailable.', exact=False)).to_be_visible()
    locks = second.evaluate('async () => (await navigator.locks.query()).held.map(lock => lock.name)')
    assert locks.count(LOCK + MODULAR) == 1, locks
    assert record(second) == committed

    legacy = open_game(context, origin, errors, '/#legacy')
    settings(legacy)
    save(legacy, '', 'home-v3')
    legacy.close()

    # Closing the writer must journal changes newer than the periodic IndexedDB save.
    with first.expect_event('close'):
        first.close(run_before_unload=True)
    assert journal(second)['current'] == last_state
    successor = open_game(context, origin, errors)
    expect(successor.get_by_text('Saved game resumed', exact=True)).to_be_visible()
    settings(successor)
    assert save(successor)['current'] == last_state
    unchanged = journal(second)
    button(second, 'Save').click()
    expect(second.get_by_text('Local save locked or unavailable.', exact=False)).to_be_visible()
    assert journal(second) == unchanged, 'A previously read-only tab overwrote the new writer'
    second.close()
    return last_state


def day_two(context, origin, errors, expected, output):
    pause_clock(context, DAY_ONE + timedelta(days=1))
    page = open_game(context, origin, errors)
    expect(page.get_by_text('Saved game resumed', exact=True)).to_be_visible()
    settings(page)
    assert export_save(page) == expected, 'Closed browser advanced or lost simulation state'
    save(page)
    page.screenshot(path=str(output / 'vue-reopened.png'))


def portable_file(browser, origin, errors, expected):
    with browser.new_context(accept_downloads=True) as context:
        pause_clock(context, DAY_ONE)
        page = open_game(context, origin, errors)
        assert journal(page) is None
        settings(page)
        upload(page, expected)
        expect(page.get_by_text('Save file loaded', exact=True)).to_be_visible()
        settings(page)
        assert export_save(page) == expected
        saved = save(page)
        damaged = {**expected, 'production': {**expected['production'], 'stock': {'ironOre': -1}}}
        upload(page, damaged)
        expect(page.get_by_text('Invalid save file:', exact=False)).to_be_visible()
        assert export_save(page) == expected
        assert journal(page) == saved and record(page) == saved


def simulate_half_hour(browser, origin, errors, background):
    with browser.new_context(accept_downloads=True) as context:
        pause_clock(context, DAY_ONE)
        page = open_game(context, origin, errors, '/?starter=1')
        queue_cargo_restoration(page)
        settings(page)
        started = export_save(page)
        assert started['restoration']['orders']
        assert 'batteryCharge' in started['systems']
        # Keep the Vue simulation running without generating 100,000 rendered frames.
        page.evaluate('window.requestAnimationFrame = () => 0')
        if background:
            page.evaluate("""() => {
              Object.defineProperty(document, 'hidden', { value: true, configurable: true });
              document.dispatchEvent(new Event('visibilitychange'));
            }""")
            # Playwright skips repeating timers while advancing, as browser suspension does.
            page.clock.fast_forward(1_799_000)
            page.clock.run_for(1_000)
            page.evaluate("""() => {
              delete document.hidden;
              document.dispatchEvent(new Event('visibilitychange'));
            }""")
        else:
            page.clock.run_for(1_800_000)
            page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        ended = export_save(page)
        assert abs(ended['director']['elapsed'] - started['director']['elapsed'] - 1800) < 1e-6
        assert not ended['restoration']['orders']
        return ended


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    dist = parser.parse_args().dist
    output = ROOT / 'qa-output'
    output.mkdir(exist_ok=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=dist))
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    origin = f'http://127.0.0.1:{server.server_port}'
    errors = []
    try:
        with TemporaryDirectory() as profile, sync_playwright() as playwright:
            options = {
                'headless': True, 'accept_downloads': True,
                'viewport': {'width': 1440, 'height': 900},
            }
            with playwright.chromium.launch_persistent_context(profile, **options) as context:
                context.tracing.start(screenshots=True, snapshots=True, sources=True)
                try:
                    expected = day_one(context, origin, errors)
                finally:
                    context.tracing.stop(path=str(output / 'vue-trace.zip'))
            with playwright.chromium.launch_persistent_context(profile, **options) as context:
                day_two(context, origin, errors, expected, output)
            with playwright.chromium.launch() as browser:
                portable_file(browser, origin, errors, expected)
                visible = simulate_half_hour(browser, origin, errors, background=False)
                hidden = simulate_half_hour(browser, origin, errors, background=True)
                assert hidden == visible, 'A delayed browser timer changed the game state'
        assert not errors, errors
        print('PASS Vue M5: 30-minute catch-up, day-later recovery, aborted IndexedDB backup, '
              'single writer, clean-profile portable save and atomic rejection')
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
