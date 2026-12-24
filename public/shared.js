// Rules used by both the page and the Worker.
export const SLUG_MAX = 20;
export const THEME_IDS = ['gumamela', 'mangga', 'ube', 'dagat', 'sili', 'gabi'];
// How a tree can be dressed. The first choice in each list is the default. Ornaments can be mixed, up to three kinds.
export const DRESS = {
  coat: ['natural', 'snowy', 'puti', 'rosas', 'ginto', 'itim'],
  orn: ['bola', 'parol', 'capiz', 'kampana', 'laso', 'kendi', 'sorbetes', 'bulaklak'],
  tint: ['match', 'ginto', 'pilak', 'pastel', 'makulay'],
  fill: ['some', 'few', 'lots'],
  garland: ['none', 'beads', 'ribbon', 'banderitas'],
  lights: ['warm', 'kulay', 'kutitap', 'off'],
  topper: ['parol', 'tala', 'laso', 'sumbrero'],
  rug: ['banig', 'machuca', 'fiesta', 'inabel'],
  sky: ['none', 'snow', 'petals', 'fireflies'],
  pet: ['none', 'aspin', 'puspin', 'kalabaw'],
};
export const MAX_ORN = 3;
// Takes whatever was saved or sent and returns a complete outfit. Older trees have one ornament and lights as on or off.
export function cleanDress(b) {
  const out = {};
  for (const [k, ids] of Object.entries(DRESS)) out[k] = ids.includes(b?.[k]) ? b[k] : ids[0];
  out.orn = [...new Set([].concat(b?.orn ?? []))].filter((x) => DRESS.orn.includes(x)).slice(0, MAX_ORN);
  if (!out.orn.length) out.orn = [DRESS.orn[0]];
  if (b?.lights === false) out.lights = 'off';
  return out;
}
export const WALLET_IDS = ['gcash', 'maya', 'gotyme', 'bank'];
export const MAX_WISHES = 20;

// Words that would let a page pose as a wallet, a bank or an office.
const POSING =
  /g-?cash|pay-?maya|go-?tyme|paskan|official|customer.?(care|service|support)|help.?desk|bangko sentral|\badmin\b|verified/i;
export const REPORT_REASONS = {
  scam: 'It looks like a scam',
  fake: 'It pretends to be someone else',
  mine: 'It shows my details without my permission',
  bad: 'It is offensive or unsafe',
};
const RESERVED = new Set(
  (
    'api og edit new admin login account settings about help support contact privacy terms static assets vendor fonts index robots sitemap favicon ' +
    'paskan gcash maya paymaya gotyme bpi bdo metrobank landbank unionbank seabank rcbc pnb security-bank report reports takedown bsp bir sss gsis philhealth pagibig dswd dole comelec gov government police pnp nbi'
  ).split(' '),
);
export const cleanSlug = (s) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-/, '')
    .slice(0, SLUG_MAX);
export const slugProblem = (s) =>
  !s
    ? 'Type a name for your link.'
    : s.length < 2
      ? 'Use at least 2 letters.'
      : !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)
        ? 'End your link with a letter or number.'
        : RESERVED.has(s) || POSING.test(s)
          ? 'That name is reserved. Try another.'
          : '';
export const nameProblem = (s) =>
  POSING.test(s) ? 'Use your own name or nickname, not a company or an official title.' : '';

// QR Ph codes (GCash, Maya, GoTyme and banks) follow the EMVCo format and end in a checksum.
// Anything else, such as a website or a Facebook QR, is refused so a gift can never open a random link.
export function isPaymentQr(s) {
  if (
    typeof s !== 'string' ||
    s.length < 30 ||
    s.length > 700 ||
    !/^000201[\x20-\x7e]*6304[0-9A-Fa-f]{4}$/.test(s)
  )
    return false;
  let c = 0xffff;
  for (let i = 0; i < s.length - 4; i++) {
    c ^= s.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xffff;
  }
  return c === parseInt(s.slice(-4), 16);
}

// The account name a wallet writes inside its own QR (EMVCo tag 59), so people can compare it before sending.
export function qrName(s) {
  for (let i = 0; i + 4 <= s.length;) {
    const tag = s.slice(i, i + 2),
      n = +s.slice(i + 2, i + 4);
    if (!Number.isInteger(n)) return '';
    if (tag === '59') return s.slice(i + 4, i + 4 + n).trim();
    i += 4 + n;
  }
  return '';
}
