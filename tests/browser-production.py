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
    page.set_content(html.read_text(), wait_until='load')
    expect(page.locator('#callum-status')).not_to_have_text('Loading', timeout=10000)
    expect(page.locator('#error')).to_be_hidden()
    details = page.locator('#details')
    ore = details.locator('tbody tr').filter(has_text='Iron ore')
    bar = details.locator('tbody tr').filter(has_text='Iron bar')

    def stock(total, reserved, available):
        expect(ore.locator('td')).to_have_text([str(total), str(reserved), str(available)])
        expect(bar.locator('td')).to_have_text(['0', '0', '0'])

    def furnace():
        scale = 1280 / 656
        page.mouse.click(224 * scale, (800 - 288 * scale) / 2 + 152 * scale)
        expect(details.locator('.heading strong')).to_have_text('Smelter')

    def close():
        details.get_by_role('button', name='Close', exact=True).click()

    page.get_by_role('button', name='PC', exact=True).click()
    details.get_by_role('button', name='00:00 Sleep', exact=True).click()
    close()
    furnace()
    stock(20, 0, 20)
    details.get_by_role('button', name='Smelt iron', exact=True).click()
    stock(20, 1, 19)
    expect(details.locator('.row').filter(has_text='iron-1')).to_contain_text('Reserved · awaiting collection')
    details.get_by_role('button', name='Smelt iron', exact=True).click()
    expect(details.locator('.row').filter(has_text='iron-2')).to_contain_text('Reserved · awaiting collection')
    stock(20, 2, 18)
    close()
    furnace()
    expect(details.locator('.row')).to_have_count(2)
    stock(20, 2, 18)
    # The same orders and reservations are shown in the computer panel.
    page.get_by_role('button', name='PC', exact=True).click()
    expect(details.locator('.heading strong')).to_contain_text('Lv. 1')
    expect(details.locator('.row').filter(has_text='iron-2')).to_contain_text('Reserved · awaiting collection')
    details.get_by_role('button', name='Cancel iron-1', exact=True).click()
    expect(details.locator('.row').filter(has_text='iron-2')).to_contain_text('Reserved · awaiting collection')
    stock(20, 1, 19)
    close()
    # Storage is a real read-only inventory panel, rather than a movement order.
    scale = 1280 / 656
    page.mouse.click(336 * scale, (800 - 288 * scale) / 2 + 152 * scale)
    expect(details.locator('.heading strong')).to_have_text('Black Hole Storage Coffin')
    stock(20, 1, 19)
    close()
    furnace()
    details.get_by_role('button', name='Cancel iron-2', exact=True).click()
    stock(20, 0, 20)
    expect(details).to_contain_text('No production orders')
    for _ in range(3):
        details.get_by_role('button', name='Smelt iron', exact=True).click()
    expect(details.get_by_role('button', name='Smelt iron', exact=True)).to_be_disabled()
    expect(page.locator('#queue-status')).to_have_text('3/3 queued')
    details.get_by_role('button', name='Cancel iron-3', exact=True).click()
    expect(details.locator('.row').filter(has_text='iron-4')).to_contain_text('Reserved · awaiting collection')
    expect(details.get_by_role('button', name='Smelt iron', exact=True)).to_be_enabled()
    page.screenshot(path=str(project.parent / 'production-desktop.png'))
    page.set_viewport_size({'width': 390, 'height': 844})
    page.wait_for_timeout(250)
    expect(details.get_by_role('button', name='Smelt iron', exact=True)).to_be_visible()
    stock(20, 2, 18)
    page.screenshot(path=str(project.parent / 'production-mobile.png'))
    assert not errors, errors
    assert not any(url.startswith(('http:', 'https:')) for url in requests), requests
    print('Offline Chromium: furnace clicks, A/B order persistence, PC cancellation, inventory, FIFO, capacity and mobile passed.')
    browser.close()
