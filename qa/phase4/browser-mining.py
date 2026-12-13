"""Physical mining, real restoration and isolated save round-trip in both adapters."""

import re
import runpy
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
MEALS = runpy.run_path(str(Path(__file__).with_name('browser-meals.py')))
RESTORATION = runpy.run_path(str(Path(__file__).with_name('browser-restoration.py')))
button = MEALS['button']
export = MEALS['export']
import_save = MEALS['import_save']
open_game = MEALS['open_game']
ROOMS = RESTORATION['ROOMS']


def close(page, offline):
    button(page, 'Close' if offline else 'Close panel').click()


def clock(page, offline):
    button(page, 'Settings').click()
    button(page, 'Test controls').click()
    button(page, '07:00 Work').click()
    close(page, offline)


def click_tile(page, x, y, offline):
    button(page, 'Fit ship').click()
    page.clock.run_for(100)
    box = page.locator('#deck' if offline else 'canvas.deck').bounding_box()
    assert box is not None
    scale = min(box['width'] / 1240, box['height'] / 480, 4)
    left = box['x'] + (box['width'] - 1240 * scale) / 2
    top = box['y'] + (box['height'] - 480 * scale) / 2
    page.mouse.click(left + (88 + x * 16) * scale, top + (48 + y * 16) * scale)


def click_room(page, name, offline):
    x, y, title = ROOMS[name]
    click_tile(page, x, y, offline)
    expect(page.locator('#details .heading strong' if offline else '.popover .heading strong')).to_have_text(title)


def until(page, predicate, seconds=300, increment=4):
    for _ in range(seconds // increment):
        if predicate():
            return
        page.clock.fast_forward(increment * 1000)
    assert predicate(), 'Physical mining operation did not progress'


def restore_room(page, name, offline):
    clock(page, offline)
    click_room(page, name, offline)
    button(page, 'Restore Room').click()
    until(page, lambda: page.get_by_text('Operational', exact=True).is_visible())
    if name == 'storage':
        button(page, 'Recover scrap from cargo').click()
    close(page, offline)


def collector(page):
    button(page, 'Radar').click()
    button(page, 'Open collector').click()


def cannon(page):
    button(page, 'Radar').click()
    button(page, 'Open Mining Cannon').click()


def delivered(page, offline):
    if offline:
        readout = page.get_by_text(re.compile(r'Buffer \d+ / \d+ · Incoming \d+ · Delivered \d+'))
        if not readout.is_visible():
            return 0
        match = re.search(r'Delivered (\d+)', readout.inner_text())
        return int(match.group(1)) if match else 0
    readout = page.locator('.popover .readout small').filter(has_text=re.compile(r'^Delivered$'))
    if not readout.is_visible():
        return 0
    return int(readout.locator('xpath=following-sibling::strong[1]').inner_text())


def collector_readout(page, label, offline):
    if offline:
        return page.get_by_text(re.compile(rf'^{label}: '))
    name = page.locator('.popover .readout small').filter(has_text=re.compile(rf'^{label}$'))
    return name.locator('xpath=following-sibling::strong[1]')


def run(context, url, output, offline):
    errors = []
    caught_unit = 'ore' if offline else 'items'
    caught_prefix = 'Caught total: ' if offline else ''
    stable = open_game(context, url, errors, offline)
    seed = export(stable, offline)
    assert 'mining' not in seed
    MEALS['settings'](stable)
    button(stable, 'Save').click()
    expect(stable.get_by_text('Game saved locally', exact=True)).to_be_visible()
    close(stable, offline)

    context.add_init_script(RESTORATION['WORK_EFFECTS_PROBE'])
    context.add_init_script('''
        window.magnetRangeDraws = 0;
        const fields = new WeakSet();
        const makeGradient = CanvasRenderingContext2D.prototype.createRadialGradient;
        CanvasRenderingContext2D.prototype.createRadialGradient = function (...args) {
          const gradient = makeGradient.apply(this, args);
          const add = gradient.addColorStop.bind(gradient);
          gradient.addColorStop = function (offset, color) {
            if (color === '#6dc1ab40' || color === '#6dc1ab24') fields.add(gradient);
            return add(offset, color);
          };
          return gradient;
        };
        const fill = CanvasRenderingContext2D.prototype.fill;
        CanvasRenderingContext2D.prototype.fill = function (...args) {
          if (fields.has(this.fillStyle)) window.magnetRangeDraws++;
          return fill.apply(this, args);
        };
    ''')
    page = open_game(context, url + '?mining=1', errors, offline)
    initial = export(page, offline)
    assert initial['mining']['delivered'] == []
    assert initial['production']['stock'].get('ironOre', 0) == 0
    assert initial['production']['stock'].get('ironBar', 0) == 0
    assert len(initial['restoration']['locked']) == 9
    for name in ('storage', 'smelter'):
        restore_room(page, name, offline)
    click_tile(page, 16.5, 6.5, offline)
    expect(button(page, 'Smelt iron')).to_be_disabled()
    expect(page.get_by_text(
        'Use scrap to restore the Collection Room, then gather iron ore for smelting.', exact=True,
    )).to_be_visible()
    expect(page.get_by_text('No production orders', exact=True)).to_be_visible()
    close(page, offline)
    before_collection = export(page, offline)
    assert before_collection['production']['stock'].get('scrap', 0) == 2
    assert before_collection['production']['stock'].get('ironBar', 0) == 0
    restore_room(page, 'collection', offline)
    assert page.evaluate('window.workEffects.weld > 0 && window.workEffects.progress > 0')

    ready = export(page, offline)
    assert all(name not in ready['restoration']['locked'] for name in ROOMS)
    assert ready['production']['stock'].get('scrap', 0) == 0
    assert not ready['exploration']['coffinFound']
    clock(page, offline)

    click_tile(page, 19.5, 21.625, offline)
    expect(button(page, 'Automatic: On')).to_be_visible()
    expect(button(page, 'Magnet: On')).to_have_count(0)
    expect(page.get_by_role('button', name=re.compile(r'^Priority: .* first$'))).to_have_count(0)
    expect(button(page, 'Upgrade cannon')).to_be_disabled()
    expect(button(page, 'Open Construction PC')).to_have_count(0)
    if offline:
        expect(page.get_by_text('Level 1 / 10', exact=False)).to_be_visible()
    else:
        expect(page.get_by_role('img', name='Equipment level 1 of 10', exact=True)).to_be_visible()
    button(page, 'Automatic: On').click()
    expect(button(page, 'Automatic: Off')).to_be_visible()
    button(page, 'Automatic: Off').click()
    close(page, offline)
    # The floor-integrated magnet reaches the south wall. Both its body and
    # the walkable recessed pole shoe must open the same collector panel.
    click_tile(page, 16.75, 21.625, offline)
    expect(button(page, 'Magnet: On')).to_be_visible()
    close(page, offline)
    click_tile(page, 16.75, 20, offline)
    expect(button(page, 'Magnet: On')).to_be_visible()
    expect(button(page, 'Automatic: On')).to_have_count(0)
    expect(page.get_by_role('button', name=re.compile(r'^Priority: .* first$'))).to_have_count(0)
    expect(collector_readout(page, 'Caught total', offline)).to_have_text(f'{caught_prefix}0 {caught_unit}')
    expect(collector_readout(page, 'Field', offline)).to_have_text(re.compile(r'Inactive$'))
    close(page, offline)
    # The equipment panel can preview range even with no powered field.
    page.evaluate('window.magnetRangeDraws = 0')
    page.clock.run_for(250)
    assert page.evaluate('window.magnetRangeDraws') == 0
    page.screenshot(path=str(output / ('mining-equipment-offline.png' if offline else 'mining-equipment-vue.png')))

    button(page, 'Radar').click()
    button(page, 'Inspect Iron asteroid').click()
    expect(button(page, 'Mining Cannon')).to_be_visible()
    expect(button(page, 'Mine iron ore')).to_have_count(0)
    button(page, 'Set course').click()
    close(page, offline)
    page.evaluate('window.magnetRangeDraws = 0')
    until(page, lambda: page.evaluate('window.magnetRangeDraws') > 0, seconds=1080, increment=2)
    collector(page)
    expect(button(page, 'Magnet: On')).to_be_visible()
    expect(button(page, 'Upgrade collector')).to_be_disabled()
    expect(button(page, 'Open Construction PC')).to_have_count(0)
    expect(collector_readout(page, 'Field', offline)).to_have_text(re.compile(r'\bActive$'))
    button(page, 'Magnet: On').click()
    page.clock.run_for(100)
    expect(collector_readout(page, 'Field', offline)).to_have_text(re.compile(r'Inactive$'))
    close(page, offline)
    page.evaluate('window.magnetRangeDraws = 0')
    page.clock.run_for(250)
    assert page.evaluate('window.magnetRangeDraws') == 0
    collector(page)
    button(page, 'Magnet: Off').click()
    until(page, lambda: delivered(page, offline) >= 1, seconds=1080)
    expect(collector_readout(page, 'Caught total', offline)).to_have_text(
        re.compile(rf'^{caught_prefix}[1-9]\d* {caught_unit}$'),
    )
    page.screenshot(path=str(output / ('mining-offline.png' if offline else 'mining-vue.png')))
    close(page, offline)
    mined = export(page, offline)
    def delivered_total(snapshot):
        mining = snapshot['mining']
        return len(mining['delivered']) + sum(count for _, count in mining['cannon']['retired'])

    assert delivered_total(mined) >= 1
    assert mined['production']['stock']['ironOre'] == delivered_total(mined)
    assert not mined['exploration']['coffinFound']
    import_save(page, mined)
    loaded = export(page, offline)
    assert delivered_total(loaded) >= delivered_total(mined)

    MEALS['settings'](page)
    button(page, 'Save').click()
    expect(page.get_by_text('Game saved locally', exact=True)).to_be_visible()
    close(page, offline)
    databases = page.evaluate('async () => (await indexedDB.databases()).map(db => db.name)')
    assert 'idle-space-game' in databases and 'idle-space-game-phase5-mining' in databases
    assert page.evaluate('Object.keys(localStorage).some(key => key.endsWith(":phase5-mining:modular:bridge-v2"))')
    import_save(stable, mined, valid=False)
    assert 'mining' not in export(stable, offline)
    assert not errors, errors
    print('PASS physical mining:', 'standalone' if offline else 'Vue',
          'restoration, autopilot, automatic cannon, physical ore, portable save, isolated persistence')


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
                context.tracing.stop(path=str(output / ('mining-offline-trace.zip' if offline else 'mining-vue-trace.zip')))
                context.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
