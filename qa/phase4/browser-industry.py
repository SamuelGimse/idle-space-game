"""Seeded integration fixture: real Industry UI, atomic costs and portable queued work.

Fresh balance/progression remains covered by browser-starter-progression.py.
This fixture supplies materials through the public save importer, never app internals.
"""

import json
import re
import runpy
import subprocess
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
BASE = runpy.run_path(str(Path(__file__).with_name('browser-restoration.py')))
PROGRESSION = runpy.run_path(str(Path(__file__).with_name('browser-starter-progression.py')))
button, close = BASE['button'], BASE['close']
export_save, import_save, until = BASE['export_save'], BASE['import_save'], BASE['until']


def fixture():
    source = """
      import { CrewSession } from './src/sim/session.ts';
      import { createStarterHome } from './src/content/home.ts';
      const session = new CrewSession(createStarterHome(false));
      const save = session.snapshot();
      save.production.stock = { ironOre: 0, ironBar: 20, copperBar: 20, glass: 5, silicates: 8 };
      save.industry.technologies = ['T00', 'T01'];
      session.restore(save);
      session.director.setClock(420);
      process.stdout.write(JSON.stringify(session.snapshot()));
    """
    result = subprocess.run(
        ['node', '--experimental-strip-types', '--input-type=module'],
        input=source, text=True, capture_output=True, check=True, cwd=ROOT,
    )
    return json.loads(result.stdout)



def tank_and_robot_fixture():
    source = """
      import { CrewSession } from './src/sim/session.ts';
      import { createStarterHome } from './src/content/home.ts';
      import { technologies } from './src/content/industryCatalog.ts';
      const session = new CrewSession(createStarterHome(false));
      const save = session.snapshot();
      save.production.stock = { ironOre: 0, ironBar: 50, copperBar: 50, glass: 50, frame: 20, circuit: 30, coolant: 40 };
      save.industry.technologies = technologies.map(tech => tech.id);
      session.restore(save); session.director.setClock(420);
      for (let index = 0; index < 2; index++) {
        const before = new Set(session.industry.snapshot().machines.map(unit => unit.id));
        if (!session.shipRooms.some(room => session.requestIndustryRecipe('R30', room.id))) throw new Error('No tank footprint');
        const unit = session.industry.snapshot().machines.find(unit => !before.has(unit.id));
        if (!unit) throw new Error('No tank installation');
        for (let step = 0; step < 8000 && !session.industry.machine(unit.id)?.installed; step++) session.tick(0.1);
        if (!session.industry.machine(unit.id)?.installed) throw new Error('Tank installation stalled');
        session.industry.assignFluid(unit.id, 'coolant');
      }
      for (let index = 0; index < 200 && session.industry.items.filter(find => find.kind === 'robot').length < 3; index++) session.industry.salvage('art-original-' + index);
      const result = session.snapshot(); const tanks = result.industry.machines.filter(unit => unit.kind === 'Fluid Tank');
      tanks[0].tankQuantity = 10; tanks[1].tankQuantity = 30; session.restore(result);
      process.stdout.write(JSON.stringify(session.snapshot()));
    """
    result = subprocess.run(['node', '--experimental-strip-types', '--input-type=module'], input=source, text=True, capture_output=True, check=True, cwd=ROOT)
    return json.loads(result.stdout)

def industry(page, view='recipes'):
    button(page, 'Work PC').click()
    button(page, 'Industry').click()
    panel = page.get_by_role('region', name='Industry and research')
    panel.get_by_role('button', name={'recipes': 'Crafting', 'machines': 'Machines', 'research': 'Research', 'materials': 'Materials', 'finds': 'Finds'}[view], exact=True).click()
    return panel


def finish(page):
    button(page, 'Work PC').click()
    button(page, 'Production').click()
    until(page, lambda: page.get_by_text('No jobs in this queue', exact=True).is_visible(), seconds=400)
    close(page)


def run(page, origin, output):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.goto(origin + '/?starter=1&debug=1')
    expect(page.locator('canvas.deck')).to_be_visible()
    import_save(page, fixture())
    button(page, 'Construction PC').click()
    button(page, 'Rooms').click()
    blueprints = page.get_by_role('group', name='Blueprints')
    expect(blueprints.locator('.industry-art')).to_have_count(42)
    expect(blueprints.locator('.industry-art image')).to_have_count(42)
    assert blueprints.locator('.industry-art svg').evaluate_all('(sprites) => new Set(sprites.map(sprite => sprite.getAttribute("viewBox"))).size === 42')
    assert blueprints.locator('.industry-art image').evaluate_all("""async (sprites) => {
      const atlases = [...new Set(sprites.map(sprite => sprite.getAttribute('href')))];
      const sizes = await Promise.all(atlases.map(async (source) => {
        const image = new Image(); image.src = source; await image.decode();
        return image.naturalWidth;
      }));
      return sizes.length === 1 && sizes[0] === 1254;
    }""")
    page.screenshot(path=output / 'industry-rooms.png')
    close(page)
    panel = industry(page)
    bounds = panel.bounding_box()
    assert bounds and bounds['width'] <= 980 and bounds['height'] <= 380, bounds
    assert panel.locator('.thumbnail .industry-art').count() >= 8
    page.screenshot(path=output / 'industry-crafting.png')
    panel.get_by_role('searchbox', name='Find recipe').fill('Frame')
    panel.get_by_role('button', name='Select Frame R09', exact=True).click()
    card = panel.get_by_role('article', name='Selected recipe')
    expect(card.locator('[data-cost-material="ironBar"][data-cost-quantity="2"]')).to_be_visible()
    expect(card.locator('[data-cost-material="copperBar"][data-cost-quantity="1"]')).to_be_visible()
    action_bounds = card.get_by_role('button', name='Produce Frame', exact=True).bounding_box()
    assert action_bounds and action_bounds['width'] < 160, action_bounds
    card.get_by_role('button', name='Produce Frame', exact=True).click()
    close(page)
    queued = export_save(page)
    frame = next(order for order in queued['production']['orders'] if order['recipeId'] == 'R09')
    assert frame['machineBound'] and frame['stationId'] == 'craftBench'
    import_save(page, queued)
    finish(page)
    crafted = export_save(page)
    assert crafted['production']['stock']['frame'] == 1
    assert crafted['production']['stock']['ironBar'] == 18
    assert crafted['production']['stock']['copperBar'] == 19
    panel = industry(page, 'research')
    research = panel.get_by_role('button', name='Research Solar Engineering', exact=True)
    expect(research).to_be_enabled()
    research.click()
    close(page)
    finish(page)
    researched = export_save(page)
    assert 'T03' in researched['industry']['technologies']
    assert researched['production']['stock']['glass'] == 4
    assert researched['crewXp']['research'] > 0
    panel = industry(page, 'machines')
    expect(panel.get_by_role('button', name='Inspect Workbench craftBench', exact=True)).to_be_visible()
    assert panel.locator('img').evaluate_all('(images) => images.every(image => image.complete && image.naturalWidth > 0)')
    page.screenshot(path=output / 'industry-machines.png')
    page.set_viewport_size({'width': 390, 'height': 844})
    bounds = panel.bounding_box()
    assert bounds and bounds['x'] >= 0 and bounds['x'] + bounds['width'] <= 390, bounds
    assert panel.evaluate('(element) => element.scrollWidth <= element.clientWidth'), 'Mobile industry overflows'
    page.screenshot(path=output / 'industry-mobile.png')
    page.set_viewport_size({'width': 1440, 'height': 900})
    close(page)
    page.reload()
    import_save(page, researched)
    panel = industry(page, 'research')
    expect(panel.get_by_role('button', name='Research Solar Engineering', exact=True)).to_be_disabled()
    close(page)
    PROGRESSION['open_station'](page, 16.5, 23.5, 'Smelter')
    button(page, 'Automatic smelting').click()
    page.get_by_label('Automatic furnace product', exact=True).select_option('R08')
    expect(button(page, 'Automatic smelting')).to_have_attribute('aria-pressed', 'true')
    close(page)
    automatic = export_save(page)
    assert next(machine for machine in automatic['industry']['machines'] if machine['id'] == 'furnace')['autoRecipeId'] == 'R08'
    import_save(page, automatic)
    button(page, 'Work PC').click()
    button(page, 'Production').click()
    expect(page.get_by_text('No jobs in this queue', exact=True)).to_be_visible()
    expect(page.get_by_role('region', name='Work PC').get_by_text('0/3 slots', exact=True)).to_be_visible()
    close(page)
    panel = industry(page, 'materials')
    glass = panel.get_by_role('button', name=re.compile(r'^Glass · '))
    until(page, lambda: int(glass.get_attribute('aria-label').split(' · ')[1].split()[0]) > 4, seconds=400)
    panel.get_by_role('button', name='Machines', exact=True).click()
    panel.get_by_role('button', name='Inspect Furnace furnace', exact=True).click()
    expect(panel.get_by_label('Automatic product', exact=True)).to_have_value('R08')
    page.screenshot(path=output / 'industry-auto.png')
    panel.get_by_label('Automatic product', exact=True).select_option('')
    close(page)
    stopped = export_save(page)
    assert 'autoRecipeId' not in next(machine for machine in stopped['industry']['machines'] if machine['id'] == 'furnace')
    assert not errors, errors
    (output / 'industry-ledger.json').write_text(json.dumps(stopped, indent=2), encoding='utf-8')
    supplemental = tank_and_robot_fixture()
    import_save(page, supplemental)
    tanks = [unit for unit in supplemental['industry']['machines'] if unit['kind'] == 'Fluid Tank']
    panel = industry(page, 'machines')
    for unit in tanks:
        panel.get_by_role('button', name='Inspect Fluid Tank ' + unit['id'], exact=True).click()
        expect(panel.get_by_text(str(unit['tankQuantity']) + ' / 40 units', exact=True)).to_be_visible()
        expect(panel.get_by_role('button', name='Load stored fluid', exact=True)).to_be_disabled()
    page.screenshot(path=output / 'industry-tank-contents.png')
    panel.get_by_role('button', name='Finds', exact=True).click()
    originals = [find for find in supplemental['industry']['finds'] if find['kind'] == 'robot']
    views = set()
    for original in originals:
        panel.get_by_role('button', name='Inspect ' + original['name'] + ' ' + original['id'], exact=True).click()
        art = panel.get_by_role('article', name='Selected find').locator('.machine-stage svg')
        views.add(art.get_attribute('viewBox'))
        assert art.locator('image').get_attribute('width') == '1161'
        assert art.locator('image').evaluate("""async element => { const image = new Image(); image.src = element.getAttribute('href'); await image.decode(); return image.naturalWidth === 1161; }""")
    assert len(views) == 3, 'Original robots share the same sprite cell'
    page.screenshot(path=output / 'industry-original-robots.png')
    assert not errors, errors
    print('PASS seeded Industry UI: room/original graphics, independent tank contents, craft, research, portable saves and idle Auto glass without Work slots')


def main():
    output = ROOT / 'qa-output'
    output.mkdir(exist_ok=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT / 'dist'))
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        with TemporaryDirectory() as profile, sync_playwright() as playwright:
            context = playwright.chromium.launch_persistent_context(
                profile, headless=True, accept_downloads=True, viewport={'width': 1440, 'height': 900},
            )
            context.tracing.start(screenshots=True, snapshots=True, sources=True)
            try:
                run(context.new_page(), f'http://127.0.0.1:{server.server_port}', output)
            finally:
                context.tracing.stop(path=str(output / 'industry-trace.zip'))
                context.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
