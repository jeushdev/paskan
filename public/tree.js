// The Paskan tree: a real-time 3D fir whose top view is a scannable QR.
// One world unit = one QR module. The pattern is projected from the top camera,
// so whatever shape a branch has, it lands on the right module when seen from above.
import * as THREE from './vendor/three.module.min.js';

import { N, qrMatrix } from './qr.js';
import { ornaments, toppers, garlands, makePet, LEAVES, TINTS } from './trimmings.js';

const HALF = N / 2,
  R = 22,
  TOP = 49,
  D = 230,
  MAT = 29;

const rng = ((s) => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
})(11);
const rand = (a = 0, b = 1) => a + (b - a) * rng();
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const envelope = (y) => R * Math.pow(clamp(1 - (y - 3) / (TOP - 3)), 0.92);
const waveAt = (reveal, x, z) => smooth(0, 1, reveal * 1.9 - (Math.hypot(x, z) / 24) * 0.9);

const PATTERN = `
uniform sampler2D uQrA, uQrB; uniform float uMix, uReveal, uGrow;
float grown(float y){ float k = clamp(uGrow * 1.9 - y / 49. * .7 - .2, 0., 1.); return k * k * (3. - 2. * k); }   // the tree grows from the mat up
vec2 modAt(vec3 w){ return w.xz * ${D}. / (${D}. - w.y); }
float wave(float k, vec2 g){ return smoothstep(0., 1., k * 1.9 - length(g) / 24. * .9); }
float darkAt(vec2 g){
  vec2 u = (g + ${HALF.toFixed(1)}) / ${N}.;
  if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) return 0.;
  return mix(texture2D(uQrA, u).r, texture2D(uQrB, u).r, wave(uMix, g));
}`;

function sprigGeometry() {
  const pos = [],
    nor = [],
    t = [],
    n = 17;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1),
      z = k * 1.25,
      a = i * 2.4 + rand(-0.3, 0.3),
      len = 0.78 - 0.3 * k,
      fwd = 0.62 + 0.5 * k;
    const dx = Math.cos(a),
      dy = Math.sin(a) * 0.75 + 0.12;
    const tip = [dx * len * 0.8, dy * len * 0.8, z + len * fwd],
      w = 0.052;
    pos.push(-dy * w, dx * w, z, dy * w, -dx * w, z, ...tip);
    for (let j = 0; j < 3; j++) nor.push(dx * 0.5, 0.75 + dy * 0.4, 0.25);
    t.push(k * 0.4, k * 0.4, 0.7 + k * 0.3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1));
  return g;
}

// Branches in whorls, each one a flat fan of twigs, like a real fir.
function growSprigs() {
  const out = [],
    tips = [];
  const add = (p, dir, s, far) => out.push({ p, dir, s, far });
  const branch = (y, az, L, lift) => {
    const ca = Math.cos(az),
      sa = Math.sin(az);
    const at = (s) => {
      const u = s / L;
      return new THREE.Vector3(ca * s, y + lift * s - L * 0.42 * u * u + L * 0.07 * u ** 5, sa * s);
    };
    const side = new THREE.Vector3(-sa, 0, ca);
    for (let s = L * 0.22; s < L; s += 0.75) {
      const p = at(s),
        fwd = at(s + 0.1)
          .sub(p)
          .normalize();
      add(p, fwd, rand(0.95, 1.2), s / L);
      const len = Math.min((L - s) * 0.5 + 0.9, 4.6);
      for (const sg of [-1, 1]) {
        if (rng() < 0.1) continue;
        const d = fwd
          .clone()
          .multiplyScalar(0.8)
          .addScaledVector(side, sg * rand(0.75, 1.05))
          .normalize();
        d.y -= rand(0.04, 0.2);
        for (let q = 0.35; q < len; q += 0.8)
          add(
            p
              .clone()
              .addScaledVector(d, q)
              .add(new THREE.Vector3(0, -0.035 * q * q + rand(-0.1, 0.1), 0)),
            d.clone(),
            rand(0.8, 1.15),
            clamp((s + q * 0.7) / L),
          );
      }
    }
    tips.push(at(L));
  };
  const W = 18;
  for (let i = 0; i < W; i++) {
    const k = i / (W - 1),
      y = 9.5 + (TOP - 11.5) * Math.pow(k, 0.93),
      L = Math.max(0.9, (envelope(y - 3.2) - 1.7 * k * k) * rand(0.97, 1.03));
    const n = Math.round(6 + L * 0.62),
      off = i * 1.9;
    for (let j = 0; j < n; j++)
      branch(
        y + rand(-0.7, 0.7),
        off + ((j + rand(-0.22, 0.22)) / n) * Math.PI * 2,
        L * rand(0.88, 1.05),
        rand(0.12, 0.3) + k * 0.5,
      );
  }
  for (let j = 0; j < 16; j++)
    add(
      new THREE.Vector3(rand(-0.2, 0.2), TOP - 3.4 + j * 0.3, rand(-0.2, 0.2)),
      new THREE.Vector3(rand(-0.5, 0.5), 1, rand(-0.5, 0.5)).normalize(),
      1,
      1,
    );
  return { out, tips };
}

function flowerGeometry() {
  // sampaguita, about one module wide
  const pos = [],
    t = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2,
      c = Math.cos(a),
      s = Math.sin(a),
      px = -s,
      pz = c;
    const v = (r, w, y) => [c * r + px * w, y, s * r + pz * w];
    const o = v(0.06, 0, 0.12),
      l = v(0.33, 0.17, 0.1),
      rr = v(0.33, -0.17, 0.1),
      e = v(0.6, 0, 0.2);
    pos.push(...o, ...l, ...rr, ...l, ...e, ...rr);
    t.push(0, 0.6, 0.6, 0.6, 1, 0.6);
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.283,
      b = ((i + 1) / 5) * 6.283;
    pos.push(
      0,
      0.2,
      0,
      Math.cos(b) * 0.1,
      0.17,
      Math.sin(b) * 0.1,
      Math.cos(a) * 0.1,
      0.17,
      Math.sin(a) * 0.1,
    );
    t.push(-1, -1, -1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1));
  return g;
}

function roundedBox(w, h, d, r = 0.35) {
  const s = new THREE.Shape(),
    x = w / 2 - r,
    y = d / 2 - r;
  s.absarc(x, y, r * 0.6, 0, Math.PI / 2);
  s.absarc(-x, y, r * 0.6, Math.PI / 2, Math.PI);
  s.absarc(-x, -y, r * 0.6, Math.PI, Math.PI * 1.5);
  s.absarc(x, -y, r * 0.6, Math.PI * 1.5, Math.PI * 2);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: h - r * 0.8,
    bevelEnabled: true,
    bevelSize: r * 0.4,
    bevelThickness: r * 0.4,
    bevelSegments: 4,
    curveSegments: 5,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, r * 0.4, 0);
  return g;
}

export function createTree(canvas, { reduced = false } = {}) {
  const gl = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  gl.setClearColor(0, 0);
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(20, 1, 20, 700);

  // studio reflections for the glossy things
  const studio = () => {
    const e = new THREE.Scene();
    e.background = new THREE.Color(0.42, 0.42, 0.45);
    const panel = (x, y, z, w, h, i) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: 2 }),
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      e.add(m);
    };
    panel(-6, 7, 5, 6, 6, 9);
    panel(8, 3, 4, 2, 9, 5);
    panel(0, 10, 0, 9, 9, 3);
    panel(0, -8, 0, 20, 20, 0.25);
    panel(0, 1, -9, 8, 3, 2.5);
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(e, 0.03).texture;
    pm.dispose();
  };
  studio();
  canvas.addEventListener('webglcontextrestored', () => {
    studio();
    for (const t of [U.uQrA, U.uQrB]) t.value.needsUpdate = true;
    resize();
  });
  const key = new THREE.DirectionalLight(0xffffff, 1.5);
  key.position.set(-60, 90, 80);
  scene.add(key);

  const tex = () => {
    const t = new THREE.DataTexture(new Uint8Array(N * N * 4), N, N);
    t.magFilter = t.minFilter = THREE.NearestFilter;
    return t;
  };
  const C = () => ({ value: new THREE.Color() });
  let grow = 1;
  const pop = (x) => {
    const t = clamp(x);
    return t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
  }; // a small overshoot, like a hung bauble settling
  const U = {
    uQrA: { value: tex() },
    uQrB: { value: tex() },
    uMix: { value: 1 },
    uReveal: { value: 0 },
    uTime: { value: 0 },
    uLights: { value: 1 },
    uDeep: C(),
    uTip: C(),
    uFrost: C(),
    uGlow: C(),
    uMat: C(),
    uMat2: C(),
    uBand: C(),
    uNight: { value: 0 },
    uPx: { value: 1 },
    uFlat: { value: 0 },
    uGrow: { value: 1 },
    uLeafA: C(),
    uLeafB: C(),
    uSnow: { value: 0 },
    uHue: { value: 0 },
    uChase: { value: 0 },
    uRug: { value: 0 },
    uSky: { value: 0 },
  };
  const shader = (vertexShader, fragmentShader, extra = {}) =>
    new THREE.ShaderMaterial({ uniforms: U, vertexShader, fragmentShader, ...extra });

  // four bulb colours, and a chase that runs up and around the tree
  const BULB = `uniform float uHue, uChase, uTime; vec3 bulb(float h, vec3 warm){ h *= 4.; vec3 c = h < 1. ? vec3(1., .13, .2) : h < 2. ? vec3(1., .62, .08) : h < 3. ? vec3(.1, .85, .32) : vec3(.16, .5, 1.); return mix(warm, c, uHue); }
    float chase(vec3 w){ return mix(1., .25 + 1.1 * pow(.5 + .5 * sin(uTime * 3.2 - w.y * .3 + atan(w.x, w.z) * 2.), 2.), uChase); }`;

  /* ---------- needles ---------- */
  const { out: sprigs, tips } = growSprigs();
  for (let i = sprigs.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [sprigs[i], sprigs[j]] = [sprigs[j], sprigs[i]];
  }
  const lightPos = [];
  {
    const cand = sprigs.filter((s) => s.far > 0.8 && s.p.y > 4);
    let g = 0;
    for (const s of cand) {
      if (g >= 330) break;
      if (lightPos.every((q) => q.distanceToSquared(s.p) > 5.2)) {
        lightPos.push(s.p.clone().add(new THREE.Vector3(0, 0.35, 0)));
        g++;
      }
    }
  }
  const hues = lightPos.map(() => rng());
  const info = new Float32Array(sprigs.length * 4),
    hue = new Float32Array(sprigs.length),
    needles = new THREE.InstancedMesh(
      sprigGeometry(),
      shader(
        `
    attribute float aT, aHue; attribute vec4 aInfo; varying vec3 vW, vN; varying float vT, vH; varying vec4 vI; uniform float uTime; ${PATTERN}
    void main(){ vT = aT; vI = aInfo; vH = aHue; float gk = grown(instanceMatrix[3].y); vec4 w = modelMatrix * instanceMatrix * vec4(position * gk, 1.); w.xz *= mix(.25, 1., gk);
      float r = length(w.xz); w.y += sin(uTime * 1.1 + w.x * .22 + w.z * .17) * .012 * r * (1. - uReveal);
      vN = normalize(mix(normalize(mat3(instanceMatrix) * normal), normalize(vec3(w.x, 9., w.z)), .45)); vW = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w; }`,
        `
    ${PATTERN} ${BULB} uniform vec3 uDeep, uTip, uFrost, uGlow, uMat2, uLeafA, uLeafB; uniform float uLights, uNight, uSnow; varying vec3 vW, vN; varying float vT, vH; varying vec4 vI;
    void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
      vec3 side = normalize(cross(vec3(0.,1.,0.), v) + 1e-4), l = normalize(-side * .75 + vec3(0.,.8,0.) + v * .55);
      float d = clamp(dot(n, l) * .6 + .4, 0., 1.), rim = pow(1. - abs(dot(n, v)), 3.);
      vec3 c = mix(uLeafA, uLeafB, clamp(vT * .75 + vI.z * .3 - .1, 0., 1.)) * (.25 + 1.05 * d) * vI.x;
      c = mix(c, vec3(.93, .97, 1.) * (.5 + .55 * d) * mix(.6, 1., vI.x), uSnow * smoothstep(.3, .75, vT * .5 + vI.z * .55) * smoothstep(.45, .8, vI.w));
      c += uLeafB * rim * .16 * vI.x; c *= mix(1., .5, uNight);
      c += bulb(vH, uGlow) * chase(vW) * vI.y * uLights * (.28 + .5 * vT) * mix(.36, .62, uNight);
      vec2 g = modAt(vW); float rv = wave(uReveal, g), dk = darkAt(g);
      vec3 dkc = mix(uDeep * .55, uTip * .8, vT * vT * (.45 + .4 * vI.z)) * (.5 + .7 * d) + uGlow * vI.y * uLights * .1 * vT; vec3 lt = mix(uMat2, uFrost, .62 + .38 * vT) * (.72 + .2 * d + .1 * vT);
      gl_FragColor = vec4(mix(c, mix(lt, dkc, dk), rv), 1.);
      #include <colorspace_fragment>
    }`,
        { side: THREE.DoubleSide },
      ),
      sprigs.length,
    );
  {
    const m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      z = new THREE.Vector3(0, 0, 1),
      up = new THREE.Vector3(0, 1, 0),
      x = new THREE.Vector3(),
      y2 = new THREE.Vector3(),
      sc = new THREE.Vector3();
    sprigs.forEach((s, i) => {
      x.crossVectors(up, s.dir).normalize();
      y2.crossVectors(s.dir, x);
      m.makeBasis(x, y2, s.dir);
      q.setFromRotationMatrix(m);
      m.compose(s.p, q, sc.setScalar(s.s * 1.12));
      needles.setMatrixAt(i, m);
      let gl0 = 0,
        near = 14;
      lightPos.forEach((L, j) => {
        const dd = L.distanceToSquared(s.p);
        if (dd < 14) gl0 += Math.exp(-dd / 2.4);
        if (dd < near) {
          near = dd;
          hue[i] = hues[j];
        }
      });
      info[i * 4] = 0.2 + 0.86 * smooth(0.25, 1, s.far);
      info[i * 4 + 1] = Math.min(gl0, 1.3);
      info[i * 4 + 2] = rng();
      info[i * 4 + 3] = s.far;
    });
    needles.geometry.setAttribute('aInfo', new THREE.InstancedBufferAttribute(info, 4));
    needles.geometry.setAttribute('aHue', new THREE.InstancedBufferAttribute(hue, 1));
    needles.frustumCulled = false;
    scene.add(needles);
  }

  /* dark core so no light leaks through */
  const lathe = [];
  for (let i = 0; i <= 24; i++) {
    const y = 7.5 + ((TOP - 10) * i) / 24;
    lathe.push(new THREE.Vector2(Math.max(0.05, envelope(y) * (0.7 - 0.34 * (i / 24) ** 2)), y));
  }
  lathe.unshift(new THREE.Vector2(0.1, 8));
  const flatFrag = (
      body,
    ) => `${PATTERN} uniform vec3 uDeep, uTip, uFrost, uMat, uMat2, uBand, uLeafA; uniform float uNight, uFlat, uRug; varying vec3 vW; void main(){ vec2 g = modAt(vW); float rv = wave(uReveal, g), dk = darkAt(g); ${body}
      #include <colorspace_fragment>
    }`,
    worldVert = `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const core = new THREE.Mesh(
    new THREE.LatheGeometry(lathe, 40),
    shader(
      worldVert,
      flatFrag(`gl_FragColor = vec4(mix(uLeafA * .22, mix(uFrost * .84, uDeep * .6, dk), rv), 1.);`),
      { side: 2 },
    ),
  );
  scene.add(core);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.9, 9, 20),
    new THREE.MeshStandardMaterial({ color: '#5b3b27', roughness: 1 }),
  );
  trunk.position.y = 4.5;
  scene.add(trunk);

  /* ---------- banig (woven mat) ---------- */
  const mat = new THREE.Mesh(
    new THREE.PlaneGeometry(MAT * 2, MAT * 2).rotateX(-Math.PI / 2),
    shader(
      worldVert,
      flatFrag(`
      vec2 p = vW.xz; vec2 c = floor(p), f = fract(p); float chk = mod(c.x + c.y, 2.);
      float strand = chk > .5 ? f.x : f.y; float w = .93 + .07 * sin(strand * 3.1416) - .05 * chk;
      vec3 col = uMat * w; float e = max(abs(p.x), abs(p.y)); vec2 q = abs(p); float along = min(q.x, q.y);
      float band = step(21., e);
      if (band > .5) { float k = e - 21.; float tri = abs(fract(along / 4. + .5) - .5) * 2.;
        if (uRug < .5) { float dia = step(abs(k - 4.) / 3. + tri * 1.05, 1.), inner = step(abs(k - 4.) / 3. + tri * 1.05, .48); col = mix(mix(uMat2, uBand, dia), uMat, inner) * w; }   // banig diamonds
        else if (uRug < 1.5) { vec2 t = vec2(fract(along / 6.8 + .5) - .5, (k - 4.) / 6.8) * 2.; float r2 = length(t), an = atan(t.y, t.x);   // machuca tiles, from old Filipino houses
          col = mix(uMat, uMat2, step(1.02, abs(t.x) + abs(t.y))); col = mix(col, uBand, step(r2, .34 + .5 * abs(cos(an * 2.)))); col = mix(col, uMat, step(r2, .3)); col = mix(col, uDeep, step(r2, .17)); col = mix(col, uDeep, step(1.62, abs(t.x) + abs(t.y))); }
        else if (uRug < 2.5) { float row = step(4., k), t2 = abs(fract(along / 3.4 + .5 * row) - .5) * 2., kk = mod(k, 4.);   // fiesta flags, two rows
          col = mix(uMat, mix(uBand, uDeep, row), step(t2, 1. - (kk - .5) / 3.1) * step(.5, kk)); }
        else { float s1 = fract(k / 2.67), st = floor(k / 2.67); col = st < .5 ? uDeep : st < 1.5 ? uMat : uBand; col = mix(col, uMat2, step(.82, s1)); if (st > .5 && st < 1.5) col = mix(col, uBand, step(abs(s1 - .42) * 2.4 + tri * .9, .5)); }   // inabel stripes
        if (k < .6 || k > 7.4) col = uBand * w; if (along > 21.) { float m = abs(q.x - 25.) + abs(q.y - 25.); col = mix(mix(uBand, uMat2, step(m, 3.)), uBand, step(m, 1.5)) * w; } }
      float r = length(p); float sh = mix(.34, 1., smoothstep(9., 25.5, r)); col *= mix(sh, mix(.97, 1., smoothstep(14., 24., r)), uReveal); col *= mix(1., mix(.42, 1., uReveal), uNight);
      gl_FragColor = vec4(mix(col, uDeep * .7, dk * rv), 1.);`),
    ),
  );
  mat.position.y = 0.3;
  scene.add(mat);
  const hem = new THREE.Mesh(
    new THREE.BoxGeometry(MAT * 2, 0.3, MAT * 2),
    new THREE.MeshStandardMaterial({ roughness: 1 }),
  );
  hem.position.y = 0.14;
  scene.add(hem);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(130, 130).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: U,
      vertexShader: worldVert,
      fragmentShader: `varying vec3 vW; uniform float uNight; void main(){ vec2 q = abs(vW.xz - vec2(1.5, 1.)) - ${MAT}.; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.); gl_FragColor = vec4(0., 0., 0., (.34 * exp(-max(d, 0.) * .55) + .1 * exp(-max(d, 0.) * .12)) * mix(.75, 1., uNight)); }`,
    }),
  );
  scene.add(floor);

  /* ---------- flowers that open on the light modules ---------- */
  const topY = new Map();
  for (const s of sprigs) {
    const y = s.p.y + 0.5,
      k = D / (D - y),
      c = Math.floor(s.p.x * k + HALF),
      r = Math.floor(s.p.z * k + HALF),
      id = c + ',' + r;
    if (!(topY.get(id) > y)) topY.set(id, y);
  }
  const cells = [];
  for (let r = -7; r < N + 7; r++)
    for (let c = -7; c < N + 7; c++) {
      const y = topY.get(c + ',' + r);
      if (y > 2) cells.push([c - HALF + 0.5, y, r - HALF + 0.5]);
    }
  const cellA = new Float32Array(cells.length * 3),
    flowers = new THREE.InstancedMesh(
      flowerGeometry(),
      shader(
        `
    attribute float aT; attribute vec3 aCell; varying float vT; varying float vS; ${PATTERN}
    void main(){ vT = aT; float k = wave(uReveal, aCell.xy) * (1. - darkAt(aCell.xy)) * grown(instanceMatrix[3].y); float s = k * (1. + .35 * sin(k * 3.1416)); vS = aCell.z;
      gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position * s, 1.); }`,
        `
    uniform vec3 uFrost, uGlow, uMat2, uBand; varying float vT, vS; void main(){ vec3 c = vT < 0. ? mix(uGlow, vec3(1., .8, .3), .5) : mix(mix(uMat2, uBand, .22), mix(uFrost, vec3(1.), .6), smoothstep(0., .62, vT)) * (.93 + .07 * vS);
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
        { side: 2 },
      ),
      cells.length,
    );
  {
    const m = new THREE.Matrix4(),
      e = new THREE.Euler(),
      q = new THREE.Quaternion();
    cells.forEach(([gx, y, gz], i) => {
      const k = (D - y) / D;
      e.set(rand(-0.35, 0.35), rand(0, 6), rand(-0.35, 0.35));
      q.setFromEuler(e);
      m.compose(
        new THREE.Vector3(gx * k, y + 0.55, gz * k),
        q,
        new THREE.Vector3().setScalar(rand(0.8, 1.02)),
      );
      flowers.setMatrixAt(i, m);
      cellA.set([gx, gz, rng()], i * 3);
    });
    flowers.geometry.setAttribute('aCell', new THREE.InstancedBufferAttribute(cellA, 3));
    flowers.frustumCulled = false;
    scene.add(flowers);
  }

  /* ---------- fairy lights ---------- */
  const lg = new THREE.BufferGeometry();
  lg.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      lightPos.flatMap((p) => [p.x * 1.02, p.y, p.z * 1.02]),
      3,
    ),
  );
  lg.setAttribute('aR', new THREE.Float32BufferAttribute(hues, 1));
  const bulbs = new THREE.Points(
    lg,
    shader(
      `attribute float aR; varying float vR, vA; uniform float uPx, uLights; ${BULB} ${PATTERN}
    void main(){ vR = aR; vec4 w = modelMatrix * vec4(position, 1.); vec2 g = modAt(w.xyz); float rv = wave(uReveal, g);
      vA = uLights * step(.95, grown(position.y)) * mix(1., darkAt(g) * step(.45, aR) * .8, rv) * (.72 + .28 * sin(uTime * (1. + aR * 2.) + aR * 40.)) * mix(chase(w.xyz), 1., rv); vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv; gl_Position.z -= .012 * gl_Position.w * .02; gl_PointSize = uPx * 3.4; }`,
      `
    uniform vec3 uGlow; uniform float uNight; ${BULB} varying float vR, vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; float core = smoothstep(.2, .1, d), halo = pow(max(0., 1. - d), 2.6) * mix(.42, .75, uNight);
      vec3 hc = bulb(vR, uGlow); vec3 c = mix(hc, mix(vec3(1., .97, .88), hc, uHue * .35), core); float a = max(core, halo) * vA; if (a < .01) discard; gl_FragColor = vec4(c, a);
      #include <colorspace_fragment>
    }`,
      { transparent: true, depthWrite: false },
    ),
  );
  bulbs.frustumCulled = false;
  scene.add(bulbs);

  /* ---------- ornaments ---------- */
  const spots = [];
  {
    const ts = tips.map((t) => t.clone()).sort(() => rng() - 0.5),
      ok = (t) => t.y > 4 && t.y < TOP - 6;
    for (const [most, gap] of [
      [84, 4.3],
      [150, 2.9],
    ])
      for (const t of ts)
        if (ok(t) && spots.length < most && spots.every((q) => q.distanceTo(t) > gap)) spots.push(t.clone());
    for (const t of spots) t.multiply(new THREE.Vector3(0.97, 1, 0.97)).y -= 0.75;
  }
  const ornMat = (o) =>
    new THREE.MeshPhysicalMaterial({
      roughness: 0.16,
      metalness: 0.25,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1,
      ...o,
    });
  const ornScale = spots.map(() => rand(0.78, 1.12)),
    orn = {},
    SHY = 1e-4;
  for (const [k, parts] of Object.entries(ornaments(ornMat)))
    orn[k] = parts.map(([geo, mat, own], i, all) => {
      const m = new THREE.InstancedMesh(geo, mat, spots.length);
      m.userData.own = own;
      m.frustumCulled = false;
      m.visible = false;
      scene.add(m);
      return m;
    });
  let kinds = ['bola'],
    full = 84,
    ornMix = 1,
    lastOrn = '';
  function placeOrnaments(rev) {
    const id = [kinds, full, rev.toFixed(3), slugId, grow.toFixed(3), ornMix.toFixed(2)].join();
    if (id === lastOrn) return;
    lastOrn = id;
    const m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      e = new THREE.Euler(),
      s = new THREE.Vector3(),
      pv = new THREE.Vector3();
    spots.forEach((p, i) => {
      const kind = kinds[i % kinds.length],
        k = D / (D - p.y),
        gx = p.x * k,
        gz = p.z * k,
        w = waveAt(rev, gx, gz),
        dk = isDark(gx, gz) && !inFinder(gx, gz) && kind === 'bola' && ornScale[i] < 0.95 ? 0.5 : 0;
      e.set(0, Math.atan2(p.x, p.z), kind === 'bola' || kind === 'capiz' ? 0 : ((i % 5) - 2) * 0.07);
      q.setFromEuler(e);
      const size =
        i < full
          ? ornScale[i] *
            (full > 84 ? 0.9 : 1) *
            (kind === 'bola' ? 1 : kind === 'parol' || kind === 'bulaklak' ? 1.15 : 1.4) *
            (1 - w + w * dk) *
            pop(grow * 4 - 2.6 - (p.y / TOP) * 0.35) *
            pop(ornMix * 1.5 - (i % 8) / 16)
          : 0;
      for (const j of kinds)
        for (const mesh of orn[j]) {
          m.compose(
            pv.copy(p).setY(p.y + w * dk * 4.5),
            q,
            s.setScalar(j === kind ? Math.max(SHY, size) : SHY),
          );
          mesh.setMatrixAt(i, m);
        }
    });
    for (const j of kinds) for (const mesh of orn[j]) mesh.instanceMatrix.needsUpdate = true;
  }

  /* ---------- garland ---------- */
  const strings = garlands(envelope, ornMat);
  let garland = 'none';
  for (const k in strings) {
    strings[k].visible = false;
    scene.add(strings[k]);
  }

  /* ---------- what is in the air: snow, petals or fireflies ---------- */
  const AIR = 260,
    air = new THREE.Points(
      (() => {
        const g = new THREE.BufferGeometry(),
          a = [],
          r = [];
        for (let i = 0; i < AIR; i++) {
          a.push(rand(-44, 44), rand(0, 78), rand(-44, 44));
          r.push(rng());
        }
        g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
        g.setAttribute('aR', new THREE.Float32BufferAttribute(r, 1));
        return g;
      })(),
      shader(
        `attribute float aR; varying float vR, vA; uniform float uTime, uPx, uSky, uReveal, uGrow; void main(){ vR = aR; vec3 p = position; float t = uTime;
      if (uSky < 2.5) { p.y = mod(p.y - t * (uSky < 1.5 ? 3.5 + aR * 3. : 2.6 + aR * 2.), 78.); p.x += sin(t * .7 + aR * 40.) * 2.2; p.z += cos(t * .5 + aR * 30.) * 2.; }
      else { p.y = 3. + mod(p.y * .7 + sin(t * .4 + aR * 50.) * 4., 58.); p.x += sin(t * .33 + aR * 60.) * 6.; p.z += cos(t * .27 + aR * 44.) * 6.; }
      vA = (1. - smoothstep(0., .35, uReveal)) * smoothstep(.6, 1., uGrow) * (uSky < 2.5 ? smoothstep(0., 6., p.y) * smoothstep(78., 68., p.y) : pow(.5 + .5 * sin(t * (1. + aR) + aR * 90.), 2.) * step(.5, aR));
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); gl_PointSize = uPx * (uSky < 1.5 ? .5 + aR * .75 : uSky < 2.5 ? 1.1 + aR * .7 : 3.2); }`,
        `varying float vR, vA; uniform float uSky, uTime; uniform vec3 uBand, uMat2, uGlow; void main(){ vec2 q = gl_PointCoord - .5; float a; vec3 c;
      if (uSky < 1.5) { a = smoothstep(.5, .3, length(q)); c = vec3(1.); }
      else if (uSky < 2.5) { float an = uTime * (vR - .5) * 2. + vR * 30.; q = mat2(cos(an), -sin(an), sin(an), cos(an)) * q; q.y *= 1.5 + sin(uTime + vR * 20.) * .6; q.x += q.y * q.y; a = smoothstep(.46, .4, length(q)); c = mix(uBand, uMat2, step(.45, fract(vR * 7.)) * .85); }
      else { float d = length(q) * 2.; a = pow(max(0., 1. - d), 2.4) + smoothstep(.2, .1, d); c = mix(uGlow, vec3(1., 1., .7), .5); }
      a *= vA; if (a < .01) discard; gl_FragColor = vec4(c, a);
      #include <colorspace_fragment>
    }`,
        { transparent: true, depthWrite: false },
      ),
    );
  air.frustumCulled = false;
  air.visible = false;
  scene.add(air);

  /* ---------- what sits at the top ---------- */
  const topper = new THREE.Group(),
    tops = toppers(ornMat);
  let topKind = 'parol';
  for (const k in tops) {
    tops[k].visible = k === topKind;
    topper.add(tops[k]);
  }
  scene.add(topper);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      transparent: true,
      depthWrite: false,
      map: (() => {
        const c = document.createElement('canvas');
        c.width = c.height = 128;
        const x = c.getContext('2d'),
          g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, 'rgba(255,255,255,.9)');
        g.addColorStop(0.35, 'rgba(255,255,255,.28)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g;
        x.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(c);
      })(),
    }),
  );
  halo.scale.setScalar(17);
  scene.add(halo);

  /* ---------- gifts ---------- */
  const giftRoot = new THREE.Group();
  scene.add(giftRoot);
  let gifts = [];
  const SLOTS = [
    [-19.5, 24.6, 6.2, 5.4],
    [18.8, 24.8, 5.8, 6.4],
    [-6.6, 25.2, 5.2, 4.2],
    [6.8, 25.4, 4.8, 4.8],
    [24.8, 12, 5, 5],
    [-24.8, 11, 5, 4.4],
  ];
  function makeGift(g, slot) {
    const [x, z, w, h] = slot,
      grp = new THREE.Group(),
      m = ornMat({ color: g.color, roughness: 0.42, metalness: 0, clearcoat: 0.35 }),
      rb = ornMat({ color: g.ribbon, roughness: 0.3, metalness: 0.1 });
    grp.add(new THREE.Mesh(roundedBox(w, h, w), m));
    const t = 0.75;
    grp.add(
      new THREE.Mesh(roundedBox(w + 0.12, h + 0.06, t, 0.2), rb),
      new THREE.Mesh(roundedBox(t, h + 0.06, w + 0.12, 0.2), rb),
    );
    for (const s of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.24, 10, 26).scale(1, 0.72, 1.7), rb);
      b.position.set(s * 0.95, h + 0.55, 0);
      b.rotation.set(0, s * 0.35, s * 0.45);
      grp.add(b);
    }
    const kn = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), rb);
    kn.position.y = h + 0.35;
    grp.add(kn);
    if (g.name) {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 200;
      const q = c.getContext('2d');
      q.fillStyle = '#fff';
      q.beginPath();
      q.roundRect(6, 6, 500, 188, 60);
      q.fill();
      q.fillStyle = g.color;
      q.font = '700 104px "Plus Jakarta Sans", sans-serif';
      q.textAlign = 'center';
      q.textBaseline = 'middle';
      const tw = q.measureText(g.name).width;
      if (tw > 440) q.font = `700 ${(104 * 440) / tw}px "Plus Jakarta Sans", sans-serif`;
      q.fillText(g.name, 256, 106);
      const tx = new THREE.CanvasTexture(c);
      tx.colorSpace = THREE.SRGBColorSpace;
      tx.anisotropy = 4;
      const l = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 0.82, w * 0.32),
        new THREE.MeshBasicMaterial({ map: tx, transparent: true, side: 2 }),
      );
      l.position.set(0, h * 0.5, w / 2 + 0.32);
      grp.add(l);
    }
    grp.position.set(x, 0.3, z);
    grp.rotation.y = -x * 0.014 + (x > 0 ? 0.1 : -0.12);
    grp.userData = { id: g.id, born: performance.now(), dying: 0, y: 0.3 };
    return grp;
  }
  function setGifts(list) {
    for (const g of gifts)
      if (!g.userData.dying && !list.some((l) => l.id === g.userData.id))
        g.userData.dying = performance.now();
    for (const l of list) {
      if (gifts.some((g) => g.userData.id === l.id && !g.userData.dying)) continue;
      const used = gifts.filter((g) => !g.userData.dying).map((g) => g.userData.slot),
        si = SLOTS.findIndex((_, i) => !used.includes(i));
      if (si < 0) continue;
      const g = makeGift(l, SLOTS[si]);
      g.userData.slot = si;
      g.userData.hop = -1e4;
      if (reduced) g.userData.born = -1e4;
      else if (grow < 1) g.userData.born += (1 - grow) * 1700 + gifts.length * 170;
      gifts.push(g);
      giftRoot.add(g);
    }
    wake();
  }

  /* ---------- state ---------- */
  let slugId = '',
    matrix = null,
    mixT = 1;
  const isDark = (gx, gz) => {
    const c = Math.floor(gx + HALF),
      r = Math.floor(gz + HALF);
    return !!matrix && c >= 0 && r >= 0 && c < N && r < N && matrix.isDark(r, c);
  };
  const inFinder = (x, z) => Math.abs(x) > 5.5 && Math.abs(z) > 5.5 && !(x > 0 && z > 0); // keep the three corner squares clean
  function setLink(text) {
    if (text === slugId) return;
    const q = qrMatrix(text),
      a = U.uQrA.value;
    U.uQrA.value = U.uQrB.value;
    U.uQrB.value = a;
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) {
        const v = q.isDark(r, c) ? 255 : 0;
        a.image.data.set([v, v, v, 255], (r * N + c) * 4);
      }
    a.needsUpdate = true;
    matrix = q;
    mixT = slugId && !reduced ? 0 : 1;
    slugId = text;
    wake();
  }
  const tgt = {},
    cur = {};
  let night = 0,
    themeSet = false,
    lightsT = 1;
  let theme = null,
    coat = 'natural',
    tint = 'match',
    snowT = 0,
    pet = null,
    petKind = 'none',
    petMix = 1;
  const aimFor = (k, c) => {
    tgt[k] = new THREE.Color(c);
    if (!themeSet) U[k].value.copy(tgt[k]);
  };
  function paint() {
    // everything whose colour depends on both the tree colour and the trimmings
    if (!theme) return;
    const t = theme,
      leaf = LEAVES[coat];
    aimFor('uLeafA', leaf?.[0] || t.deep);
    aimFor('uLeafB', leaf?.[1] || t.tip);
    snowT = coat === 'snowy' ? 1 : 0;
    if (!themeSet) U.uSnow.value = snowT;
    const pal = (TINTS[tint] || t.bola).map((c) => new THREE.Color(c)),
      tone = (m, i) =>
        m.setColorAt(
          i,
          m.userData.own ? own.set(m.userData.own) : pal[Math.floor(i / kinds.length) % pal.length],
        ),
      own = new THREE.Color(),
      gilt = tint === 'match' ? t : { ...t, star: TINTS.ginto[0] };
    for (const k in orn)
      for (const m of orn[k]) {
        for (let i = 0; i < spots.length; i++) tone(m, i);
        m.instanceColor.needsUpdate = true;
      }
    for (const k in strings) strings[k].userData.paint(gilt, pal);
    for (const k in tops) tops[k].userData.paint(gilt, pal);
    pet?.userData.paint(t);
    hem.material.color.set(t.band);
    halo.material.color.set(t.glow);
  }
  function setTheme(t) {
    theme = t;
    for (const [k, v] of Object.entries({
      uDeep: t.deep,
      uTip: t.tip,
      uFrost: t.frost,
      uGlow: t.glow,
      uMat: t.mat,
      uMat2: t.mat2,
      uBand: t.band,
    }))
      aimFor(k, v);
    night = t.night ? 1 : 0;
    if (!themeSet) U.uNight.value = night;
    paint();
    themeSet = true;
    wake();
  }
  function setDress(d) {
    // d is a whole outfit, see DRESS in shared.js
    const was = kinds.join() + full;
    kinds = d.orn;
    full = { few: 40, some: 84, lots: spots.length }[d.fill];
    for (const j in orn) for (const m of orn[j]) m.visible = kinds.includes(j);
    lastOrn = '';
    if (was !== kinds.join() + full) ornMix = reduced ? 1 : 0;
    if (strings[garland]) strings[garland].visible = false;
    garland = d.garland;
    topKind = d.topper;
    for (const k in tops) tops[k].visible = k === topKind;
    lightsT = d.lights === 'off' ? 0 : 1;
    U.uHue.value = d.lights === 'kulay' || d.lights === 'kutitap' ? 1 : 0;
    U.uChase.value = d.lights === 'kutitap' && !reduced ? 1 : 0;
    U.uRug.value = ['banig', 'machuca', 'fiesta', 'inabel'].indexOf(d.rug);
    U.uSky.value = ['none', 'snow', 'petals', 'fireflies'].indexOf(d.sky);
    coat = d.coat;
    tint = d.tint;
    if (d.pet !== petKind) {
      if (pet) scene.remove(pet);
      petKind = d.pet;
      pet = makePet(petKind);
      if (pet) {
        pet.scale.setScalar(1.3);
        pet.position.set(25, 0.3, 14);
        pet.rotation.y = -0.35;
        scene.add(pet);
        petMix = reduced ? 1 : 0;
      }
    }
    paint();
    wake();
  }

  const VIEWS = {
    side: { e: 0.2, w: 60, h: 73, y: 23.2 },
    close: { e: 0.13, w: 48, h: 68, y: 26 },
    tilt: { e: 0.95, w: 58, h: 58, y: 13 },
    top: { e: Math.PI / 2, w: 46, h: 38, y: 0 },
    card: { e: Math.PI / 2, w: 47, h: 47, y: 0 },
    gifts: { e: 0.25, w: 59, h: 66, y: 22.5 },
  };
  VIEWS.near = { e: 0.16, w: 42, h: 52, y: 25 };
  VIEWS.crown = { e: 0.14, w: 26, h: 30, y: 47 };
  VIEWS.floor = { e: 0.4, w: 62, h: 46, y: 8 };
  VIEWS.reel = { e: 0.2, w: 66, h: 80, y: 24 };
  VIEWS.reeltop = { e: Math.PI / 2, w: 60, h: 60, y: 0 }; // the story clip
  VIEWS.wide = { e: 0.2, w: 82, h: 74, y: 23.4 };
  let view = 'side';
  const p = { e: VIEWS.side.e, w: VIEWS.side.w, h: VIEWS.side.h, y: VIEWS.side.y, a: 0.22, r: [0, 0, 1, 1] };
  let spin = 0.22,
    vel = 0,
    drag = null,
    idle = 1,
    rectT = [0, 0, 1, 1],
    first = true,
    tiltDrag = 0;
  function setView(v, now) {
    if (v === view && !now) return;
    view = v;
    tiltDrag = 0;
    if (now || reduced) {
      const V = VIEWS[v];
      Object.assign(p, V);
      if (v === 'top' || v === 'gifts') spin = p.a = 0;
    }
    wake();
  }
  function setRect(l, t, w, h) {
    rectT = [l, t, w, h];
    if (first || reduced) {
      p.r = [...rectT];
      first = false;
    }
    wake();
  }
  function resize() {
    gl.setPixelRatio(dpr);
    gl.setSize(canvas.clientWidth, canvas.clientHeight, false);
    wake();
  }

  function aim(cw, ch, rect, s) {
    const dist = D - 60 * (1 - smooth(0.3, 1.5, s.e)),
      ce = Math.cos(s.e),
      se = Math.sin(s.e),
      sa = Math.sin(s.a),
      ca = Math.cos(s.a);
    cam.position.set(dist * ce * sa, s.y + dist * se, dist * ce * ca);
    cam.up.set(-se * sa, ce, -se * ca);
    cam.lookAt(0, s.y, 0);
    const wpp = Math.max(s.w / rect[2], s.h / rect[3]);
    cam.fov = (2 * Math.atan((wpp * ch) / 2 / dist) * 180) / Math.PI;
    cam.aspect = cw / ch;
    cam.setViewOffset(cw, ch, cw / 2 - rect[0] - rect[2] / 2, ch / 2 - rect[1] - rect[3] / 2, cw, ch);
    cam.updateProjectionMatrix();
    return wpp;
  }
  const revealOf = (e) => smooth(0.62, 1.42, e);
  function dress(rev, t) {
    U.uReveal.value = rev;
    U.uGrow.value = grow;
    placeOrnaments(rev);
    const roll = Math.max(1e-3, smooth(0, 0.3, grow)),
      up = Math.max(1e-3, smooth(0.1, 0.8, grow)),
      star = Math.max(1e-3, pop(grow * 4 - 3));
    mat.scale.z = hem.scale.z = floor.scale.z = roll;
    core.scale.set(up, up, up);
    trunk.scale.set(1, up, 1);
    const wS = waveAt(rev, 0, 0);
    const T = tops[topKind].userData;
    topper.rotation.x = T.stands ? 0 : (-Math.PI / 2) * wS;
    topper.position.set(0, TOP + 3.4 + wS * 0.6, 0);
    topper.scale.setScalar((1 - 0.3 * wS) * star);
    T.tails?.scale.setScalar(Math.max(1e-3, 1 - wS));
    halo.position.set(0, TOP + 3.2, 0);
    halo.material.opacity = (night ? 0.8 : 0.5) * (1 - wS) * U.uLights.value * clamp(star);
    topper.rotation.y = wS > 0 ? 0 : p.a * 0.85 + (1 - clamp(star)) * 5;
    if (T.lit) T.lit.emissiveIntensity = 0.12 + 0.4 * U.uLights.value;
    const sl = 1 - smooth(0.02, 0.4, rev),
      sg = strings[garland];
    if (sg) {
      sg.visible = sl > 0.01 && grow > 0.75;
      sg.traverse((o) => {
        if (o.material) {
          o.material.opacity = sl;
        }
      });
    }
    air.visible = U.uSky.value > 0.5 && rev < 0.36;
    if (pet)
      (pet.scale.setScalar(1.3 * Math.max(1e-3, pop(petMix * 1.2) * clamp(grow * 5 - 4))),
        pet.userData.move?.(reduced ? 0 : t));
    bulbs.visible = U.uLights.value > 0.01;
  }

  let last = 0,
    raf = 0,
    slow = 0,
    frames = 0;
  let resting = false;
  const wake = () => {
    if (!raf && !resting) raf = requestAnimationFrame(frame);
  };
  function step(dt, t) {
    const k = 1 - Math.exp(-dt * 3.1),
      V = VIEWS[view];
    let moving = false;
    const go = (key, to, kk = k) => {
      const d = to - p[key];
      if (Math.abs(d) > 1e-4) {
        p[key] += d * kk;
        moving = true;
      } else p[key] = to;
    };
    go('e', clamp(V.e + tiltDrag, 0.06, Math.PI / 2));
    go('w', V.w);
    go('h', V.h);
    go('y', V.y);
    for (let i = 0; i < 4; i++) {
      const d = rectT[i] - p.r[i];
      if (Math.abs(d) > 0.2) {
        p.r[i] += d * k;
        moving = true;
      } else p.r[i] = rectT[i];
    }
    if (view === 'top') {
      const home = Math.round(spin / (Math.PI * 2)) * Math.PI * 2;
      spin += (home - spin) * k;
      vel = 0;
    } else if (view === 'gifts' || view === 'floor') {
      const home =
        Math.round(spin / (Math.PI * 2)) * Math.PI * 2 +
        (view === 'floor' ? 0.45 : 0) +
        (reduced ? 0 : Math.sin(t * 0.35) * 0.16);
      if (!drag) spin += (home - spin) * k * 0.6;
    } else if (!drag) {
      vel *= Math.exp(-dt * 2.4);
      idle = Math.min(1, idle + dt * 0.4);
      spin += vel * dt + (reduced ? 0 : dt * 0.11 * idle);
    }
    p.a += (spin - p.a) * (1 - Math.exp(-dt * 9));
    if (Math.abs(vel) > 0.001) moving = true;
    if (Math.abs(spin - p.a) > 1e-3) moving = true;
    const ck = 1 - Math.exp(-dt * 4);
    for (const c in tgt) U[c].value.lerp(tgt[c], reduced ? 1 : ck);
    U.uNight.value += (night - U.uNight.value) * (reduced ? 1 : ck);
    U.uLights.value += (lightsT - U.uLights.value) * (reduced ? 1 : ck);
    U.uSnow.value += (snowT - U.uSnow.value) * (reduced ? 1 : ck);
    if (petMix < 1) {
      petMix = Math.min(1, petMix + dt * 1.8);
      moving = true;
    }
    mixT = Math.min(1, mixT + dt * 1.6);
    U.uMix.value = mixT;
    if (mixT < 1) {
      moving = true;
      lastOrn = '';
    }
    if (grow < 1) {
      grow = Math.min(1, grow + dt / 2);
      moving = true;
    }
    const nowMs = performance.now();
    gifts = gifts.filter((g) => {
      const u = g.userData;
      if (u.dying) {
        const s = 1 - (nowMs - u.dying) / 260;
        if (s <= 0 || reduced) {
          giftRoot.remove(g);
          return false;
        }
        g.scale.setScalar(s);
        moving = true;
        return true;
      }
      const a = (nowMs - u.born) / 1000,
        hop = (nowMs - u.hop) / 620;
      if (a < 0) {
        g.scale.setScalar(1e-3);
        moving = true;
        return true;
      }
      if (hop >= 0 && hop < 1) {
        g.position.y = 0.3 + Math.sin(hop * Math.PI) * 5;
        g.rotation.z = Math.sin(hop * Math.PI * 4) * 0.14 * (1 - hop);
        g.scale.setScalar(1);
        moving = true;
        return true;
      }
      g.rotation.z = 0;
      if (a < 1.1) {
        const f = a < 0.42 ? 1 - (a / 0.42) ** 2 : 0,
          b = a >= 0.42 ? Math.exp(-(a - 0.42) * 7) * Math.sin((a - 0.42) * 17) : 0;
        g.position.y = 0.3 + f * 26 + Math.max(0, b) * 1.4;
        g.scale.set(1 - b * 0.1, 1 + b * 0.16, 1 - b * 0.1);
        moving = true;
      } else {
        g.position.y = 0.3;
        g.scale.setScalar(1);
      }
      return true;
    });
    if (ornMix < 1) {
      ornMix = Math.min(1, ornMix + dt * 2);
      lastOrn = '';
      moving = true;
    }
    return moving;
  }
  function draw(t) {
    const cw = canvas.clientWidth,
      ch = canvas.clientHeight;
    if (!cw || !ch) return;
    U.uTime.value = t;
    dress(revealOf(p.e), t);
    const wpp = aim(cw, ch, p.r, p);
    U.uPx.value = (1 / wpp) * dpr * 0.92;
    gl.render(scene, cam);
  }
  function frame(ms) {
    raf = 0;
    const dt = Math.min(0.15, (ms - last) / 1000 || 0.016),
      raw = ms - last;
    last = ms;
    const moving = step(dt, ms / 1000);
    draw(ms / 1000);
    if (frames++ > 12 && frames < 130 && raw < 400) {
      slow += raw > 30 ? 1 : 0;
      if (slow > 35) {
        slow = -1e9;
        needles.count = Math.floor(sprigs.length * 0.62);
        dpr = Math.min(dpr, 1.25);
        resize();
      }
    }
    if (!document.hidden && (!reduced || moving)) wake();
  }
  document.addEventListener('visibilitychange', () => {
    last = performance.now();
    wake();
  });

  /* ---------- moments ---------- */
  function sprout() {
    if (reduced) return;
    grow = 0;
    lastOrn = '';
    const t = performance.now();
    gifts.forEach((g, i) => {
      g.userData.born = t + 1700 + i * 170;
    });
    wake();
  }
  function hop(id) {
    const g = gifts.find((x) => x.userData.id.split(':')[0] === id && !x.userData.dying);
    if (g && !reduced) {
      g.userData.hop = performance.now();
      wake();
    }
  }
  function cheer() {
    if (reduced) return;
    if (lightsT) U.uLights.value = 2.6;
    vel = 5;
    gifts.forEach((g, i) => {
      g.userData.hop = performance.now() + i * 90;
    });
    wake();
  }

  /* ---------- touch ---------- */
  const ray = new THREE.Raycaster();
  let onGift = null,
    onTilt = null;
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), far: 0 };
    idle = 0;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y,
      now = performance.now(),
      dt = Math.max(8, now - drag.t) / 1000;
    drag.far += Math.abs(dx) + Math.abs(dy);
    if (view !== 'top') {
      spin -= dx * 0.0085;
      vel = clamp((-dx * 0.0085) / dt, -5, 5);
    }
    if (view !== 'top' || dy < 0 || tiltDrag < 0) tiltDrag = clamp(tiltDrag + dy * 0.006, -1.5, 1.5);
    Object.assign(drag, { x: e.clientX, y: e.clientY, t: now });
    wake();
  });
  const up = (e) => {
    if (!drag) return;
    const tap = drag.far < 9;
    const V = VIEWS[view];
    const e2 = V.e + tiltDrag;
    drag = null;
    if (tap && e.type === 'pointerup' && gifts.length) {
      const b = canvas.getBoundingClientRect();
      ray.setFromCamera(
        new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2),
        cam,
      );
      const h = ray.intersectObjects(gifts, true)[0];
      if (h && onGift) {
        let o = h.object;
        while (o.parent !== giftRoot) o = o.parent;
        onGift(o.userData.id);
      }
    }
    if (onTilt) {
      if (view !== 'top' && e2 > 1.05) onTilt('top');
      else if (view === 'top' && e2 < 1.25) onTilt('side');
    }
    tiltDrag = 0;
    wake();
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  /* ---------- stills: used for the QR card and the scan check ---------- */
  function still(kind, w, h, bg, more) {
    const keep = { ...p },
      V = VIEWS[kind],
      s = { ...V, a: kind === 'card' ? 0 : 0.3, ...more },
      lm = U.uMix.value,
      og = grow,
      om = ornMix,
      pm = petMix,
      ol = U.uLights.value;
    grow = ornMix = petMix = 1;
    const nc = needles.count;
    needles.count = sprigs.length;
    U.uLights.value = lightsT;
    const od = dpr;
    gl.setPixelRatio(1);
    gl.setSize(w, h, false);
    U.uMix.value = 1;
    dress(revealOf(s.e), U.uTime.value);
    const wpp = aim(w, h, [0, 0, w, h], s);
    U.uPx.value = 0.92 / wpp;
    gl.render(scene, cam);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    if (bg) {
      x.fillStyle = bg;
      x.fillRect(0, 0, w, h);
    }
    x.drawImage(canvas, 0, 0);
    Object.assign(p, keep);
    U.uMix.value = lm;
    grow = og;
    ornMix = om;
    petMix = pm;
    U.uLights.value = ol;
    needles.count = nc;
    lastOrn = '';
    dpr = od;
    gl.setPixelRatio(dpr);
    gl.setSize(canvas.clientWidth, canvas.clientHeight, false);
    draw(U.uTime.value);
    return c;
  }
  /* ---------- filming: the story clip draws one frame at a time ---------- */
  function film(w, h) {
    cancelAnimationFrame(raf);
    raf = -1;
    grow = ornMix = petMix = 1;
    U.uMix.value = mixT = 1;
    U.uLights.value = lightsT;
    gl.setPixelRatio(1);
    gl.setSize(w, h, false);
    return {
      shot(from, to, k, a, t) {
        const s = { a };
        for (const q of ['e', 'w', 'h', 'y']) s[q] = VIEWS[from][q] + (VIEWS[to][q] - VIEWS[from][q]) * k;
        U.uTime.value = t;
        dress(revealOf(s.e), t);
        topper.rotation.y *= 1 - smooth(0.2, 0.7, k);
        const wpp = aim(w, h, [0, 0, w, h], s);
        U.uPx.value = 0.92 / wpp;
        gl.render(scene, cam);
        return canvas;
      },
      end() {
        raf = 0;
        last = performance.now();
        lastOrn = '';
        resize();
      },
    };
  }
  resize();
  return {
    rest(on) {
      if (on === resting) return;
      resting = on;
      if (on) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else {
        last = performance.now();
        wake();
      }
    },
    setLink,
    setTheme,
    setView,
    setRect,
    setGifts,
    setDress,
    resize,
    still,
    film,
    wake,
    sprout,
    hop,
    cheer,
    stop() {
      cancelAnimationFrame(raf);
      raf = 1;
      gl.dispose();
    },
    get view() {
      return view;
    },
    set onGift(f) {
      onGift = f;
    },
    set onTilt(f) {
      onTilt = f;
    },
    debug: {
      step,
      draw,
      p,
      stop() {
        cancelAnimationFrame(raf);
        raf = 1;
      },
      info: () => ({
        sprigs: sprigs.length,
        tris: gl.info.render.triangles,
        lights: lightPos.length,
        spots: spots.length,
        cells: cells.length,
      }),
    },
  };
}
