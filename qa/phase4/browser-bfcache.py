"""Exercise real Back/Forward Cache persistence with the full Chromium browser."""

import json
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import TimeoutError, expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
JOURNAL = 'idle-space-game:home-checkpoint-v1:42e-meals:phase5-mining:eva:starter-deck-v4'
BLANK = '/__bfcache_blank__'
OBSERVE = """() => {
  const state = { id: crypto.randomUUID(), events: [] };
  window.bfcacheProbe = state;
  for (const type of ['pagehide', 'pageshow']) {
    addEventListener(type, event => state.events.push({ type, persisted: event.persisted }));
  }
}"""


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass

    def do_GET(self):
        if urlsplit(self.path).path != BLANK:
            return super().do_GET()
        body = b'<!doctype html><title>Navigation target</title><p>Return with browser Back.</p>'
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def button(page, label):
    return page.get_by_role('button', name=label, exact=True)


def settings(page, adapter):
    if button(page, 'Save file').is_visible():
        return
    if not button(page, 'Settings').is_visible():
        button(page, 'Menu').click()
    button(page, 'Settings').click()
    if adapter == 'standalone' and button(page, 'Game').is_visible():
        button(page, 'Game').click()


def journal(page):
    return page.evaluate('(key) => JSON.parse(localStorage.getItem(key))', JOURNAL)


def save(page, adapter, writable=True):
    settings(page, adapter)
    if not button(page, 'Save').is_visible():
        page.get_by_text('Local saves', exact=True).click()
    before = journal(page)
    button(page, 'Save').click()
    if not writable:
        expect(page.get_by_text(
            'Local save locked or unavailable. Use Save file in Settings.', exact=True,
        )).to_be_visible()
        return journal(page)
    expect(page.get_by_text('Game saved locally', exact=True)).to_be_visible()
    page.wait_for_function(
        """({key, revision}) => JSON.parse(localStorage.getItem(key))?.revision > revision""",
        arg={'key': JOURNAL, 'revision': before['revision'] if before else 0},
    )
    return journal(page)


def export(page, adapter):
    settings(page, adapter)
    with page.expect_download() as download:
        button(page, 'Save file').click()
    return json.loads(Path(download.value.path()).read_text(encoding='utf-8'))


def open_game(context, url, adapter, errors):
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url)
    selector = '#deck' if adapter == 'standalone' else 'canvas.deck'
    expect(page.locator(selector)).to_be_visible()
    page.wait_for_function(
        '(selector) => document.querySelector(selector).width > 300', arg=selector,
    )
    return page


def park(page):
    page_id = page.evaluate('window.bfcacheProbe.id')
    page.evaluate('(path) => { location.assign(path); }', BLANK)
    page.wait_for_url('**' + BLANK)
    return page_id


def back(page, page_id):
    # A cached document does not emit a second load event. Check its identity and pageshow.
    page.evaluate('history.back()')
    try:
        page.wait_for_function("""(id) => window.bfcacheProbe?.id === id &&
          window.bfcacheProbe.events.some(event => event.type === 'pageshow' && event.persisted)
        """, arg=page_id, timeout=10000)
    except TimeoutError:
        print(page.evaluate("""() => ({probe: window.bfcacheProbe,
          navigation: performance.getEntriesByType('navigation').map(entry =>
            ({type: entry.type, reasons: entry.notRestoredReasons?.toJSON()}))})"""), flush=True)
        raise


def wait_for_autosave(page, previous):
    page.wait_for_function("""({key, revision}) => {
      const current = JSON.parse(localStorage.getItem(key));
      return current?.revision > revision;
    }""", arg={'key': JOURNAL, 'revision': previous['revision']}, timeout=15000)
    return journal(page)


def writer(context, url, adapter, errors):
    page = open_game(context, url, adapter, errors)
    initial = save(page, adapter)
    page_id = park(page)
    hidden = journal(page)
    assert hidden['revision'] > initial['revision']
    back(page, page_id)
    automatic = wait_for_autosave(page, hidden)
    assert automatic['current']['director']['elapsed'] > hidden['current']['director']['elapsed']
    manual = save(page, adapter)
    assert manual['revision'] > automatic['revision']
    portable = export(page, adapter)
    assert portable['director']['elapsed'] >= manual['current']['director']['elapsed']
    # Repeating Back also checks that lifecycle listeners were retained rather than once-only.
    page_id = park(page)
    hidden = journal(page)
    back(page, page_id)
    assert save(page, adapter)['revision'] > hidden['revision']
    print(f'PASS {adapter}: cached writer resumes automatic/manual saves and a second Back', flush=True)


def reader(context, url, adapter, errors):
    owner = open_game(context, url, adapter, errors)
    save(owner, adapter)
    page = open_game(context, url, adapter, errors)
    save(page, adapter, writable=False)
    independent = export(page, adapter)
    independent['callumWorkFocus'] = 'construction'
    page.locator('input[type=file]').set_input_files({
        'name': 'independent-reader.json',
        'mimeType': 'application/json',
        'buffer': json.dumps(independent).encode(),
    })
    expect(page.get_by_text('Save file loaded', exact=True)).to_be_visible()
    assert export(page, adapter)['callumWorkFocus'] == 'construction'
    page_id = park(page)
    back(page, page_id)
    save(page, adapter, writable=False)
    assert export(page, adapter)['callumWorkFocus'] == 'construction'
    assert journal(owner)['current'].get('callumWorkFocus', 'balanced') == 'balanced'
    save(owner, adapter)
    print(f'PASS {adapter}: cached read-only tab preserves its independent game and cannot write', flush=True)


def takeover(context, url, adapter, errors):
    original = open_game(context, url, adapter, errors)
    save(original, adapter)
    page_id = park(original)
    original.wait_for_function("""async () => (await navigator.locks.query()).held.length === 0""")
    replacement = open_game(context, url, adapter, errors)
    # A legitimate portable preference change identifies the newer tab's checkpoint.
    newest = export(replacement, adapter)
    newest['callumWorkFocus'] = 'research'
    replacement.locator('input[type=file]').set_input_files({
        'name': 'newer-tab.json',
        'mimeType': 'application/json',
        'buffer': json.dumps(newest).encode(),
    })
    expect(replacement.get_by_text('Save file loaded', exact=True)).to_be_visible()
    saved = save(replacement, adapter)
    assert saved['current']['callumWorkFocus'] == 'research'
    back(original, page_id)
    save(original, adapter, writable=False)
    assert export(original, adapter)['callumWorkFocus'] == 'research'
    assert journal(original)['revision'] >= saved['revision']
    replacement.close()
    original.wait_for_function("""async () => (await navigator.locks.query()).held.length === 0""")
    page_id = park(original)
    hidden = journal(original)
    back(original, page_id)
    automatic = wait_for_autosave(original, hidden)
    assert automatic['current']['callumWorkFocus'] == 'research'
    assert save(original, adapter)['current']['callumWorkFocus'] == 'research'
    print(f'PASS {adapter}: newer writer is adopted; cached reader later reacquires safely', flush=True)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--artifact', default='dist/index.html')
    parser.add_argument('--query', default='starter=1')
    parser.add_argument('--adapter', choices=['vue', 'standalone'], default='vue')
    parser.add_argument('--case', choices=['all', 'writer', 'reader', 'takeover'], default='all')
    parser.add_argument('--chromium', help='Optional full Chromium executable, not headless-shell')
    args = parser.parse_args()
    artifact = ROOT / args.artifact
    assert artifact.is_file(), f'Build the requested artifact first: {artifact}'
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=ROOT))
    Thread(target=server.serve_forever, daemon=True).start()
    path = '/' + artifact.relative_to(ROOT).as_posix()
    url = f'http://127.0.0.1:{server.server_port}{path}'
    if args.query:
        url += '?' + args.query
    errors = []
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(
                channel='chromium', executable_path=args.chromium, headless=True,
                ignore_default_args=['--disable-back-forward-cache'],
                args=['--enable-features=BackForwardCache'],
            )
            for name, scenario in [('writer', writer), ('reader', reader), ('takeover', takeover)]:
                if args.case not in ('all', name):
                    continue
                context = browser.new_context(accept_downloads=True, viewport={'width': 1280, 'height': 800})
                context.add_init_script('(' + OBSERVE + ')()')
                try:
                    scenario(context, url, args.adapter, errors)
                finally:
                    context.close()
            browser.close()
        assert not errors, errors
        print(f'PASS {args.adapter}: real BFCache lifecycle with no page errors', flush=True)
    finally:
        server.shutdown()


if __name__ == '__main__':
    main()
