from pathlib import Path
import json
import os
import shutil
from playwright.sync_api import sync_playwright, expect

project = Path(__file__).resolve().parents[1]
root = project / 'test-output-32'
root.mkdir(exist_ok=True)
html = (project / 'Idle-Space-Game-Steg-32a.html').read_text(encoding='utf-8')
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'), headless=True, args=['--no-sandbox', '--disable-dev-shm-usage'])
    context = browser.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True, offline=True)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('dialog', lambda dialog: dialog.accept())
    page.clock.install()
    page.set_content(html, wait_until='load', timeout=20000)
    expect(page.locator('#callum-status')).not_to_have_text('Loading', timeout=20000)
    assert not page.locator('#error').is_visible(), page.locator('#error').inner_text()

    def click(label):
        page.get_by_role('button', name=label, exact=True).click(timeout=8000)

    def fast(seconds):
        for _ in range(seconds // 4):
            page.clock.fast_forward(4000)
        if seconds % 4:
            page.clock.fast_forward((seconds % 4) * 1000)

    def wait_enabled(label, seconds=120):
        locator = page.get_by_role('button', name=label, exact=True)
        for _ in range(seconds // 4):
            if locator.is_enabled():
                return
            fast(4)
        assert locator.is_enabled(), page.locator('#details').inner_text()

    def wait_text(locator, text, seconds=160):
        for _ in range(seconds // 4):
            if text in locator.inner_text():
                return
            fast(4)
        assert text in locator.inner_text(), locator.inner_text()

    def export_save():
        with page.expect_download() as event:
            click('Save file')
        return json.loads(Path(event.value.path()).read_text())

    click('Navigation')
    click('Start manual flight')
    click('Close')
    wait_text(page.locator('#callum-status'), 'WASD to fly')
    page.screenshot(path=str(root / 'pilot-seated.png'))
    click('Navigation')
    click('Stop manual flight')
    click('New expedition (reset)')
    expect(page.locator('#details')).to_contain_text('Find the Storage Coffin')
    expect(page.get_by_role('button', name='Recover Storage Coffin', exact=True)).to_be_disabled()
    click('Course to Svale wreck')
    wait_enabled('Recover Storage Coffin')
    click('Recover Storage Coffin')
    expect(page.get_by_role('button', name='Recover Storage Coffin', exact=True)).to_be_disabled()
    click('Course to iron asteroid')
    wait_enabled('Mine iron ore')
    click('Close')
    for _ in range(6):
        click('Zoom out')
    page.screenshot(path=str(root / 'navigation32.png'))
    click('Navigation')
    click('Mine iron ore')
    fast(12)
    expect(page.locator('#details')).to_contain_text('7 ore remaining')
    click('Close')
    click('Inventory')
    expect(page.locator('#details')).to_contain_text('Iron ore: 1/1 free')
    click('Close')
    click('Tasks')
    click('Check furnace')
    click('Priority: high')
    wait_text(page.locator('#details'), 'Automatic')
    page.screenshot(path=str(root / 'priority32.png'))
    click('Close')
    click('PC')
    click('Queue workshop module')
    click('Place build-1')
    click('Confirm blueprint')
    wait_text(page.locator('#details'), 'No build orders', 180)
    data = export_save()
    assert data['exploration']['asteroidOre'] == 7, data['exploration']
    assert data['exploration']['coffinFound'], data['exploration']
    assert len(data['construction']['completed']) == 1, data['construction']
    assert data['production']['stock'] == {'ironOre': 0, 'ironBar': 0}, data['production']
    assert data['machinePriority'] == 'high', data['machinePriority']
    assert len([order for order in data['production']['orders'] if order['status'] == 'completed']) == 1
    print('PASS: Chromium expedition, recovery, autopilot, mining, high-priority automatic furnace, physical room construction, checkpoint export', flush=True)
    click('Close')
    page.evaluate('window.requestAnimationFrame = () => 0')
    page.clock.fast_forward(1800000)
    page.clock.run_for(12000)
    click('PC')
    later = export_save()
    elapsed = later['director']['elapsed'] - data['director']['elapsed']
    assert elapsed >= 1799.9, (elapsed, later['director']['elapsed'], data['director']['elapsed'])
    assert later['production']['stock'] == data['production']['stock']
    assert later['systems']['position'] == data['systems']['position']
    assert not errors, errors
    print('PASS: simulated 30-minute browser clock jump with RAF disabled, material and ship position preserved; no page errors', flush=True)
    context.close()
    browser.close()
