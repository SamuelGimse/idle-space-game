"""Illustrated compact ship: real art, input, saves, rotation and GPU recovery."""
import json
import runpy
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = runpy.run_path(str(Path(__file__).with_name('browser-upgrade-dock.py')))
button = BASE['button']


def run(browser, url, output):
    data = BASE['fixture']()
    expected = data['journal']['current']
    report = []
    for renderer in ['canvas2d', 'webgl2']:
        for width, height in [(1440, 900), (390, 844), (844, 390), (320, 568)]:
            context = browser.new_context(viewport={'width': width, 'height': height}, has_touch=width < 1000, is_mobile=width < 1000, accept_downloads=True)
            context.add_init_script('if(!localStorage.getItem('+json.dumps(BASE['KEY'])+'))localStorage.setItem('+json.dumps(BASE['KEY'])+','+json.dumps(json.dumps(data['journal']))+')')
            page = context.new_page(); errors = []; fallbacks = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: fallbacks.append(m.text) if 'WebGL scene switched' in m.text else None)
            page.goto(url+'?starter=1&renderer='+renderer)
            canvas = page.locator('canvas.deck')
            expect(canvas).to_have_attribute('data-art-style', 'cel-shaded', timeout=30000)
            expect(canvas).to_have_attribute('data-renderer', renderer)
            expect(canvas).to_have_attribute('data-roof', 'off')
            page.wait_for_timeout(350)
            label = f'{renderer}-{width}x{height}'
            page.screenshot(path=str(output/(label+'-fit.png')))
            button(page, 'Menu').click()
            button(page, 'Zoom in').click()
            button(page, 'Close menu').click()
            page.wait_for_timeout(250)
            page.screenshot(path=str(output/(label+'-close.png')))
            button(page, 'Menu').click();button(page, 'Fit ship').click();button(page, 'Close menu').click()
            # Existing geometry and clicking still refer to the actual machine, not painted props.
            BASE['bench'](page, data)
            expect(page.locator('.station-work')).to_be_visible()
            button(page, 'Close panel').click()
            saved = BASE['export'](page)
            # Art selection must never introduce a save migration or move installed fixtures.
            assert saved['layout'] == expected['layout'], 'Rendering changed the saved physical layout'
            assert not fallbacks, fallbacks
            if renderer == 'webgl2' and width == 390:
                page.evaluate("document.querySelector('canvas.deck').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
                expect(canvas).to_have_attribute('data-renderer', 'canvas2d')
                expect(page.locator('.gpu-fallback')).to_be_visible()
                page.set_viewport_size({'width':844,'height':390})
                page.wait_for_timeout(300)
                page.screenshot(path=str(output/'gpu-recovery-landscape.png'))
            assert not errors, errors
            report.append({'case':label,'layoutPreserved':True,'browserErrors':errors})
            print('PASS '+label, flush=True)
            context.close()
    # The preserved modular/legacy art must not silently switch to the compact ship's skin.
    context=browser.new_context();page=context.new_page();page.goto(url+'?modular=1&renderer=canvas2d')
    expect(page.locator('canvas.deck')).to_have_attribute('data-art-style','original',timeout=30000)
    context.close()
    (output/'report.json').write_text(json.dumps(report,indent=2),encoding='utf-8')


def main():
    parser=ArgumentParser();parser.add_argument('--url');parser.add_argument('--output',type=Path,default=ROOT/'qa-output/cel-art');args=parser.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    server=None
    if args.url:url=args.url
    else:
        server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=ROOT/'dist'))
        Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/'
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            try:run(browser,url,args.output)
            finally:browser.close()
    finally:
        if server:server.shutdown();server.server_close()


if __name__=='__main__':main()
