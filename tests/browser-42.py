from pathlib import Path
import json
import os
import shutil
from playwright.sync_api import sync_playwright, expect

project = Path(__file__).resolve().parents[1]
html = (project / 'Idle-Space-Game-Steg-42.html').read_text(encoding='utf-8')
root = project / 'test-output-42'
root.mkdir(exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'), headless=True, args=['--no-sandbox', '--disable-dev-shm-usage'])
    context = browser.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True, offline=True)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.set_content(html, wait_until='load', timeout=20000)
    expect(page.locator('#callum-status')).not_to_have_text('Loading', timeout=15000)
    expect(page.locator('#error')).to_be_hidden()
    def click(label):
        page.get_by_role('button', name=label, exact=True).click(timeout=8000)
    def advance(seconds):
        for _ in range(seconds // 4):
            page.clock.fast_forward(4000)
        if seconds % 4:
            page.clock.fast_forward((seconds % 4) * 1000)
    def until(predicate, seconds=180):
        for _ in range(seconds // 4):
            if predicate():
                return
            advance(4)
        assert predicate(), page.locator('#details').inner_text()
    def export():
        with page.expect_download() as event:
            click('Save file')
        return json.loads(Path(event.value.path()).read_text())
    page.clock.run_for(200)
    page.screenshot(path=str(root / 'idle-ship.png'))
    click('Navigation')
    click('Upgrade radar')
    expect(page.locator('#details')).to_contain_text('Derelict 0:0')
    click('Start manual flight')
    click('Close')
    until(lambda: 'WASD' in page.locator('#callum-status').inner_text())
    page.keyboard.down('d')
    advance(2)
    page.keyboard.up('d')
    advance(1)
    expect(page.locator('#callum-status')).to_contain_text('Engines off')
    click('PC')
    coast = export()
    assert coast['systems']['velocity']['x'] > 0
    advance(2)
    later = export()
    assert later['systems']['position']['x'] > coast['systems']['position']['x']
    assert abs(later['systems']['velocity']['x'] - coast['systems']['velocity']['x']) < 1e-6
    click('Close')
    page.keyboard.press('Space')
    advance(3)
    click('Navigation')
    expect(page.locator('#details')).to_contain_text('0.0 px/s')
    click('Stop manual flight')
    click('Course to Svale wreck')
    until(lambda: page.get_by_role('button', name='Salvage wreck', exact=True).is_enabled())
    click('Salvage wreck')
    expect(page.locator('#details')).to_contain_text('Wreck salvaged')
    click('Close')
    for _ in range(6):
        click('Zoom out')
    page.clock.run_for(250)
    page.screenshot(path=str(root / 'universe.png'))
    click('Navigation')
    click('Upgrade radar')
    expect(page.locator('#details')).to_contain_text('Planet 0:0')
    planet = page.locator('#details .line').filter(has_text='Planet 0:0')
    planet.get_by_role('button', name='Course', exact=True).click()
    until(lambda: planet.get_by_role('button', name='Collect in orbit').is_enabled(), 240)
    planet.get_by_role('button', name='Collect in orbit').click()
    advance(12)
    expect(planet).to_contain_text('19 resources')
    page.screenshot(path=str(root / 'radar.png'))
    assert not errors, errors
    print('PASS offline HTML: manual thrust/coast/brake, radar, salvage, planet collection, overview and export.', flush=True)
    context.close()
    browser.close()
