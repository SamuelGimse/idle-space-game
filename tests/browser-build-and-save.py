from pathlib import Path
import json
import os

from playwright.sync_api import expect, sync_playwright

project = Path(__file__).resolve().parents[1]
html = (project / 'Idle-Space-Game-Steg-23c.html').read_text()
checkpoint = project.parent / 'checkpoint-test.json'

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'),
        headless=True,
        args=['--no-sandbox'],
    )
    context = browser.new_context(viewport={'width': 1280, 'height': 800}, offline=True, accept_downloads=True)
    errors = []

    def open_game():
        page = context.new_page()
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.clock.install()
        page.set_content(html, wait_until='load')
        expect(page.locator('#callum-status')).not_to_have_text('Loading', timeout=10000)
        expect(page.locator('#error')).to_be_hidden()
        return page

    page = open_game()
    details = page.locator('#details')
    page.locator('#pip').click()
    details.get_by_role('button', name='Assign transport to Pip').click()
    expect(details.get_by_role('button', name='Assign transport to Callum')).to_be_visible()
    page.locator('#pc').click()
    details.get_by_role('button', name='Queue workshop module').click()
    details.get_by_role('button', name='Queue storage module').click()
    expect(details.locator('.build-order')).to_have_count(2)
    # Real drag reorder, not a direct mutation of the underlying model.
    details.locator('.build-order').nth(1).drag_to(details.locator('.build-order').nth(0))
    expect(details.locator('.build-order').first).to_contain_text('Storage module')
    details.get_by_role('button', name='Close', exact=True).click()
    page.locator('#tasks').click()
    details.get_by_role('button', name='Check furnace', exact=True).click()
    details.get_by_role('button', name='Smelt iron', exact=True).click()
    for _ in range(80):
        page.clock.fast_forward(250)
        if 'Carrying: 1 Iron ore (Pip)' in details.inner_text():
            break
    else:
        raise AssertionError('Pip never picked up ore: ' + details.inner_text())
    page.locator('#pc').click()
    with page.expect_download(timeout=10000) as event:
        details.get_by_role('button', name='Save file', exact=True).click()
    event.value.save_as(checkpoint)
    saved = json.loads(checkpoint.read_text())
    assert saved['production']['orders'][0]['status'] == 'carrying-ore'
    assert saved['pip']['enabled'] is True
    assert saved['construction']['orders'][0]['kind'] == 'storage'
    page.close()
    page = open_game()
    page.locator('#load-file').set_input_files(checkpoint)
    expect(page.locator('#note')).to_have_text('Save file loaded')
    page.locator('#pc').click()
    details = page.locator('#details')
    expect(details.locator('.build-order').first).to_contain_text('Storage module')
    for _ in range(180):
        page.clock.fast_forward(500)
        if 'Delivered: 1' in details.inner_text():
            break
    else:
        raise AssertionError('Restored production did not finish: ' + details.inner_text())
    expect(details.locator('.build-order').first).to_contain_text('Reserved')
    expect(details.locator('.build-order').nth(1)).to_contain_text('Waiting for iron bar')
    expect(details.locator('tbody tr').filter(has_text='Iron bar').locator('td')).to_have_text(['1', '1', '0'])
    details.get_by_role('button', name='Move build-1 up').click()
    expect(details.locator('.build-order').first).to_contain_text('Workshop module')
    expect(details.locator('.build-order').first).to_contain_text('Reserved')
    page.screenshot(path=str(project.parent / 'build-queue-23.png'))
    details.get_by_role('button', name='Cancel build-1').click()
    expect(details.locator('.build-order').first).to_contain_text('Reserved')
    details.get_by_role('button', name='Cancel build-2').click()
    expect(details.locator('tbody tr').filter(has_text='Iron bar').locator('td')).to_have_text(['1', '0', '1'])
    assert not errors, errors
    print('Offline HTML: Pip, drag order, checkpoint download/import on fresh page, completed iron chain and build reservations passed.')
    browser.close()
