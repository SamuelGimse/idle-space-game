from pathlib import Path
import json
import os

from playwright.sync_api import expect, sync_playwright

project = Path(__file__).resolve().parents[1]
html = (project / 'Idle-Space-Game-Steg-23d.html').read_text()
legacy = json.loads((project / 'tests/fixtures/legacy-23c.json').read_text())['snapshot']
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'),
        headless=True,
        args=['--no-sandbox'],
    )
    context = browser.new_context(viewport={'width': 1280, 'height': 800}, offline=True, accept_downloads=True)
    errors = []
    external = []

    def open_game():
        page = context.new_page()
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('request', lambda request: external.append(request.url) if request.url.startswith(('http:', 'https:')) else None)
        page.clock.install()
        page.set_content(html, wait_until='load')
        expect(page.locator('#callum-status')).not_to_have_text('Loading', timeout=15000)
        expect(page.locator('#error')).to_be_hidden()
        return page

    page = open_game()
    details = page.locator('#details')
    page.screenshot(path=str(project.parent / 'ship23d.png'))
    page.locator('#inventory').click()
    expect(details.locator('.inventory-slot')).to_have_count(24)
    expect(details.locator('.inventory-slot').first).to_have_attribute('aria-label', 'Iron ore · 20 total · 0 reserved · 20 available')
    details.locator('.inventory-slot').nth(1).click()
    expect(details.locator('.slot-info')).to_have_text('Empty slot')
    page.locator('#tasks').click()
    details.get_by_role('button', name='Check furnace', exact=True).click()
    details.get_by_role('button', name='Smelt iron', exact=True).click()
    details.get_by_role('button', name='Smelt iron', exact=True).click()
    page.locator('#inventory').click()
    expect(details.locator('.inventory-slot').first).to_have_attribute('aria-label', 'Iron ore · 20 total · 2 reserved · 18 available')
    details.locator('.inventory-slot').first.click()
    page.screenshot(path=str(project.parent / 'inventory23d.png'))
    page.locator('#pip').click()
    expect(details.get_by_role('button', name='Auto', exact=True)).to_have_attribute('aria-pressed', 'true')
    expect(details.get_by_role('button', name='Reset iron-1 assignment')).to_have_attribute('aria-pressed', 'true')
    details.get_by_role('button', name='Assign iron-1 to Callum').click()
    details.get_by_role('button', name='Assign iron-2 to Pip').click()
    expect(details.get_by_role('button', name='Assign iron-1 to Callum')).to_have_attribute('aria-pressed', 'true')
    expect(details.get_by_role('button', name='Assign iron-2 to Pip')).to_have_attribute('aria-pressed', 'true')
    page.screenshot(path=str(project.parent / 'assignments23d.png'))
    for _ in range(240):
        page.clock.fast_forward(500)
        if 'Carrying: 1 Iron ore' in details.inner_text() and '(Pip)' not in details.inner_text():
            break
    else:
        raise AssertionError('Callum did not carry ore: ' + details.inner_text())
    expect(details.get_by_role('button', name='Assign iron-1 to Pip')).to_be_disabled()
    page.locator('#pc').click()
    with page.expect_download(timeout=10000) as event:
        details.get_by_role('button', name='Save file', exact=True).click()
    checkpoint = json.loads(event.value.path().read_text())
    assert checkpoint['transportAssignments'] == [['iron-1', 'callum'], ['iron-2', 'pip']]
    assert checkpoint['layout'] == 'home-v2'
    page.close()
    page = open_game()
    page.locator('#load-file').set_input_files({'name': 'checkpoint.json', 'mimeType': 'application/json', 'buffer': json.dumps(checkpoint).encode()})
    expect(page.locator('#note')).to_have_text('Save file loaded')
    details = page.locator('#details')
    page.locator('#pip').click()
    saw_pip = False
    for _ in range(480):
        page.clock.fast_forward(500)
        contents = details.inner_text()
        saw_pip |= 'Iron ore (Pip)' in contents or 'Iron bar (Pip)' in contents
        if 'Delivered: 2' in contents:
            break
    else:
        raise AssertionError('Restored orders did not complete: ' + contents)
    assert saw_pip
    page.locator('#inventory').click()
    expect(details.locator('.inventory-slot').nth(0)).to_have_attribute('aria-label', 'Iron ore · 18 total · 0 reserved · 18 available')
    expect(details.locator('.inventory-slot').nth(1)).to_have_attribute('aria-label', 'Iron bar · 2 total · 0 reserved · 2 available')
    page.locator('#tasks').click()
    details.get_by_role('button', name='Inspect refrigerator', exact=True).click()
    expect(details).to_contain_text('Prototype furniture')
    details.get_by_role('button', name='Close', exact=True).click()
    for _ in range(6):
        page.locator('#zoom-out').click()
    expect(page.locator('#zoom-out')).to_be_disabled()
    page.locator('#fit').click()
    expect(page.locator('#fit')).to_have_text('Fit')
    page.set_viewport_size({'width': 390, 'height': 844})
    page.locator('#inventory').click()
    expect(details.locator('.inventory-slot')).to_have_count(24)
    assert details.evaluate('el => el.scrollWidth <= el.clientWidth + 1'), 'Inventory panel overflows on mobile'
    page.screenshot(path=str(project.parent / 'inventory23d-mobile.png'))
    page.locator('#load-file').set_input_files({'name': 'legacy.json', 'mimeType': 'application/json', 'buffer': json.dumps(legacy).encode()})
    expect(page.locator('#note')).to_have_text('Save file loaded')
    page.locator('#pip').click()
    for _ in range(240):
        page.clock.fast_forward(500)
        if 'Delivered: 1' in details.inner_text():
            break
    else:
        raise AssertionError('Legacy save did not complete: ' + details.inner_text())
    assert not errors, errors
    assert not external, external
    print('PASS: 24-slot grid, reservations, assignments, cargo lock, save/reload, both carriers, legacy migration, zoom and mobile')
    browser.close()
