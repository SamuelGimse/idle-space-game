"""Real Vue payoff components and first physical delivery, in isolated headless Chromium."""
import json
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
import subprocess
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'qa-output/reward-payoffs'
OUT.mkdir(parents=True, exist_ok=True)
HARNESS = """<html><head><style>body{margin:0;background:#0c1920;color:#ddd;font:12px monospace}main{max-width:360px;margin:auto}</style></head><body><main id="app"></main><script type="module">
import {createApp, ref} from 'vue/dist/vue.esm-bundler.js';
import HaulReceipt from '/src/ui/HaulReceipt.vue';
import SalvageFind from '/src/ui/SalvageFind.vue';
import RewardJourney from '/src/ui/RewardJourney.vue';
import {CrewSession} from '/src/sim/session.ts';
import {createStarterHome} from '/src/content/home.ts';
import {rewardPayoffs} from '/src/sim/rewardPayoffs.ts';
const world=createStarterHome(false), session=new CrewSession(world); session.enableFeedback(); session.industry.salvage('payoff-browser-find');
const event=session.feedback.since(0).find(e=>e.kind==='salvage');
const line=event.lines.find(l=>l.rarity); window.session=session; window.before=JSON.stringify(session.snapshot());
const readout=rewardPayoffs(session,world); readout.robots=[{id:'copper',name:'Copper Hauler',firstTrip:true},{id:'finch',name:'Cargo Finch',firstTrip:true}];
const haul={id:44,lines:[{quantity:5},{label:'Iron ore',material:'ironOre',quantity:5,value:'+5'}]};
window.events=[]; window.find=line;
createApp({components:{HaulReceipt,SalvageFind,RewardJourney},setup(){return {line,haul,readout,reduced:ref(matchMedia('(prefers-reduced-motion: reduce)').matches),watch:id=>window.events.push(id)}},template:`<RewardJourney :readout="readout" @watch-robot="watch"/><SalvageFind :line="line" :reduced="reduced"/><HaulReceipt :event="haul" :reduced="reduced"/>`}).mount('#app');
</script></body></html>"""
(OUT / 'harness.html').write_text(HARNESS)


def main():
    parser=ArgumentParser(); parser.add_argument('--artifact'); args=parser.parse_args()
    server=None
    if args.artifact:
        server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=ROOT))
        Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        browser=p.chromium.launch()
        for width,height,reduced in [(1440,900,'no-preference'),(390,844,'reduce'),(320,568,'reduce'),(844,390,'no-preference')]:
            context=browser.new_context(viewport={'width':width,'height':height},has_touch=width<900,reduced_motion=reduced)
            page=context.new_page(); errors=[]; page.on('pageerror',lambda error:errors.append(str(error)))
            page.goto('http://127.0.0.1:5179/qa-output/reward-payoffs/harness.html')
            expect(page.get_by_role('button',name='Reveal recovered find')).to_be_visible()
            name=page.evaluate('window.find.label')
            expect(page.locator('.find-details')).to_have_count(0)
            page.get_by_role('button',name='Reveal recovered find').click()
            expect(page.locator('.find-details')).to_contain_text(name)
            assert page.evaluate('JSON.stringify(window.session.snapshot())===window.before')
            for name,robot in [('Copper Hauler','copper'),('Cargo Finch','finch')]:
                page.get_by_role('button',name=name+'’s first delivery Watch →').click()
                assert page.evaluate('window.events.at(-1)')==robot
            expect(page.locator('.haul-receipt > strong')).to_have_text('5 fragments collected')
            assert page.locator('.haul-receipt').evaluate('el=>getComputedStyle(el).pointerEvents')=='none'
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            if reduced=='reduce': assert page.locator('.find-details').evaluate('el=>getComputedStyle(el).animationName')=='none'
            page.screenshot(path=OUT / f'payoffs-{width}x{height}.png')
            assert not errors,errors
            context.close(); print(f'PASS payoff components {width}x{height} reduced={reduced}',flush=True)
        # Real primary transport journey saved mid-carry; the callback must end watch and add keepsake.
        code="""import {CrewSession} from './src/sim/session.ts';import {createStarterHome} from './src/content/home.ts';const s=new CrewSession(createStarterHome(false));const v=s.snapshot();v.restoration.pipCommissioned=true;v.pip.enabled=true;v.production.stock.ironOre=3;s.restore(v);s.director.setClock(420);s.enableFeedback();s.setTransportPolicy('pip');s.requestSmeltIron();for(let n=0;n<600&&!s.botCargo;n++)s.tick(1/30);if(!s.botCargo)throw Error('No cargo');console.log(JSON.stringify({version:1,revision:1,current:s.snapshot(),previous:null}));"""
        seed=json.loads(subprocess.run(['node','--experimental-strip-types','--input-type=module','-e',code],cwd=ROOT,check=True,capture_output=True,text=True).stdout)
        prefix='idle-space-game' if args.artifact else 'idle-space-game-feedback-test'
        key=prefix+':home-checkpoint-v1:42e-meals:phase5-mining:eva:starter-deck-v4'
        context=browser.new_context(viewport={'width':390,'height':844},has_touch=True)
        context.add_init_script(f'localStorage.setItem({json.dumps(key)},{json.dumps(json.dumps(seed))});')
        page=context.new_page(); page.clock.install(time=0); page.clock.pause_at(0)
        game_url=f'http://127.0.0.1:{server.server_port}/{args.artifact}?renderer=auto' if server else 'http://127.0.0.1:5179/?starter=1&feedbackPreview=1&renderer=canvas2d'
        page.goto(game_url)
        expect(page.locator('canvas.deck')).to_be_visible(); page.clock.run_for(300)
        page.get_by_role('button',name='Menu',exact=True).click()
        page.get_by_role('button',name='Pip’s first delivery Watch →').click()
        expect(page.get_by_text('Following Pip · drag or zoom to stop',exact=True)).to_be_visible()
        for _ in range(12): page.clock.run_for(1000)
        page.get_by_role('button',name='Menu',exact=True).click()
        expect(page.locator('.first-trip')).to_have_count(0)
        page.locator('.keepsakes summary').click()
        expect(page.locator('.keepsakes')).to_contain_text('Pip · first delivery')
        page.screenshot(path=OUT/'first-delivery-mobile.png')
        context.close(); browser.close(); print('PASS real first delivery follow, completion and keepsake',flush=True)
    if server: server.shutdown()

if __name__=='__main__': main()
