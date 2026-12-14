"""Public-save fixture checks truthful upgrade and build previews on desktop/touch widths."""

import runpy
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
BASE = runpy.run_path(str(Path(__file__).with_name('browser-industry.py')))
button, close, import_save = BASE['button'], BASE['close'], BASE['import_save']


def run(page, origin, output):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(origin + '/?starter=1')
    expect(page.locator('canvas.deck')).to_be_visible()
    import_save(page, BASE['fixture']())
    button(page, 'Construction PC').click()
    button(page, 'Rooms').click()
    plans = page.get_by_role('group', name='Blueprints')
    # Closed details must not instantiate hundreds of catalogue sprites.
    expect(plans.locator('.industry-art')).to_have_count(42)
    foundry = plans.locator('.blueprint-card').filter(has=button(page, 'Build Foundry'))
    expect(foundry).to_contain_text('equipment built separately')
    foundry.get_by_text('Equipment & products', exact=True).click()
    expect(foundry.get_by_label('Supported equipment')).to_contain_text('Furnace III')
    expect(foundry.get_by_label('Possible products')).to_contain_text('Titanium alloy')
    expect(foundry).to_contain_text('Recipes require their listed research')
    page.screenshot(path=output / 'upgrade-blueprint.png')
    button(page, 'Equipment').click()
    overview = page.get_by_role('region', name='Equipment levels')
    expect(button(overview, 'Open Work PC')).to_contain_text('3 → 5')
    expect(button(overview, 'Open Magnetic collector')).to_contain_text('320 px → 360 px')
    button(overview, 'Open Workshop').click()
    expect(page.locator('.equipment-progress')).to_contain_text('1× → 1.045×')
    close(page)
    panel = BASE['industry'](page, 'machines')
    button(panel, 'Inspect Ship Scanner pilotSeat').click()
    upgrade = panel.locator('.upgrade-option')
    expect(upgrade).to_contain_text('1800 px → 2700 px')
    expect(upgrade.locator('[data-cost-material]')).not_to_have_count(0)
    # The next upgrade remains inspectable when its research is unavailable.
    expect(upgrade.get_by_role('button')).to_be_disabled()
    page.screenshot(path=output / 'upgrade-machine.png')
    panel.get_by_role('button', name='Crafting', exact=True).click()
    panel.get_by_role('searchbox', name='Find recipe').fill('Furnace')
    button(panel, 'Select Furnace R02').click()
    expect(panel.get_by_label('Possible products')).to_contain_text('Iron bar')
    button(panel, 'Select Furnace II R29').click()
    expect(panel.get_by_label('Upgrade benefits')).to_contain_text('Titanium alloy')
    page.set_viewport_size({'width': 390, 'height': 844})
    bounds = panel.bounding_box()
    assert bounds and bounds['x'] >= 0 and bounds['x'] + bounds['width'] <= 390, bounds
    assert panel.evaluate('(element) => element.scrollWidth <= element.clientWidth')
    page.screenshot(path=output / 'upgrade-mobile.png')
    panel.get_by_role('button', name='Materials', exact=True).click()
    panel.get_by_role('button', name='Iron bar · 20 total · 0 reserved · 20 available', exact=True).click()
    panel.get_by_text('Recipes & uses', exact=True).click()
    expect(panel.get_by_label('Possible products')).to_contain_text('Frame')
    assert not errors, errors
    print('PASS upgrade/build/material benefits: actual deltas, visible costs and research locks, lazy graphics, mobile layout')


def main():
    output = ROOT / 'qa-output'
    output.mkdir(exist_ok=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT / 'dist'))
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            try:
                page = browser.new_page(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
                run(page, f'http://127.0.0.1:{server.server_port}', output)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
