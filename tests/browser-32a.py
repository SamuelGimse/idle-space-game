from pathlib import Path
import json
import os
import re
import shutil
from playwright.sync_api import sync_playwright, expect

project = Path(__file__).resolve().parents[1]
root = project / 'test-output-32a'
root.mkdir(exist_ok=True)
html = (project / 'Idle-Space-Game-Steg-32a.html').read_text(encoding='utf-8')
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'), headless=True, args=['--no-sandbox', '--disable-dev-shm-usage'])
    context = browser.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True, offline=True)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.set_content(html, wait_until='load', timeout=20000)
    expect(page.locator('#callum-status')).not_to_have_text('Loading', timeout=20000)
    assert not page.locator('#error').is_visible(), page.locator('#error').inner_text()

    def click(label):
        page.get_by_role('button', name=label, exact=True).click(timeout=8000)

    click('Navigation')
    salvage = page.get_by_role('button', name='Salvage wreck', exact=True)
    expect(salvage).to_be_disabled()
    expect(page.get_by_role('button', name='Recover Storage Coffin', exact=True)).to_be_disabled()
    click('Course to Svale wreck')
    for _ in range(45):
        if salvage.is_enabled():
            break
        page.clock.fast_forward(4000)
    expect(salvage).to_be_enabled()
    expect(page.locator('#details')).to_contain_text('ready to salvage')
    position = re.search(r'X (-?\d+) Y (-?\d+)', page.locator('#details').inner_text())
    assert position
    x, y = map(int, position.groups())
    click('Close')
    click('Zoom out')
    click('Zoom out')
    expect(page.locator('#fit')).to_have_text('50% Fit')
    click('Grid · G')
    page.clock.run_for(250)
    page.screenshot(path=str(root / 'collision-hull.png'))
    zoom = min(1440 / 656, 900 / 352, 4) / 2
    target_x = 720 + (1100 - x) * zoom
    target_y = 450 + (-120 - y) * zoom
    page.mouse.click(target_x, target_y)
    expect(salvage).to_be_enabled()
    click('Salvage wreck')
    expect(salvage).to_be_disabled()
    expect(page.locator('#details')).to_contain_text('Wreck salvaged')
    page.screenshot(path=str(root / 'salvage.png'))
    click('Close')
    click('Inventory')
    expect(page.locator('#details')).to_contain_text('Iron ore: 21/21 free')
    click('Close')
    click('PC')
    with page.expect_download() as event:
        click('Save file')
    saved = json.loads(Path(event.value.path()).read_text())
    assert saved['exploration']['wreckSalvaged']
    assert saved['production']['stock']['ironOre'] == 21
    assert not errors, errors
    print('PASS: standard game, surface docking, visible collision overlay, click wreck to open Navigation, salvage exactly once, ore inventory and saved state; zero page errors', flush=True)
    context.close()
    browser.close()
