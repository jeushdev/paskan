import { legalPage, LEGAL } from './legal.js';
import {
  cleanSlug,
  nameProblem,
  REPORT_REASONS,
  slugProblem,
  isPaymentQr,
  THEME_IDS,
  cleanDress,
  WALLET_IDS,
  MAX_WISHES,
} from '../public/shared.js';
import { PEOPLE_IDS } from '../public/people.js';

const HOUR = 3600e3,
  DAY = 24 * HOUR,
  KEEP = 180 * DAY,
  RETIRE = 365 * DAY;
const enc = new TextEncoder();
const hash = async (s) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
const secret = (n = 18) =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(n))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

class Refuse extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });

const tooBig = (req, max) => {
  const n = Number(req.headers.get('content-length'));
  if (!(n <= max)) throw new Refuse(413, 'That is too much to save.');
}; // checked before anything is read
async function readJson(req) {
  tooBig(req, 40000);
  if (!(req.headers.get('content-type') || '').startsWith('application/json'))
    throw new Refuse(415, 'Send JSON.');
  const t = await req.text();
  if (t.length > 40000) throw new Refuse(413, 'That is too much to save.');
  try {
    const v = JSON.parse(t);
    if (v && typeof v === 'object' && !Array.isArray(v)) return v;
  } catch {
    /* below */
  }
  throw new Refuse(400, 'That could not be read.');
}
const text = (v, max) =>
  (typeof v === 'string' ? v : '')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '')
    .trim()
    .slice(0, max);

// Keeps only what a tree may hold. Everything the page later shows comes through here.
function cleanTree(b) {
  const name = text(b.name, 30);
  if (!name) throw new Refuse(400, 'Add the name to show on your page.', 'name');
  if (nameProblem(name)) throw new Refuse(400, nameProblem(name), 'name');
  const wallets = {};
  for (const id of WALLET_IDS) {
    const w = b.wallets?.[id];
    if (!w || typeof w !== 'object') continue;
    const num = text(w.num, 30).replace(/[^0-9A-Za-z +()-]/g, ''),
      qr = w.qr ? String(w.qr) : '';
    if (qr && !isPaymentQr(qr)) throw new Refuse(400, 'One of the QRs is not a payment QR.', 'wallets');
    if (!num && !qr) continue;
    wallets[id] = {
      ...(num && { num }),
      ...(qr && { qr }),
      ...(id === 'bank' && { label: text(w.label, 14) || 'Bank' }),
    };
  }
  if (!Object.keys(wallets).length)
    throw new Refuse(400, 'Add at least one wallet with a number or QR.', 'wallets');
  const seen = new Set(),
    wishes = [];
  for (const x of Array.isArray(b.wishes) ? b.wishes.slice(0, MAX_WISHES) : []) {
    const wish = {
      id: text(x?.id, 16).replace(/[^\w-]/g, ''),
      name: text(x?.name, 50),
      price: Math.min(Math.max(Math.round(Number(x?.price)) || 0, 0), 9999999),
    };
    if (!wish.id || !wish.name || seen.has(wish.id)) continue;
    seen.add(wish.id);
    try {
      const u = new URL(String(x.url || ''));
      if (u.protocol === 'https:' && u.href.length <= 500) wish.url = u.href;
    } catch {
      /* no link */
    }
    wishes.push(wish);
  }
  return {
    name,
    to: PEOPLE_IDS.includes(b.to) ? b.to : 'all',
    hello: text(b.hello, 140),
    theme: THEME_IDS.includes(b.theme) ? b.theme : THEME_IDS[0],
    ...cleanDress(b),
    wallets,
    wishes,
  };
}
function wantSlug(v) {
  const s = cleanSlug(v),
    p = slugProblem(s);
  if (p) throw new Refuse(400, p, 'slug');
  return s;
}

// Counts requests per visitor per hour. The address is hashed with a random code that changes daily and is then
// deleted, so a row cannot be turned back into an address. The limits are generous because many phones on one mobile
// network can share an address. Old rows are cleared now and then, not every time, since each clearing reads the whole table.
let salt = { day: 0, v: '' };
async function todaysSalt(env, now) {
  const day = Math.floor(now / DAY);
  if (salt.day === day) return salt.v;
  const fresh = Number(crypto.getRandomValues(new BigUint64Array(1))[0] >> 11n);
  const r = await env.DB.prepare(
    'INSERT INTO hits (k, n, expires_at) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET n = n RETURNING n',
  )
    .bind('salt' + day, fresh, (day + 1) * DAY + HOUR)
    .first();
  salt = { day, v: String(r.n) };
  return salt.v;
}
async function limit(env, req, what, max) {
  const now = Date.now(),
    k = await hash(
      [
        await todaysSalt(env, now),
        what,
        req.headers.get('cf-connecting-ip') || 'local',
        Math.floor(now / HOUR),
      ].join('|'),
    );
  const r = await env.DB.prepare(
    'INSERT INTO hits (k, n, expires_at) VALUES (?1, 1, ?2) ON CONFLICT(k) DO UPDATE SET n = n + 1 RETURNING n',
  )
    .bind(k, now + HOUR)
    .first();
  if (r.n === 1 && Math.random() < 0.02)
    await env.DB.prepare('DELETE FROM hits WHERE expires_at < ?1').bind(now).run();
  if (r.n > max) throw new Refuse(429, 'Too many tries. Wait a while, then try again.');
}

const findTree = (env, slug) =>
  env.DB.prepare(
    'SELECT t.*, c.updated_at AS card_at FROM links l JOIN trees t ON t.id = l.tree_id LEFT JOIN cards c ON c.tree_id = t.id WHERE l.slug = ?1',
  )
    .bind(cleanSlug(slug))
    .first();
async function owned(env, req, slug) {
  const t = await findTree(env, slug);
  if (!t) throw new Refuse(404, 'That tree is not here.');
  const key = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!key || (await hash(key)) !== t.key_hash)
    throw new Refuse(403, 'This edit link does not open that tree.');
  return t;
}
async function view(env, t, owner) {
  const { results } = await env.DB.prepare('SELECT wish_id FROM claims WHERE tree_id = ?1').bind(t.id).all(),
    taken = new Set(results.map((r) => r.wish_id)),
    d = JSON.parse(t.data);
  return {
    slug: t.slug,
    ...d,
    wishes: d.wishes.map((w) => ({ ...w, ...(taken.has(w.id) && { taken: true }) })),
    ...(owner && { views: t.views, claims: d.wishes.filter((w) => taken.has(w.id)).length }),
  };
}
const isTaken = (e) => /UNIQUE constraint/i.test(String(e?.message));
const takenError = (s) =>
  new Refuse(
    409,
    `${s} is taken. Try ${s.slice(0, 15).replace(/-$/, '')}-${new Date().getFullYear()}.`,
    'slug',
  );

async function slowReads(env, req) {
  if (env.READS && !(await env.READS.limit({ key: req.headers.get('cf-connecting-ip') || 'local' })).success)
    throw new Refuse(429, 'Too many tries. Wait a minute, then try again.');
}
const retired = (env, s) =>
  env.DB.prepare('SELECT key_hash FROM retired WHERE slug = ?1 AND expires_at > ?2')
    .bind(s, Date.now())
    .first();
const retire = (env, id) =>
  env.DB.prepare(
    'INSERT OR REPLACE INTO retired (slug, key_hash, expires_at) SELECT l.slug, t.key_hash, ?2 FROM links l JOIN trees t ON t.id = l.tree_id WHERE t.id = ?1',
  ).bind(id, Date.now() + RETIRE);
// A deleted tree's link stays reserved for whoever holds its old edit key.
async function mayUse(env, req, s) {
  const r = await retired(env, s);
  if (!r) return true;
  const key = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  return !!key && !!r.key_hash && (await hash(key)) === r.key_hash;
}

async function api(req, env, path) {
  const [what, slug, sub, wish] = path,
    m = req.method;
  if (what === 'slug' && m === 'GET' && slug) {
    const s = cleanSlug(slug),
      why = slugProblem(s);
    if (why) return json({ free: false, why });
    await slowReads(env, req);
    return json(
      (await findTree(env, s)) || !(await mayUse(env, req, s))
        ? { free: false, why: takenError(s).message }
        : { free: true },
    );
  }
  if (what !== 'trees') throw new Refuse(404, 'Not found.');

  if (!slug && m === 'POST') {
    const b = await readJson(req),
      s = wantSlug(b.slug),
      data = cleanTree(b);
    await limit(env, req, 'create', 200);
    if (!(await mayUse(env, req, s))) throw takenError(s);
    const id = crypto.randomUUID(),
      key = secret(),
      now = Date.now();
    try {
      await env.DB.batch([
        env.DB.prepare(
          'INSERT INTO trees (id, slug, key_hash, data, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?5)',
        ).bind(id, s, await hash(key), JSON.stringify(data), now),
        env.DB.prepare('DELETE FROM retired WHERE slug = ?1').bind(s),
        env.DB.prepare('INSERT INTO links (slug, tree_id) VALUES (?1, ?2)').bind(s, id),
      ]);
    } catch (e) {
      if (isTaken(e)) throw takenError(s);
      throw e;
    }
    return json({ slug: s, key }, 201);
  }
  if (slug && !sub) {
    if (m === 'GET') {
      await slowReads(env, req);
      if (req.headers.get('authorization')) return json(await view(env, await owned(env, req, slug), true));
      const t = await findTree(env, slug);
      if (!t) throw new Refuse(404, 'That tree is not here.');
      return json(await view(env, t));
    }
    if (m === 'PUT') {
      const t = await owned(env, req, slug),
        b = await readJson(req),
        s = wantSlug(b.slug),
        data = cleanTree(b);
      const keep = JSON.stringify(data.wishes.map((w) => w.id)),
        todo = [
          env.DB.prepare('UPDATE trees SET slug = ?1, data = ?2, updated_at = ?3 WHERE id = ?4').bind(
            s,
            JSON.stringify(data),
            Date.now(),
            t.id,
          ),
          env.DB.prepare(
            'DELETE FROM claims WHERE tree_id = ?1 AND wish_id NOT IN (SELECT value FROM json_each(?2))',
          ).bind(t.id, keep),
        ];
      const at = await env.DB.prepare('SELECT tree_id FROM links WHERE slug = ?1').bind(s).first();
      if (at && at.tree_id !== t.id) throw takenError(s);
      if (!at) {
        const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM links WHERE tree_id = ?1')
          .bind(t.id)
          .first();
        if (n >= 10)
          throw new Refuse(
            400,
            'You have changed this link too many times. Go back to one you used before.',
            'slug',
          );
        todo.unshift(env.DB.prepare('INSERT INTO links (slug, tree_id) VALUES (?1, ?2)').bind(s, t.id));
      }
      if (!at && !(await mayUse(env, req, s))) throw takenError(s);
      try {
        await env.DB.batch(todo);
      } catch (e) {
        if (isTaken(e)) throw takenError(s);
        throw e;
      }
      return json({ slug: s });
    }
    if (m === 'DELETE') {
      const t = await owned(env, req, slug);
      await env.DB.batch(
        [retire(env, t.id)].concat(
          ['claims', 'cards', 'reports', 'links'].map((x) =>
            env.DB.prepare(`DELETE FROM ${x} WHERE tree_id = ?1`).bind(t.id),
          ),
          env.DB.prepare('DELETE FROM trees WHERE id = ?1').bind(t.id),
        ),
      );
      return json({ ok: true });
    }
  }
  if (sub === 'card' && m === 'PUT') {
    tooBig(req, 600000);
    const t = await owned(env, req, slug),
      b = new Uint8Array(await req.arrayBuffer());
    if (b.length > 600000 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff)
      throw new Refuse(400, 'That picture cannot be used.');
    // Preview pictures fill the free 500 MB database long before trees do. Near the end, skip them so trees can still be made.
    if ((await env.DB.prepare('SELECT 1').run()).meta.size_after > 4e8) return json({ ok: true });
    await env.DB.prepare(
      'INSERT INTO cards (tree_id, jpeg, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(tree_id) DO UPDATE SET jpeg = ?2, updated_at = ?3',
    )
      .bind(t.id, b, Date.now())
      .run();
    return json({ ok: true });
  }
  if (sub === 'seen' && m === 'POST') {
    const t = await findTree(env, slug);
    if (t) {
      await limit(env, req, 'seen' + t.id, 3).then(
        () => env.DB.prepare('UPDATE trees SET views = views + 1 WHERE id = ?1').bind(t.id).run(),
        () => {},
      );
    }
    return json({ ok: true });
  }
  if (sub === 'report' && m === 'POST') {
    const t = await findTree(env, slug);
    if (!t) throw new Refuse(404, 'That tree is not here.');
    const { reason } = await readJson(req);
    if (!REPORT_REASONS[reason]) throw new Refuse(400, 'Pick a reason.');
    await limit(env, req, 'report', 10);
    await limit(env, req, 'report' + t.id, 1).then(
      () =>
        env.DB.prepare('INSERT INTO reports (tree_id, slug, reason, created_at) VALUES (?1, ?2, ?3, ?4)')
          .bind(t.id, t.slug, reason, Date.now())
          .run(),
      (e) => {
        if (!(e instanceof Refuse)) throw e;
      },
    );
    return json({ ok: true });
  }
  if (sub === 'claims' && wish) {
    const t = await findTree(env, slug);
    if (!t) throw new Refuse(404, 'That tree is not here.');
    if (m === 'POST') {
      if (!JSON.parse(t.data).wishes.some((w) => w.id === wish))
        throw new Refuse(404, 'That wish is no longer on the list.');
      await limit(env, req, 'claim', 200);
      const token = secret();
      const r = await env.DB.prepare(
        'INSERT OR IGNORE INTO claims (tree_id, wish_id, token_hash, created_at) VALUES (?1, ?2, ?3, ?4)',
      )
        .bind(t.id, wish, await hash(token), Date.now())
        .run();
      if (!r.meta.changes) throw new Refuse(409, 'Someone just took that one.');
      return json({ token }, 201);
    }
    if (m === 'DELETE') {
      const token = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
      const r = await env.DB.prepare(
        'DELETE FROM claims WHERE tree_id = ?1 AND wish_id = ?2 AND (token_hash = ?3 OR ?3 = ?4)',
      )
        .bind(t.id, wish, await hash(token), t.key_hash)
        .run();
      if (!r.meta.changes) throw new Refuse(403, 'Only the person who took it can undo it.');
      return json({ ok: true });
    }
  }
  throw new Refuse(404, 'Not found.');
}

// Sends the app page, with the tree inside it so the gift page opens in one trip, and a preview for Messenger and Viber.
async function page(req, env, { tree = null, card = 0, missing, down, status = 200 } = {}) {
  const at = new URL(req.url),
    shell = await env.ASSETS.fetch(new URL('/', at));
  const title = tree ? `Gifts for ${tree.name}` : 'Paskan',
    about = tree
      ? 'Open the tree and pick a gift.'
      : 'Your giving tree is your QR. One link for GCash, Maya and bank QRs.';
  const img = tree && card ? `${at.origin}/og/${tree.slug}.jpg?v=${card}` : `${at.origin}/og.jpg`;
  const boot = JSON.stringify({ tree, missing, down })
    .replace(/</g, '\\u003c')
    .replace(/\u2028|\u2029/g, '');
  const set = (v) => ({
    element: (e) => {
      e.setAttribute('content', v.replace(/[<>]/g, ''));
    },
  });
  const res = new HTMLRewriter()
    .on('title', {
      element: (e) => {
        e.setInnerContent(title);
      },
    })
    .on('meta[property="og:title"]', set(title))
    .on('meta[property="og:description"]', set(about))
    .on('meta[name="description"]', set(about))
    .on('meta[property="og:image"]', set(img))
    .on('meta[property="og:url"]', set(at.origin + (tree ? '/' + tree.slug : '/')))
    .on('script#boot', {
      element: (e) => {
        e.setInnerContent(boot, { html: true });
      },
    })
    .transform(new Response(shell.body, { status, headers: { 'content-type': 'text/html; charset=utf-8' } }));
  res.headers.set('cache-control', 'no-store');
  res.headers.set('x-robots-tag', 'noindex');
  for (const k in SAFE) res.headers.set(k, SAFE[k]);
  return res;
}
const CSP =
  "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src blob:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

const SAFE = {
  'content-security-policy': CSP,
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
  'strict-transport-security': 'max-age=31536000',
  'cross-origin-opener-policy': 'same-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()',
};

// Runs daily: old trees go, with everything attached to them.
async function sweep(env) {
  const now = Date.now(),
    old = 'SELECT id FROM trees WHERE updated_at < ?1';
  await env.DB.batch([
    env.DB.prepare(
      `INSERT OR REPLACE INTO retired (slug, key_hash, expires_at) SELECT l.slug, t.key_hash, ?2 FROM links l JOIN trees t ON t.id = l.tree_id WHERE t.updated_at < ?1`,
    ).bind(now - KEEP, now + RETIRE),
    ...['claims', 'cards', 'reports', 'links'].map((x) =>
      env.DB.prepare(`DELETE FROM ${x} WHERE tree_id IN (${old})`).bind(now - KEEP),
    ),
    env.DB.prepare('DELETE FROM trees WHERE updated_at < ?1').bind(now - KEEP),
    env.DB.prepare('DELETE FROM hits WHERE expires_at < ?1').bind(now),
    env.DB.prepare('DELETE FROM retired WHERE expires_at < ?1').bind(now),
  ]);
}

export default {
  async scheduled(event, env) {
    await sweep(env);
  },
  async fetch(req, env) {
    try {
      return await route(req, env);
    } catch (e) {
      console.error(e);
      return page(req, env, { down: true, status: 503 });
    }
  },
};
async function route(req, env) {
  const { pathname } = new URL(req.url);
  let path;
  try {
    path = pathname.split('/').filter(Boolean).map(decodeURIComponent);
  } catch {
    return new Response('Bad address', { status: 400 });
  }
  if (path[0] === 'api') {
    const origin = req.headers.get('origin');
    if (req.method !== 'GET' && origin && origin !== new URL(req.url).origin)
      return json({ error: 'Not allowed.' }, 403);
    try {
      return await api(req, env, path.slice(1));
    } catch (e) {
      if (e instanceof Refuse) return json({ error: e.message, code: e.code }, e.status);
      console.error(e);
      return json({ error: 'Something went wrong on our side. Try again.' }, 500);
    }
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Not allowed', { status: 405 });
  if (path.length === 1 && Object.hasOwn(LEGAL, path[0]))
    return new Response(legalPage(path[0], env.CONTACT), {
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', ...SAFE },
    });
  try {
    await slowReads(env, req);
  } catch {
    return new Response('Too many tries. Wait a minute, then open the link again.', {
      status: 429,
      headers: { 'content-type': 'text/plain; charset=utf-8', 'retry-after': '60' },
    });
  }
  if (path[0] === 'og' && path.length === 2) {
    const r = await env.DB.prepare(
      'SELECT c.jpeg FROM links l JOIN cards c ON c.tree_id = l.tree_id WHERE l.slug = ?1',
    )
      .bind(cleanSlug(path[1].replace(/\.jpg$/, '')))
      .first();
    return r
      ? new Response(new Uint8Array(r.jpeg), {
          headers: {
            'content-type': 'image/jpeg',
            'cache-control': 'public, max-age=86400',
            'x-content-type-options': 'nosniff',
            'x-robots-tag': 'noindex',
          },
        })
      : new Response('Not found', { status: 404 });
  }
  if (path[0] === 'edit' && path.length === 2) return page(req, env);
  if (path.length === 1) {
    const slug = path[0].toLowerCase(),
      t = /^[a-z0-9-]+$/.test(slug) ? await findTree(env, slug) : null;
    if (!t)
      return page(req, env, {
        missing: (await retired(env, cleanSlug(slug))) ? '' : cleanSlug(slug),
        status: 404,
      }); // a deleted tree's link is reserved, so do not offer it as free
    if (path[0] !== t.slug) return Response.redirect(new URL('/' + t.slug, req.url).href, 302); // old links and capital letters
    return page(req, env, { tree: await view(env, t), card: t.card_at || 0 });
  }
  return page(req, env, { missing: '', status: 404 });
}
