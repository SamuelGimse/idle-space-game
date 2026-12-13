from pathlib import Path
import os
import shutil
from playwright.sync_api import sync_playwright, expect

project = Path(__file__).resolve().parents[1]
html = (project / 'Idle-Space-Game-Steg-42c.html').read_text(encoding='utf-8')
output = project / 'test-output-42c'
output.mkdir(exist_ok=True)

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'), headless=True, args=['--no-sandbox', '--disable-dev-shm-usage'])
    context = browser.new_context(viewport={'width': 1440, 'height': 900}, offline=True)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.set_content(html, wait_until='load', timeout=20000)
    expect(page.locator('#callum-status')).not_to_have_text('Loading', timeout=20000)
    expect(page.locator('#error')).to_be_hidden()
    page.clock.run_for(100)
    page.screenshot(path=str(output / 'starter.png'))
    details = page.locator('#details')
    heading = details.locator('.heading strong')

    def click(label):
        page.get_by_role('button', name=label, exact=True).click(timeout=8000)

    def until(predicate, seconds=180):
        for _ in range(seconds // 4):
            if predicate():
                return
            page.clock.fast_forward(4000)
        assert predicate(), details.inner_text()

    click('Construction PC')
    expect(details).to_contain_text('Construction PC is offline')
    click('Close')
    click('Settings')
    click('Test controls')
    click('07:00 Work')
    click('Close')
    zoom = min(1440 / 1240, 900 / 480, 4)
    left = (1440 - 1240 * zoom) / 2
    top = (900 - 480 * zoom) / 2

    def room(x, y):
        page.mouse.click(left + (88 + x * 16) * zoom, top + (48 + y * 16) * zoom)

    room(17.5, 7.5)
    expect(heading).to_have_text('Smelter')
    cost = details.get_by_role('button', name='Restore Room', exact=True).locator('.resource-cost[data-material="scrap"][data-quantity="3"]')
    expect(cost).to_be_visible()
    expect(cost.locator('b')).to_have_text('3')
    expect(cost.locator('img')).to_be_visible()
    expect(details.get_by_role('button', name='Restore Room', exact=True)).to_be_disabled()
    click('Close')
    room(9.5, 7.5)
    expect(heading).to_have_text('Cargo hold')
    expect(details.get_by_role('button', name='Restore Room', exact=True).locator('.resource-cost[data-quantity="0"]')).to_have_text('Free')
    click('Restore Room')
    click('Close')
    click('Work PC')
    expect(details).to_contain_text('Work PC is offline')
    click('Close')
    room(9.5, 7.5)
    until(lambda: details.get_by_role('button', name='Recover scrap from cargo', exact=True).count() > 0)
    click('Recover scrap from cargo')
    expect(details).to_contain_text('Temporary storage')
    expect(details.get_by_role('button', name='Recover scrap from cargo', exact=True)).to_have_count(0)
    click('Close')
    # Work PC order controls on two physically reserved restoration jobs.
    click('Settings')
    click('Test controls')
    click('00:00 Sleep')
    click('Close')
    room(17.5, 7.5)
    expect(heading).to_have_text('Smelter')
    click('Restore Room')
    expect(details).to_contain_text('Restoration queued')
    click('Close')
    room(17.5, 18.5)
    expect(heading).to_have_text('Collection room')
    click('Restore Room')
    click('Close')
    click('Work PC')
    expect(page.get_by_role('button', name='Move collection up within priority')).to_be_enabled()
    click('Move collection up within priority')
    expect(page.get_by_role('button', name='Move collection up within priority')).to_be_disabled()
    click('Priority of smelter')
    expect(page.get_by_role('button', name='Priority of smelter')).to_have_text('high')
    collection = details.locator('.queue-row').filter(has_text='Restore Collection room')
    collection.get_by_role('button', name='Cancel restoration', exact=True).click()
    click('Close')
    click('Settings')
    click('Test controls')
    click('07:00 Work')
    click('Close')
    room(17.5, 7.5)
    expect(details).to_contain_text('Restoration queued')
    page.screenshot(path=str(output / 'restoration.png'))
    until(lambda: 'Operational' in details.inner_text())
    click('Close')
    room(9.5, 7.5)
    expect(details).to_contain_text('Temporary storage')
    assert 'Scrap' in details.locator('.inventory-grid').inner_html()
    click('Close')
    page.clock.run_for(100)
    page.screenshot(path=str(output / 'restored.png'))
    assert not errors, errors
    print('Modular starter, locked Construction PC, Cargo Hold, scrap, Smelter and Work PC: PASS')
    browser.close()
