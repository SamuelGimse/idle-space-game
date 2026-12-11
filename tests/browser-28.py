from pathlib import Path
import json
import os
import shutil
from playwright.sync_api import sync_playwright, expect

project = Path(__file__).resolve().parents[1]
root = project / 'test-output-28'
root.mkdir(exist_ok=True)
html = (project / 'Idle-Space-Game-Steg-28.html').read_text(encoding='utf-8')
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'), headless=True, args=['--no-sandbox','--disable-dev-shm-usage'])
    ctx = browser.new_context(viewport={'width':1440,'height':900}, accept_downloads=True, offline=True)
    page = ctx.new_page()
    errors=[]
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.set_content(html, wait_until='load', timeout=20000)
    expect(page.locator('#callum-status')).not_to_have_text('Loading', timeout=20000)
    assert not page.locator('#error').is_visible(), page.locator('#error').inner_text()
    def click(name):
        page.get_by_role('button',name=name,exact=True).click(timeout=8000)
    def fast(seconds):
        for _ in range(seconds//4): page.clock.fast_forward(4000)
        if seconds%4: page.clock.fast_forward((seconds%4)*1000)
    def wait_text(locator,text,limit=120):
        for _ in range(limit//4):
            if text in locator.inner_text(): return
            fast(4)
        assert text in locator.inner_text(), locator.inner_text()
    def export_save():
        with page.expect_download() as event: click('Save file')
        file = event.value.path()
        return json.loads(Path(file).read_text())
    click('PC'); click('Queue workshop module'); click('Place build-1')
    expect(page.get_by_role('button',name='Confirm blueprint',exact=True)).to_be_enabled()
    page.screenshot(path=str(root/'blueprint28.png'))
    click('Rotate 90°'); click('Mirror'); click('Rotate 90°'); click('Rotate 90°'); click('Rotate 90°')
    expect(page.get_by_role('button',name='Confirm blueprint',exact=True)).to_be_enabled()
    click('Confirm blueprint')
    expect(page.locator('#details')).to_contain_text('Blueprint placed')
    click('Close'); click('Tasks'); click('Check furnace'); click('Smelt iron')
    # Power interruption after ore enters furnace.
    wait_text(page.locator('#details'),'Smelting iron',64)
    click('Solar: On'); expect(page.locator('#details')).to_contain_text('Waiting for solar power')
    status=page.locator('#details').get_by_text('Waiting for solar power',exact=False).first.inner_text()
    fast(16)
    assert page.locator('#details').get_by_text('Waiting for solar power',exact=False).first.inner_text()==status
    page.screenshot(path=str(root/'power28.png'))
    click('Solar: Off'); click('Close'); click('PC')
    wait_text(page.locator('.build-order'),'Carrying iron bar',120)
    data=export_save(); assert data['construction']['orders'][0]['stage']=='carrying',data['construction']
    # Load the exact checkpoint via the real browser file input.
    save_path=root/'mid-construction.json'; save_path.write_text(json.dumps(data)); page.locator('#load-file').set_input_files(str(save_path));
    expect(page.locator('#note')).to_contain_text('Save file loaded',timeout=10000)
    click('PC')
    wait_text(page.locator('#details'),'No build orders',120)
    data=export_save(); assert len(data['construction']['completed'])==1
    assert data['production']['stock']['ironOre']==19 and data['production']['stock']['ironBar']==0
    click('Close'); fast(4); page.screenshot(path=str(root/'ship28.png'))
    click('Doors · O'); expect(page.locator('#details')).to_contain_text('module-build-1'); click('Close')
    click('Tasks'); click('Take watch'); click('Start manual flight'); click('Close')
    wait_text(page.locator('#callum-status'),'WASD to fly',120)
    before=page.locator('#callum-status').inner_text()
    page.keyboard.down('d'); fast(4); page.keyboard.up('d')
    after=page.locator('#callum-status').inner_text(); assert before!=after,(before,after)
    fast(4); assert page.locator('#callum-status').inner_text()==after
    click('PC'); data=export_save(); assert data['systems']['position']['x']>0
    click('Close'); page.keyboard.press('Escape'); fast(1)
    click('Inventory'); assert page.locator('.inventory-slot').count()==24
    click('Close');
    for _ in range(6): click('Zoom out')
    page.screenshot(path=str(root/'flight28.png'))
    assert not errors, errors
    print('PASS: blueprint rotation/mirror/confirmation, paused solar smelting, construction carry checkpoint, actual room completion, new door, pilot-seat WASD, persistent coordinates, 24-slot inventory, zoom; no page errors')
    ctx.close(); browser.close()
