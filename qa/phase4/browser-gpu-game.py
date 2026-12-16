"""Exercise the built game with full WebGL, native input, saves and CPU fallback."""
import json
import runpy
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[2]
PROBE=r"""(() => {
 const url=new URL(location.href);if(!url.searchParams.has('renderer')){url.searchParams.set('renderer','auto');history.replaceState(null,'',url);}
 const probe=window.sceneProbe={draws:0,readbacks:0,composites:0,gl:null};
 const context=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(kind,...args){if(kind==='webgl2'&&UNSUPPORTED)return null;const result=context.call(this,kind,...args);if(kind==='webgl2'&&this.matches('.deck'))probe.gl=result;return result;};
 const draw=WebGL2RenderingContext.prototype.drawArrays;
 WebGL2RenderingContext.prototype.drawArrays=function(...args){if(this.canvas.matches('.deck'))probe.draws++;return draw.apply(this,args);};
 const read=CanvasRenderingContext2D.prototype.getImageData;
 CanvasRenderingContext2D.prototype.getImageData=function(...args){probe.readbacks++;return read.apply(this,args);};
 const image=CanvasRenderingContext2D.prototype.drawImage;
 CanvasRenderingContext2D.prototype.drawImage=function(...args){if(args[0]===probe.gl?.canvas)probe.composites++;return image.apply(this,args);};
})();"""


def module(name):
    return runpy.run_path(str(Path(__file__).with_name('browser-'+name+'.py')))


def run(browser, origin, output, progression):
    report={}
    for mode in ['auto','canvas2d','unavailable']:
        context=browser.new_context(viewport={'width':1440,'height':900},accept_downloads=True)
        context.add_init_script(PROBE.replace('UNSUPPORTED','true' if mode=='unavailable' else 'false'))
        page=context.new_page();errors=[]
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.goto(origin+'/?starter=1&debug=1'+('&renderer=canvas2d' if mode=='canvas2d' else ''))
        canvas=page.locator('canvas.deck');expect(canvas).to_be_visible(timeout=30000)
        # Vue mounts the canvas before sprite decoding finishes and startScene selects a backend.
        page.wait_for_function("document.querySelector('canvas.deck')?.dataset.renderer")
        expect(canvas).to_have_attribute('data-renderer','webgl2' if mode=='auto' else 'canvas2d')
        page.wait_for_timeout(500)
        before=page.evaluate('({...window.sceneProbe,gl:undefined})')
        page.wait_for_timeout(400)
        after=page.evaluate('({...window.sceneProbe,gl:undefined})')
        if mode=='auto':
            assert after['draws']>before['draws']>0,after
            # Atlas gutters are trimmed once at load. The running WebGL scene must not read back.
            assert after['readbacks']==before['readbacks'],after
            assert after['composites']==0,after
        else:
            assert after['draws']==0 and after['readbacks']>before['readbacks'],after
        module('restoration')['button'](page,'Zoom in').click()
        expect(page.get_by_role('button',name='Fit ship',exact=True)).not_to_have_text('Fit')
        page.get_by_role('button',name='Fit ship',exact=True).click()
        menu_close=page.get_by_role('button',name='Close menu',exact=True)
        if menu_close.is_visible():menu_close.click()
        box=canvas.bounding_box();assert box
        scale=min(box['width']/712,box['height']/544,4)
        canvas.click(position={'x':(box['width']-712*scale)/2+(88+16.5*16)*scale,
                               'y':(box['height']-544*scale)/2+(48+23.5*16)*scale})
        expect(page.locator('.popover .heading strong')).to_have_text('Smelter')
        expect(page.get_by_role('button',name='Restore Room',exact=True)).to_be_visible()
        module('restoration')['close'](page)
        if mode=='auto':
            page.set_viewport_size({'width':390,'height':844})
            page.wait_for_function('''() => {const c=document.querySelector('canvas.deck');return c.width===c.clientWidth&&c.height===c.clientHeight&&c.width<=390;}''')
            page.evaluate("window.sceneProbe.gl.getExtension('WEBGL_lose_context').loseContext()")
            expect(canvas).to_have_attribute('data-renderer','canvas2d')
            expect(page.locator('.gpu-fallback')).to_be_visible()
            readbacks=page.evaluate('window.sceneProbe.readbacks')
            page.wait_for_function('(before)=>window.sceneProbe.readbacks>before',arg=readbacks)
            module('restoration')['button'](page,'Zoom in').click()
            page.screenshot(path=str(output/'context-loss-mobile.png'))
        assert not errors,errors
        report[mode]=after;context.close();print('PASS full-scene '+mode,flush=True)
    if progression:
        for name in ['starter-progression','industry']:
            context=browser.new_context(viewport={'width':1440,'height':900},accept_downloads=True)
            context.add_init_script(PROBE.replace('UNSUPPORTED','false'))
            page=context.new_page();fallback=[]
            page.on('console',lambda message:fallback.append(message.text) if 'WebGL scene switched' in message.text else None)
            module(name)['run'](page,origin,output)
            expect(page.locator('canvas.deck')).to_have_attribute('data-renderer','webgl2')
            assert page.evaluate('window.sceneProbe.draws>0&&window.sceneProbe.composites===0')
            assert not fallback,fallback
            context.close();report[name]='passed with full WebGL'
        deep=module('deep-space')
        deep['manual_flight'](browser,origin,'/?starter=1&debug=1&renderer=webgl2')
        report['manual-flight']='passed with WebGL requested'
    (output/'gpu-game-report.json').write_text(json.dumps(report,indent=2))
    print(json.dumps(report,indent=2),flush=True)


def main():
    parser=ArgumentParser();parser.add_argument('--root',type=Path,default=ROOT/'dist');parser.add_argument('--progression',action='store_true');parser.add_argument('--angle',choices=['swiftshader','d3d11'],default='swiftshader');args=parser.parse_args()
    output=ROOT/'qa-output/gpu-game';output.mkdir(parents=True,exist_ok=True)
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=args.root));worker=Thread(target=server.serve_forever,daemon=True);worker.start()
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(args=['--use-angle='+args.angle]+(['--enable-unsafe-swiftshader'] if args.angle=='swiftshader' else []))
            try:run(browser,f'http://127.0.0.1:{server.server_port}',output,args.progression)
            finally:browser.close()
    finally:server.shutdown();server.server_close();worker.join()

if __name__=='__main__':main()
