from pathlib import Path
import json
import os
import shutil
from playwright.sync_api import sync_playwright, expect

project = Path(__file__).resolve().parents[1]
html = (project / os.environ.get('IDLE_SPACE_TEST_HTML', 'Idle-Space-Game-Steg-42c-Legacy.html')).read_text(encoding='utf-8')
output = project / 'test-output-42b'
output.mkdir(exist_ok=True)

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'), headless=True, args=['--no-sandbox', '--disable-dev-shm-usage'])
    context = browser.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True, offline=True)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.set_content(html, wait_until='load', timeout=20000)
    expect(page.locator('#callum-status')).not_to_have_text('Loading', timeout=20000)
    expect(page.locator('#error')).to_be_hidden()
    details = page.locator('#details')
    heading = details.locator('.heading strong')

    def click(label):
        page.get_by_role('button', name=label, exact=True).click(timeout=8000)

    def advance(seconds):
        for _ in range(seconds // 4):
            page.clock.fast_forward(4000)
        if seconds % 4:
            page.clock.fast_forward(seconds % 4 * 1000)

    def until(predicate, seconds=180):
        for _ in range(seconds // 4):
            if predicate():
                return
            advance(4)
        assert predicate(), details.inner_text()

    def absent(label):
        assert details.get_by_role('button', name=label, exact=True).count() == 0, label

    def export():
        with page.expect_download() as event:
            click('Save file')
        return json.loads(Path(event.value.path()).read_text())

    click('Work PC')
    expect(heading).to_contain_text('Work PC')
    absent('Queue workshop module')
    absent('Smelt iron')
    absent('Save file')
    click('Upgrade')
    for _ in range(4):
        click('Prototype: Upgrade PC (+2 slots)')
    expect(heading).to_contain_text('11 slots')
    click('Close')
    click('Construction PC')
    expect(heading).to_have_text('Construction PC')
    click('Queue workshop module')
    expect(details).to_contain_text('Workshop')
    absent('Save file')
    click('Work PC')
    click('Construction')
    expect(details).to_contain_text('Workshop')
    absent('Queue workshop module')
    assert details.get_by_role('button', name='Place build-1', exact=True).count() == 0
    click('Close')
    click('Settings')
    click('Test controls')
    click('00:00 Sleep')
    click('Close')
    page.clock.run_for(100)
    zoom = min(1440 / 656, 900 / 352, 4)
    left = (1440 - 656 * zoom) / 2
    top = (900 - 352 * zoom) / 2
    # The old room footprint is retained, but its two terminals are independently selectable.
    page.mouse.click(left + (88 + 22.4 * 16) * zoom, top + (48 + 7.5 * 16) * zoom)
    expect(heading).to_contain_text('Work PC')
    click('Close')
    page.mouse.click(left + (88 + 24.5 * 16) * zoom, top + (48 + 7.5 * 16) * zoom)
    expect(heading).to_have_text('Construction PC')
    click('Close')
    page.mouse.click(left + (88 + 27.5 * 16) * zoom, top + (48 + 7.5 * 16) * zoom)
    expect(heading).to_have_text('Cockpit chest')
    absent('Start manual flight')
    click('Close')
    page.mouse.click(left + 150 * zoom, top + 88 * zoom)
    expect(heading).to_have_text('Solar array')
    click('Solar: On')
    expect(details).to_contain_text('0 W')
    click('Solar: Off')
    click('Close')
    page.mouse.click(left + 224 * zoom, top + 184 * zoom)
    expect(heading).to_have_text('Smelter')
    expect(details.get_by_role('progressbar', name='Process')).to_be_visible()
    absent('Queue workshop module')
    absent('Start manual flight')
    for _ in range(7):
        click('Smelt iron')
    queue = details.locator('.queue-list')
    assert queue.evaluate('el => el.scrollHeight > el.clientHeight && el.clientHeight <= 220')
    assert details.bounding_box()['x'] > 900
    page.screenshot(path=str(output / 'smelter.png'))
    click('Work PC')
    click('Production')
    expect(details).to_contain_text('Production queue · 7')
    absent('Smelt iron')
    page.screenshot(path=str(output / 'work-pc.png'))
    click('Inventory')
    assert details.locator('.inventory-slot').count() == 24
    absent('Solar: On')
    absent('Smelt iron')
    click('Pip')
    expect(details.get_by_label('Default transport worker')).to_be_visible()
    absent('Queue workshop module')
    click('Radar')
    click('Upgrade radar')
    page.get_by_role('button', name='Inspect Iron asteroid', exact=True).click()
    expect(heading).to_have_text('Iron asteroid')
    expect(details).to_contain_text('Resources remaining')
    absent('Start manual flight')
    absent('Upgrade radar')
    page.screenshot(path=str(output / 'target.png'))
    click('Close')
    for _ in range(5):
        click('Zoom out')
    page.clock.run_for(100)
    overview = zoom / 16
    page.mouse.click(720 + 1900 * overview, 450 + 700 * overview)
    expect(heading).to_have_text('Iron asteroid')
    absent('Start manual flight')
    click('Close')
    click('Fit ship')
    click('Settings')
    click('Test controls')
    click('07:00 Work')
    click('Game')
    saved = export()
    assert saved['production']['stock']['ironOre'] >= 0
    click('Navigation')
    click('Start manual flight')
    click('Close')
    until(lambda: 'WASD' in page.locator('#callum-status').inner_text())
    page.keyboard.down('d')
    advance(2)
    page.keyboard.up('d')
    advance(1)
    expect(page.locator('#flight-engines')).to_have_text('Engines off')
    assert float(page.locator('#flight-speed').inner_text().split()[0]) > 0
    click('Navigation')
    expect(details).to_contain_text('Velocity X/Y')
    expect(details).to_contain_text('Heading')
    page.screenshot(path=str(output / 'flight.png'))
    click('Brake / stop (Space)')
    advance(3)
    expect(page.locator('#flight-speed')).to_have_text('0.0 px/s')
    click('Close')
    click('Inventory')
    click('Hide · H')
    expect(details).to_be_hidden()
    page.keyboard.press('h')
    expect(details).to_be_visible()
    page.set_viewport_size({'width': 390, 'height': 844})
    page.clock.run_for(200)
    box = details.bounding_box()
    assert box['x'] >= 0 and box['x'] + box['width'] <= 391 and box['height'] <= 440, box
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert box['y'] + box['height'] <= page.locator('#controls').bounding_box()['y'], 'Panel overlaps navigation'
    page.screenshot(path=str(output / 'mobile.png'))
    assert not errors, errors
    print('PASS: separate PC menus, bounded 7-order queue, actual furnace and asteroid clicks, inventory, Pip, settings export, momentum and flight HUD, mobile and hide; zero page errors.', flush=True)
    context.close()
    browser.close()
