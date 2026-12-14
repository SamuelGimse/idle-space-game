"""Check the separate Engine Bay robot, paid welding, reloads and maintenance."""

import argparse
import copy
import json
import runpy
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import gettempdir
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
HELPER = runpy.run_path(str(Path(__file__).with_name('browser-starter-progression.py')))
button, close, export_save, import_save, until, work_shift = (
    HELPER[key] for key in ('button', 'close', 'export_save', 'import_save', 'until', 'work_shift')
)


def open_robot(page, chassis=False):
    if page.get_by_role('button', name='Close panel', exact=True).is_visible():
        close(page)
    if not chassis:
        HELPER['open_station'](page, 3.5, 23.5, 'Engine bay')
        button(page, 'Humanoid bot').click()
        expect(page.locator('.popover .heading strong')).to_have_text('Humanoid bot')
        return
    button(page, 'Fit ship').click()
    menu_close = page.get_by_role('button', name='Close menu', exact=True)
    if menu_close.is_visible():
        menu_close.click()
    page.clock.run_for(100)
    canvas = page.locator('canvas.deck')
    box = canvas.bounding_box()
    assert box is not None
    scale = min(box['width'] / 712, box['height'] / 544, 4)
    left = (box['width'] - 712 * scale) / 2
    top = (box['height'] - 544 * scale) / 2
    canvas.click(position={'x': left + (88 + 4.5 * 16) * scale,
                           'y': top + (48 + 11.5 * 16) * scale})
    expect(page.locator('.popover .heading strong')).to_have_text('Humanoid bot')


def run(page, origin, output, width, old_save):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.goto(origin + '/?starter=1&debug=1')
    expect(page.locator('canvas.deck')).to_be_visible()
    fresh = export_save(page)
    assert not fresh['restoration'].get('humanoidCommissioned', False)
    assert fresh['humanoid']['travel']['position'] == {'x': 4, 'y': 11}
    page.screenshot(path=output / f'humanoid-damaged-ship-{width}.png')
    open_robot(page, chassis=True)
    panel = page.get_by_role('region', name='Humanoid service robot')
    repair = button(page, 'Repair humanoid bot')
    expect(repair).to_be_disabled()
    HELPER['check_cost'](repair, 'titaniumBar', 4)
    HELPER['check_cost'](repair, 'servoMotor', 2)
    HELPER['check_cost'](repair, 'controlCore', 1)
    expect(panel.locator('.robot-chamber img')).to_have_js_property('naturalWidth', 32)
    page.screenshot(path=output / f'humanoid-damaged-menu-{width}.png')
    close(page)
    button(page, 'Pip').click()
    expect(page.locator('.popover .heading strong')).to_have_text('Pip · Cargo Bot')
    expect(button(page, 'Repair Pip')).to_be_visible()
    close(page)

    funded = copy.deepcopy(fresh)
    funded['restoration']['locked'] = []
    for door in funded['doors']:
        door['open'] = True
    funded['production']['stock'] = {'ironOre': 0, 'ironBar': 0, 'titaniumBar': 3, 'servoMotor': 2, 'controlCore': 1}
    import_save(page, funded)
    open_robot(page)
    expect(repair).to_be_disabled()
    funded['production']['stock']['titaniumBar'] = 4
    import_save(page, funded)
    work_shift(page)
    open_robot(page)
    expect(repair).to_be_enabled()
    repair.click()
    until(page, lambda: panel.get_by_role('progressbar', name='Robot repair').is_visible())
    until(page, lambda: float(panel.locator('progress').get_attribute('value')) > 0.15)
    page.screenshot(path=output / f'humanoid-repair-menu-{width}.png')
    partial_save = export_save(page)
    order = next(order for order in partial_save['restoration']['orders'] if order['roomId'] == 'humanoid')
    assert order['collected'] and 0 < order['progress'] < 120
    assert not partial_save['production']['stock'].get('titaniumBar', 0)
    import_save(page, partial_save)
    open_robot(page)
    expect(panel.get_by_role('progressbar', name='Robot repair')).to_be_visible()
    until(page, lambda: panel.get_by_text('Automatic smelter maintenance', exact=True).is_visible(), seconds=180)
    completed = export_save(page)
    assert completed['restoration']['humanoidCommissioned']
    assert not completed['restoration']['pipCommissioned']
    assert not completed['production']['stock'].get('titaniumBar', 0)
    assert not completed['production']['stock'].get('servoMotor', 0)
    assert not completed['production']['stock'].get('controlCore', 0)
    assert abs(completed['crewXp']['robotics'] - 120) < 1e-6
    assert completed['robotProcessor']['requests'] == [{'id': 'humanoid', 'role': 'repairBot'}]
    import_save(page, completed)
    open_robot(page)
    until(page, lambda: panel.get_by_text('Inspecting systems', exact=True).is_visible(),
          seconds=24, increment=1)
    after = export_save(page)
    assert after['restoration']['humanoidCommissioned']
    page.screenshot(path=output / f'humanoid-online-{width}.png')

    # A real damage checkpoint must send the second actor to the actual furnace.
    damaged = copy.deepcopy(after)
    damaged['systems']['damage'] = {'furnace': True, 'repairSeconds': 0, 'collisions': 1}
    import_save(page, damaged)
    button(page, 'Settings').click()
    button(page, 'Test controls').click()
    button(page, '07:00 Work').click()
    close(page)
    # Open Engine Bay through its floor, then its persistent robot shortcut.
    HELPER['open_station'](page, 3.5, 23.5, 'Engine bay')
    button(page, 'Humanoid bot').click()
    until(page, lambda: panel.get_by_text('Repairing smelter', exact=True).is_visible(), seconds=100, increment=1)
    service = export_save(page)
    assert service['systems']['damage']['furnace']
    assert service['humanoid']['travel']['order']['id'] == 'humanoid:repair'
    import_save(page, service)
    page.clock.fast_forward(12000)
    serviced = export_save(page)
    assert not serviced['systems']['damage']['furnace']
    assert abs(serviced['crewXp']['mechanics'] - damaged['crewXp']['mechanics'] - 0.8) < 1e-6
    (output / f'humanoid-completed-{width}.json').write_text(json.dumps(serviced, indent=2), encoding='utf-8')

    if old_save:
        previous = json.loads(old_save.read_text(encoding='utf-8'))
        import_save(page, previous)
        migrated = export_save(page)
        assert not migrated['restoration'].get('humanoidCommissioned', False)
        assert migrated['production'] == previous['production']
        for skill, xp in previous.get('crewXp', {}).items():
            assert migrated['crewXp'][skill] == xp
    assert not errors, errors
    print(f'PASS {width}: separate damaged robot, titanium gate, physical welding, reload, activation and maintenance', flush=True)


def run_factory(page, origin, output, fixture):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.goto(origin + '/?starter=1&debug=1')
    expect(page.locator('canvas.deck')).to_be_visible()
    snapshot = json.loads(fixture.read_text(encoding='utf-8'))
    workshop = next(part for part in snapshot['construction']['completed'] if part['kind'] == 'advancedWorkshop')
    import_save(page, snapshot)
    work_shift(page)
    open_robot(page)
    expect(button(page, 'Repair humanoid bot')).to_be_disabled()
    close(page)
    HELPER['open_station'](page, workshop['x'] + 2.5, workshop['y'] + 3.5, 'Advanced Workshop')
    servo = button(page, 'Assemble servo motor')
    core = button(page, 'Assemble control core')
    HELPER['check_cost'](servo, 'mechanicalPart', 2)
    HELPER['check_cost'](core, 'copperBar', 3)
    page.screenshot(path=output / 'advanced-workshop-parts.png')
    servo.click()
    servo.click()
    core.click()
    HELPER['finish_production'](page)
    crafted = export_save(page)
    assert crafted['production']['stock']['servoMotor'] == 2
    assert crafted['production']['stock']['controlCore'] == 1
    assert not crafted['production']['stock'].get('mechanicalPart', 0)
    assert not crafted['production']['stock'].get('copperBar', 0)
    open_robot(page)
    button(page, 'Repair humanoid bot').click()
    panel = page.get_by_role('region', name='Humanoid service robot')
    until(page, lambda: panel.get_by_text('Automatic smelter maintenance', exact=True).is_visible(), seconds=260)
    repaired = export_save(page)
    assert repaired['restoration']['humanoidCommissioned']
    assert all(not repaired['production']['stock'].get(key, 0) for key in ('titaniumBar', 'servoMotor', 'controlCore'))
    assert not errors, errors
    (output / 'advanced-workshop-repaired.json').write_text(json.dumps(repaired, indent=2), encoding='utf-8')
    print('PASS factory: craft two servos and a core at the actual advanced workbench, deliver all three material types and weld the robot', flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', type=Path, default=Path(gettempdir()) / 'idle-space-humanoid-qa')
    parser.add_argument('--old-save', type=Path)
    parser.add_argument('--factory-save', type=Path)
    parser.add_argument('--angle', choices=['swiftshader', 'd3d11'])
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT / 'dist'))
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(args=(['--use-angle=' + args.angle] +
                (['--enable-unsafe-swiftshader'] if args.angle == 'swiftshader' else [])) if args.angle else [])
            if args.factory_save:
                context = browser.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
                try:
                    run_factory(context.new_page(), f'http://127.0.0.1:{server.server_port}', args.output, args.factory_save)
                finally:
                    context.close()
            for width, height in [(1440, 900), (390, 844)]:
                context = browser.new_context(viewport={'width': width, 'height': height}, accept_downloads=True)
                try:
                    run(context.new_page(), f'http://127.0.0.1:{server.server_port}', args.output, width, args.old_save)
                finally:
                    context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
