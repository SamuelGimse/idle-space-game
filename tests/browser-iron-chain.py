from pathlib import Path
import os

from playwright.sync_api import sync_playwright, expect

project = Path(__file__).resolve().parents[1]
html = project / 'Idle-Space-Game-Steg-23c.html'
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'),
        headless=True,
        args=['--no-sandbox'],
    )
    page = browser.new_page(viewport={'width': 1280, 'height': 800}, offline=True)
    errors = []
    requests = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda request: requests.append(request.url))
    page.clock.install()
    page.set_content(html.read_text(), wait_until='load')
    expect(page.locator('#callum-status')).not_to_have_text('Loading', timeout=10000)
    expect(page.locator('#error')).to_be_hidden()
    details = page.locator('#details')
    scale = 1280 / 656
    page.mouse.click(224 * scale, (800 - 288 * scale) / 2 + 152 * scale)
    expect(details.locator('.heading strong')).to_have_text('Smelter')
    details.get_by_role('button', name='Smelt iron', exact=True).click()
    details.get_by_role('button', name='Smelt iron', exact=True).click()
    expect(details.locator('.row').filter(has_text='iron-2')).to_contain_text('Reserved · awaiting collection')
    seen = set()
    for _ in range(300):
        page.clock.fast_forward(500)
        summary = details.locator('.muted').all_text_contents()
        text = details.inner_text()
        if 'Carrying: 1 Iron ore' in text:
            seen.add('ore')
            if details.get_by_role('button', name='Cancel iron-1', exact=True).count():
                expect(details.get_by_role('button', name='Cancel iron-1', exact=True)).to_be_disabled()
        if 'Furnace: 1 ore / 0 bar' in text:
            seen.add('smelting')
        if 'Furnace: 0 ore / 1 bar' in text:
            seen.add('ready')
        if 'Carrying: 1 Iron bar' in text:
            seen.add('bar')
        if 'Delivered: 2' in text:
            break
    else:
        raise AssertionError('Iron production did not finish: ' + details.inner_text())
    assert {'ore', 'smelting', 'bar'} <= seen, seen
    expect(details.locator('tbody tr').filter(has_text='Iron ore').locator('td')).to_have_text(['18', '0', '18'])
    expect(details.locator('tbody tr').filter(has_text='Iron bar').locator('td')).to_have_text(['2', '0', '2'])
    expect(details.locator('.row').filter(has_text='iron-2')).to_have_count(0)
    expect(details.locator('.row').filter(has_text='iron-1')).to_have_count(0)
    page.clock.fast_forward(4000)
    expect(details.locator('tbody tr').filter(has_text='Iron bar').locator('td')).to_have_text(['2', '0', '2'])
    page.screenshot(path=str(project.parent / 'iron-chain-complete.png'))
    assert not errors, errors
    assert not any(url.startswith(('http:', 'https:')) for url in requests), requests
    print('Offline Chromium: complete iron chain, UI states, exact inventory and two completed orders passed.', seen)
    browser.close()
