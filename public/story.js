// Story pictures and clips, 1080 by 1920. Everything is drawn on this phone, so a photo added here is never uploaded.
// Apps cover the top and bottom of a story, so words and the QR stay between y = 170 and y = 1700.
import { drawLogo } from './logo.js';
import { PEOPLE } from './people.js';

export const W = 1080,
  H = 1920;
export const STORIES = {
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
};
export const PAPERS = {
  kulay: (t) => ({
    bg: t.bg,
    ink: t.ink,
    hit: t.band === t.bg ? t.star : t.night ? t.star : t.bg === '#E5392B' ? t.star : t.band,
  }),
  dilim: (t) => ({ bg: t.night ? '#12201F' : t.deep, ink: '#FFF8F0', hit: t.star }),
  papel: (t) => ({ bg: t.mat, ink: t.deep, hit: t.band }),
  tela: (t) => ({ bg: t.band, ink: '#FFFFFF', hit: '#FFD45C' }),
};
// More lines that suit anyone. The first suggestion comes from who the story is for, see people.js.
const LINES = {
  tag: ['Mention 3 friends who deserve a gift.', 'No tag backs. Sorry.', '3 friends. No thinking. Go.'],
  likely: ['Be honest. Mention them.', 'They know it’s them.', 'No hard feelings. Okay, maybe some.'],
  iou: ['Payable in coffee, cash or hugs.', 'Interest starts tomorrow.', 'I kept the receipts.'],
  puno: [
    'Scan the tree. You know what to do.',
    'Now accepting gifts.',
    'Thank you to everyone who isn’t hiding!',
  ],
  tulog: [
    'You still have time to make it up to me.',
    'I’m not in a hurry. Well, a little.',
    'Just a friendly reminder.',
  ],
  chat: ['I’m not mad. Here’s my QR.', 'Any amount is fine.', 'Tomorrow is fine too. But tomorrow, okay?'],
  hanap: ['Tell them I miss them.', 'Last words: “Maybe next year.”', 'Do not startle. May run.'],
  resibo: ['No haggling, please.', 'Installments welcome.', 'No return, no exchange.'],
  sobre: ['Envelopes are online now.', 'Fits any amount, big or small.', 'Thank you in advance!'],
  litrato: ['I’ve been good all year.', 'Do I look hopeful? A little.', 'Camera ready. Gift ready too.'],
  banig: ['Go on, scan it.', 'You know what this is.', 'Just one scan, promise.'],
};
export const linesFor = (design, to) =>
  [...new Set([PEOPLE[to].lines[design], ...LINES[design]])].filter(Boolean);
const F = '"Plus Jakarta Sans",sans-serif',
  G = 'Geist,sans-serif',
  peso = (n) => '₱' + Number(n).toLocaleString('en-PH');
// Sleeps until the next payday: the 15th, or the 30th (the last day in February).
export function sleeps(now = new Date()) {
  const y = now.getFullYear(),
    m = now.getMonth(),
    day = now.getDate(),
    late = Math.min(30, new Date(y, m + 1, 0).getDate());
  if (day === 15 || day === late) return [String(day), 'It’s payday!, You know what to do.'];
  const next = day < 15 ? 15 : day < late ? late : new Date(y, m + 1, 0).getDate() + 15;
  return [String(next - day), `${next - day === 1 ? 'sleep' : 'sleeps'} to go, until payday`];
}

function pen(x) {
  const p = {
    font(px, wt = 800, f = F, gap = -0.035) {
      x.font = `${wt} ${px}px ${f}`;
      if ('letterSpacing' in x) x.letterSpacing = (px * gap).toFixed(1) + 'px';
    },
    fit(s, px, w, wt = 800, f = F, gap = -0.035) {
      do p.font(px, wt, f, gap);
      while (x.measureText(s).width > w && (px -= 2) > 14);
      return px;
    },
    lines(s, w) {
      const out = [];
      let l = '';
      for (const word of s.split(/\s+/)) {
        const t = l ? l + ' ' + word : word;
        if (l && x.measureText(t).width > w) {
          out.push(l);
          l = word;
        } else l = t;
      }
      if (l) out.push(l);
      return out;
    },
    para(s, cx, y, px, w, { wt = 700, max = 3, lead = 1.18, f = F, low = 26 } = {}) {
      let l;
      do {
        p.font(px, wt, f, -0.02);
        l = p.lines(s, w);
      } while ((l.length > max || l.some((q) => x.measureText(q).width > w)) && (px -= 2) > low);
      l.slice(0, max).forEach((q, i) => x.fillText(q, cx, y + i * px * lead));
      return y + (Math.min(l.length, max) - 1) * px * lead;
    },
    box(l, t, w, h, r, c) {
      x.fillStyle = c;
      x.beginPath();
      x.roundRect(l, t, w, h, r);
      x.fill();
    },
    lift(blur = 50, y = 22, a = 0.24) {
      x.shadowColor = `rgba(20,8,12,${a})`;
      x.shadowBlur = blur;
      x.shadowOffsetY = y;
    },
    flat() {
      x.shadowColor = 'transparent';
      x.shadowBlur = x.shadowOffsetY = 0;
    },
    star(cx, cy, r, inner = 0.45, n = 5, turn = 0) {
      x.beginPath();
      for (let i = 0; i < n * 2; i++) {
        const a = turn + (i * Math.PI) / n,
          q = i % 2 ? r * inner : r;
        x.lineTo(cx + Math.sin(a) * q, cy - Math.cos(a) * q);
      }
      x.closePath();
      x.fill();
    },
    // The QR always sits on its own pale edge, whatever is behind it.
    qr(img, l, t, s, r = s * 0.07, edge = s * 0.035) {
      p.lift();
      p.box(l - edge, t - edge, s + edge * 2, s + edge * 2, r + edge, '#fff');
      p.flat();
      x.save();
      x.beginPath();
      x.roundRect(l, t, s, s, r);
      x.clip();
      x.drawImage(img, l, t, s, s);
      x.restore();
    },
    pill(s, cx, cy, bg, ink, px = 50, w = 820) {
      px = p.fit(s, px, w, 700);
      const tw = x.measureText(s).width + px * 1.7,
        h = px * 1.95;
      p.box(cx - tw / 2, cy - h / 2, tw, h, h / 2, bg);
      x.fillStyle = ink;
      x.textAlign = 'center';
      x.fillText(s, cx, cy + px * 0.34);
      return tw;
    },
    logo(c, y = 1742, cx = W / 2) {
      drawLogo(x, cx, y, 78, { tree: c, dots: c, flower: c, word: c }, true);
    },
    turned(cx, cy, deg, f) {
      x.save();
      x.translate(cx, cy);
      x.rotate((deg * Math.PI) / 180);
      f();
      x.restore();
    },
  };
  return p;
}

/* ---------- mention cards: blank spots for people to put @mentions on, then pass the card along ---------- */
export const MENTION = ['tag', 'likely', 'iou'];
const LIKELY = [
    'give the best gift',
    'forget, then panic buy',
    'say “next payday, promise”',
    'regift your gift',
    'see this and say nothing',
  ],
  OWED = ['coffee', 'lunch', 'a real gift', 'an explanation'];
const INK = '#1F1518';
// A spot the size of a mention sticker. The faint text shows what goes there and disappears under the sticker.
function spot(x, p, l, t, w, h, bg = '#fff') {
  p.box(l, t, w, h, h / 2, bg);
  x.strokeStyle = INK + '66';
  x.lineWidth = 4;
  x.setLineDash([14, 11]);
  x.beginPath();
  x.roundRect(l + 8, t + 8, w - 16, h - 16, h / 2);
  x.stroke();
  x.setLineDash([]);
  x.fillStyle = INK + '80';
  x.textAlign = 'center';
  p.font(Math.min(46, h * 0.42), 700);
  x.fillText('@mention', l + w / 2, t + h / 2 + Math.min(46, h * 0.42) * 0.34);
}
// Things land one after another in a clip, then stay still so stickers can sit on them. A picture shows them all in place.
const land = (t, i) => {
  if (t === undefined) return 1;
  const k = Math.min(1, Math.max(0, (t - 0.3 - i * 0.22) / 0.45));
  return k >= 1 ? 1 : k <= 0 ? 0 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
};
const grown = (x, cx, cy, k, f) => {
  if (k <= 0) return;
  x.save();
  x.translate(cx, cy);
  x.scale(k, k);
  x.translate(-cx, -cy);
  f();
  x.restore();
};
function title(x, p, s, y, px, w) {
  if ('wordSpacing' in x) x.wordSpacing = '14px';
  p.fit(s, px, w, 800, F, -0.045);
  x.fillText(s, 540, y);
  if ('wordSpacing' in x) x.wordSpacing = '0px';
}
function passItOn(x, p, d, c, ask, last) {
  x.textAlign = 'left';
  x.fillStyle = c.ink;
  p.fit(ask, 62, 590);
  x.fillText(ask, 432, 1410);
  ['Scan this or tap the link', 'Make your own tree', last].forEach((s, i) => {
    const y = 1484 + i * 70;
    x.fillStyle = c.hit;
    x.beginPath();
    x.arc(456, y - 14, 25, 0, 7);
    x.fill();
    x.fillStyle = lum(c.hit) > 0.4 ? INK : '#fff';
    x.textAlign = 'center';
    p.font(30, 800, F, 0);
    x.fillText(i + 1, 456, y - 3);
    x.textAlign = 'left';
    x.fillStyle = c.ink;
    p.fit(s, 42, 510, 600, G, -0.01);
    x.fillText(s, 498, y);
  });
  x.textAlign = 'center';
  p.pill(d.link, 540, 1728, c.ink, c.bg, 46, 900);
}
// back is drawn once. live is drawn again for every frame of a clip: m has the moment, and the turning tree or the tree tipping into its QR.
const CARDS = {
  tag: {
    back(x, p, d, c) {
      x.fillStyle = c.ink;
      title(x, p, 'Tag, you’re it!', 306, 154, 930);
      p.para(d.line, 540, 384, 48, 900, { max: 2, wt: 600 });
      passItOn(x, p, d, c, 'Got mentioned?', 'Tag 3 more friends');
      p.qr(d.pics.top, 82, 1356, 306);
    },
    live(x, p, d, c, m) {
      const s = m.tree ? 943 : 920;
      x.drawImage(m.tree || d.pics.side, 540 - s / 2, 868 - s / 2, s, s);
      [
        [316, 640, -4, 484, 566],
        [770, 812, 3, 624, 700],
        [308, 984, -2.5, 452, 880],
      ].forEach(([cx, cy, turn, sx, sy], i) =>
        grown(x, sx, sy, land(m.t, i), () => {
          const hole = cx < 540 ? cx + 196 : cx - 196,
            side = cx < 540 ? 1 : -1;
          x.strokeStyle = d.t.star;
          x.lineWidth = 6;
          x.beginPath();
          x.moveTo(sx, sy);
          x.quadraticCurveTo((sx + hole) / 2 + side * 30, (sy + cy) / 2, hole, cy);
          x.stroke();
          p.turned(cx, cy, turn, () => {
            x.scale(side, 1);
            p.lift(34, 14, 0.3);
            x.fillStyle = '#fff';
            x.beginPath();
            x.moveTo(-252, -48);
            x.quadraticCurveTo(-252, -76, -224, -76);
            x.lineTo(176, -76);
            x.lineTo(244, -26);
            x.quadraticCurveTo(256, 0, 244, 26);
            x.lineTo(176, 76);
            x.lineTo(-224, 76);
            x.quadraticCurveTo(-252, 76, -252, 48);
            x.fill();
            p.flat();
            x.fillStyle = d.t.star;
            x.beginPath();
            x.arc(204, 0, 19, 0, 7);
            x.fill();
            x.fillStyle = INK;
            x.beginPath();
            x.arc(204, 0, 9, 0, 7);
            x.fill();
            x.scale(side, 1);
            spot(x, p, side > 0 ? -236 : -164, -56, 400, 112);
          });
        }),
      );
    },
  },
  likely: {
    back(x, p, d, c) {
      x.fillStyle = c.ink;
      title(x, p, 'Who’s most likely to…', 290, 120, 930);
      p.para(d.line, 540, 366, 46, 900, { max: 1, wt: 600 });
      passItOn(x, p, d, c, 'Got mentioned?', 'Mention your friends');
      if (!d.clip) p.qr(d.pics.top, 82, 1356, 306);
    },
    live(x, p, d, c, m) {
      LIKELY.forEach((s, i) =>
        grown(x, 540, 502 + i * 170, land(m.t, i), () => {
          const y = 426 + i * 170;
          p.lift(24, 8, 0.14);
          p.box(70, y, 940, 152, 44, '#fff');
          p.flat();
          x.fillStyle = INK;
          x.textAlign = 'left';
          p.font(44, 700, F, -0.02);
          const l = p.lines(s, 440);
          l.slice(0, 2).forEach((q, j) => x.fillText(q, 112, y + (l.length > 1 ? 66 : 92) + j * 52));
          spot(x, p, 584, y + 20, 400, 112, d.t.mat);
        }),
      );
      if (m.tip) p.qr(m.tip, 82, 1356, 306);
    },
  },
  iou: {
    back(x, p, d, c) {
      p.lift(60, 28, 0.28);
      x.fillStyle = '#FFFEFA';
      x.beginPath();
      x.roundRect(70, 176, 940, 1120, 40);
      x.fill();
      p.flat();
      x.fillStyle = c.bg;
      for (let i = 0; i < 12; i++)
        for (const e of [70, 1010]) {
          x.beginPath();
          x.arc(e, 236 + i * 91, 21, 0, 7);
          x.fill();
        } // a coupon's punched edge
      x.fillStyle = INK;
      title(x, p, 'You owe me', 356, 154, 780);
      x.strokeStyle = INK + '55';
      x.lineWidth = 3;
      x.setLineDash([10, 9]);
      x.beginPath();
      x.moveTo(130, 416);
      x.lineTo(950, 416);
      x.stroke();
      x.setLineDash([]);
      x.textAlign = 'left';
      p.font(62, 700);
      x.fillText('Dear', 140, 538);
      p.font(48, 600, G, -0.01);
      x.fillText('You still haven’t given me my:', 140, 660);
      x.textAlign = 'center';
      p.para(d.line, 540, 1226, 42, 780, { max: 1, wt: 600, f: G });
      passItOn(x, p, d, c, 'Is this you?', 'Send one to a friend');
      if (!d.clip) p.qr(d.pics.top, 82, 1356, 306);
    },
    live(x, p, d, c, m) {
      grown(x, 540, 516, land(m.t, 0), () => spot(x, p, 316, 456, 500, 124, d.t.mat));
      OWED.forEach((s, i) =>
        grown(x, 170, 750 + i * 100, land(m.t, i + 1), () => {
          const y = 716 + i * 100;
          x.strokeStyle = INK;
          x.lineWidth = 6;
          x.beginPath();
          x.roundRect(143, y, 62, 62, 16);
          x.stroke();
          x.fillStyle = INK;
          x.textAlign = 'left';
          p.font(56, 700, F, -0.02);
          x.fillText(s, 236, y + 50);
        }),
      );
      grown(x, 800, 960, land(m.t, 6), () =>
        p.turned(800, 960, -13, () => {
          x.strokeStyle = x.fillStyle = d.t.band;
          x.lineWidth = 9;
          x.beginPath();
          x.arc(0, 0, 138, 0, 7);
          x.stroke();
          x.lineWidth = 3;
          x.beginPath();
          x.arc(0, 0, 122, 0, 7);
          x.stroke();
          x.textAlign = 'center';
          p.font(62, 800);
          x.fillText('Due', 0, -6);
          x.fillText('today', 0, 54);
        }),
      );
      x.textAlign = 'center';
      x.fillStyle = INK;
      p.fit(`Love, ${d.name}`, 50, 760, 800);
      x.fillText(`Love, ${d.name}`, 540, 1160);
      if (m.tip) p.qr(m.tip, 82, 1356, 306);
    },
  },
};

// d: { t theme, name, link, line, wishes, photo, now, pics: { top, side } }
const DRAW = {
  puno(x, p, d, c) {
    x.save();
    x.globalAlpha = 0.1;
    x.fillStyle = c.ink;
    x.translate(540, 760);
    for (let i = 0; i < 18; i++) {
      x.rotate(Math.PI / 9);
      x.beginPath();
      x.moveTo(0, 0);
      x.lineTo(-105, -1500);
      x.lineTo(105, -1500);
      x.fill();
    }
    x.restore(); // light from the star
    x.fillStyle = c.ink;
    p.font(50, 700);
    x.fillText('Gifts for', 540, 236);
    p.fit(d.name, 170, 940);
    x.fillText(d.name, 540, 392);
    x.drawImage(d.pics.side, -60, 410, 1200, 1200);
    p.turned(300, 1430, -5, () => p.qr(d.pics.top, -215, -215, 430));
    p.turned(300, 1200, -5, () => {
      x.fillStyle = c.hit;
      p.star(0, -10, 58);
    });
    x.textAlign = 'left';
    const w = 440;
    p.lift(30, 10, 0.18);
    p.box(560, 1452, 470, 206, 40, '#fff');
    p.flat();
    x.fillStyle = '#1F1518';
    p.para(d.line, 594, 1520, 45, 404, { max: 3, wt: 700 });
    x.textAlign = 'center';
    p.pill(d.link, 540, 1724, c.ink, c.bg, 44, 860);
  },
  tulog(x, p, d, c) {
    const [n, what] = sleeps(d.now);
    x.fillStyle = c.hit;
    p.font(n.length > 1 ? 940 : 1180, 800, F, -0.07);
    x.textAlign = 'center';
    x.fillText(n, 540 - (n.length > 1 ? 30 : 0), n.length > 1 ? 960 : 1040);
    x.drawImage(d.pics.side, 230, 290, 900, 900);
    x.fillStyle = c.ink;
    x.textAlign = 'left';
    const [w1, w2 = ''] = what.split(', ');
    p.fit(w1, 104, 940);
    x.fillText(w1, 70, 1226);
    p.font(52, 700);
    x.fillText(w2, 72, 1300);
    p.qr(d.pics.top, 82, 1372, 340);
    x.fillStyle = c.ink;
    p.fit(`Gifts for ${d.name}`, 40, 540, 600, G, 0);
    x.fillText(`Gifts for ${d.name}`, 476, 1404);
    p.para(d.line, 476, 1476, 48, 540, { max: 3 });
    x.textAlign = 'left';
    p.fit(d.link, 48, 540, 800);
    x.fillText(d.link, 476, 1690);
  },
  banig(x, p, d, c) {
    x.fillStyle = c.ink;
    p.font(46, 700);
    x.fillText('Gifts for', 540, 240);
    p.fit(d.name, 150, 940);
    x.fillText(d.name, 540, 380);
    p.qr(d.pics.top, 82, 462, 916, 56, 14);
    x.fillStyle = c.ink;
    p.para(d.line, 540, 1500, 50, 860, { max: 2 });
    p.pill(d.link, 540, 1652, c.ink, c.bg, 52);
  },
  sobre(x, p, d, c) {
    const red = c.bg === d.t.band ? d.t.deep : d.t.band,
      gold = d.t.star;
    x.fillStyle = c.ink;
    p.font(46, 700);
    x.fillText('An envelope for', 540, 232);
    p.fit(d.name, 140, 940);
    x.fillText(d.name, 540, 360);
    p.lift(60, 30, 0.3);
    p.box(130, 880, 820, 780, 44, red);
    p.flat();
    x.fillStyle = 'rgba(0,0,0,.2)';
    x.beginPath();
    x.roundRect(160, 880, 760, 60, 8);
    x.fill();
    p.turned(540, 780, 2.5, () => p.qr(d.pics.top, -335, -345, 670));
    x.save();
    x.beginPath();
    x.roundRect(130, 880, 820, 780, 44);
    x.clip();
    p.lift(30, -8, 0.25);
    x.fillStyle = red;
    x.beginPath();
    x.moveTo(130, 1070);
    x.quadraticCurveTo(540, 1310, 950, 1070);
    x.lineTo(950, 1700);
    x.lineTo(130, 1700);
    x.fill();
    p.flat();
    x.strokeStyle = gold;
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(130, 1096);
    x.quadraticCurveTo(540, 1336, 950, 1096);
    x.stroke();
    x.globalAlpha = 0.16;
    x.fillStyle = gold;
    for (let i = 0; i < 12; i++) p.star(170 + (i % 4) * 247, 1330 + Math.floor(i / 4) * 150, 40, 0.45);
    x.restore();
    x.fillStyle = gold;
    p.star(540, 1212, 92);
    x.fillStyle = red;
    p.star(540, 1212, 40);
    x.fillStyle = '#fff';
    p.para(d.line, 540, 1404, 50, 700, { max: 2 });
    p.pill(d.link, 540, 1570, gold, '#2B1400', 48, 660);
  },
  resibo(x, p, d, c) {
    p.turned(540, 940, -2, () => {
      const l = -400,
        r = 400,
        top = -740,
        bot = 740;
      p.lift(70, 34, 0.3);
      x.fillStyle = '#FFFEFA';
      x.beginPath();
      x.moveTo(l, top);
      for (let i = 0; i < 20; i++) {
        x.lineTo(l + i * 40 + 20, top - 22);
        x.lineTo(l + i * 40 + 40, top);
      }
      x.lineTo(r, bot);
      for (let i = 20; i > 0; i--) {
        x.lineTo(l + i * 40 - 20, bot + 22);
        x.lineTo(l + i * 40 - 40, bot);
      }
      x.fill();
      p.flat();
      const ink = '#1F1518',
        dash = (y) => {
          x.strokeStyle = '#1F151866';
          x.lineWidth = 3;
          x.setLineDash([10, 9]);
          x.beginPath();
          x.moveTo(l + 50, y);
          x.lineTo(r - 50, y);
          x.stroke();
          x.setLineDash([]);
        };
      x.fillStyle = ink;
      p.font(66, 800);
      x.fillText('Gift Receipt', 0, top + 112);
      p.fit(`${d.who.role} ${d.name}`, 34, 660, 500, G, 0);
      x.fillText(`${d.who.role} ${d.name}`, 0, top + 170);
      dash(top + 208);
      const w = d.wishes.filter((q) => q.name).slice(0, 4),
        more = d.wishes.length - w.length,
        rows = w.length
          ? w.map((q) => [q.name, q.price ? peso(q.price) : 'on you'])
          : [
              ['Being good all year', 'free'],
              ['Sharing my food', 'free'],
              ['Jokes in the group chat', 'free'],
              ['My gift', 'pending'],
            ];
      if (more > 0) rows.push([`+${more} more`, 'on my page']);
      rows.forEach(([a, b], i) => {
        const y = top + 268 + i * 58;
        p.font(36, 600, G, 0);
        x.textAlign = 'right';
        x.fillText(b, r - 50, y);
        const room = 640 - x.measureText(b).width;
        x.textAlign = 'left';
        let s = a;
        while (x.measureText(s).width > room && s.length > 4) s = s.slice(0, -2).trimEnd() + '…';
        x.fillText(s, l + 50, y);
      });
      const y = top + 268 + rows.length * 58;
      dash(y - 14);
      const sum = d.wishes.reduce((n, q) => n + (+q.price || 0), 0);
      p.font(52, 800);
      x.textAlign = 'left';
      x.fillText('Still missing', l + 50, y + 56);
      x.textAlign = 'right';
      x.fillText(sum ? peso(sum) : 'my gift', r - 50, y + 56);
      x.textAlign = 'center';
      const q = Math.min(640, bot - y - 290);
      x.drawImage(d.pics.top, -q / 2, y + 100, q, q);
      p.para(d.line, 0, y + q + 164, 36, 680, { max: 2, wt: 600, f: G });
      p.fit(d.link, 42, 680, 800);
      x.fillText(d.link, 0, bot - 34);
    });
  },
  chat(x, p, d, c) {
    const dark = c.ink === '#FFFFFF' || c.ink === '#FFF8F0' || (d.t.night && c.bg === d.t.bg),
      theirs = dark ? 'rgba(255,255,255,.18)' : '#fff',
      mine = c.hit,
      mink = lum(c.hit) > 0.4 ? '#1F1518' : '#fff';
    p.lift(20, 6, 0.12);
    x.fillStyle = theirs === '#fff' ? '#fff' : 'rgba(255,255,255,.2)';
    x.beginPath();
    x.arc(142, 262, 68, 0, 7);
    x.fill();
    p.flat();
    x.save();
    x.beginPath();
    x.arc(142, 262, 68, 0, 7);
    x.clip();
    stranger(x, 142, 280, 0.27, d.t);
    x.restore();
    x.textAlign = 'left';
    x.fillStyle = c.ink;
    p.font(58, 800);
    x.fillText(d.who.chat[0], 236, 262);
    p.font(34, 500, G, 0);
    x.fillText('Active 5m ago', 238, 312);
    let y = 392;
    const say = (s, me, tail) => {
      p.font(46, 500, G, -0.01);
      const l = p.lines(s, 640),
        w = Math.max(...l.map((q) => x.measureText(q).width)) + 72,
        h = l.length * 56 + 44,
        lft = me ? 1010 - w : 70;
      p.box(lft, y, w, h, [44, 44, me && tail ? 12 : 44, !me && tail ? 12 : 44], me ? mine : theirs);
      x.fillStyle = me ? mink : c.ink;
      if (!me && theirs === '#fff') x.fillStyle = '#1F1518';
      l.forEach((q, i) => x.fillText(q, lft + 36, y + 67 + i * 56));
      y += h + 14;
    };
    say(d.who.chat[1], 1);
    say(d.who.chat[2](d.name), 1, 1);
    y += 12;
    say(d.who.chat[3], 0, 1);
    y += 12;
    say(d.line, 1);
    const s = Math.min(640, 1590 - y);
    p.lift(30, 12, 0.2);
    p.box(1010 - s, y, s, s + 88, 44, '#fff');
    p.flat();
    x.save();
    x.beginPath();
    x.roundRect(1010 - s, y, s, s + 88, 44);
    x.clip();
    x.drawImage(d.pics.top, 1010 - s, y, s, s);
    x.restore();
    x.fillStyle = '#1F1518';
    x.textAlign = 'center';
    p.fit(d.link, 42, s - 50, 800);
    x.fillText(d.link, 1010 - s / 2, y + s + 58);
    if (1010 - s > 330) {
      p.box(70, y + s - 10, 170, 96, 48, theirs);
      x.fillStyle = theirs === '#fff' ? '#1F151888' : '#ffffffaa';
      for (let i = 0; i < 3; i++) {
        x.beginPath();
        x.arc(117 + i * 38, y + s + 38, 12, 0, 7);
        x.fill();
      }
    }
  },
  hanap(x, p, d, c) {
    p.turned(540, 945, 1.2, () => {
      p.lift(60, 30, 0.3);
      p.box(-440, -770, 880, 1530, 18, '#FFF6E4');
      p.flat();
      const ink = '#2A1712';
      x.fillStyle = ink;
      p.fit('MISSING', 176, 770, 800, F, -0.05);
      x.fillText('MISSING', 0, -592);
      p.fit(d.who.hanap[0], 42, 780, 600, G, 0);
      x.fillText(d.who.hanap[0], 0, -526);
      x.save();
      x.beginPath();
      x.roundRect(-390, -480, 780, 540, 20);
      x.clip();
      x.fillStyle = d.t.bg;
      x.fillRect(-390, -480, 780, 540);
      x.drawImage(d.pics.side, -450, -470, 900, 900);
      x.fillStyle = d.t.bg;
      x.globalAlpha = 0.25;
      x.fillRect(-390, -480, 780, 540);
      x.globalAlpha = 1;
      stranger(x, 130, -88, 0.98, d.t);
      x.restore();
      const tag = d.who.hanap[1],
        note = typeof tag === 'function' ? tag((d.now || new Date()).getFullYear()) : tag;
      p.font(40, 800);
      const tw = x.measureText(note).width + 60;
      p.turned(-400 + tw / 2, -20, -6, () => {
        p.box(-tw / 2, -46, tw, 92, 14, d.t.band);
        x.fillStyle = '#fff';
        p.font(40, 800);
        x.fillText(note, 0, 14);
      });
      p.qr(d.pics.top, -372, 142, 420, 20, 8);
      x.fillStyle = ink;
      x.textAlign = 'left';
      p.font(40, 600, G, 0);
      x.fillText('If found, call', 92, 186);
      p.fit(d.name, 74, 310);
      x.fillText(d.name, 90, 258);
      p.para(d.line, 92, 332, 38, 310, { max: 6, wt: 500, f: G, lead: 1.26 });
      x.textAlign = 'center';
      p.box(-372, 612, 744, 102, 51, ink);
      x.fillStyle = '#FFF6E4';
      p.fit(d.link, 50, 660, 700);
      x.fillText(d.link, 0, 680);
    });
  },
  litrato(x, p, d, c) {
    x.fillStyle = c.ink;
    p.font(46, 700);
    x.fillText('Gifts for', 540, 230);
    p.fit(d.name, 130, 940);
    x.fillText(d.name, 540, 344);
    p.turned(540, 850, -3, () => {
      p.lift(70, 34, 0.3);
      p.box(-400, -430, 800, 960, 20, '#fff');
      p.flat();
      x.save();
      x.beginPath();
      x.roundRect(-356, -386, 712, 712, 10);
      x.clip();
      const im = d.photo;
      if (im) {
        const k = Math.max(712 / im.width, 712 / im.height);
        x.drawImage(
          im,
          (-im.width * k) / 2,
          -30 - im.height * k * (im.height > im.width ? 0.42 : 0.5),
          im.width * k,
          im.height * k,
        );
      } else {
        x.fillStyle = d.t.mat2;
        x.fillRect(-356, -386, 712, 712);
        x.drawImage(d.pics.side, -400, -420, 800, 800);
      }
      x.restore();
      x.fillStyle = '#1F1518';
      x.textAlign = 'left';
      p.para(d.line, -350, 392, 42, 372, { max: 3, wt: 700, lead: 1.14 });
      x.fillStyle = c.hit;
      p.star(0, -432, 66);
    });
    x.textAlign = 'center';
    p.turned(800, 1390, 5, () => p.qr(d.pics.top, -205, -205, 410));
    x.textAlign = 'left';
    x.fillStyle = c.ink;
    p.font(40, 600);
    x.fillText('Scan this', 70, 1544);
    p.fit(d.link, 54, 480, 800);
    x.fillText(d.link, 70, 1612);
  },
};
const lum = (h) => {
  const n = parseInt(h.slice(1), 16);
  return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
};
// A gift giver in disguise: dark glasses, a cap pulled low and a barong. A drawing of nobody in particular.
function stranger(x, cx, cy, k, t) {
  x.save();
  x.translate(cx, cy);
  x.scale(k, k);
  const f = (c, d) => {
    x.fillStyle = c;
    x.fill(new Path2D(d));
  };
  f('#FFF9EC', 'M-215 175C-205 70-110 45 0 45S205 70 215 175Z');
  f('#E6D9BE', 'M-26 60H26L16 175H-16Z');
  f('#FFF9EC', 'M-70 42 0 92 70 42 48 14H-48Z');
  f('#B9744A', 'M-46-10H46V40Q0 80-46 40Z');
  f('#CF8A5C', 'M-104-120C-104-20-60 30 0 30S104-20 104-120 60-215 0-215-104-190-104-120Z');
  f('#CF8A5C', 'M-126-96a22 28 0 1 0 44 0a22 28 0 1 0-44 0M82-96a22 28 0 1 0 44 0a22 28 0 1 0-44 0');
  f('#17110F', 'M-96-122H-10Q-6-62-52-62T-96-122ZM10-122H96Q98-62 52-62T10-122ZM-14-120H14V-106H-14Z');
  f('#FFFFFF55', 'M-80-112H-52L-74-84ZM26-112H54L32-84Z');
  f('#2B1712', 'M-52-26Q-24-48 0-32 24-48 52-26 26-14 0-20-26-14-52-26Z');
  f('#8A4630', 'M-20-4Q0 8 22-8 6 14-20-4Z');
  f(t.band, 'M-112-146C-114-236-62-272 0-272S114-236 112-146Q0-176-112-146Z');
  f(t.deep, 'M-118-148Q0-184 118-148 150-138 158-112 60-150-30-140-90-134-118-148Z');
  x.fillStyle = t.deep;
  x.beginPath();
  x.arc(0, -273, 11, 0, 7);
  x.fill();
  x.restore();
}

// The tree's shadow would end in a hard line where its picture ends, so the edges fade out.
export function soften(c) {
  const x = c.getContext('2d'),
    w = c.width,
    h = c.height,
    f = 0.09;
  x.globalCompositeOperation = 'destination-in';
  for (const g of [x.createLinearGradient(0, 0, w, 0), x.createLinearGradient(0, 0, 0, h)]) {
    g.addColorStop(0, '#0000');
    g.addColorStop(f, '#000');
    g.addColorStop(1 - f, '#000');
    g.addColorStop(1, '#0000');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  }
  x.globalCompositeOperation = 'source-over';
  return c;
}

export function drawStory(canvas, design, paper, d) {
  const x = canvas.getContext('2d'),
    c = PAPERS[paper](d.t),
    p = pen(x);
  x.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  x.fillStyle = c.bg;
  x.fillRect(0, 0, W, H);
  x.textAlign = 'center';
  x.textBaseline = 'alphabetic';
  const line = (d.line || '').trim() || linesFor(design, d.to || 'all')[0];
  const q = { ...d, line, who: PEOPLE[d.to || 'all'] },
    card = CARDS[design];
  if (card) {
    card.back(x, p, q, c);
    x.textAlign = 'center';
    card.live(x, p, q, c, {});
  } else DRAW[design](x, p, q, c);
  x.setTransform(1, 0, 0, 1, 0, 0);
  return canvas;
}

/* ---------- the clip: the tree turns, then tips over and becomes the QR ---------- */
export const clipType = () =>
  window.MediaRecorder && HTMLCanvasElement.prototype.captureStream
    ? [
        'video/mp4;codecs=avc1.640028',
        'video/mp4;codecs=avc1.42E01F',
        'video/mp4',
        'video/webm;codecs=vp9',
        'video/webm',
      ].find((m) => MediaRecorder.isTypeSupported(m)) || ''
    : '';
const LONG = 7.5;
export function reel(tree, paper, d, w = 720, h = 1280) {
  // paint(t) draws the moment t seconds into the clip
  const c = PAPERS[paper](d.t),
    canvas = document.createElement('canvas'),
    x = canvas.getContext('2d', { alpha: false });
  canvas.width = w;
  canvas.height = h;
  const layer = (f) => {
    const o = document.createElement('canvas');
    o.width = w;
    o.height = h;
    const q = o.getContext('2d');
    q.scale(w / W, h / H);
    q.textAlign = 'center';
    f(q, pen(q));
    return o;
  };
  const head = layer((q, p) => {
    q.fillStyle = c.ink;
    p.font(50, 700);
    q.fillText('Gifts for', 540, 240);
    p.fit(d.name, 160, 940);
    q.fillText(d.name, 540, 390);
  });
  const foot = layer((q, p) => {
    q.fillStyle = c.ink;
    p.para((d.line || '').trim() || linesFor('puno', d.to || 'all')[0], 540, 1564, 50, 940, { max: 2 });
    p.pill(d.link, 540, 1712, c.ink, c.bg, 52);
  });
  const ease = (t) => {
    t = Math.min(1, Math.max(0, t));
    return t * t * (3 - 2 * t);
  };
  const film = tree.film(w, h),
    paint = (t) => {
      const k = ease((t - 3.3) / 1.7),
        a = -0.9 * (1 - ease(t / 4.8)) * 2.4;
      x.globalAlpha = 1;
      x.fillStyle = c.bg;
      x.fillRect(0, 0, w, h);
      x.drawImage(film.shot('reel', 'reeltop', k, a, t), 0, 20 * (1 - k));
      x.drawImage(head, 0, 0);
      const f = ease((t - 4.5) / 0.6);
      if (f > 0) {
        x.globalAlpha = f;
        x.drawImage(foot, 0, 30 * (1 - f));
      }
    };
  return { canvas, paint, end: film.end };
}
// A mention card as a clip: the blank spots land, and the tree turns or tips over into the QR.
export function cardReel(tree, design, paper, d, w = 720, h = 1280) {
  const c = PAPERS[paper](d.t),
    canvas = document.createElement('canvas'),
    x = canvas.getContext('2d', { alpha: false }),
    base = document.createElement('canvas');
  canvas.width = base.width = w;
  canvas.height = base.height = h;
  const q = { ...d, clip: true, line: (d.line || '').trim() || linesFor(design, d.to || 'all')[0] },
    card = CARDS[design],
    b = base.getContext('2d');
  b.scale(w / W, h / H);
  b.fillStyle = c.bg;
  b.fillRect(0, 0, W, H);
  b.textAlign = 'center';
  card.back(b, pen(b), q, c);
  const big = design === 'tag',
    s = big ? 760 : 420,
    film = tree.film(s, s),
    pic = document.createElement('canvas'),
    y = pic.getContext('2d'),
    p = pen(x),
    ease = (t) => {
      t = Math.min(1, Math.max(0, t));
      return t * t * (3 - 2 * t);
    };
  pic.width = pic.height = s;
  const paint = (t) => {
    const k = big ? 0 : ease((t - 2.4) / 1.5),
      a = big ? t * 0.55 - 1.2 : -2 * (1 - ease(t / 3.7));
    y.globalCompositeOperation = 'source-over';
    if (big) y.clearRect(0, 0, s, s);
    else {
      y.fillStyle = d.t.bg;
      y.fillRect(0, 0, s, s);
    }
    y.drawImage(film.shot('reel', 'card', k, a, t), 0, 0);
    if (big) soften(pic);
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.drawImage(base, 0, 0);
    x.setTransform(w / W, 0, 0, h / H, 0, 0);
    x.textAlign = 'center';
    card.live(x, p, q, c, big ? { t, tree: pic } : { t, tip: pic });
  };
  return { canvas, paint, end: film.end };
}
export async function filmStory(tree, design, paper, d, onProgress, stopped) {
  const type = clipType(),
    { canvas, paint, end } = CARDS[design] ? cardReel(tree, design, paper, d) : reel(tree, paper, d),
    bits = [];
  let rec;
  try {
    rec = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 9e6 });
    rec.ondataavailable = (e) => e.data.size && bits.push(e.data);
    paint(0);
    rec.start(500);
    const began = performance.now();
    await new Promise((ok, no) => {
      rec.onerror = () => no(new Error('This browser could not record the clip.'));
      const go = () => {
        const t = (performance.now() - began) / 1000;
        if (stopped()) return ok();
        try {
          paint(Math.min(t, LONG));
        } catch (e) {
          return no(e);
        }
        onProgress(Math.min(1, t / LONG));
        t < LONG ? setTimeout(go, 1000 / 60) : ok();
      };
      go();
    });
    const done = new Promise((r) => {
      rec.onstop = r;
    });
    rec.stop();
    await done;
    return stopped() ? null : new Blob(bits, { type: type.split(';')[0] });
  } finally {
    end();
    if (rec && rec.state !== 'inactive') rec.stop();
  }
}
