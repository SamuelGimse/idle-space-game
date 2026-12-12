"""Exercise opt-in 42e real journeys and isolated persistence in both game builds."""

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
FOOD = runpy.run_path(str(Path(__file__).with_name('browser-food.py')))
JOURNAL = 'idle-space-game:home-checkpoint-v1'
LOCK = 'idle-space-game:home-writer'


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def settings(page):
    button(page, 'Settings').click()
    button(page, 'Game').click()


def export(page, offline=False):
    settings(page)
    with page.expect_download() as download:
        button(page, 'Save file').click()
    value = json.loads(Path(download.value.path()).read_text(encoding='utf-8'))
    button(page, 'Close' if offline else 'Close panel').click()
    return value


def import_save(page, value, valid=True):
    page.locator('input[type=file]').set_input_files({
        'name': 'meals.json', 'mimeType': 'application/json',
        'buffer': json.dumps(value).encode(),
    })
    expect(page.get_by_text('Save file loaded' if valid else 'Invalid save file:', exact=valid)).to_be_visible()


def open_game(context, url, errors, offline=False):
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.goto(url, wait_until='load')
    expect(page.locator('#deck' if offline else 'canvas.deck')).to_be_visible()
    if offline:
        # The standalone controls exist before its async asset/save bootstrap binds listeners.
        expect(page.locator('#callum-status')).not_to_have_text('Loading', timeout=20000)
    expect(button(page, 'Settings')).to_be_visible()
    return page


def advance_until(page, predicate, seconds=120, step_ms=250):
    for _ in range(seconds * 1000 // step_ms):
        if predicate():
            return
        page.clock.fast_forward(step_ms)
    assert predicate(), 'Meal phase did not progress'


def run(context, url, output, offline):
    errors = []
    stable = open_game(context, url, errors, offline)
    seed = export(stable, offline)
    assert 'meals' not in seed['food']
    settings(stable)
    button(stable, 'Save').click()
    expect(stable.get_by_text('Game saved locally', exact=True)).to_be_visible()
    button(stable, 'Close' if offline else 'Close panel').click()

    experimental_url = url + '?meals=1'
    page = open_game(context, experimental_url, errors, offline)
    # Labelled boundary fixture from an actual 42d export. One available
    # portion, no further cultivation; all travel and meal progress are real.
    seed['food']['tomatoes'] = 0
    seed['food']['cultured'] = 1
    seed['food']['enabled'] = False
    seed['food']['progress'] = 0
    import_save(page, seed)
    page.clock.run_for(100)

    collecting = export(page, offline)
    assert collecting['food']['meals']['order']['target'] == 'foodCultivator'
    assert not collecting['food']['meals']['order']['plates']
    import_save(page, collecting)
    if not offline:
        FOOD['cultivator'](page)
        held = page.get_by_text('Reserved cultured portions: 1', exact=True)
        advance_until(page, held.is_visible)
        FOOD['close_selection'](page)
        carrying = export(page)
        order = carrying['food']['meals']['order']
        assert order['plates'] == [{'recipient': 'ellie', 'source': 'cultured'}]
        assert order['target'] == 'diningChair'
        assert carrying['food']['cultured'] == 0
        assert carrying['food']['meals']['consumed'] == {'ellie': 0, 'callum': 0}

        # Branch from real held food, interrupt through existing clock UI,
        # verify refund, then resume the original portable checkpoint.
        FOOD['clock'](page, '12:30 Play')
        refunded = export(page)
        assert refunded['food']['cultured'] == 1
        assert refunded['food']['meals']['order'] is None
        assert refunded['food']['meals']['consumed'] == {'ellie': 0, 'callum': 0}
        import_save(page, carrying)
        FOOD['cultivator'](page)
        progress = page.get_by_role('progressbar', name='Meal progress')
        advance_until(page, lambda: 0.15 <= float(progress.get_attribute('value') or 0) < 0.65)
        FOOD['close_selection'](page)
        eating = export(page)
        assert 0 < eating['food']['meals']['order']['progress'] < 5
        assert eating['callum']['position'] in eating['callum']['order']['tiles']
        assert eating['ellie']['travel']['position'] in eating['ellie']['travel']['order']['tiles']
        assert eating['callum']['position'] != eating['ellie']['travel']['position']
        import_save(page, eating)
        FOOD['cultivator'](page)
        advance_until(page, lambda: page.get_by_text('Meals: Ellie 1 · Callum 0', exact=True).is_visible())
        expect(page.get_by_text('Meal bonus: Ellie +5% · Callum +0%', exact=True)).to_be_visible()
        page.screenshot(path=str(output / 'vue-meal-completed.png'))
        FOOD['close_selection'](page)
    else:
        page.clock.fast_forward(90000)
        page.clock.run_for(200)
    completed = export(page, offline)
    assert completed['food']['meals']['consumed'] == {'ellie': 1, 'callum': 0}
    assert completed['food']['meals']['order'] is None
    assert completed['food']['cultured'] == 0

    # Both editions may write concurrently, but a second experimental
    # tab cannot acquire the same writer lock.
    settings(page)
    button(page, 'Save').click()
    expect(page.get_by_text('Game saved locally', exact=True)).to_be_visible()
    suffix = ':42e-meals:modular:bridge-v2'
    stable_key = JOURNAL + ':modular:bridge-v2'
    meal_key = JOURNAL + suffix
    assert page.evaluate('(key) => JSON.parse(localStorage.getItem(key)).current.food.meals.consumed.ellie', meal_key) == 1
    assert not page.evaluate('(key) => Object.hasOwn(JSON.parse(localStorage.getItem(key)).current.food, "meals")', stable_key)
    databases = page.evaluate('async () => (await indexedDB.databases()).map(db => db.name)')
    assert 'idle-space-game' in databases and 'idle-space-game-42e-meals' in databases
    locks = page.evaluate('async () => (await navigator.locks.query()).held.map(lock => lock.name)')
    assert LOCK + ':modular:bridge-v2' in locks and LOCK + suffix in locks
    competing = open_game(context, experimental_url, errors, offline)
    settings(competing)
    button(competing, 'Save').click()
    expect(competing.get_by_text('Local save locked or unavailable.', exact=False)).to_be_visible()
    competing.close()
    import_save(stable, completed, valid=False)
    assert 'meals' not in export(stable, offline)['food']
    page.close()
    stable.close()
    reopened = open_game(context, experimental_url, errors, offline)
    expect(reopened.get_by_text('Saved game resumed', exact=True)).to_be_visible()
    restored = export(reopened, offline)
    assert restored['food']['meals']['consumed'] == {'ellie': 1, 'callum': 0}
    assert restored['food']['cultured'] == 0
    reopened.close()
    assert not errors, errors
    print('PASS ' + ('offline' if offline else 'Vue') + ' 42e: physical portion, reload, consumption and isolated writer/DB/journal')


def main():
    offline = '--offline' in sys.argv
    output = ROOT / 'qa-output'
    output.mkdir(exist_ok=True)
    directory = ROOT if offline else ROOT / 'dist'
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=directory))
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    url = f'http://127.0.0.1:{server.server_port}/'
    if offline:
        url += 'Idle-Space-Game-Steg-42c.html'
    try:
        with TemporaryDirectory() as profile, sync_playwright() as playwright:
            context = playwright.chromium.launch_persistent_context(
                profile, headless=True, accept_downloads=True, viewport={'width': 1440, 'height': 900},
            )
            context.tracing.start(screenshots=True, snapshots=True, sources=True)
            try:
                run(context, url, output, offline)
            finally:
                context.tracing.stop(path=str(output / ('offline-meals-trace.zip' if offline else 'vue-meals-trace.zip')))
                context.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
