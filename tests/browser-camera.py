from playwright.sync_api import sync_playwright
from pathlib import Path
import os
p=Path(__file__).resolve().parents[1] / 'Idle-Space-Game-Steg-23c.html'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1280,'height':800}, device_scale_factor=1, offline=True)
    errors=[]
    requests=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('request',lambda request:requests.append(request.url[:200]))
    # The sandbox blocks file:// navigation. Test the exact standalone HTML offline.
    page.set_content(p.read_text(), wait_until='load')
    page.wait_for_function("document.getElementById('callum-status').textContent !== 'Loading' || !document.getElementById('error').hidden",timeout=10000)
    print('error:',page.locator('#error').inner_text(),'hidden:',page.locator('#error').is_hidden())
    assert page.locator('#error').is_hidden()
    page.wait_for_timeout(500)
    assert page.locator('#fit').inner_text()=='Fit'
    canvas=page.locator('#deck').bounding_box(); print(canvas)
    # Furnace center, actual world position x=224, y=152. At fit scale the viewport horizontally fits 656 px.
    scale=1280/656
    point=(224*scale, (800-288*scale)/2+152*scale)
    page.mouse.click(*point)
    assert page.locator('#details .heading strong').inner_text()=='Smelter', page.locator('#details').inner_text()
    page.get_by_role('button',name='Close',exact=True).click()
    page.mouse.move(*point)
    page.mouse.wheel(0,-120)
    page.wait_for_timeout(200)
    print('zoom:',page.locator('#fit').inner_text())
    assert page.locator('#fit').inner_text()=='2×'
    # At 2x height fits centered. x is preserved unless clamp; x in range.
    point2=(point[0],(800-288*2)/2+152*2)
    page.mouse.click(*point2)
    assert page.locator('#details .heading strong').inner_text()=='Smelter',page.locator('#details').inner_text()
    page.get_by_role('button',name='Queue Check furnace',exact=True).click()
    print('queue:',page.locator('#queue-status').inner_text())
    assert '/3 queued' in page.locator('#queue-status').inner_text()
    page.mouse.move(*point2)
    page.mouse.wheel(0,-120)
    page.wait_for_timeout(200)
    assert page.locator('#fit').inner_text()=='3×'
    page.mouse.move(700,400);page.mouse.down(button='right');page.mouse.move(840,470,steps=10);page.mouse.up(button='right')
    assert not page.locator('#deck').evaluate("el=>el.classList.contains('panning')")
    page.mouse.click(point2[0]+140, 456)
    assert page.locator('#details .heading strong').inner_text()=='Smelter', page.locator('#details').inner_text()
    page.get_by_role('button',name='Close',exact=True).click()
    page.get_by_role('button',name='Fit ship').click()
    assert page.locator('#fit').inner_text()=='Fit'
    page.get_by_role('button',name='PC',exact=True).click()
    page.get_by_role('button',name='Prototype: Upgrade PC (+2 slots)',exact=True).click()
    assert '5 slots' in page.locator('#details .heading strong').inner_text()
    page.get_by_role('button',name='00:00 Sleep',exact=True).click()
    assert page.locator('#clock').inner_text()=='00:00'
    page.get_by_role('button',name='Close',exact=True).click()
    page.get_by_role('button',name='PC',exact=True).click()
    page.get_by_role('button',name='07:00 Work',exact=True).click()
    page.get_by_role('button',name='Close',exact=True).click()
    page.wait_for_function("document.getElementById('callum-status').textContent === 'Inspecting the furnace'",timeout=16000)
    print('Callum arrived at the furnace after queued order')
    
    assert not errors,errors
    assert not any(url.startswith(('http:','https:')) for url in requests),requests
    print('Desktop offline browser passed, errors:',errors)
    page.set_viewport_size({'width':390,'height':844});page.wait_for_timeout(250)
    assert page.locator('#fit').inner_text()=='Fit'
    page.get_by_role('button',name='Zoom in').click();assert page.locator('#fit').inner_text()=='1×'
    page.get_by_role('button',name='Fit ship').click();assert page.locator('#fit').inner_text()=='Fit'
    assert not errors,errors
    
    print('Mobile resize and zoom passed')
    page.get_by_role('button',name='PC',exact=True).click()
    for _ in range(3):
        page.get_by_role('button',name='Prototype: Upgrade PC (+2 slots)',exact=True).click()
    assert 'Lv. 5' in page.locator('#details .heading strong').inner_text()
    assert '11 slots' in page.locator('#details .heading strong').inner_text()
    assert page.get_by_role('button',name='PC at maximum level').is_disabled()
    page.get_by_role('button',name='07:00 Work',exact=True).click()
    page.get_by_role('button',name='Close',exact=True).click()
    before=page.locator('#clock').inner_text()
    page.evaluate('window.requestAnimationFrame = () => 0')
    page.wait_for_timeout(2200)
    assert page.locator('#clock').inner_text()!=before
    assert not errors, errors
    print('PC maximum and continued simulation with RAF disabled passed')
    browser.close()
