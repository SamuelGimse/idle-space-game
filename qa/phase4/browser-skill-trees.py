"""Readable skill paths, existing specialization rules and saved choices."""

from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json
import subprocess

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
JOURNAL = 'idle-space-game:home-checkpoint-v1:42e-meals:phase5-mining:eva:starter-deck-v4'
VIEWPORTS = [(320, 568), (390, 650), (390, 844), (844, 390), (768, 1024), (1440, 900)]
SKILLS = [
    'mechanics', 'engineering', 'crafting', 'robotics', 'farming', 'piloting',
    'alienResearch', 'mining', 'exploration', 'logistics', 'research',
]


def fixture(mode):
    code = """
      import {createStarterHome} from './src/content/home.ts';
      import {CrewSession} from './src/sim/session.ts';
      const mode=MODE;
      const session=new CrewSession(createStarterHome(mode==='fresh'||mode==='locked-engineering'),undefined,0);
      session.director.setClock(420);
      const current=session.snapshot();
      if(mode!=='fresh'){
        for(const skill of Object.keys(current.crewXp))current.crewXp[skill]=mode==='master'?7140:300;
        current.crewXp.piloting+=66;
      }
      session.restore(current);
      console.log(JSON.stringify({version:1,revision:1,current:session.snapshot(),previous:null}));
    """.replace('MODE', json.dumps(mode))
    return json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', code], cwd=ROOT, text=True,
    ))


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def open_skills(page):
    button(page, 'Menu').click()
    button(page, 'Callum skills').click()
    skills = page.get_by_role('region', name='Callum skills', exact=True)
    expect(skills).to_be_visible()
    return skills


def skill_overview(skills):
    overview = skills.get_by_role('list', name='All skills')
    expect(overview).to_be_visible()
    cards = overview.locator('button.skill-card')
    expect(cards).to_have_count(len(SKILLS))
    assert set(cards.evaluate_all("(cards)=>cards.map(card=>card.id.replace('skill-overview-', ''))")) == set(SKILLS)
    for card in cards.all():
        expect(card.locator('.level-badge')).to_contain_text('L')
        expect(card.locator('.overview-xp')).to_contain_text('XP')
        assert card.locator('progress').evaluate('(bar)=>bar.max > 0 && bar.value >= 0')
    assert skills.locator('.skill-root').count() == 0
    assert overview.evaluate('(el)=>el.scrollWidth <= el.clientWidth + 1')
    return overview


def select_skill(page, skills, skill):
    back = button(skills, '← All skills')
    if back.is_visible():
        inside(page, back)
        back.click()
    overview = skill_overview(skills)
    card = overview.locator(f'button#skill-overview-{skill}')
    inside(page, card)
    card.click()
    expect(back).to_be_focused()
    expect(overview).to_have_count(0)
    expect(skills.locator('.skill-root')).to_be_visible()


def inside(page, item):
    item.scroll_into_view_if_needed()
    box = item.bounding_box()
    size = page.viewport_size
    assert box and size
    assert box['x'] >= -1 and box['y'] >= -1, box
    assert box['x'] + box['width'] <= size['width'] + 1, box
    assert box['y'] + box['height'] <= size['height'] + 1, box
    assert box['height'] >= 44 and box['width'] >= 44, box


def save(page):
    button(page, 'Close panel').click()
    button(page, 'Menu').click()
    button(page, 'Settings').click()
    page.locator('.settings summary').filter(has_text='Local saves').click()
    button(page, 'Save').click()
    expect(page.get_by_text('Game saved locally', exact=True)).to_be_visible()
    return page.evaluate('(key)=>JSON.parse(localStorage.getItem(key)).current', JOURNAL)


def run(browser, url, width, height, mode, output):
    seeded = fixture(mode)
    context = browser.new_context(
        viewport={'width': width, 'height': height}, has_touch=True, is_mobile=width < 1000,
    )
    context.add_init_script(
        'localStorage.setItem(' + json.dumps(JOURNAL) + ','
        + json.dumps(json.dumps(seeded)) + ')'
    )
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_locator_handler(
        button(page, 'Close reward'), lambda close_reward: close_reward.click(),
    )
    page.clock.install(time=0)
    page.clock.pause_at(0)
    page.goto(url)
    expect(page.locator('canvas.deck')).to_be_visible()
    # Paint the scene before the 33ms gameplay timer starts; UI choices must not spend XP.
    page.clock.run_for(17)
    skills = open_skills(page)
    page.screenshot(path=output / f'initial-{mode}-{width}x{height}.png')
    skill_overview(skills)
    for skill in SKILLS:
        select_skill(page, skills, skill)
        expect(skills.locator('.skill-root')).to_be_visible()
        assert skills.locator('.skill-root').count() == 1
        assert skills.evaluate('(el)=>el.scrollWidth <= el.clientWidth + 1')
        for text in skills.locator('.perk-node p').all():
            assert text.bounding_box()['width'] >= 180, text.bounding_box()
            assert text.bounding_box()['height'] < 160, text.inner_text()
        for name in skills.locator('.branch-name').all():
            assert name.bounding_box()['width'] >= 85, name.bounding_box()
            assert name.bounding_box()['height'] < 80, name.inner_text()

    select_skill(page, skills, 'piloting')
    panel = page.locator('.skills-panel')
    page.locator('.bar-content').evaluate('(el)=>el.scrollTop=0')
    page.screenshot(path=output / f'piloting-{mode}-{width}x{height}.png')
    button(skills, 'Preview Long-distance Pilot').click()
    inside(page, button(skills, 'Preview Long-distance Pilot'))
    expect(skills.locator('.path-heading')).to_contain_text('Long-distance Pilot')
    if mode == 'fresh':
        expect(button(skills, 'Piloting L3 required')).to_be_disabled()
        assert skills.locator('.skill-path li.locked').count() == 3
    else:
        inside(page, button(skills, 'Choose Long-distance Pilot'))
        button(skills, 'Choose Long-distance Pilot').click()
        expect(button(skills, 'Selected specialization')).to_be_disabled()
        assert skills.locator('.skill-path li.active').count() == (3 if mode == 'master' else 1)
        skills.locator('.skill-path li').last.scroll_into_view_if_needed()
        page.screenshot(path=output / f'perks-{mode}-{width}x{height}.png')
        select_skill(page, skills, 'engineering')
        if mode == 'locked-engineering':
            expect(button(skills, 'Bring the Build PC online')).to_be_disabled()
        else:
            button(skills, 'Preview Installer').click()
            button(skills, 'Choose Installer').click()
            expect(button(skills, 'Selected specialization')).to_be_disabled()
            button(skills, 'Use queue order').click()
            expect(button(skills, 'Choose Installer')).to_be_enabled()
            button(skills, 'Preview Shipwright').click()
            button(skills, 'Choose Shipwright').click()
        stored = save(page)
        assert stored['industry']['branches']['piloting'] == 'b'
        assert stored['crewXp'] == seeded['current']['crewXp'], {'before': seeded['current']['crewXp'], 'after': stored['crewXp']}
        assert stored['production']['stock'] == seeded['current']['production']['stock'], {'before': seeded['current']['production']['stock'], 'after': stored['production']['stock']}
        if mode != 'locked-engineering':
            assert stored['engineeringBranch'] == 'shipwright'
        page.reload()
        expect(page.locator('canvas.deck')).to_be_visible()
        skills = open_skills(page)
        select_skill(page, skills, 'piloting')
        expect(button(skills, 'Preview Long-distance Pilot')).to_have_attribute('aria-pressed', 'true')
        expect(button(skills, 'Selected specialization')).to_be_disabled()

    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors
    context.close()
    print(f'PASS skill trees: {mode}, 11 visible overview cards, readable paths/choices/save {width}x{height}', flush=True)


def main():
    parser = ArgumentParser()
    parser.add_argument('--artifact', default='dist/index.html')
    parser.add_argument('--output', default='qa-output/skill-trees')
    args = parser.parse_args()
    output = ROOT / args.output
    output.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(
        ('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT),
    )
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            url = f'http://127.0.0.1:{server.server_port}/{args.artifact}?starter=1&renderer=canvas2d'
            for width, height in VIEWPORTS:
                for mode in ['fresh', 'trained', 'master']:
                    run(browser, url, width, height, mode, output)
            run(browser, url, 390, 650, 'locked-engineering', output)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == '__main__':
    main()
