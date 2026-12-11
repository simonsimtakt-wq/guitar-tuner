// Run from the repository root with node --test tests/reliability.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync('index.html', 'utf8');
function section(start, end) {
  const offset = html.indexOf(start);
  const limit = html.indexOf(end, offset + 1);
  assert.ok(offset >= 0 && limit > offset, start);
  return html.slice(offset, limit);
}

function editor(failKey) {
  const data = new Map([['songbook.songs', '{"songs":[]}']]);
  const elements = { sbEditText: { value: 'Test' }, sbEditSheet: { hidden: false } };
  const ctx = {
    SB: { songs: [], hidden: [], prefs: {}, st: { cur: 'original' },
      lists: { fav: ['original'], lists: [{ ids: ['a', 'original'] }, { ids: ['original', 'b'] }] } },
    sbEditId: 'original',
    sbGet: () => ({ rec: { pd: true, id: 'original' } }),
    sbHasChordPro: () => true,
    sbParse: () => ({ meta: { title: 'Test' } }),
    sbShow() {},
    $: id => elements[id],
    toast(message, label, undo) { ctx.message = message; ctx.undo = undo; },
    localStorage: {
      getItem: key => data.get(key) ?? null,
      removeItem: key => data.delete(key),
      setItem(key, value) {
        if (key === failKey) throw new Error('QuotaExceededError');
        data.set(key, value);
      }
    },
    data, elements
  };
  vm.runInNewContext([
    section('function saveEntries(', '(() => {'),
    section('function sbSave(', 'const sbCache'),
    section('function sbNewId()', 'function sbAdoptPack'),
    section('function sbSaveEdit()', '\n}') + '\n}',
    section('function sbListsRename(', 'function sbSetList')
  ].join('\n'), ctx);
  return ctx;
}

test('undo restores the original favorite and both list positions on disk', () => {
  const ctx = editor();
  const lists = JSON.stringify(ctx.SB.lists);
  ctx.sbSaveEdit();
  assert.equal(ctx.SB.lists.fav[0], ctx.SB.songs[0].id);
  ctx.undo();
  assert.equal(ctx.data.get('songbook.lists'), lists);
  assert.equal(ctx.data.get('songbook.songs'), '{"songs":[]}');
  assert.equal(JSON.parse(ctx.data.get('songbook.state')).cur, 'original');
});

for (const key of ['songbook.songs', 'songbook.lists']) {
  test('write failure at ' + key + ' keeps the editor open and rolls back', () => {
    const ctx = editor(key);
    const before = JSON.stringify(ctx.SB);
    const stored = new Map(ctx.data);
    ctx.sbSaveEdit();
    assert.equal(JSON.stringify(ctx.SB), before);
    assert.deepEqual(ctx.data, stored);
    assert.equal(ctx.elements.sbEditSheet.hidden, false);
    assert.match(ctx.message, /fehlgeschlagen/);
  });
}

test('backup rejects malformed songs and rolls back a partial restore', () => {
  const ctx = editor('metro.state');
  assert.equal(ctx.validBackupEntry('songbook.songs', '{"songs":[{}]}'), false);
  assert.equal(ctx.validBackupEntry('songbook.songs', '{"songs":[]}'), true);
  const stored = new Map(ctx.data);
  assert.equal(ctx.saveEntries([['app.view','songs'], ['songbook.songs','{"songs":[{"id":"a","src":"test"}]}'], ['metro.state','{}']]), false);
  assert.deepEqual(ctx.data, stored);
});

test('full cache covers all recordings, is distinct from lite and preserves unrelated caches', async () => {
  const scope = 'https://example.org/music/';
  const buckets = new Map([['other-app', []], ['app-v128', []]]);
  function worker(search) {
    const handlers = {};
    const ctx = {
      self: { registration: { scope }, location: { search }, clients: { claim() {} },
        addEventListener(name, callback) { handlers[name] = callback; } },
      URL, Request: class { constructor(path) { this.url = new URL(path, scope).href; } },
      caches: {
        keys: async () => [...buckets.keys()],
        delete: key => buckets.delete(key),
        open: async key => ({
          async match(url) {
            const entry = buckets.get(key)?.find(request => request.url === url);
            if (entry) return { json: async () => entry.metadata };
          },
          addAll(requests) {
            for (const request of requests) assert.ok(fs.existsSync(request.url.slice(scope.length) || '.'), request.url);
            buckets.set(key, requests);
          },
          keys: async () => buckets.get(key) || []
        })
      }
    };
    vm.runInNewContext(fs.readFileSync('sw.js','utf8'), ctx);
    ctx.run = async name => {
      let pending;
      handlers[name]({ waitUntil(promise) { pending = promise; } });
      await pending;
    };
    return ctx;
  }
  const guest = worker('?lite=1');
  await guest.run('install');
  assert.equal(await guest.checkOffline(), false);
  const app = worker('');
  await app.run('install');
  assert.equal(buckets.size, 4);
  const manifest = { url: scope + 'manifest.webmanifest', metadata: { name: 'Musikwerkzeug' } };
  buckets.set('app-v128', [manifest, { url: scope + 'sounds/piano-33.mp3' }]);
  buckets.set('app-v127', [manifest, { url: 'https://example.org/other/index.html' }]);
  buckets.set('app-v126', [{ ...manifest, metadata: { name: 'Other app' } }]);
  await guest.removeOldCache('app-v128');
  assert.ok(buckets.has('app-v128'));
  await app.run('activate');
  assert.equal(buckets.size, 4);
  assert.ok(!buckets.has('app-v128'));
  assert.ok(buckets.has('other-app') && buckets.has('app-v127') && buckets.has('app-v126'));
  const files = buckets.get(vm.runInNewContext('CACHE', app));
  for (const file of fs.readdirSync('sounds').filter(name => name.endsWith('.mp3'))) {
    assert.ok(files.some(request => request.url === scope + 'sounds/' + file), file);
  }
  assert.equal(await app.checkOffline(), true);
  files.pop();
  assert.equal(await app.checkOffline(), false);
});
