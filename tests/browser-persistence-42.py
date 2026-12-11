from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
import os
import shutil
from playwright.sync_api import sync_playwright, expect

project = Path(__file__).resolve().parents[1]
html = (project / 'Idle-Space-Game-Steg-42.html').read_bytes()

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(html)))
        self.end_headers()
        self.wfile.write(html)

    def log_message(self, *_args):
        pass

server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
thread = Thread(target=server.serve_forever, daemon=True)
thread.start()
origin = f'http://127.0.0.1:{server.server_port}/'
key = 'idle-space-game:home-checkpoint-v1'

def click(page, label):
    page.get_by_role('button', name=label, exact=True).click(timeout=8000)

def ready(page):
    expect(page.locator('#callum-status')).not_to_have_text('Loading', timeout=12000)
    expect(page.locator('#error')).to_be_hidden()

try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'), headless=True, args=['--no-sandbox', '--disable-dev-shm-usage'])
        context = browser.new_context(viewport={'width': 1280, 'height': 800})
        first = context.new_page()
        errors = []
        first.on('pageerror', lambda error: errors.append(str(error)))
        first.goto(origin, wait_until='load', timeout=10000)
        ready(first)
        click(first, 'PC')
        expect(first.locator('#details')).to_contain_text('Local autosave: enabled')
        click(first, 'Queue workshop module')
        click(first, 'Save')
        expect(first.locator('#note')).to_contain_text('Game saved', timeout=6000)
        journal = first.evaluate('(key) => JSON.parse(localStorage.getItem(key))', key)
        assert journal['current']['construction']['orders']
        # Read the actual persisted IDB value, not only the journal.
        idb = first.evaluate('''() => new Promise((resolve, reject) => {
          const open = indexedDB.open('idle-space-game', 1);
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const db = open.result;
            const tx = db.transaction('sessions', 'readonly');
            const read = tx.objectStore('sessions').get('home-checkpoint-v1');
            tx.oncomplete = () => { db.close(); resolve(read.result); };
            tx.onerror = () => reject(tx.error);
          };
        })''')
        assert idb['current']['construction']['orders']
        second = context.new_page()
        second.on('pageerror', lambda error: errors.append(str(error)))
        second.goto(origin, wait_until='load', timeout=10000)
        ready(second)
        click(second, 'PC')
        expect(second.locator('#details')).to_contain_text('Local save read-only')
        click(second, 'Save')
        expect(second.locator('#note')).to_contain_text('locked or unavailable')
        second.close()
        first.reload(wait_until='load', timeout=10000)
        ready(first)
        click(first, 'PC')
        expect(first.locator('#details')).to_contain_text('Workshop module')
        # Corrupt the latest journal but leave a valid previous checkpoint.
        first.evaluate('''(key) => {
          const record = JSON.parse(localStorage.getItem(key));
          record.revision += 100;
          record.previous = record.current;
          record.current = {...record.current, version: 99};
          localStorage.setItem(key, JSON.stringify(record));
        }''', key)
        click(first, 'Load')
        expect(first.locator('#note')).to_contain_text('Saved game loaded')
        click(first, 'PC')
        expect(first.locator('#details')).to_contain_text('Workshop module')
        assert not errors, errors
        print('PASS HTTP: actual IndexedDB, journal, reload, single writer across two tabs and invalid current checkpoint recovery.', flush=True)
        context.close()
        browser.close()
finally:
    server.shutdown()
