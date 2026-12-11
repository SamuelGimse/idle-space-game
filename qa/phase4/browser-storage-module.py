"""Exercise byte-verified recovery persistence modules, NOT the full game session."""

import argparse
import hashlib
import json
import shutil
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import Error, sync_playwright


EXPECTED = {
    '42d': '95c5f7c96907074f85fb3504679435619de8d7cc',
    '42e': '6d76e595ccbd8a482d6a15b1eccaeacd93dee109',
}
DATABASES = {'42d': 'idle-space-game', '42e': 'idle-space-game-42e-meals'}
INIT = '''async ({ build, layout }) => {
  const module = await import(`/recovery/${build}/sim/saveSlot.mjs`);
  const session = {
    layoutId: layout,
    value: 0,
    snapshot() {
      return { version: 1, layout: this.layoutId, value: this.value };
    },
    restore(saved) {
      if (saved.version !== 1 || saved.layout !== this.layoutId ||
          !Number.isSafeInteger(saved.value) || saved.value < 0) {
        throw new Error('Invalid fixture state');
      }
      this.value = saved.value;
    },
  };
  const persistence = new module.SessionPersistence(session);
  window.qa = { module, session, persistence };
  const loaded = await persistence.open();
  return {
    loaded,
    writable: persistence.writable,
    value: session.value,
    slot: persistence.slot,
    journal: persistence.journal,
    lock: persistence.lock,
  };
}'''
READ_IDB = '''async ({ database, slot }) => new Promise((resolve, reject) => {
  const open = indexedDB.open(database, 1);
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const db = open.result;
    const tx = db.transaction('sessions', 'readonly');
    const read = tx.objectStore('sessions').get(slot);
    tx.oncomplete = () => { db.close(); resolve(read.result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  };
})'''


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def git_blob_sha(path):
    data = path.read_bytes()
    return hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest()


def open_slot(context, origin, build, layout):
    page = context.new_page()
    page.goto(origin + '/fixture.html', wait_until='load')
    assert page.evaluate('() => window.isSecureContext && Boolean(navigator.locks)')
    state = page.evaluate(INIT, {'build': build, 'layout': layout})
    return page, state


def save_and_read(page, state, build, value):
    page.evaluate('''async (value) => {
      window.qa.session.value = value;
      await window.qa.persistence.save();
    }''', value)
    journal = page.evaluate('(key) => JSON.parse(localStorage.getItem(key))', state['journal'])
    record = page.evaluate(READ_IDB, {'database': DATABASES[build], 'slot': state['slot']})
    assert record == journal, (record, journal)
    assert record['current']['value'] == value
    return record


def run(recovery_root, chromium):
    with TemporaryDirectory() as directory:
        root = Path(directory)
        for build, expected in EXPECTED.items():
            source = recovery_root / build / 'sim' / 'saveSlot.mjs'
            assert git_blob_sha(source) == expected, (build, git_blob_sha(source))
            destination = root / 'recovery' / build / 'sim' / 'saveSlot.mjs'
            destination.parent.mkdir(parents=True)
            shutil.copyfile(source, destination)
            print(f'PASS {build} exact recovery Git blob: {expected}', flush=True)
        (root / 'fixture.html').write_text('<!doctype html><title>Persistence QA</title>', encoding='utf-8')
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=root))
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        origin = f'http://127.0.0.1:{server.server_port}'
        profile = str(root / 'profile')
        try:
            with sync_playwright() as playwright:
                def launch():
                    return playwright.chromium.launch_persistent_context(
                        profile, executable_path=chromium, headless=True, accept_downloads=True,
                        args=['--no-sandbox', '--disable-dev-shm-usage'],
                    )

                context = launch()
                errors = []
                context.on('page', lambda page: page.on('pageerror', lambda error: errors.append(str(error))))
                first, stable = open_slot(context, origin, '42d', 'home-v4')
                assert stable['writable'] and not stable['loaded']
                save_and_read(first, stable, '42d', 11)
                save_and_read(first, stable, '42d', 12)
                print('PASS real IndexedDB commit equals journal', flush=True)

                second, readonly = open_slot(context, origin, '42d', 'home-v4')
                assert readonly['loaded'] and not readonly['writable'] and readonly['value'] == 12
                try:
                    second.evaluate('() => window.qa.persistence.save()')
                    raise AssertionError('Second writer unexpectedly saved')
                except Error as error:
                    assert 'locked or unavailable' in str(error), error
                print('PASS same-origin second tab is read-only', flush=True)

                legacy, legacy_state = open_slot(context, origin, '42d', 'home-v3')
                experiment, experiment_state = open_slot(context, origin, '42e', 'home-v4')
                experiment_legacy, experiment_legacy_state = open_slot(context, origin, '42e', 'home-v3')
                for state in (legacy_state, experiment_state, experiment_legacy_state):
                    assert state['writable'] and not state['loaded']
                for page, state, build, value in (
                    (legacy, legacy_state, '42d', 21),
                    (experiment, experiment_state, '42e', 31),
                    (experiment_legacy, experiment_legacy_state, '42e', 41),
                ):
                    save_and_read(page, state, build, value)
                states = (stable, legacy_state, experiment_state, experiment_legacy_state)
                assert len({state['journal'] for state in states}) == 4
                assert len({state['lock'] for state in states}) == 4
                print('PASS stable/experimental and modular/legacy independent writers and records', flush=True)

                with first.expect_download() as download:
                    first.evaluate('() => window.qa.module.downloadCheckpoint(window.qa.session)')
                exported = json.loads(Path(download.value.path()).read_text(encoding='utf-8'))
                assert exported == {'version': 1, 'layout': 'home-v4', 'value': 12}
                for payload in ('not json', '{"version":99}', '{"version":1,"layout":"home-v4","value":-1}'):
                    try:
                        first.evaluate('''(payload) => window.qa.module.importCheckpoint(
                          window.qa.session, new File([payload], 'save.json'))''', payload)
                        raise AssertionError('Invalid fixture file was accepted')
                    except Error:
                        pass
                    assert first.evaluate('() => window.qa.session.value') == 12
                first.evaluate('''(saved) => window.qa.module.importCheckpoint(
                  window.qa.session, new File([JSON.stringify(saved)], 'save.json'))''',
                               {'version': 1, 'layout': 'home-v4', 'value': 13})
                assert first.evaluate('() => window.qa.session.value') == 13
                save_and_read(first, stable, '42d', 13)
                print('PASS portable download, valid import, three invalid imports preserve fixture state', flush=True)

                first.evaluate('''(key) => {
                  const record = JSON.parse(localStorage.getItem(key));
                  record.revision += 100;
                  record.previous = record.current;
                  record.current = { ...record.current, version: 99 };
                  localStorage.setItem(key, JSON.stringify(record));
                }''', stable['journal'])
                first.evaluate('() => { window.qa.session.value = 0; }')
                assert first.evaluate('() => window.qa.persistence.load()')
                assert first.evaluate('() => window.qa.session.value') == 13
                print('PASS invalid newest checkpoint falls back to valid previous', flush=True)
                second.close()
                first.close()
                reopened, reopened_state = open_slot(context, origin, '42d', 'home-v4')
                assert reopened_state['loaded'] and reopened_state['writable'] and reopened_state['value'] == 13
                assert not errors, errors
                print('PASS closed writer releases lock; reopen recovers saved state', flush=True)
                context.close()

                context = launch()
                context.on('page', lambda page: page.on('pageerror', lambda error: errors.append(str(error))))
                for build, layout, expected in (
                    ('42d', 'home-v4', 13), ('42d', 'home-v3', 21),
                    ('42e', 'home-v4', 31), ('42e', 'home-v3', 41),
                ):
                    _, state = open_slot(context, origin, build, layout)
                    assert state['writable'] and state['loaded'] and state['value'] == expected, state
                assert not errors, errors
                print('PASS browser process restart recovers four independent slots; no page errors', flush=True)
                context.close()
        finally:
            server.shutdown()
            server.server_close()
            thread.join()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('recovery_root', type=Path, help='Path to recovery/ in the pinned recovery checkout')
    parser.add_argument('--chromium', default=shutil.which('chromium'))
    args = parser.parse_args()
    run(args.recovery_root, args.chromium)
