"""Check ordinary starter target actions, fixed manual controls and simple Settings."""

import json
import re
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / 'qa-output' / 'minimal-flight'
VIEWPORTS = [(320, 568), (390, 844), (844, 390), (1440, 900)]


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def shortcut(page, name):
    button(page, 'Menu').click()
    button(page, name).click()


def inside(page, item):
    expect(item).to_be_visible()
    rect = item.bounding_box()
    size = page.viewport_size
    assert rect and size
    assert rect['x'] >= -1 and rect['y'] >= -1, rect
    assert rect['x'] + rect['width'] <= size['width'] + 1, rect
    assert rect['y'] + rect['height'] <= size['height'] + 1, rect
    assert rect['width'] >= 44 and rect['height'] >= 44, rect
    return rect


def export_save(page):
    shortcut(page, 'Settings')
    with page.expect_download() as download:
        button(page, 'Save file').click()
    snapshot = json.loads(Path(download.value.path()).read_text(encoding='utf-8'))
    button(page, 'Close panel').click()
    return snapshot


def inspect(page, name):
    page.get_by_role('navigation', name='Quick controls').get_by_role(
        'button', name='Radar', exact=True,
    ).click()
    selected = button(page, 'Inspect ' + name)
    next_target = button(page, 'Next radar target')
    for _ in range(30):
        if selected.is_visible():
            break
        next_target.click()
    expect(selected).to_be_visible()
    selected.click()
    panel = page.locator('.popover')
    expect(panel.locator('.heading strong')).to_have_text(name)
    return panel


def run(browser, origin, width, height, artifact):
    context = browser.new_context(
        viewport={'width': width, 'height': height},
        has_touch=True,
        is_mobile=width < 1000,
        accept_downloads=True,
    )
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install(time=0)
    page.clock.pause_at(0)
    page.goto(origin + '/' + artifact + '?starter=1&renderer=canvas2d')
    expect(page.locator('canvas.deck')).to_be_visible()
    radar = page.get_by_role('region', name='Radar display')
    expect(radar).to_be_hidden()

    shortcut(page, 'Settings')
    panel = page.locator('.popover')
    expect(panel.get_by_role('button', name='Test controls', exact=True)).to_have_count(0)
    expect(panel.get_by_role('button', name='Game', exact=True)).to_have_count(0)
    expect(panel.get_by_role('button', name='Grid / hitbox', exact=True)).to_have_count(0)
    sound = button(page, 'Sound: Off')
    inside(page, sound)
    sound.click()
    expect(button(page, 'Sound: On')).to_have_attribute('aria-pressed', 'true')
    button(page, 'Sound: On').click()
    effects = page.get_by_role('button', name=re.compile(r'^Light effects:'))
    previous = effects.get_attribute('aria-pressed')
    inside(page, effects)
    effects.click()
    expect(effects).not_to_have_attribute('aria-pressed', previous)
    effects.click()
    for name in ['Save file', 'Load file']:
        inside(page, button(page, name))
    expect(page.locator('.feedback-showcase')).to_be_hidden()
    panel.get_by_text('Graphics', exact=True).click()
    lighting = page.get_by_role('button', name=re.compile(r'^Advanced lighting:'))
    lighting_state = lighting.get_attribute('aria-pressed')
    inside(page, lighting)
    lighting.click()
    expect(lighting).not_to_have_attribute('aria-pressed', lighting_state)
    lighting.click()
    panel.get_by_text('Graphics', exact=True).click()
    expect(button(page, 'Save')).to_be_hidden()
    panel.get_by_text('Local saves', exact=True).click()
    button(page, 'Save').click()
    expect(page.get_by_text('Game saved locally', exact=True)).to_be_visible()
    panel.get_by_text('Local saves', exact=True).click()
    page.screenshot(path=OUTPUT / f'settings-{width}x{height}.png')
    button(page, 'Close panel').click()

    saved = export_save(page)
    shortcut(page, 'Settings')
    page.locator('input[type=file]').set_input_files({
        'name': 'minimal-ui-save.json',
        'mimeType': 'application/json',
        'buffer': json.dumps(saved).encode(),
    })
    expect(page.get_by_text('Save file loaded', exact=True)).to_be_visible()
    restored = export_save(page)
    assert restored['production']['stock'] == saved['production']['stock']
    assert restored['restoration'] == saved['restoration']
    assert restored['layout'] == saved['layout']

    # A saved 80-world-pixel/s velocity is 5 m/s at one metre per 16 world pixels.
    coasting = json.loads(json.dumps(saved))
    coasting['systems']['velocity'] = {'x': 64, 'y': 48}
    page.locator('input[type=file]').set_input_files({
        'name': 'speed-units.json',
        'mimeType': 'application/json',
        'buffer': json.dumps(coasting).encode(),
    })
    expect(page.get_by_role('complementary', name='Active ship status')).to_contain_text('5.0 m/s')
    expect(radar).to_be_hidden()
    assert 'px/s' not in page.locator('body').inner_text()
    page.locator('input[type=file]').set_input_files({
        'name': 'restore-original.json',
        'mimeType': 'application/json',
        'buffer': json.dumps(saved).encode(),
    })

    # A charted distant wreck exercises its menu without repopulating the start area.
    charted = json.loads(json.dumps(saved))
    if 'wreck' not in charted['systems']['universe']['discovered']:
        charted['systems']['universe']['discovered'].append('wreck')
    page.locator('input[type=file]').set_input_files({
        'name': 'charted-distant-wreck.json', 'mimeType': 'application/json',
        'buffer': json.dumps(charted).encode(),
    })

    for name, actions in [
        ('Svale wreck', ['Set course', 'Salvage']),
        ('Iron asteroid', ['Set course']),
    ]:
        panel = inspect(page, name)
        choices = panel.locator('.target-actions')
        expect(choices.get_by_role('button')).to_have_text(actions)
        for action in choices.get_by_role('button').all():
            inside(page, action)
        for text in ['Distance from hull', 'Resources remaining', 'Asteroid health',
                     'Mining Cannon', 'Launch mining drone', 'Back to radar']:
            expect(panel.get_by_text(text, exact=True)).to_have_count(0)
        expect(page.get_by_role('region', name='Radar display')).to_be_hidden()
        page.screenshot(path=OUTPUT / f'{name.split()[0].lower()}-{width}x{height}.png')
        if name == 'Iron asteroid':
            button(page, 'Set course').click()
        button(page, 'Close panel').click()
        expect(radar).to_be_hidden()

    shortcut(page, 'Navigation')
    expect(radar).to_be_hidden()
    enter = page.get_by_role('button', name=re.compile(r'^Enter manual'))
    before = inside(page, enter)
    dock = page.get_by_role('navigation', name='Quick controls')
    radar_button = dock.get_by_role('button', name='Radar', exact=True)
    expect(radar_button).to_have_attribute('aria-pressed', 'false')
    menu_button = dock.get_by_role('button', name='Menu', exact=True)
    radar_box = inside(page, radar_button)
    menu_box = inside(page, menu_button)
    assert radar_box['x'] < before['x'] < menu_box['x']
    assert radar_box['y'] == menu_box['y']
    assert before['y'] + before['height'] <= radar_box['y']
    assert before['y'] > height / 2
    meter = page.locator('.flight-instrument.compact')
    meter_box = meter.bounding_box()
    assert meter_box and meter_box['y'] + meter_box['height'] <= before['y']
    assert abs(meter_box['x'] + meter_box['width'] / 2 - width / 2) <= 1
    expect(dock.get_by_role('button')).to_have_count(5)
    expect(button(page, 'Close panel')).to_have_count(0)
    expect(page.locator('.flight-instrument.compact')).to_be_visible()
    expect(page.locator('.flight-instrument.compact .velocity')).to_have_attribute(
        'aria-label', re.compile(r'^Speed [0-9.]+ metres per second$'),
    )
    expect(page.locator('.flight-instrument.compact .speed small')).to_have_text('m/s')
    expect(page.locator('.flight-instrument.compact .signals')).to_have_count(0)
    expect(page.locator('.flight-instrument.compact header')).to_have_count(0)
    expect(page.locator('.flight-instrument.compact .target')).to_have_count(0)
    enter.click()
    exit_manual = page.get_by_role('button', name=re.compile(r'^Exit manual'))
    during = inside(page, exit_manual)
    assert before == during, (before, during)
    expect(radar).to_be_hidden()
    expect(radar_button).to_have_attribute('aria-pressed', 'false')
    radar_button.click()
    expect(radar).to_be_visible()
    expect(radar_button).to_have_attribute('aria-pressed', 'true')
    radar_button.click()
    expect(radar).to_be_hidden()
    expect(radar_button).to_have_attribute('aria-pressed', 'false')
    page.clock.run_for(1000)
    expect(radar).to_be_hidden()
    radar_button.click()
    expect(radar).to_be_visible()
    button(page, 'Close panel').click()
    expect(radar).to_be_hidden()
    expect(radar_button).to_have_attribute('aria-pressed', 'false')
    expect(page.get_by_role('complementary', name='Radar telemetry')).to_be_hidden()
    expect(button(page, 'Start manual flight')).to_have_count(0)
    page.screenshot(path=OUTPUT / f'manual-{width}x{height}.png')
    exit_manual.click()
    after = inside(page, page.get_by_role('button', name=re.compile(r'^Enter manual')))
    assert before == after, (before, after)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')

    page.get_by_role('button', name=re.compile(r'^Enter manual')).click()
    manual_save = export_save(page)
    assert manual_save['systems']['manualRequested']
    page.reload()
    expect(page.locator('canvas.deck')).to_be_visible()
    expect(radar).to_be_hidden()
    page.locator('input[type=file]').set_input_files({
        'name': 'resume-manual.json', 'mimeType': 'application/json',
        'buffer': json.dumps(manual_save).encode(),
    })
    expect(page.get_by_text('Save file loaded', exact=True)).to_be_visible()
    expect(page.get_by_role('button', name=re.compile(r'^Exit manual'))).to_be_visible()
    expect(radar).to_be_hidden()
    if width == 1440:
        page.goto(origin + '/' + artifact + '?starter=1&debug=1&renderer=canvas2d')
        expect(page.locator('canvas.deck')).to_be_visible()
        shortcut(page, 'Navigation')
        cruise = page.get_by_role('form', name='Cruise control')
        cruise.get_by_label('Speed (m/s)', exact=True).fill('2')
        cruise.get_by_label('Heading (°)', exact=True).fill('270')
        button(page, 'Engage cruise').click()
        snapshot = export_save(page)
        assert snapshot['systems']['cruiseCourse']['speed'] == 32
    assert not errors, errors
    context.close()
    print(f'PASS minimal targets/settings/flight {width}x{height}', flush=True)


def main():
    parser = ArgumentParser()
    parser.add_argument('--artifact', default='dist/index.html')
    args = parser.parse_args()
    OUTPUT.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(
        ('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT),
    )
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            try:
                origin = f'http://127.0.0.1:{server.server_port}'
                for width, height in VIEWPORTS:
                    run(browser, origin, width, height, args.artifact)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
