// Stands in for the 3D tree on phones and browsers without WebGL. Same methods as tree.js,
// drawn with a still picture and a plain canvas, so every screen and QR card still works.
import { N, qrMatrix } from './qr.js';

export async function createFlat(poster, canvas) {
  if (!poster.src) {
    poster.src = poster.dataset.src;
  }
  await poster.decode().catch(() => {});
  let theme = null,
    link = '',
    view = 'side',
    rect = [0, 0, 1, 1];
  function mat(x, s) {
    // the woven mat from above, with the QR in the middle
    const k = s / 47,
      at = (v) => (v + 23.5) * k,
      q = qrMatrix(link);
    x.save();
    x.fillStyle = theme.band;
    x.fillRect(0, 0, s, s);
    x.fillStyle = theme.mat2;
    const n = 12,
      w = s / n;
    for (let i = 0; i < n; i++)
      for (const [cx, cy] of [
        [i + 0.5, 0.28],
        [i + 0.5, n - 0.28],
        [0.28, i + 0.5],
        [n - 0.28, i + 0.5],
      ]) {
        x.beginPath();
        x.moveTo(cx * w, cy * w - w * 0.22);
        x.lineTo(cx * w + w * 0.3, cy * w);
        x.lineTo(cx * w, cy * w + w * 0.22);
        x.lineTo(cx * w - w * 0.3, cy * w);
        x.fill();
      }
    x.fillStyle = theme.frost;
    x.beginPath();
    x.roundRect(at(-20.5), at(-20.5), 41 * k, 41 * k, 2 * k);
    x.fill();
    const d = (r, c) => r >= 0 && c >= 0 && r < N && c < N && q.isDark(r, c),
      R = k * 0.5;
    x.fillStyle = theme.deep;
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++)
        if (d(r, c)) {
          const u = d(r - 1, c),
            b = d(r + 1, c),
            l = d(r, c - 1),
            g = d(r, c + 1);
          x.beginPath();
          x.roundRect(at(c - N / 2) - 0.3, at(r - N / 2) - 0.3, k + 0.6, k + 0.6, [
            u || l ? 0 : R,
            u || g ? 0 : R,
            b || g ? 0 : R,
            b || l ? 0 : R,
          ]);
          x.fill();
        }
    x.restore();
  }
  function draw() {
    if (!theme || !link) return;
    const [l, t, w, h] = rect,
      s = Math.floor(Math.min(w - 24, h - 8)),
      top = view === 'top';
    poster.style.opacity = top ? 0 : 1;
    canvas.style.opacity = top ? 1 : 0;
    if (s < 40) return;
    const r = Math.min(devicePixelRatio || 1, 2);
    canvas.width = canvas.height = s * r;
    Object.assign(canvas.style, {
      width: s + 'px',
      height: s + 'px',
      left: l + (w - s) / 2 + 'px',
      top: t + (h - s) / 2 + 'px',
    });
    mat(canvas.getContext('2d'), s * r);
  }
  function still(kind, w, h, bg) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d');
    if (bg) {
      x.fillStyle = bg;
      x.fillRect(0, 0, w, h);
    }
    if (kind === 'card') mat(x, w);
    else if (poster.naturalWidth) {
      const k = Math.min(w / poster.naturalWidth, h / poster.naturalHeight),
        pw = poster.naturalWidth * k,
        ph = poster.naturalHeight * k;
      x.drawImage(poster, (w - pw) / 2, (h - ph) / 2, pw, ph);
    }
    return c;
  }
  const none = () => {};
  return {
    flat: true,
    setLink(t) {
      link = t;
      draw();
    },
    setTheme(t) {
      theme = t;
      draw();
    },
    setView(v) {
      view = v;
      draw();
    },
    setRect(...r) {
      rect = r;
      draw();
    },
    resize: draw,
    still,
    setGifts: none,
    setDress: none,
    rest: none,
    wake: none,
    hop: none,
    cheer: none,
  };
}
