// Makes public/options.webp, the little pictures on the "Dress the tree" screen.
// Only needed after a new ornament, topper or look is added. Start the app with `npm run dev`, then:
//   npm i --no-save playwright && npx playwright install chromium && node scripts/options.mjs
// The order of the pictures must match SHOTS in public/app.js.
import { writeFileSync } from 'node:fs';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--no-proxy-server',
  ],
});
const page = await (
  await browser.newContext({ viewport: { width: 200, height: 200 }, reducedMotion: 'reduce' })
).newPage();
page.on('pageerror', (e) => console.log(e.message));
await page.goto('http://127.0.0.1:8787/terms');
await page.addScriptTag({ url: '/vendor/qrcode.js' });
const data = await page.evaluate(async () => {
  const [{ createTree }, { THEMES, LOOKS }, { cleanDress, DRESS }] = await Promise.all([
    import('/tree.js'),
    import('/themes.js'),
    import('/shared.js'),
  ]);
  document.body.innerHTML = '<canvas id="q" style="width:100px;height:100px">';
  const tree = createTree(document.querySelector('#q'), { reduced: true });
  tree.debug.stop();
  tree.setLink('https://paskan.app/john');
  const THREE = await import('/vendor/three.module.min.js'),
    T = await import('/trimmings.js');
  // ornaments and friends are photographed on their own, without the tree
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }),
    scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(18, 1, 1, 100);
  gl.setSize(512, 512);
  gl.setClearColor(0, 0);
  {
    const e = new THREE.Scene();
    e.background = new THREE.Color(0.42, 0.42, 0.45);
    for (const [px, py, pz, w, h, l] of [
      [-6, 7, 5, 6, 6, 9],
      [8, 3, 4, 2, 9, 5],
      [0, 10, 0, 9, 9, 3],
      [0, 1, -9, 8, 3, 2.5],
    ]) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(l, l, l), side: 2 }),
      );
      m.position.set(px, py, pz);
      m.lookAt(0, 0, 0);
      e.add(m);
    }
    scene.environment = new THREE.PMREMGenerator(gl).fromScene(e, 0.03).texture;
    const k = new THREE.DirectionalLight(0xffffff, 1.5);
    k.position.set(-3, 5, 5);
    scene.add(k);
  }
  const gloss = (o) =>
      new THREE.MeshPhysicalMaterial({
        roughness: 0.16,
        metalness: 0.25,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        ...o,
      }),
    HANG = T.ornaments(gloss),
    PINK = {
      bola: '#E2336B',
      parol: '#E2336B',
      laso: '#E2336B',
      kampana: '#FFC23D',
      kendi: '#E2336B',
      sorbetes: '#FF7FA6',
      bulaklak: '#E2336B',
    };
  const alone = (thing, size, y) => {
    cam.position.set(0, y + size * 0.5, size * 3.2);
    cam.lookAt(0, y, 0);
    scene.add(thing);
    gl.render(scene, cam);
    x.drawImage(gl.domElement, (i % 8) * C, Math.floor(i / 8) * C, C, C);
    scene.remove(thing);
    i++;
  };
  const nothing = () => {
    x.save();
    x.translate(((i % 8) + 0.5) * C, (Math.floor(i / 8) + 0.5) * C);
    x.strokeStyle = '#0003';
    x.lineWidth = C * 0.045;
    x.beginPath();
    x.arc(0, 0, C * 0.2, 0, 7);
    x.moveTo(-C * 0.14, C * 0.14);
    x.lineTo(C * 0.14, -C * 0.14);
    x.stroke();
    x.restore();
    i++;
  };
  const C = 160,
    sheet = document.createElement('canvas');
  sheet.width = C * 8;
  sheet.height = C * 6;
  const x = sheet.getContext('2d');
  let i = 0;
  x.imageSmoothingQuality = 'high';
  const whole = { w: 64, h: 64, y: 27, a: 0.35 },
    CAM = {
      coat: whole,
      garland: { w: 40, h: 40, y: 19 },
      topper: { w: 17, h: 17, y: 49.5, a: 0, e: 0.1 },
      lights: { w: 40, h: 40, y: 22 },
      sky: { ...whole, h: 72, w: 72, y: 30 },
    };
  const put = (theme, dress, cam, bg, dx = 0) => {
    tree.setTheme(theme);
    tree.setDress(cleanDress(dress));
    for (let k = 0; k < 3; k++) tree.debug.step(0.1, 1);
    const S = 512,
      c = tree.still('side', S, S, bg, cam);
    x.save();
    x.beginPath();
    x.rect((i % 8) * C, Math.floor(i / 8) * C, C, C);
    x.clip();
    x.drawImage(c, (i % 8) * C + dx * C, Math.floor(i / 8) * C, C, C);
    x.restore();
    i++;
  };
  for (const l of Object.values(LOOKS)) put(THEMES[l.theme], l, whole, THEMES[l.theme].bg);
  for (const g of ['coat', 'orn', 'garland', 'topper', 'lights', 'sky', 'rug', 'pet'])
    for (const k of DRESS[g]) {
      if (g === 'orn') {
        const o = new THREE.Group();
        for (const [geo, mat, own] of HANG[k]) {
          const m = mat.clone();
          m.color.set(own || PINK[k]);
          o.add(new THREE.Mesh(geo, m));
        }
        o.rotation.y = -0.35;
        alone(o, 4.3, 0);
        continue;
      }
      if (k === 'none' && g === 'pet') {
        nothing();
        continue;
      }
      if (g === 'pet') {
        const p = T.makePet(k);
        p.userData.paint(THEMES.gumamela);
        p.rotation.y = k === 'kalabaw' ? -0.75 : -0.4;
        alone(p, k === 'kalabaw' ? 10.5 : 9.2, 3.5);
        continue;
      }
      if (g === 'rug') {
        tree.setTheme(THEMES.gumamela);
        tree.setDress(cleanDress({ rug: k }));
        for (let q = 0; q < 3; q++) tree.debug.step(0.1, 1);
        const c = tree.still('side', 1400, 1400, null, { w: 90, h: 90, y: 0, e: 0.8, a: 0.785 });
        x.drawImage(c, 475, 830, 450, 450, (i % 8) * C, Math.floor(i / 8) * C, C, C);
        i++;
        continue;
      }
      const base = { coat: 'natural', orn: ['bola'], ...(g === 'garland' && { fill: 'few' }) },
        t =
          g === 'lights' || k === 'fireflies'
            ? THEMES.gabi
            : g === 'sky'
              ? { ...THEMES.dagat, band: '#E2336B', mat2: '#FFD0D6' }
              : THEMES.gumamela;
      put(
        t,
        { ...base, [g]: k },
        CAM[g],
        g === 'lights' || k === 'fireflies' ? t.bg : g === 'sky' ? t.bg : null,
      );
    }
  return sheet.toDataURL('image/webp', 0.82);
});
writeFileSync(new URL('../public/options.webp', import.meta.url), Buffer.from(data.split(',')[1], 'base64'));
await browser.close();
