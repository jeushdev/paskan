// Starts a real local Worker with an empty database, then checks the whole API. Run: npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const PORT = 8799,
  base = `http://127.0.0.1:${PORT}`,
  dir = mkdtempSync(path.join(tmpdir(), 'paskan-'));
const wrangler = path.resolve('node_modules/wrangler/bin/wrangler.js');
let dev;
before(async () => {
  const m = spawnSync(
    process.execPath,
    [wrangler, 'd1', 'migrations', 'apply', 'DB', '--local', '--persist-to', dir],
    { env: { ...process.env, CI: '1' }, encoding: 'utf8' },
  );
  assert.equal(m.status, 0, m.stdout + m.stderr);
  dev = spawn(
    process.execPath,
    [
      wrangler,
      'dev',
      '--port',
      String(PORT),
      '--ip',
      '127.0.0.1',
      '--persist-to',
      dir,
      '--show-interactive-dev-session=false',
    ],
    { env: { ...process.env, CI: '1' }, stdio: 'ignore' },
  );
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(base + '/api/slug/hello')).ok) return;
    } catch {
      /* starting */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('The local server did not start');
});
after(async () => {
  dev?.kill();
  await new Promise((r) => setTimeout(r, 500));
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
});

export const crc = (s) => {
  let c = 0xffff;
  for (const ch of s) {
    c ^= ch.charCodeAt(0) << 8;
    for (let b = 0; b < 8; b++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xffff;
  }
  return s + c.toString(16).toUpperCase().padStart(4, '0');
};
const QR = crc(
  '00020101021127400012com.p2pqrpay0111TESTPHM2XXX02050000152046016530360 85802PH5904JOHN6006MANILA6304'.replace(
    ' ',
    '',
  ),
);
const call = async (m, p, body, key) => {
  const r = await fetch(base + p, {
    method: m,
    redirect: 'manual',
    headers: {
      ...(body && { 'content-type': 'application/json' }),
      ...(key && { authorization: 'Bearer ' + key }),
    },
    body: body && JSON.stringify(body),
  });
  const t = await r.text();
  let j;
  try {
    j = JSON.parse(t);
  } catch {
    /* html */
  }
  return { status: r.status, j, t, h: r.headers };
};
const tree = (o = {}) => ({
  slug: 'john',
  name: 'John',
  hello: 'Hello!',
  theme: 'ube',
  orn: 'parol',
  lights: true,
  wallets: { gcash: { num: '0917 555 0142', qr: QR } },
  wishes: [
    { id: 'a', name: 'AirPods', price: 6990, url: 'https://example.com/x' },
    { id: 'b', name: 'Lego', price: 1499 },
  ],
  ...o,
});
let key;

test('create, then read back without private fields', async () => {
  const r = await call('POST', '/api/trees', tree());
  assert.equal(r.status, 201);
  key = r.j.key;
  assert.ok(key.length >= 24);
  const g = await call('GET', '/api/trees/john');
  assert.equal(g.j.name, 'John');
  assert.equal(g.j.wallets.gcash.qr, QR);
  assert.equal(g.j.views, undefined);
  assert.ok(!g.t.includes('key'));
});
test('a taken, reserved or badly shaped link is refused', async () => {
  assert.equal((await call('POST', '/api/trees', tree())).status, 409);
  assert.equal((await call('GET', '/api/slug/JOHN')).j.free, false);
  for (const s of ['gcash', 'api', 'x', '', '---'])
    assert.equal((await call('POST', '/api/trees', tree({ slug: s }))).status, 400, s);
  assert.equal((await call('GET', '/api/slug/ate-bea')).j.free, true);
});
test('only payment QRs with a valid checksum are accepted', async () => {
  for (const qr of ['https://evil.example', QR.slice(0, -1) + (QR.endsWith('0') ? '1' : '0')]) {
    const r = await call('POST', '/api/trees', tree({ slug: 'bad-qr', wallets: { gcash: { qr } } }));
    assert.equal(r.status, 400);
    assert.equal(r.j.code, 'wallets');
  }
  assert.equal((await call('POST', '/api/trees', tree({ slug: 'no-wallet', wallets: {} }))).status, 400);
});
test('editing needs the key', async () => {
  assert.equal((await call('PUT', '/api/trees/john', tree({ name: 'Hacked' }))).status, 403);
  assert.equal((await call('PUT', '/api/trees/john', tree(), 'nope')).status, 403);
  assert.equal((await call('DELETE', '/api/trees/john', null, 'nope')).status, 403);
  assert.equal((await call('GET', '/api/trees/john', null, key)).j.views, 0);
});
test('a wish can be claimed once and undone only by that person', async () => {
  const c = await call('POST', '/api/trees/john/claims/a', {});
  assert.equal(c.status, 201);
  assert.equal((await call('POST', '/api/trees/john/claims/a', {})).status, 409);
  assert.equal((await call('GET', '/api/trees/john')).j.wishes[0].taken, true);
  assert.equal((await call('DELETE', '/api/trees/john/claims/a', null, 'nope')).status, 403);
  assert.equal((await call('POST', '/api/trees/john/claims/zzz', {})).status, 404);
  assert.equal((await call('DELETE', '/api/trees/john/claims/a', null, c.j.token)).status, 200);
  await call('POST', '/api/trees/john/claims/b', {});
});
test('renaming keeps old links and claims working', async () => {
  const r = await call('PUT', '/api/trees/john', tree({ slug: 'john-2026' }), key);
  assert.equal(r.j.slug, 'john-2026');
  const old = await call('GET', '/john');
  assert.equal(old.status, 302);
  assert.ok(old.h.get('location').endsWith('/john-2026'));
  assert.equal((await call('GET', '/JOHN-2026')).status, 302);
  assert.equal((await call('GET', '/api/trees/john-2026')).j.wishes[1].taken, true);
  assert.equal((await call('POST', '/api/trees', tree())).status, 409, 'an old link cannot be taken over');
  assert.equal((await call('PUT', '/api/trees/john-2026', tree(), key)).status, 200);
});
test('the gift page carries the tree, a preview and safe text', async () => {
  await call(
    'PUT',
    '/api/trees/john',
    tree({ name: '</script><b>"x', hello: '<img src=x onerror=alert(1)>' }),
    key,
  );
  const p = await call('GET', '/john');
  assert.equal(p.status, 200);
  assert.ok(!p.t.includes('</script><b>'));
  assert.ok(!p.t.includes('<img src=x'));
  assert.match(p.h.get('content-security-policy'), /script-src 'self'/);
  assert.equal(p.h.get('x-robots-tag'), 'noindex');
  const boot = JSON.parse(p.t.match(/<script[^>]*id="boot"[^>]*>(.*?)<\/script>/s)[1]);
  assert.equal(boot.tree.name, '</script><b>"x');
  assert.equal((await call('GET', '/nobody-here')).status, 404);
});
test('preview card: owner only, JPEG only', async () => {
  const put = (b, k) =>
    fetch(base + '/api/trees/john/card', {
      method: 'PUT',
      headers: { authorization: 'Bearer ' + k },
      body: b,
    });
  const jpg = new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3]);
  assert.equal((await put(jpg, 'nope')).status, 403);
  assert.equal((await put(new Uint8Array([60, 104, 116]), key)).status, 400);
  assert.equal((await put(jpg, key)).status, 200);
  const g = await fetch(base + '/og/john.jpg');
  assert.equal(g.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual(new Uint8Array(await g.arrayBuffer()), jpg);
});
test('opens are counted, other sites cannot write, deleting removes everything', async () => {
  await call('POST', '/api/trees/john/seen', {});
  assert.equal((await call('GET', '/api/trees/john', null, key)).j.views, 1);
  const x = await fetch(base + '/api/trees/john/claims/a', {
    method: 'POST',
    headers: { origin: 'https://evil.example' },
  });
  assert.equal(x.status, 403);
  assert.equal((await call('DELETE', '/api/trees/john', null, key)).status, 200);
  const gone = await fetch(base + '/john');
  assert.equal(gone.status, 404);
  assert.match(await gone.text(), /"missing":""/, 'a deleted link is not offered as free');
  assert.match(await (await fetch(base + '/nobody-here')).text(), /"missing":"nobody-here"/);
  assert.equal((await call('GET', '/og/john.jpg')).status, 404);
  assert.equal(
    (await call('GET', '/api/slug/john-2026')).j.free,
    false,
    'a stranger cannot take over a QR already sent',
  );
  assert.equal((await call('POST', '/api/trees', tree({ slug: 'john' }))).status, 409);
  assert.equal(
    (await call('POST', '/api/trees', tree({ slug: 'john' }), key)).status,
    201,
    'the owner can, with the old key',
  );
});

test('pages cannot pose as a wallet or an office', async () => {
  for (const o of [
    { name: 'GCash Support' },
    { name: 'Paskan Official' },
    { slug: 'gcash-promo' },
    { slug: 'dswd' },
  ])
    assert.equal(
      (await call('POST', '/api/trees', tree({ slug: 'poser', ...o }))).status,
      400,
      JSON.stringify(o),
    );
  assert.equal(
    (await call('POST', '/api/trees', tree({ slug: 'maya-santos', name: 'Maya Santos' }))).status,
    201,
    'a real name is fine',
  );
});
test('reports are accepted, and the owner can free a claimed wish', async () => {
  const o = await call('POST', '/api/trees', tree({ slug: 'claimed' }));
  await call('POST', '/api/trees/claimed/claims/a', {});
  assert.equal((await call('DELETE', '/api/trees/claimed/claims/a', null, o.j.key)).status, 200);
  assert.equal((await call('GET', '/api/trees/claimed')).j.wishes[0].taken, undefined);
  assert.equal((await call('POST', '/api/trees/claimed/report', { reason: 'scam' })).status, 200);
  assert.equal((await call('POST', '/api/trees/claimed/report', { reason: '<b>' })).status, 400);
});
test('oversized requests, terms, privacy and security headers', async () => {
  assert.equal((await call('POST', '/api/trees', tree({ hello: 'x'.repeat(50000) }))).status, 413);
  for (const p of ['/terms', '/privacy', '/', '/claimed']) {
    const r = await call('GET', p);
    assert.equal(r.status, 200, p);
    for (const h of [
      'content-security-policy',
      'strict-transport-security',
      'x-content-type-options',
      'referrer-policy',
      'permissions-policy',
    ])
      assert.ok(r.h.get(h), p + ' ' + h);
  }
});
test('trees untouched for 180 days are swept away', async () => {
  const sql = (c) =>
    spawnSync(
      process.execPath,
      [wrangler, 'd1', 'execute', 'DB', '--local', '--persist-to', dir, '--command', c],
      { env: { ...process.env, CI: '1' }, encoding: 'utf8' },
    );
  assert.equal(
    sql(`UPDATE trees SET updated_at = ${Date.now() - 181 * 864e5} WHERE slug = 'claimed'`).status,
    0,
  );
  await fetch(base + '/cdn-cgi/handler/scheduled');
  assert.equal((await call('GET', '/claimed')).status, 404);
  assert.equal((await call('GET', '/maya-santos')).status, 200);
  assert.equal((await call('GET', '/api/slug/claimed')).j.free, false);
});
test('someone guessing links quickly is slowed down', async () => {
  // The limit is 300 a minute. The count can restart partway through, so allow for two rounds.
  let status,
    i = 0;
  while (i < 700 && status !== 429) ({ status } = await call('GET', '/api/slug/guess' + i++));
  assert.equal(status, 429);
  assert.ok(i > 200, 'ordinary use is not slowed down');
});

test('a tree keeps its outfit, and anything unknown falls back to the default', async () => {
  const { cleanDress } = await import('../public/shared.js');
  const old = cleanDress({ orn: 'parol', lights: false });
  assert.deepEqual(old.orn, ['parol']);
  assert.equal(old.lights, 'off'); // trees made before outfits
  const odd = cleanDress({
    orn: ['bola', 'bola', '<b>', 'kendi', 'laso', 'capiz'],
    coat: 'x',
    pet: 'aspin',
    sky: { a: 1 },
  });
  assert.deepEqual(odd.orn, ['bola', 'kendi', 'laso']);
  assert.equal(odd.coat, 'natural');
  assert.equal(odd.pet, 'aspin');
  assert.equal(odd.sky, 'none');
});
