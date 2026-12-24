import { THEMES, LOOKS } from './themes.js';
import { PEOPLE } from './people.js';
import {
  cleanSlug,
  slugProblem,
  nameProblem,
  REPORT_REASONS,
  qrName,
  isPaymentQr,
  MAX_WISHES,
  SLUG_MAX,
  DRESS,
  MAX_ORN,
  cleanDress,
} from './shared.js';

const $ = (s, r = document) => r.querySelector(s),
  root = document.documentElement,
  panel = $('#panel');
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches,
  touch = matchMedia('(pointer:coarse)').matches;
const inApp = /FBAN|FBAV|FB_IAB|Instagram|Viber|TikTok|musical_ly|Line\//i.test(navigator.userAgent); // these browsers cannot save files
if (location.protocol === 'http:' && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname))
  location.replace(location.href.replace('http:', 'https:')); // copying and sharing only work on https
const HOST = location.host,
  peso = (n) => '₱' + Number(n).toLocaleString('en-PH');
const store = {
  get(k, d) {
    try {
      return JSON.parse(localStorage.getItem('paskan.' + k)) ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('paskan.' + k, JSON.stringify(v));
    } catch {
      /* private mode */
    }
  },
};

const WALLETS = [
  {
    id: 'gcash',
    name: 'GCash',
    color: '#0A66F5',
    ribbon: '#FFFFFF',
    where: 'open GCash, tap QR, then Upload QR',
  },
  {
    id: 'maya',
    name: 'Maya',
    color: '#0B7F4F',
    ribbon: '#FFFFFF',
    where: 'open Maya, tap Scan, then pick it from your photos',
  },
  {
    id: 'gotyme',
    name: 'GoTyme',
    color: '#0A7A90',
    ribbon: '#12203A',
    where: 'open GoTyme, tap QR, then upload it',
  },
  {
    id: 'bank',
    name: 'Bank',
    color: '#A3122A',
    ribbon: '#FFC53D',
    where: 'open your own bank or wallet app, tap QR, then upload it',
  },
];
const FRESH = {
  slug: '',
  name: '',
  to: 'all',
  hello: PEOPLE.all.hello,
  theme: 'gumamela',
  ...cleanDress(),
  wallets: {},
  wishes: [],
  pub: null,
  saved: '',
};
let boot = {};
try {
  boot = JSON.parse($('#boot').textContent);
} catch {
  /* plain start page */
}
const guest = !!boot.tree,
  editing = location.pathname.match(/^\/edit\/([a-z0-9-]+)$/);
let S = guest
  ? { ...FRESH, ...boot.tree }
  : { ...structuredClone(FRESH), ...(editing ? {} : store.get('draft', {})) };
if (!THEMES[S.theme]) S.theme = 'gumamela';
Object.assign(S, cleanDress(S));
if (!PEOPLE[S.to]) S.to = 'all';

const save = () => {
  if (!guest) store.set('draft', S);
};
const url = (s = S.slug) => `${location.origin}/${s || 'my-tree'}`,
  qrUrl = () => url(slugProblem(S.slug) ? 'my-tree' : S.slug);
const walletName = (w) => (w.id === 'bank' && S.wallets.bank?.label) || w.name,
  active = () => WALLETS.filter((w) => S.wallets[w.id]);
const payload = () => ({
  slug: S.slug,
  name: S.name.trim(),
  to: S.to,
  hello: S.hello.trim(),
  theme: S.theme,
  ...cleanDress(S),
  wallets: S.wallets,
  wishes: S.wishes.map(({ id, name, price, url }) => ({ id, name, price, url })),
});
const dirty = () => !S.pub || JSON.stringify(payload()) !== S.saved;

async function api(method, path, { body, key, raw } = {}) {
  const stop = new AbortController(),
    timer = setTimeout(() => stop.abort(), 20000);
  let r;
  try {
    r = await fetch('/api/' + path, {
      method,
      signal: stop.signal,
      headers: {
        ...(body && !raw && { 'content-type': 'application/json' }),
        ...(key && { authorization: 'Bearer ' + key }),
      },
      body: raw ? body : body && JSON.stringify(body),
    });
  } catch {
    throw Object.assign(
      new Error(
        stop.signal.aborted
          ? 'This is taking too long. Your connection may be weak.'
          : 'We could not reach Paskan. Check your internet.',
      ),
      { status: 0 },
    );
  } finally {
    clearTimeout(timer);
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok)
    throw Object.assign(new Error(j.error || 'Something went wrong. Try again.'), {
      status: r.status,
      code: j.code,
    });
  return j;
}

const tick =
  '<span class="tick"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
const cross =
  '<svg viewBox="0 0 16 16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg>';
const star =
  '<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.6l3 6.6 7.2.8-5.4 4.8 1.5 7.1L12 17.3l-6.3 3.6 1.5-7.1L1.8 9l7.2-.8z" fill="currentColor"/></svg>';
const droop =
  '<svg class="droop" viewBox="0 0 64 76" aria-hidden="true"><path class="cord" d="M32 0v18" fill="none" stroke="currentColor" stroke-width="2.500"/><g><path d="M32 14l6.300 13.800 15.100 1.700-11.300 10.100 3.100 14.900L32 47l-13.200 7.500 3.100-14.900-11.300-10.100 15.100-1.700z" fill="currentColor"/><path d="M20 53l-4 14M44 53l4 14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></g></svg>'; // a star lantern that has come loose: every error screen uses it
const miniTree = (t) =>
  `<svg viewBox="0 0 70 88" aria-hidden="true"><path d="M35 14 52 40H44L58 62H48L66 88H4L22 62H12L26 40H18Z" fill="${t.deep}"/><path d="M35 14 26 40h9V14ZM35 40H26L12 62H35ZM35 62H22L4 88H35Z" fill="${t.tip}" opacity=".75"/><circle cx="29" cy="50" r="4" fill="${t.bola[0]}"/><circle cx="44" cy="55" r="4" fill="${t.bola[1]}"/><circle cx="22" cy="76" r="4.5" fill="${t.bola[2]}"/><circle cx="43" cy="77" r="4.5" fill="${t.bola[0]}"/><path d="M35 3l2.6 6 6.4.6-4.8 4.3 1.4 6.4L35 17l-5.600 3.300 1.400-6.400L26 9.600l6.400-.6z" fill="${t.star}"/></svg>`;
// Pictures of every choice, all in one file: see scripts/options.mjs for how it is made.
const NAMES = {
  coat: ['Tree', ['Natural', 'Snowy', 'White', 'Pink', 'Gold', 'Midnight']],
  orn: [
    'Ornaments',
    ['Baubles', 'Star lantern', 'Shells', 'Bells', 'Ribbons', 'Candy', 'Ice cream', 'Poinsettia'],
  ],
  garland: ['Garland', ['None', 'Beads', 'Ribbon', 'Party flags']],
  topper: ['On top', ['Star lantern', 'Gold star', 'Ribbon', 'Red hat']],
  lights: ['Lights', ['Warm', 'Colorful', 'Dancing', 'Off']],
  sky: ['In the air', ['Clear', 'Snow', 'Petals', 'Fireflies']],
  rug: ['Mat', ['Woven', 'Tiles', 'Fiesta', 'Loom']],
  pet: ['Friend', ['None', 'Dog', 'Cat', 'Buffalo']],
  fill: ['How many', ['Just right', 'A few', 'Full']],
  tint: ['Ornament colors', ['Match', 'Gold', 'Silver', 'Pastel', 'Colorful']],
};
const SHOTS = [
  ...Object.keys(LOOKS).map((k) => 'look:' + k),
  ...['coat', 'orn', 'garland', 'topper', 'lights', 'sky', 'rug', 'pet'].flatMap((g) =>
    DRESS[g].map((k) => g + ':' + k),
  ),
];
const shot = (id) => {
  const i = SHOTS.indexOf(id);
  return `<i class="shot" style="background-position:${((i % 8) / 7) * 100}% ${(Math.floor(i / 8) / 5) * 100}%"></i>`;
};
const worn = (g, k) => (g === 'orn' ? S.orn.includes(k) : S[g] === k),
  looked = (k) => {
    const l = LOOKS[k],
      c = cleanDress(l);
    return l.theme === S.theme && JSON.stringify(c) === JSON.stringify(cleanDress(S));
  };
const choices = (g) =>
  `<div><h3>${NAMES[g][0]}${g === 'orn' ? `<small>Mix up to ${MAX_ORN}</small>` : ''}</h3><div class="opts">${DRESS[g].map((k, i) => `<button data-dress="${g}:${k}" aria-pressed="${worn(g, k)}">${shot(g + ':' + k)}<span>${NAMES[g][1][i]}</span></button>`).join('')}</div></div>`;
const chips = (g) =>
  `<div><h3>${NAMES[g][0]}</h3><div class="chips">${DRESS[g].map((k, i) => `<button data-dress="${g}:${k}" aria-pressed="${worn(g, k)}">${g === 'tint' ? `<i class="dabs ${k}"></i>` : ''}${NAMES[g][1][i]}</button>`).join('')}</div></div>`;
const TABS = {
  looks: [
    'Looks',
    'side',
    () =>
      `<div class="opts looks">${Object.entries(LOOKS)
        .map(
          ([k, l]) =>
            `<button data-look="${k}" aria-pressed="${looked(k)}">${shot('look:' + k)}<span>${l.name}</span></button>`,
        )
        .join('')}</div>`,
  ],
  colour: [
    'Color',
    'side',
    () =>
      `<div><h3>Page and QR</h3><div class="sw">${Object.entries(THEMES)
        .map(
          ([k, t]) =>
            `<button data-theme="${k}" aria-pressed="${k === S.theme}" style="--c:${t.bg};--i:${t.ink}"><span>${t.name}</span>${miniTree(t)}</button>`,
        )
        .join('')}</div></div>${choices('coat')}`,
  ],
  orn: ['Ornaments', 'near', () => choices('orn') + chips('tint') + chips('fill')],
  top: ['Garland and top', 'side', () => choices('garland') + choices('topper')],
  air: ['Lights and air', 'side', () => choices('lights') + choices('sky')],
  floor: ['Mat and friend', 'floor', () => choices('rug') + choices('pet')],
};
const STEPS = ['link', 'gifts', 'wishes', 'style', 'share'],
  LABEL = { link: 'Your link', gifts: 'Wallets', wishes: 'Wish list', style: 'Tree style', share: 'Share' };
let tab = 'looks',
  art = store.get('art', { design: 'puno', paper: 'kulay', line: '' }),
  photo = null,
  pics = null,
  kit = null,
  filming = false;
let step = guest ? 'page' : 'start',
  open = '',
  chosen = null,
  tree = null,
  cards = {},
  scan = '',
  reading = '',
  token = 0,
  busy = false,
  stats = null,
  problem = null,
  slugTouched = !!S.slug;

function toast(t) {
  const e = $('#toast');
  e.textContent = t;
  e.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => e.classList.remove('on'), 3200);
}
async function copy(text, said) {
  try {
    await navigator.clipboard.writeText(text);
    toast(said);
  } catch {
    box(`<h2>Copy this</h2><p class="sel">${esc(text)}</p><button class="big" value="x">Done</button>`);
  }
}
function box(html, act) {
  const d = $('#box');
  d.innerHTML = `<form method="dialog">${html}</form>`;
  d.onclose = () => {
    if (act && d.returnValue === 'yes') act();
    d.returnValue = '';
  };
  d.showModal();
}
async function saveFile(blob, filename) {
  // true when the phone or browser took care of it
  const file = new File([blob], filename, { type: blob.type });
  if (!inApp && touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      if (e.name === 'AbortError') return true;
    }
  }
  if (!inApp && (!touch || blob.type.startsWith('video'))) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('Saved to your downloads');
    return true;
  }
  if (blob.type.startsWith('video')) {
    toast('Open this page in Chrome or Safari to save the video.');
    return true;
  }
  return false;
}
async function saveImage(canvas, filename) {
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
  if (await saveFile(blob, filename)) return;
  box(
    `<img alt="Your picture" src="${canvas.toDataURL('image/png')}"><p>Press and hold the picture, then save it to your photos.</p><button class="big" value="x">Done</button>`,
  );
}
let qrReader;
const loadReader = () =>
  (qrReader ??= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = '/vendor/jsQR.js';
    s.onload = () => ok(window.jsQR);
    s.onerror = () => {
      qrReader = null;
      no(new Error('Could not load the QR reader. Try again.'));
    };
    document.head.append(s);
  }));

/* ---------- screens ---------- */
const frame = (body, foot) =>
  `<div class="sheet"><div class="bar"><button data-go="${STEPS[STEPS.indexOf(step) - 1] || 'start'}" aria-label="Back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div class="dots">${STEPS.map((s, i) => `<button data-go="${s}" class="${i <= STEPS.indexOf(step) ? 'on' : ''}" aria-label="${LABEL[s]}" ${s === step ? 'aria-current="step"' : ''}><i></i></button>`).join('')}</div></div><div class="scroll">${body}</div><div class="foot">${foot}</div></div>`;
const next = (to, t) =>
  S.pub
    ? '<button class="big" data-go="share">Save changes</button>'
    : `<button class="big" data-go="${to}">${t}</button>`;
const err = (where) =>
  problem?.where === where ? `<p class="note bad" role="alert">${esc(problem.text)}</p>` : '';
const shareText = () => `${PEOPLE[S.to].share} ${url()} 🎁`;
const editLink = () => `${location.origin}/edit/${S.pub.slug}#${S.pub.key}`;
const people = (attr, now) =>
  Object.entries(PEOPLE)
    .map(([k, p]) => `<button data-${attr}="${k}" aria-pressed="${k === now}">${p.name}</button>`)
    .join('');
const crowd = () => art.to || S.to; // a story can be for someone else than the tree
const wishRow = (x, mine, taken, live) =>
  `<div class="wish"><button class="claim" data-claim="${esc(x.id)}" aria-pressed="${!!(mine || taken)}" ${taken && !mine ? 'disabled' : ''}>${tick}<span class="grow"><b>${esc(x.name)}</b><small>${mine ? 'You are getting this. Tap to undo.' : taken ? 'Taken' : 'I’ll get this'}</small></span><span class="price">${x.price ? peso(x.price) : ''}</span></button>${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer nofollow" aria-label="See ${esc(x.name)} on ${esc(host(x.url))}"><span>See it<small>${esc(host(x.url))}</small></span></a>` : ''}</div>`;
const SCREENS = {
  start: () => {
    if (boot.missing !== undefined && !guest) {
      const s = boot.missing,
        ok = s && !slugProblem(s);
      return `<section class="start"><h1>No tree here yet.</h1><p>${ok ? `${esc(HOST)}/${esc(s)} is still free. Make it yours, or check the link you were sent.` : 'Check the link you were sent, or make your own tree.'}</p><button class="big" data-claimslug="${ok ? esc(s) : ''}">Make my tree</button></section>`;
    }
    const mine = Object.keys(store.get('keys', {})),
      begun = S.pub || S.slug || S.name;
    return `<section class="start"><h1>Your giving tree is your QR.</h1><p>Put your GCash, Maya and bank QRs in one link. Friends, family, anyone: they scan the tree, pick a gift and send it.</p><button class="big" data-go="${S.pub ? 'share' : 'link'}">${S.pub ? 'Open my tree' : begun ? 'Continue my tree' : 'Make my tree'}</button><small>${S.pub ? '<button class="text" data-act="new">Start another tree</button>' : 'Free. <a href="/terms">Terms</a> · <a href="/privacy">Privacy</a>'}</small>${
      mine.filter((s) => s !== S.pub?.slug).length
        ? `<small>Your other trees: ${mine
            .filter((s) => s !== S.pub?.slug)
            .map((s) => `<a href="/edit/${esc(s)}">${esc(s)}</a>`)
            .join(', ')}</small>`
        : ''
    }</section>`;
  },
  link: () =>
    frame(
      `<div><h2>Name your tree</h2><p class="sub">Your link decides where every branch goes, so no two trees are the same.</p></div>
    <label><span>Your name</span><div class="field"><input id="name" value="${esc(S.name)}" maxlength="30" autocomplete="off" placeholder="John"></div><div class="note">A nickname is fine. Anyone with your link will see it.</div>${err('name')}</label>
    <label><span>Your link</span><div class="field link"><em>${esc(HOST)}/</em><input id="slug" value="${esc(S.slug)}" maxlength="${SLUG_MAX}" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" placeholder="john"></div><div class="note" id="slugNote" aria-live="polite"></div></label>
    <div><h3 id="for">Who will you send it to?</h3><div class="chips" role="group" aria-labelledby="for">${people('to', S.to)}</div><p class="note">This only suggests the words. Anyone with your link can send a gift.</p></div>
    <label><span>Message on your page</span><div class="field"><textarea id="hello" rows="2" maxlength="140">${esc(S.hello)}</textarea></div></label>`,
      next('gifts', 'Add my wallets'),
    ),
  gifts: () =>
    frame(
      `<div><h2>Put your wallets under the tree</h2><p class="sub">Each one becomes a gift that people can open. Anyone with your link can see these.</p>${err('wallets')}</div>
    ${WALLETS.map((w) => {
      const on = S.wallets[w.id];
      return `<div class="w" style="--c:${w.color};--r:${w.ribbon}"><button data-wallet="${w.id}" aria-expanded="${!!on}"><span class="box"></span><span class="grow"><b>${esc(walletName(w))}</b><small>${on ? esc(on.num || (on.qr ? 'QR added' : 'Add a number or QR')) : 'Tap to add'}</small></span>${tick}</button>${on && open === w.id ? `<div class="more">${w.id === 'bank' ? `<label><span>Bank name</span><div class="field"><input id="bankName" value="${esc(on.label || '')}" placeholder="BPI" maxlength="14" autocomplete="off"></div></label>` : ''}<label class="up"><input type="file" id="qr-${w.id}" accept="image/*" data-qr="${w.id}">${on.qr ? 'Change QR screenshot' : 'Upload QR screenshot'}</label><div class="note ${on.qr ? 'ok' : ''}" id="note-${w.id}" aria-live="polite">${reading === w.id ? '<i class="spin"></i>Reading your QR' : on.qr ? `QR read.${qrName(on.qr) ? ` It shows the name ${esc(qrName(on.qr))}.` : ''} We redraw it clean and sharp for your page.` : `Save your QR from ${w.id === 'bank' ? 'your bank app' : w.name}, then upload the picture here.`}</div><label><span>Account number${on.qr ? ' (optional)' : ''}</span><div class="field"><input id="num-${w.id}" data-num="${w.id}" value="${esc(on.num || '')}" placeholder="${w.id === 'gcash' || w.id === 'maya' ? '09XX XXX XXXX' : 'Account number'}" inputmode="numeric" maxlength="30" autocomplete="off"></div></label></div>` : on ? `<div class="more"><button class="up" data-open="${w.id}">Edit number or QR</button></div>` : ''}</div>`;
    }).join('')}`,
      next('wishes', 'Next: wish list'),
    ),
  wishes: () =>
    frame(
      `<div><h2>What are you wishing for?</h2><p class="sub">Optional. People can claim one so nobody buys the same thing twice.</p></div>
    <div>${S.wishes.length ? S.wishes.map((w) => `<div class="wish"><span class="grow"><b>${esc(w.name)}</b>${w.taken ? `<small>Claimed. <button class="free" data-free="${esc(w.id)}">Free it up</button></small>` : w.url ? `<small>${esc(new URL(w.url).hostname.replace(/^www\./, ''))}</small>` : ''}</span><span class="price">${w.price ? peso(w.price) : ''}</span><button class="x" data-unwish="${esc(w.id)}" aria-label="Remove ${esc(w.name)}">${cross}</button></div>`).join('') : '<p class="sub">Nothing yet. Add your first wish below, or skip this.</p>'}</div>
    ${S.wishes.length < MAX_WISHES ? '<form class="add" id="wishForm"><label class="field"><input id="wishName" aria-label="Wish" placeholder="New sneakers" maxlength="50" autocomplete="off"></label><label class="field"><input id="wishPrice" aria-label="Price in pesos" placeholder="₱ price" inputmode="numeric" maxlength="9" autocomplete="off"></label><label class="field wide"><input id="wishUrl" aria-label="Shop link, optional" placeholder="Shop link (optional)" inputmode="url" maxlength="500" autocapitalize="none" autocomplete="off"></label><button class="soft">Add wish</button></form>' : `<p class="sub">That is the most a tree can hold, ${MAX_WISHES} wishes.</p>`}`,
      next('style', 'Next: dress the tree'),
    ),
  style: () =>
    frame(
      `<div class="tabs" role="group" aria-label="What to change">${Object.entries(TABS)
        .map(([k, [n]]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${n}</button>`)
        .join('')}</div>${TABS[tab][2]()}${S.pub ? '' : agree}`,
      `<button class="soft" id="lucky" style="min-height:58px">Surprise me</button>${next('share', 'Finish my tree')}`,
    ),
  share: () =>
    frame(
      `<div><h2>Your tree is live</h2><p class="note" id="scan" aria-live="polite" style="font-size:15px"><i class="spin"></i>Checking that the QR scans</p></div>
    <div class="live"><b>${esc(HOST)}/${esc(S.slug)}</b><button data-copy="link">Copy</button></div>
    <div class="msg"><p>${esc(shareText())}</p>${touch && navigator.share ? '<button data-copy="msg">Copy message</button>' : ''}</div>
    <div><h3>Post it on your story</h3><p class="sub" style="margin:2px 0 0">Pick a design, then make it yours.</p><div class="strip" id="strip">${strip()}</div></div>
    <div><h3>QR cards</h3><div class="cards">${[
      ['square', 'Post', '1'],
      ['tag', 'Gift tag', '5/3'],
    ]
      .map(
        ([k, n, r]) =>
          `<button data-card="${k}" aria-label="Save ${n} card"><span class="im" style="aspect-ratio:${r}"></span><span>${n}<small>Save</small></span></button>`,
      )
      .join('')}</div></div>
    <p id="stats" class="sub" style="margin:0">${statLine()}</p>
    <div class="msg keep"><h3>Keep your edit link</h3><p>It is the only way to change this tree from another phone. Do not share it.</p><button data-copy="edit">Copy edit link</button></div>
    <div class="row"><button class="text" data-act="new">Start another tree</button><button class="text" data-act="delete">Delete this tree</button></div>`,
      `<button class="soft" data-go="page" style="min-height:58px">Preview</button><button class="big" data-act="send">${touch && navigator.share ? 'Send my tree' : 'Copy message'}</button>`,
    ),
  story:
    () => `<div class="sheet"><div class="bar"><button data-go="share" aria-label="Back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><h3>Your story</h3></div><div class="scroll">
    <div class="strip" id="strip">${strip()}</div>
    <div class="row"><h3>Color</h3><div class="papers">${['kulay', 'dilim', 'papel', 'tela'].map((k, i) => `<button data-paper="${k}" aria-pressed="${k === art.paper}" aria-label="${['Page color', 'Dark', 'Light', 'Bold'][i]}"></button>`).join('')}</div></div>
    ${art.design === 'litrato' ? `<div><label class="up plain"><input type="file" id="photo" accept="image/*">${photo ? 'Change photo' : 'Add your photo'}</label><p class="note">Your photo stays on this phone. We never upload it.</p></div>` : ''}
    <div><h3>Who is it for?</h3><div class="chips">${people('crowd', crowd())}</div></div>
    <div><label><span>What it says</span><div class="field"><textarea id="line" rows="2" maxlength="90" placeholder="${esc(kit?.linesFor(art.design, crowd())[0] || '')}">${esc(art.line)}</textarea></div></label><button class="text" data-act="another">Give me another line</button></div>
    ${kit?.MENTION.includes(art.design) ? `<div class="msg"><h3>Now mention your friends</h3><p>Add this to your Instagram or Facebook story. Tap Stickers, then Mention, type a friend’s username and drag it onto a blank spot. They get a message about it, so they can make one too.</p></div>` : ''}
    <div class="msg"><h3>Add a Link sticker too</h3><p>People see your story on the same phone they would scan with. In Instagram or Facebook, add a Link sticker and paste your link so they can tap it.</p><button data-copy="link">Copy link</button></div></div>
    <div class="foot">${kit?.clipType() && !tree?.flat && !(touch && !kit.clipType().includes('mp4')) ? '<button class="soft" data-act="clip" style="min-height:58px">Make a video</button>' : ''}<button class="big" data-act="savestory">Save picture</button></div></div>`,
  page: () => {
    const w = WALLETS.find((x) => x.id === chosen && S.wallets[x.id]),
      mine = store.get('claims', {})[S.slug] || {},
      on = w && S.wallets[w.id];
    return `<div class="sheet"><div class="scroll" style="padding-top:26px"><div><p class="sub" style="margin:0">Gifts for</p><h2>${esc(S.name || S.slug || 'you')}</h2>${S.hello ? `<p style="margin-top:8px;font-size:17px;overflow-wrap:anywhere">${esc(S.hello)}</p>` : ''}</div>
    ${
      active().length
        ? `<div><h3 style="margin-bottom:8px">Pick a gift to open</h3><div class="gifts">${active()
            .map(
              (x) =>
                `<button data-gift="${x.id}" aria-pressed="${x.id === chosen}" style="--c:${x.color};--r:${x.ribbon}">${esc(walletName(x))}</button>`,
            )
            .join('')}</div></div>`
        : '<p class="sub">No wallets yet. Add one so people can send something.</p>'
    }
    ${w ? `<div class="pay ${on.qr ? '' : 'noqr'}">${on.qr ? `<canvas id="payQr" width="1056" height="1056" role="img" aria-label="${esc(walletName(w))} QR"></canvas>` : ''}<div><small>${esc(walletName(w))}</small><div class="num">${esc(on.num || 'Scan or save the QR')}</div><div class="acts">${on.qr ? `<button data-saveqr="${w.id}">Save QR</button>` : ''}${on.num ? `<button data-copynum="${w.id}">Copy number</button>` : ''}</div></div><p class="how">${on.qr ? `Save the QR, ${w.where}.` : `Copy the number, then send to it from your own app.`} ${on.qr && qrName(on.qr) ? `Your app should show <b>${esc(qrName(on.qr))}</b>. If it does not, do not send.` : 'Check that the name matches before you send.'}</p></div>` : ''}
    ${S.wishes.length ? `<div><h3>Or grant a wish</h3>${S.wishes.map((x) => wishRow(x, !!mine[x.id], x.taken, guest)).join('')}</div>` : ''}
    <a class="soft center" href="/">Make your own tree</a><p class="fine">Paskan never asks for your MPIN, OTP or password.<br>${guest ? '<button data-act="report">Report this page</button> · ' : ''}<a href="/terms">Terms</a> · <a href="/privacy">Privacy</a></p></div></div>`;
  },
  lost: () => {
    const again = problem?.again;
    return `<section class="start sorry">${droop}<h1>${esc(problem?.title || 'This edit link does not work.')}</h1><p>${esc(problem?.text || '')}</p>${again ? '<button class="big" data-act="reopen">Try again</button><small><a href="/">Go to the start</a></small>' : '<a class="big" href="/">Go to the start</a>'}</section>`;
  },
  down: () =>
    `<section class="start sorry">${droop}<h1>We could not open this tree.</h1><p>The tree is safe, the problem is on our side. Wait a minute, then try again.</p><button class="big" data-act="reload">Try again</button></section>`,
  wait: () =>
    `<div class="sheet" aria-busy="true"><div class="scroll"><p class="opening" role="status">${star}Opening your tree</p><div class="bone" style="height:64px"></div><div class="bone" style="height:96px"></div><div class="bone" style="height:130px"></div></div></div>`,
};
const VIEW = {
  start: 'side',
  lost: 'side',
  down: 'side',
  wait: 'side',
  link: 'top',
  gifts: 'gifts',
  wishes: 'close',
  style: 'side',
  share: 'top',
  page: 'top',
  story: 'top',
};
const agree =
  '<p class="fine">By finishing you agree to the <a href="/terms" target="_blank">Terms</a> and <a href="/privacy" target="_blank">Privacy notice</a>.</p>';
const host = (u) => {
  try {
    return new URL(u).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};
const statLine = () =>
  stats
    ? `Opened ${stats.views} ${stats.views === 1 ? 'time' : 'times'}${S.wishes.length ? `. ${stats.claims} of ${S.wishes.length} wishes claimed` : ''}.`
    : '';

const enter = (dir) => {
  if (reduced) return;
  panel.dataset.enter = dir;
  clearTimeout(enter.t);
  enter.t = setTimeout(() => delete panel.dataset.enter, 900);
}; // plays once per screen, never on small updates
const appear = (sel, cls) => {
  const e = $(sel);
  if (!e || reduced) return;
  e.classList.add(cls);
  e.addEventListener('animationend', () => e.classList.remove(cls), { once: true });
};
function render(keep) {
  const sc = $('.scroll'),
    y = keep && sc ? sc.scrollTop : 0,
    along = (keep && $('#strip')?.scrollLeft) || 0;
  panel.innerHTML = SCREENS[step]();
  if (keep && $('.scroll')) $('.scroll').scrollTop = y;
  if (along && $('#strip')) $('#strip').scrollLeft = along;
  if (step === 'link') checkSlug();
  if (step === 'share') {
    paintCards();
    showScan();
  }
  if (step === 'share' || step === 'story') paintStory();
  if ($('#payQr')) drawQr($('#payQr'), chosen);
}
function look(v) {
  tree?.setView(v);
  for (const b of document.querySelectorAll('#cam button'))
    b.setAttribute('aria-pressed', String((b.dataset.v === 'top') === (v === 'top')));
}
async function go(to, quiet) {
  if (!SCREENS[to] || busy) return;
  if (to === 'story' && (!S.pub || dirty() || !(await loadKit())))
    return S.pub ? go('share', quiet) : go('start', quiet);
  const isNew = !S.pub;
  let live = false;
  if (to === 'share' && dirty()) {
    if (!(await publish())) return;
    live = isNew;
  }
  const sheeted = (s) => s !== 'start' && s !== 'lost' && s !== 'down';
  enter(
    !sheeted(to)
      ? 'fade'
      : !sheeted(step) || quiet
        ? 'rise'
        : STEPS.indexOf(to) >= 0 && STEPS.indexOf(to) < STEPS.indexOf(step)
          ? 'back'
          : 'next',
  );
  step = to;
  const my = ++token;
  root.dataset.step = to;
  if (to !== 'page') chosen = null;
  const flip = $('#flip');
  flip.hidden = guest
    ? !store.get('keys', {})[S.slug]
    : !['page', 'link', 'gifts', 'wishes', 'style'].includes(to);
  flip.textContent = guest ? 'Edit' : to === 'page' ? 'Back to editing' : 'Preview';
  render();
  if (!['link', 'gifts'].includes(to)) problem = null;
  look(to === 'style' ? TABS[tab][1] : VIEW[to]);
  tree?.setLink(qrUrl());
  syncGifts();
  tree?.rest(to === 'story'); // the story hides the live tree, so it can stop drawing
  if (!quiet) {
    panel.focus({ preventScroll: true });
    if (!guest) history.pushState({ to }, '', to === 'start' ? '/' : '/#' + to);
  }
  if (to === 'page')
    setTimeout(
      () => {
        if (my === token) look('gifts');
      },
      reduced ? 0 : 1500,
    ); // someone just scanned it: start above, then come down
  if (live) party();
  if (to === 'share') {
    setTimeout(
      () => {
        if (my === token) makeCards();
      },
      reduced ? 50 : 1900,
    );
    refreshStats();
  }
}
function applyTheme() {
  const t = THEMES[S.theme];
  for (const [k, v] of [
    ['bg', t.bg],
    ['ink', t.ink],
    ['cta', t.cta],
    ['cta-ink', t.ctaInk],
    ['soft', t.soft],
    ['pcta', t.panelCta || t.cta],
    ['pop', t.pop],
  ])
    root.style.setProperty('--' + k, v);
  $('meta[name=theme-color]').content = t.bg;
  tree?.setTheme(t);
}
const dress = () => tree?.setDress(cleanDress(S));
function syncGifts() {
  const demo = !guest && ['start', 'lost', 'wait', 'down'].includes(step) && !active().length,
    list = demo ? WALLETS.slice(0, 2) : active();
  tree?.setGifts(
    list.map((w) => ({
      id: w.id + ':' + walletName(w),
      name: walletName(w),
      color: w.color,
      ribbon: w.ribbon,
    })),
  );
}

/* ---------- saving ---------- */
function fail(where, text, to) {
  problem = { where, text };
  if (step === to) render(true);
  else go(to);
  if (where === 'slug')
    setTimeout(() => {
      const n = $('#slugNote');
      if (n) {
        n.className = 'note bad';
        n.textContent = text;
      }
    }, 0);
  $('.note.bad')?.scrollIntoView({ block: 'nearest' });
  return false;
}
async function publish() {
  const bad = slugProblem(S.slug),
    empty = active().find((w) => !S.wallets[w.id].num?.trim() && !S.wallets[w.id].qr);
  if (!S.name.trim()) return fail('name', 'Add the name to show on your page.', 'link');
  if (nameProblem(S.name)) return fail('name', nameProblem(S.name), 'link');
  if (bad) return fail('slug', bad, 'link');
  if (!active().length)
    return fail('wallets', 'Add at least one wallet so people can send something.', 'gifts');
  if (empty) {
    open = empty.id;
    return fail('wallets', `Add a number or a QR for ${walletName(empty)}, or untick it.`, 'gifts');
  }
  uncover();
  const b = $('.foot .big'),
    was = b?.textContent;
  busy = true;
  if (b) {
    b.disabled = true;
    b.innerHTML = `${star}Saving`;
  }
  const slow = setTimeout(
    () =>
      cover(
        `${star}<h2>${S.pub ? 'Saving your changes' : 'Putting up your tree'}</h2><p>Hanging the last few branches. Keep this page open.</p><p class="late">Your connection is slow. Still trying.</p>`,
        'busy',
      ),
    700,
  );
  let failed = null;
  const sent = payload();
  try {
    const r = S.pub
        ? await api('PUT', 'trees/' + S.pub.slug, { body: sent, key: S.pub.key })
        : await api('POST', 'trees', { body: sent, key: store.get('old', {})[S.slug] }),
      keys = store.get('keys', {});
    if (S.pub) delete keys[S.pub.slug];
    S.pub = { slug: r.slug, key: r.key || S.pub.key };
    S.slug = r.slug;
    keys[r.slug] = S.pub.key;
    store.set('keys', keys);
    S.saved = JSON.stringify(payload());
    cards = {};
    scan = '';
    save();
  } catch (e) {
    failed = e;
  }
  busy = false;
  clearTimeout(slow);
  uncover();
  if (b) {
    b.disabled = false;
    b.textContent = was;
  }
  if (!failed) return true;
  if (failed.code === 'slug') return fail('slug', failed.message, 'link');
  if (failed.code === 'wallets') return fail('wallets', failed.message, 'gifts');
  if (failed.code === 'name') return fail('name', failed.message, 'link');
  return oops(failed);
}
function cover(html, cls = '') {
  uncover();
  const s = $('.sheet');
  if (!s) return false;
  const c = document.createElement('div');
  c.className = 'cover ' + cls;
  c.setAttribute('role', cls ? 'status' : 'alert');
  c.innerHTML = html;
  for (const e of s.children) e.inert = true;
  s.append(c);
  return true;
}
function uncover() {
  const c = $('.cover');
  if (!c) return;
  for (const e of c.parentNode.children) e.inert = false;
  c.remove();
}
function oops(e) {
  // the save did not go through: say what happened, that nothing is lost, and what to do
  const gone = S.pub && (e.status === 404 || e.status === 403),
    title = gone
      ? 'This tree was taken down'
      : e.status === 0
        ? 'No connection'
        : e.status === 429
          ? 'Too many tries'
          : 'Your tree is not saved yet';
  const text = gone
    ? 'It was deleted, maybe from another phone. You can put it up again with everything still on it.'
    : `${e.message.replace(/ (Try again|Wait a while, then try again)\.$/, '')} ${e.status === 429 ? 'Wait a few minutes, then try again.' : ''} Everything you added is still on this phone.`;
  const html = `${droop}<h2>${title}</h2><p>${esc(text)}</p><button class="big" ${gone ? 'data-act="replant"' : 'data-go="share"'}>${gone ? 'Put it up again' : 'Try again'}</button><button class="text" data-act="uncover">Keep editing</button>`;
  if (cover(html)) $('.cover .big').focus({ preventScroll: true });
  else {
    problem = { title, text, again: false };
    toast(title + '. ' + text);
  }
  return false;
}
/* a burst of paper stars when a tree goes live */
function party() {
  tree?.cheer();
  if (reduced) return;
  const c = document.createElement('canvas'),
    x = c.getContext('2d'),
    k = Math.min(devicePixelRatio || 1, 2),
    W = innerWidth,
    H = innerHeight,
    t = THEMES[S.theme],
    col = [...t.bola, t.star, '#fff'],
    r = $('#hole').getBoundingClientRect();
  c.id = 'party';
  c.width = W * k;
  c.height = H * k;
  x.scale(k, k);
  document.body.append(c);
  const bits = Array.from({ length: 90 }, (_, i) => {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6,
      v = 380 + Math.random() * 520;
    return {
      x: r.left + r.width / 2,
      y: r.top + r.height * 0.6,
      vx: Math.cos(a) * v * 0.8,
      vy: Math.sin(a) * v,
      s: 6 + Math.random() * 8,
      a: Math.random() * 6,
      w: (Math.random() - 0.5) * 9,
      c: col[i % col.length],
      star: i % 3 > 0,
    };
  });
  let last = performance.now(),
    age = 0;
  const tickle = (now) => {
    const real = (now - last) / 1000,
      d = Math.min(0.04, real);
    last = now;
    age += real;
    x.clearRect(0, 0, W, H);
    x.globalAlpha = Math.min(1, Math.max(0, (2.6 - age) / 0.6));
    for (const b of bits) {
      b.vx *= 1 - d * 1.4;
      b.vy = b.vy * (1 - d * 1.4) + 620 * d;
      b.x += b.vx * d + Math.sin(age * 5 + b.a) * 0.7;
      b.y += b.vy * d;
      b.a += b.w * d;
      x.save();
      x.translate(b.x, b.y);
      x.rotate(b.a);
      x.scale(1, Math.cos(age * 6 + b.w));
      x.fillStyle = b.c;
      x.beginPath();
      if (b.star)
        for (let i = 0; i < 10; i++) {
          const q = (i * Math.PI) / 5,
            z = i % 2 ? b.s * 0.45 : b.s;
          x.lineTo(Math.sin(q) * z, -Math.cos(q) * z);
        }
      else x.arc(0, 0, b.s * 0.6, 0, 7);
      x.fill();
      x.restore();
    }
    if (age < 2.6) requestAnimationFrame(tickle);
    else c.remove();
  };
  requestAnimationFrame(tickle);
}
async function refreshStats() {
  try {
    const t = await api('GET', 'trees/' + S.pub.slug, { key: S.pub.key });
    stats = { views: t.views, claims: t.claims };
    for (const w of S.wishes) w.taken = t.wishes.some((x) => x.id === w.id && x.taken);
    if ($('#stats')) $('#stats').textContent = statLine();
  } catch (e) {
    if (step === 'share' && !busy && (e.status === 404 || e.status === 403))
      oops(e); /* otherwise the numbers can wait */
  }
}
let slugWait;
function checkSlug() {
  const n = $('#slugNote'),
    s = S.slug;
  if (!n) return;
  clearTimeout(slugWait);
  const say = (t, c = '') => {
    n.className = 'note ' + c;
    n.textContent = t;
    if (c === 'wait') n.prepend(Object.assign(document.createElement('i'), { className: 'spin' }));
  };
  if (!s) return say('Letters, numbers and dashes.');
  const bad = slugProblem(s);
  if (bad) return say(bad, 'bad');
  if (s === S.pub?.slug) return say('This is your link now.', 'ok');
  say('Checking if it is free', 'wait');
  slugWait = setTimeout(async () => {
    try {
      const r = await api('GET', 'slug/' + s, { key: store.get('old', {})[s] });
      if (S.slug === s && $('#slugNote') === n)
        say(
          r.free ? `${HOST}/${s} is free.${S.pub ? ' Your old link will keep working.' : ''}` : r.why,
          r.free ? 'ok' : 'bad',
        );
    } catch {
      if (S.slug === s) say('Could not check right now. We will check when you save.');
    }
  }, 350);
}

/* ---------- QR work ---------- */
function drawQr(c, id) {
  const q = window.qrcode(0, 'M');
  q.addData(S.wallets[id].qr);
  q.make();
  const n = q.getModuleCount(),
    k = c.width / (n + 8),
    x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = THEMES[S.theme].deep;
  const d = (r, cc) => r >= 0 && cc >= 0 && r < n && cc < n && q.isDark(r, cc),
    R = k * 0.5;
  for (let r = 0; r < n; r++)
    for (let i = 0; i < n; i++)
      if (d(r, i)) {
        const u = d(r - 1, i),
          b = d(r + 1, i),
          l = d(r, i - 1),
          g = d(r, i + 1);
        x.beginPath();
        x.roundRect((i + 4) * k - 0.3, (r + 4) * k - 0.3, k + 0.6, k + 0.6, [
          u || l ? 0 : R,
          u || g ? 0 : R,
          b || g ? 0 : R,
          b || l ? 0 : R,
        ]);
        x.fill();
      }
}
async function readQr(file, id) {
  const say = (t, c) => {
    const n = $('#note-' + id);
    if (n) {
      n.className = 'note ' + c;
      n.textContent = t;
    }
  };
  reading = id;
  render(true);
  const began = performance.now();
  try {
    const read = await loadReader(),
      bmp = await createImageBitmap(file).catch(() => {
        throw new Error('That file is not a picture we can open. Try a screenshot.');
      });
    let hit = '';
    for (const max of [1400, 900, 500]) {
      const k = Math.min(1, max / Math.max(bmp.width, bmp.height)),
        c = document.createElement('canvas');
      c.width = bmp.width * k;
      c.height = bmp.height * k;
      const x = c.getContext('2d');
      x.fillStyle = '#fff';
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(bmp, 0, 0, c.width, c.height);
      const d = x.getImageData(0, 0, c.width, c.height);
      hit = read(d.data, d.width, d.height)?.data?.trim() || '';
      if (hit) break;
    }
    if (!hit) throw new Error('No QR found in that picture. Crop closer to the QR and try again.');
    if (!isPaymentQr(hit))
      throw new Error(
        'That QR is not for receiving money. Save your own receive QR from the app and upload that one.',
      );
    if (!reduced) await new Promise((r) => setTimeout(r, Math.max(0, 500 - (performance.now() - began)))); // long enough to see that it was read
    reading = '';
    if (!S.wallets[id]) return;
    S.wallets[id].qr = hit;
    save();
    if (step !== 'gifts') return;
    render(true);
    appear('#note-' + id, 'pop');
    tree?.hop(id);
  } catch (e) {
    reading = '';
    if (step !== 'gifts') return;
    render(true);
    say(e.message, 'bad');
    appear('#note-' + id, 'shake');
  }
}
function drawCards(t, name, link) {
  const C = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d');
    x.fillStyle = t.bg;
    x.fillRect(0, 0, w, h);
    x.textAlign = 'center';
    return [c, x];
  };
  const top = tree.still('card', 1080, 1080, t.bg),
    side = tree.still('side', 760, 900, t.bg),
    H = '"Plus Jakarta Sans",sans-serif';
  const fit = (x, s, px, w, wt = 800) => {
      do x.font = `${wt} ${px}px ${H}`;
      while (x.measureText(s).width > w && (px -= 2) > 12);
    },
    spaced = (x, v) => {
      if ('letterSpacing' in x) x.letterSpacing = v;
    };
  const pic = (x, l, tp, s, r) => {
    x.save();
    x.beginPath();
    x.roundRect(l, tp, s, s, r);
    x.clip();
    x.drawImage(top, l, tp, s, s);
    x.restore();
  };
  const [sq, a] = C(1080, 1080);
  a.drawImage(top, 0, 0);
  fit(a, link, 38, 760, 700);
  {
    const w = a.measureText(link).width + 76;
    a.fillStyle = t.night ? '#0C2A33' : '#fff';
    a.beginPath();
    a.roundRect(540 - w / 2, 26, w, 80, 40);
    a.fill();
    a.fillStyle = t.night ? '#fff' : t.deep;
    a.fillText(link, 540, 79);
  }
  const [tg, d] = C(1500, 900);
  d.drawImage(side, -20, 0);
  pic(d, 760, 60, 680, 48);
  d.fillStyle = t.ink;
  spaced(d, '-1px');
  fit(d, link, 50, 680);
  d.fillText(link, 1100, 822);
  const [og, g] = C(1200, 630);
  g.drawImage(tree.still('wide', 700, 630, t.bg), 500, 0);
  {
    const f = g.createLinearGradient(500, 0, 580, 0);
    f.addColorStop(0, t.bg);
    f.addColorStop(1, t.bg + '00');
    g.fillStyle = f;
    g.fillRect(499, 0, 82, 630);
  }
  g.fillStyle = t.ink;
  g.textAlign = 'left';
  spaced(g, '-1px');
  g.font = `700 40px ${H}`;
  g.fillText('Gifts for', 70, 235);
  spaced(g, '-3px');
  fit(g, name, 118, 500);
  g.fillText(name, 66, 355);
  spaced(g, '-.5px');
  fit(g, link, 38, 500, 700);
  g.fillText(link, 70, 435);
  return { square: sq, tag: tg, og };
}
async function makeCards() {
  if (!tree || !S.pub) return;
  const mine = S.pub,
    want = url();
  try {
    cards = drawCards(THEMES[S.theme], S.name, `${HOST}/${S.slug}`);
  } catch (e) {
    console.error(e);
    cards = {};
    const n = $('#scan');
    if (n) {
      n.className = 'note bad';
      n.innerHTML =
        'We could not draw your QR cards. Your link still works. <button class="text" data-act="redraw">Draw them again</button>';
    }
    return;
  }
  paintCards();
  pics = null;
  loadKit().then((ok) => {
    if (ok) paintStory();
  });
  try {
    const read = await loadReader();
    scan = 'no';
    for (const s of [440, 380, 320, 260]) {
      const c = document.createElement('canvas');
      c.width = c.height = s;
      const x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(cards.square, 0, 0, s, s);
      const i = x.getImageData(0, 0, s, s);
      if (read(i.data, s, s)?.data?.toLowerCase() === want.toLowerCase()) {
        scan = 'ok';
        break;
      }
    }
  } catch {
    scan = '';
  }
  showScan();
  if (cards.og)
    cards.og.toBlob(
      (b) => {
        if (b) api('PUT', `trees/${mine.slug}/card`, { body: b, raw: true, key: mine.key }).catch(() => {});
      },
      'image/jpeg',
      0.7,
    );
}
function paintCards() {
  for (const k in cards) {
    const e = $(`[data-card=${k}] .im`);
    if (e) {
      const s = document.createElement('canvas'),
        c = cards[k];
      s.width = 360;
      s.height = (360 * c.height) / c.width;
      s.getContext('2d').drawImage(c, 0, 0, s.width, s.height);
      e.classList.add('done');
      e.style.backgroundImage = `url(${s.toDataURL('image/jpeg', 0.85)})`;
    }
  }
}
function showScan() {
  const e = $('#scan');
  if (!e || !scan) return;
  e.className = 'note ' + (scan === 'ok' ? 'ok' : 'bad');
  e.textContent =
    scan === 'ok'
      ? `Scan check passed. The QR opens ${HOST}/${S.slug}.`
      : 'This QR did not pass our scan check. Try another colour or ornament.';
}

/* ---------- stories ---------- */
const loadKit = async () =>
  (kit ??= await import('./story.js').catch(() => {
    toast('Could not load the story designs. Try again.');
    return null;
  }));
const strip = () =>
  Object.entries(
    kit?.STORIES || {
      tag: 'Tag 3',
      likely: 'Most likely',
      iou: 'You owe me',
      puno: 'Tree',
      tulog: 'Payday',
      chat: 'Chat',
      hanap: 'Missing',
      resibo: 'Receipt',
      sobre: 'Envelope',
      litrato: 'Photo',
      banig: 'Big QR',
    },
  )
    .map(
      ([k, n]) =>
        `<button data-story="${k}" ${step === 'story' ? `aria-pressed="${k === art.design}"` : ''}><canvas width="216" height="384" aria-hidden="true"></canvas>${n}</button>`,
    )
    .join('');
const storyFacts = () => {
  pics ??= {
    top: tree.still('card', 1000, 1000, THEMES[S.theme].bg),
    side: kit.soften(tree.still('side', 1200, 1200, null, { w: 74, h: 78, y: 23 })),
  };
  return {
    t: THEMES[S.theme],
    name: S.name.trim(),
    link: `${HOST}/${S.slug}`,
    line: art.line,
    to: crowd(),
    wishes: S.wishes.filter((w) => !w.taken),
    photo,
    pics,
  };
};
let stripWait;
function paintStory() {
  if (!kit || !tree || !S.pub || (step === 'share' && !cards.square)) return;
  let d;
  try {
    d = storyFacts();
  } catch (e) {
    return console.error(e);
  }
  if (step === 'story') {
    kit.drawStory($('#story'), art.design, art.paper, d);
    for (const b of document.querySelectorAll('[data-paper]')) {
      const c = kit.PAPERS[b.dataset.paper](d.t);
      b.style.cssText = `--a:${c.bg};--b:${c.hit}`;
    }
  }
  clearTimeout(stripWait);
  stripWait = setTimeout(
    () => {
      for (const b of document.querySelectorAll('#strip [data-story]')) {
        const own = b.dataset.story === art.design;
        kit.drawStory(b.firstChild, b.dataset.story, step === 'story' ? art.paper : SHOW[b.dataset.story], {
          ...d,
          line: step === 'story' && own ? art.line : '',
        });
        b.classList.add('done');
      }
    },
    step === 'story' ? 250 : 0,
  );
}
const SHOW = {
  tag: 'kulay',
  likely: 'dilim',
  iou: 'tela',
  puno: 'kulay',
  tulog: 'dilim',
  chat: 'papel',
  hanap: 'kulay',
  resibo: 'tela',
  sobre: 'papel',
  litrato: 'dilim',
  banig: 'kulay',
}; // a mix of colours on the share screen
const setArt = (o) => {
  Object.assign(art, o);
  store.set('art', art);
};
async function pickPhoto(file) {
  try {
    const b = await createImageBitmap(file, { imageOrientation: 'from-image' }),
      k = Math.min(1, 1500 / Math.max(b.width, b.height)),
      c = document.createElement('canvas');
    c.width = b.width * k;
    c.height = b.height * k;
    c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    photo = c;
    render(true);
  } catch {
    toast('That file is not a picture we can open.');
  }
}
async function makeClip() {
  if (filming) return;
  filming = true;
  let stop = false;
  cover(
    `${star}<h2>Filming your tree</h2><p>This takes about 8 seconds. Keep this page open.</p><div class="bar2"><i></i></div><button class="text" id="cut">Stop</button>`,
    'busy',
  );
  $('#cut').onclick = () => {
    stop = true;
  };
  try {
    const blob = await kit.filmStory(
      tree,
      art.design,
      art.paper,
      storyFacts(),
      (k) => {
        const b = $('.bar2 i');
        if (b) b.style.width = k * 100 + '%';
      },
      () => stop || step !== 'story' || (document.hidden && (stop = true)),
    );
    uncover();
    if (!blob) return toast('Stopped');
    const name = `paskan-${S.slug}.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`,
      src = URL.createObjectURL(blob);
    box(
      `<video src="${src}" controls loop muted autoplay playsinline></video><button class="big" value="yes">Save video</button><button class="soft" value="no">Close</button>`,
      () => saveFile(blob, name),
    );
    setTimeout(() => URL.revokeObjectURL(src), 6e5);
  } catch (e) {
    console.error(e);
    uncover();
    toast('This browser could not make the video. Save the picture instead.');
  } finally {
    filming = false;
  }
}

/* ---------- events ---------- */
const mark = (k, v) => {
  for (const x of panel.querySelectorAll(`[data-${k}]`)) x.setAttribute('aria-pressed', x.dataset[k] === v);
};
const fresh = () => {
  photo = pics = null;
  setArt({ line: '', to: '' });
  S = structuredClone(FRESH);
  cards = {};
  scan = '';
  stats = null;
  open = '';
  slugTouched = false;
  save();
  applyTheme();
  dress();
};
const keepOld = () => {
  if (S.pub) store.set('old', { ...store.get('old', {}), [S.pub.slug]: S.pub.key });
}; // a deleted link can be used again only with its old key
const ACT = {
  report: () => {
    box(
      `<h2>Report this page</h2><p>What is wrong with it?</p>${Object.entries(REPORT_REASONS)
        .map(
          ([k, t], i) =>
            `<label class="why"><input type="radio" name="why" value="${k}" ${i ? '' : 'checked'}>${t}</label>`,
        )
        .join(
          '',
        )}<button class="big" value="yes">Send report</button><button class="soft" value="no">Cancel</button>`,
      async () => {
        const reason = $('#box [name=why]:checked')?.value;
        try {
          await api('POST', `trees/${S.slug}/report`, { body: { reason } });
          toast('Thank you. We will check this page.');
        } catch (e) {
          toast(e.message);
        }
      },
    );
  },
  reload: () => location.reload(),
  uncover,
  redraw: () => {
    const n = $('#scan');
    n.className = 'note';
    n.textContent = 'Drawing your cards';
    setTimeout(makeCards, 60);
  },
  reopen: () => {
    go('wait', true);
    openForEditing(editing[1], lostKey);
  },
  replant: () => {
    keepOld();
    const k = store.get('keys', {});
    delete k[S.pub?.slug];
    store.set('keys', k);
    S.pub = null;
    for (const w of S.wishes) delete w.taken;
    save();
    uncover();
    go('share');
  },
  new: () => {
    fresh();
    go('link');
  },
  another: () => {
    const l = kit.linesFor(art.design, crowd()),
      i = l.indexOf($('#line').value || l[0]);
    setArt({ line: l[(i + 1) % l.length] });
    $('#line').value = art.line;
    paintStory();
  },
  savestory: async () => {
    paintStory();
    navigator.clipboard?.writeText(url()).catch(() => {});
    await saveImage($('#story'), `paskan-${S.slug}-${art.design}.png`);
    toast('Link copied for your Link sticker');
  },
  clip: () => makeClip(),
  send: async () => {
    if (touch && navigator.share) {
      try {
        return await navigator.share({ text: shareText() });
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    copy(shareText(), 'Message copied. Paste it in any chat.');
  },
  delete: () =>
    box(
      `<h2>Delete this tree?</h2><p>${esc(HOST)}/${esc(S.slug)} and every QR card you sent will stop working. This cannot be undone.</p><button class="big" value="yes">Delete it</button><button class="soft" value="no">Keep it</button>`,
      async () => {
        try {
          await api('DELETE', 'trees/' + S.pub.slug, { key: S.pub.key });
          keepOld();
          const k = store.get('keys', {});
          delete k[S.pub.slug];
          store.set('keys', k);
          fresh();
          go('start');
          toast('Your tree is deleted');
        } catch (e) {
          box(
            `${droop}<h2>Not deleted yet</h2><p>${esc(e.message)} Your tree is still up.</p><button class="big" value="yes">Try again</button><button class="soft" value="no">Close</button>`,
            ACT.delete,
          );
        }
      },
    ),
};
panel.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.go) return go(d.go);
  if (d.act) return ACT[d.act]();
  if (d.claimslug !== undefined) {
    delete boot.missing;
    if (S.pub) fresh();
    if (d.claimslug) {
      S.slug = d.claimslug;
      slugTouched = true;
      save();
    }
    return go('link');
  }
  if (d.wallet) {
    const id = d.wallet;
    if (S.wallets[id]) {
      const was = S.wallets[id];
      delete S.wallets[id];
      if (open === id) open = '';
      if (was.num || was.qr) toast(`${WALLETS.find((w) => w.id === id).name} removed`);
    } else {
      S.wallets[id] = { num: '' };
      open = id;
    }
    problem = null;
    save();
    render(true);
    syncGifts();
    if (S.wallets[id]) {
      const m = $('.more #num-' + id)?.closest('.more');
      m?.classList.add('open');
      m?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
    }
    return $(`[data-wallet=${id}]`).focus({ preventScroll: true });
  }
  if (d.open) {
    open = d.open;
    render(true);
    return $(`[data-wallet=${open}]`).focus({ preventScroll: true });
  }
  if (d.unwish) {
    const row = b.closest('.wish');
    if (!reduced && !row.classList.contains('bye')) {
      row.classList.add('bye');
      return setTimeout(() => {
        S.wishes = S.wishes.filter((w) => w.id !== d.unwish);
        save();
        if (step === 'wishes') render(true);
      }, 240);
    }
    S.wishes = S.wishes.filter((w) => w.id !== d.unwish);
    save();
    return render(true);
  }
  if (d.free) {
    b.disabled = true;
    return api('DELETE', `trees/${S.pub.slug}/claims/${d.free}`, { key: S.pub.key }).then(
      () => {
        const w = S.wishes.find((x) => x.id === d.free);
        if (w) delete w.taken;
        save();
        if (step === 'wishes') render(true);
        toast('Anyone can claim it again');
      },
      (e) => {
        b.disabled = false;
        toast(e.message);
      },
    );
  }
  if (d.to) {
    const old = S.hello.trim();
    S.to = d.to;
    if (!old || Object.values(PEOPLE).some((p) => p.hello === old))
      $('#hello').value = S.hello = PEOPLE[d.to].hello;
    save();
    return mark('to', d.to);
  }
  if (d.crowd) {
    const mine = art.line && !Object.keys(PEOPLE).some((k) => kit.linesFor(art.design, k).includes(art.line));
    setArt({ to: d.crowd, line: mine ? art.line : '' });
    return render(true);
  }
  if (d.tab) {
    tab = d.tab;
    render();
    $(`[data-tab=${tab}]`).scrollIntoView({ block: 'nearest', inline: 'center' });
    $(`[data-tab=${tab}]`).focus({ preventScroll: true });
    return look(TABS[tab][1]);
  }
  if (d.theme) {
    S.theme = d.theme;
    save();
    applyTheme();
    return mark('theme', d.theme);
  }
  if (d.look) {
    const l = LOOKS[d.look];
    S.theme = l.theme;
    Object.assign(S, cleanDress(l));
    save();
    applyTheme();
    dress();
    tree?.cheer();
    return mark('look', d.look);
  }
  if (d.dress) {
    const [g, k] = d.dress.split(':');
    if (g !== 'orn') S[g] = k;
    else if (!S.orn.includes(k)) S.orn = [...S.orn, k].slice(-MAX_ORN);
    else if (S.orn.length > 1) S.orn = S.orn.filter((o) => o !== k);
    else return toast('Keep at least one kind of ornament');
    save();
    dress();
    look(g === 'topper' ? 'crown' : TABS[tab][1]);
    for (const x of panel.querySelectorAll(`[data-dress^="${g}:"]`))
      x.setAttribute('aria-pressed', worn(g, x.dataset.dress.split(':')[1]));
    return;
  }
  if (b.id === 'lucky') {
    const any = (l) => l[Math.floor(Math.random() * l.length)],
      maybe = (g, odds) => (Math.random() < odds ? any(DRESS[g].slice(1)) : DRESS[g][0]);
    S.theme = any(Object.keys(THEMES).filter((k) => k !== S.theme));
    const orn = [...DRESS.orn].sort(() => Math.random() - 0.5).slice(0, 1 + Math.floor(Math.random() * 3));
    Object.assign(
      S,
      cleanDress({
        orn,
        coat: maybe('coat', 0.5),
        tint: maybe('tint', 0.5),
        fill: maybe('fill', 0.4),
        garland: maybe('garland', 0.65),
        lights: any(['warm', 'warm', 'kulay', 'kutitap']),
        topper: any(DRESS.topper),
        rug: any(DRESS.rug),
        sky: maybe('sky', 0.5),
        pet: maybe('pet', 0.5),
      }),
    );
    save();
    applyTheme();
    dress();
    tree?.cheer();
    look('side');
    return render(true);
  }
  if (d.story) {
    const ours = kit && Object.keys(PEOPLE).some((k) => kit.linesFor(art.design, k).includes(art.line));
    setArt({ design: d.story, ...(ours && d.story !== art.design && { line: '' }) });
    if (step !== 'story') return go('story');
    render(true);
    return $(`[data-story=${d.story}]`).focus({ preventScroll: true });
  }
  if (d.paper) {
    setArt({ paper: d.paper });
    mark('paper', d.paper);
    return paintStory();
  }
  if (d.copy)
    return d.copy === 'link'
      ? copy(url(), 'Link copied')
      : d.copy === 'edit'
        ? copy(editLink(), 'Edit link copied. Keep it somewhere safe.')
        : copy(shareText(), 'Message copied');
  if (d.card)
    return cards[d.card]
      ? saveImage(cards[d.card], `paskan-${S.slug}-${d.card}.png`)
      : toast('Still drawing your cards');
  if (d.gift) return openGift(d.gift);
  if (d.copynum) return copy(S.wallets[d.copynum].num, 'Number copied');
  if (d.saveqr) return saveImage($('#payQr'), `${S.slug || 'paskan'}-${d.saveqr}-qr.png`);
  if (d.claim) return claim(d.claim, b);
});
async function claim(id, b) {
  if (!guest) return toast('This is only a preview. People can tap this on your page.');
  const all = store.get('claims', {}),
    mine = (all[S.slug] ||= {}),
    w = S.wishes.find((x) => x.id === id);
  b.disabled = true;
  b.classList.add('wait');
  let won = false;
  try {
    if (mine[id]) {
      await api('DELETE', `trees/${S.slug}/claims/${id}`, { key: mine[id] });
      delete mine[id];
      w.taken = false;
    } else {
      const r = await api('POST', `trees/${S.slug}/claims/${id}`, { body: {} });
      mine[id] = r.token;
      w.taken = won = true;
    }
    store.set('claims', all);
  } catch (e) {
    if (e.status === 409) w.taken = true;
    if (e.status === 403) {
      delete mine[id];
      store.set('claims', all);
      w.taken = false;
    }
    toast(e.message);
  }
  render(true);
  if (won) {
    appear(`[data-claim="${CSS.escape(id)}"] .tick`, 'pop');
    tree?.cheer();
    toast('Thank you! We marked it as yours.');
  }
  $(`[data-claim="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
}
function openGift(gid) {
  const id = gid.split(':')[0];
  if (!S.wallets[id]) return;
  if (step === 'gifts') {
    open = id;
    return render(true);
  }
  if (step !== 'page') return;
  chosen = chosen === id ? null : id;
  render(true);
  if (chosen) {
    tree?.hop(id);
    $('.pay')?.classList.add('open');
  }
  $('.pay')?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
}
panel.addEventListener('input', (e) => {
  const t = e.target,
    setSlug = (v) => {
      S.slug = v;
      tree?.setLink(qrUrl());
      checkSlug();
    };
  if (t.id === 'slug') {
    const v = cleanSlug(t.value);
    if (v !== t.value) t.value = v;
    slugTouched = !!v;
    setSlug(v);
  }
  if (t.id === 'name') {
    S.name = t.value;
    if (!slugTouched && !S.pub) {
      const v = cleanSlug(t.value).replace(/-$/, '');
      $('#slug').value = v;
      setSlug(v);
    }
  }
  if (t.id === 'line') {
    setArt({ line: t.value });
    return paintStory();
  }
  if (t.id === 'hello') S.hello = t.value;
  if (t.id === 'bankName') {
    S.wallets.bank.label = t.value;
    t.closest('.w').querySelector('b').textContent = t.value || 'Bank';
  }
  if (t.dataset.num) {
    S.wallets[t.dataset.num].num = t.value;
    t.closest('.w').querySelector('small').textContent = t.value || 'Add a number or QR';
  }
  save();
});
panel.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.qr && t.files[0]) {
    readQr(t.files[0], t.dataset.qr);
    t.value = '';
  }
  if (t.id === 'bankName') syncGifts();
  if (t.id === 'photo' && t.files[0]) pickPhoto(t.files[0]);
});
panel.addEventListener('submit', (e) => {
  e.preventDefault();
  const n = $('#wishName').value.trim(),
    raw = $('#wishUrl').value.trim();
  if (!n) return $('#wishName').focus();
  let link;
  if (raw) {
    try {
      link = new URL(/^https?:\/\//i.test(raw) ? raw.replace(/^http:/i, 'https:') : 'https://' + raw);
      if (!link.hostname.includes('.')) throw 0;
    } catch {
      toast('That shop link does not look right.');
      return $('#wishUrl').focus();
    }
  }
  S.wishes.push({
    id: crypto.getRandomValues(new Uint32Array(1))[0].toString(36),
    name: n,
    price: Math.round(+$('#wishPrice').value.replace(/[^\d.]/g, '')) || 0,
    ...(link && { url: link.href }),
  });
  save();
  render();
  $('.wish:last-of-type')?.classList.add('pop');
  const s = $('.scroll');
  s.scrollTop = s.scrollHeight;
  $('#wishName')?.focus({ preventScroll: true });
});
$('#cam').addEventListener('click', (e) => {
  const v = e.target.dataset.v;
  if (v) {
    token++;
    look(v === 'top' ? 'top' : VIEW[step] === 'top' ? (step === 'page' ? 'gifts' : 'side') : VIEW[step]);
    if (step === 'share' && !cards.square) makeCards();
  }
});
let before = 'link';
$('#home').onclick = () => (guest ? location.assign('/') : go('start'));
$('#flip').onclick = () => {
  if (guest) return location.assign('/edit/' + S.slug);
  if (step === 'page') return go(before);
  before = step;
  go('page');
};
addEventListener('popstate', (e) => {
  const to = e.state?.to || location.hash.slice(1);
  if (!guest && !busy) go(SCREENS[to] ? to : 'start', true);
});

/* ---------- start ---------- */
const hole = $('#hole'),
  poster = $('#poster');
function measure() {
  const r = hole.getBoundingClientRect(),
    h = Math.max(120, r.height - $('#cam').offsetHeight - 18);
  for (const x of [poster, $('#growing')])
    Object.assign(x.style, {
      left: r.left + 'px',
      top: r.top + 'px',
      width: r.width + 'px',
      height: h + 'px',
    });
  tree?.setRect(r.left, r.top, r.width, h);
  const sh = Math.max(120, Math.min(r.height - 22, ((r.width - 32) * 16) / 9)),
    sw = (sh * 9) / 16;
  Object.assign($('#story').style, {
    left: r.left + (r.width - sw) / 2 + 'px',
    top: r.top + (r.height - sh) / 2 + 'px',
    width: sw + 'px',
    height: sh + 'px',
  });
}
if (window.visualViewport) {
  const vv = visualViewport,
    fitKeyboard = () => {
      const kb = innerHeight - vv.height > 140;
      root.toggleAttribute('data-kb', kb);
      root.style.setProperty('--vvh', vv.height + 'px');
      if (kb) {
        scrollTo(0, 0);
        document.activeElement?.scrollIntoView?.({ block: 'center' });
      }
    };
  vv.addEventListener('resize', fitKeyboard);
}
let lostKey = '';
async function openForEditing(slug, again) {
  const key = again || location.hash.slice(1) || store.get('keys', {})[slug];
  history.replaceState(null, '', '/edit/' + slug); // keep the key out of the address bar
  try {
    if (!key) throw new Error('Open the full edit link you saved when you made this tree.');
    const { views, claims, ...t } = await api('GET', 'trees/' + slug, { key });
    S = { ...structuredClone(FRESH), ...t, pub: { slug: t.slug, key } };
    S.saved = JSON.stringify(payload());
    stats = { views, claims };
    const k = store.get('keys', {});
    k[t.slug] = key;
    store.set('keys', k);
    save();
    slugTouched = true;
    Object.assign(S, cleanDress(S));
    S.saved = JSON.stringify(payload());
    applyTheme();
    dress();
    history.replaceState({ to: 'share' }, '', '/edit/' + slug);
    go('share', true);
  } catch (e) {
    lostKey = key;
    const again = !!key && e.status !== 403 && e.status !== 404;
    if (again) history.replaceState(null, '', `/edit/${slug}#${key}`); // a refresh can still open it
    problem = {
      where: 'lost',
      again,
      title: again
        ? 'We could not open your tree.'
        : e.status === 404
          ? 'This tree is not here anymore.'
          : '',
      text: again
        ? `${e.message} Your tree is safe.`
        : e.status === 404
          ? 'It may have been deleted, or the link was typed wrong.'
          : e.status === 403
            ? 'Check that you copied the whole link, or open it on the phone you made the tree with.'
            : e.message,
    };
    go('lost', true);
  }
}
applyTheme();
const hash = location.hash.slice(1);
if (boot.down) go('down', true);
else if (guest) {
  go('page', true);
  if (!store.get('keys', {})[S.slug]) {
    try {
      if (!sessionStorage.getItem('seen.' + S.slug)) {
        sessionStorage.setItem('seen.' + S.slug, '1');
        api('POST', `trees/${S.slug}/seen`, { body: {} }).catch(() => {});
      }
    } catch {
      /* private mode */
    }
  }
} else if (editing) {
  go('wait', true);
  openForEditing(editing[1]);
} else
  go(
    STEPS.includes(hash) && !(hash === 'share' && !S.pub) && boot.missing === undefined ? hash : 'start',
    true,
  );
const ro = new ResizeObserver(measure);
ro.observe(hole);
measure();
async function goFlat() {
  // no 3D here: a still tree and a drawn QR do the same job
  const { createFlat } = await import('./flat.js');
  tree?.stop?.();
  tree = await createFlat(poster, $('#flat'));
  root.classList.add('flat', 'ready');
  applyTheme();
  tree.setLink(qrUrl());
  measure();
  look(VIEW[step] === 'top' ? 'top' : VIEW[step]);
  if (window.paskan) window.paskan.tree = tree;
}
(async () => {
  try {
    const lib = import('./tree.js');
    lib.catch(() => {});
    await Promise.race([
      document.fonts.load('700 40px "Plus Jakarta Sans"'),
      new Promise((r) => setTimeout(r, 1500)),
    ]).catch(() => {});
    const can = (() => {
      try {
        const c = document.createElement('canvas');
        return !!(window.WebGL2RenderingContext && c.getContext('webgl2'));
      } catch {
        return false;
      }
    })();
    if (can) {
      try {
        tree = (await lib).createTree($('#stage'), { reduced });
      } catch (e) {
        console.error(e);
      }
    }
    if (!tree) await goFlat();
    window.paskan = { tree, drawCards, THEMES, cleanDress };
    dress();
    applyTheme();
    tree.setLink(qrUrl());
    syncGifts();
    measure();
    tree.setView(VIEW[step], true);
    let lostFor;
    $('#stage').addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      lostFor = setTimeout(goFlat, 4000);
    });
    $('#stage').addEventListener('webglcontextrestored', () => clearTimeout(lostFor));
    tree.onGift = openGift;
    tree.onTilt = (v) => {
      token++;
      look(v === 'side' && VIEW[step] !== 'top' ? VIEW[step] : v === 'side' && step === 'page' ? 'gifts' : v);
    };
    new ResizeObserver(() => tree.resize()).observe($('#stage'));
    if (step === 'share' && !cards.square) setTimeout(makeCards, 300);
    if (step === 'page') {
      const my = token;
      setTimeout(
        () => {
          if (my === token) look('gifts');
        },
        reduced ? 1200 : 2600,
      );
    }
    if (!tree.flat) tree.sprout();
    requestAnimationFrame(() => root.classList.add('ready'));
  } catch (e) {
    console.error(e);
    root.classList.add('ready');
    $('#cam').hidden = true;
    if ($('#scan')) $('#scan').textContent = '';
  }
})();
const net = () => {
  const off = !navigator.onLine;
  if (off) {
    $('#net').textContent = guest
      ? 'No internet. This page still works, but wishes cannot be claimed.'
      : 'No internet. Your work is kept here.';
    $('#net').classList.add('on');
  } else if ($('#net').classList.contains('on')) {
    $('#net').classList.remove('on');
    toast('Back online');
    if (step === 'link') checkSlug();
  }
};
addEventListener('offline', net);
addEventListener('online', net);
net();
let away = 0;
document.addEventListener('visibilitychange', async () => {
  // they come back from GCash: show which wishes were taken meanwhile
  if (document.hidden) {
    away = Date.now();
    return;
  }
  if (!guest || Date.now() - away < 20000) return;
  try {
    const t = await api('GET', 'trees/' + S.slug);
    S.wishes = t.wishes;
    S.wallets = t.wallets;
    if (step === 'page') render(true);
  } catch {
    /* keep what is on screen */
  }
});
