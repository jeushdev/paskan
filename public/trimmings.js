// Everything that can be hung on the tree, put on top of it or left beside it.
import * as THREE from './vendor/three.module.min.js';

export const LEAVES = {
  puti: ['#8FA3AD', '#FFFFFF'],
  rosas: ['#A82458', '#FF9CBC'],
  ginto: ['#7A4C06', '#FFD566'],
  itim: ['#07080B', '#2B313C'],
}; // natural and snowy follow the tree colour
export const TINTS = {
  ginto: ['#FFC23D', '#FFE7A8', '#E59A12', '#FFF6DF'],
  pilak: ['#F2F6FA', '#B9C6D3', '#FFFFFF', '#8FA6BC'],
  pastel: ['#FFB3C7', '#BDE6C8', '#FFE29A', '#C9BBF5'],
  makulay: ['#F0304F', '#FFC021', '#16A35A', '#2F7BF0'],
};

export function starGeometry(r, inner, depth, colors, points = 5) {
  const pos = [],
    col = [],
    p = (i) => {
      const a = Math.PI / 2 + (i * Math.PI) / points,
        q = i % 2 ? inner : r;
      return [Math.cos(a) * q, Math.sin(a) * q, 0];
    };
  for (let i = 0; i < points * 2; i++)
    for (const s of [1, -1]) {
      const a = p(i),
        b = p(i + 1),
        c = [0, 0, depth * s];
      pos.push(...(s > 0 ? [...a, ...b, ...c] : [...b, ...a, ...c]));
      const k = colors[(i + (s > 0 ? 0 : 1)) % 2];
      for (let j = 0; j < 3; j++) col.push(k, k, k);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
const weld = (list) => {
  // several shapes, one draw call
  const pos = [],
    nor = [],
    col = [];
  for (let g of list) {
    if (g.index) g = g.toNonIndexed();
    const a = g.attributes;
    pos.push(a.position.array);
    nor.push(a.normal.array);
    if (a.color) col.push(a.color.array);
  }
  const join = (l) => {
    const o = new Float32Array(l.reduce((n, x) => n + x.length, 0));
    let i = 0;
    for (const x of l) {
      o.set(x, i);
      i += x.length;
    }
    return new THREE.BufferAttribute(o, 3);
  };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', join(pos));
  g.setAttribute('normal', join(nor));
  if (col.length === list.length) g.setAttribute('color', join(col));
  return g;
};
const ball = (r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.SphereGeometry(r, 22, 16).scale(sx, sy, sz).translate(x, y, z);
const bow = (k) => {
  const out = [ball(0.34, 0, 0, 0.08, 1, 1.05, 0.9)];
  for (const s of [-1, 1]) {
    out.push(
      new THREE.TorusGeometry(0.62, 0.23, 9, 22)
        .scale(1.12, 0.74, 1.5)
        .translate(s * 0.82, 0.16, 0)
        .rotateZ(s * 0.16),
    );
    const t = new THREE.PlaneGeometry(0.5, 1.6, 1, 6),
      p = t.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      p.setZ(i, Math.sin(y * 3) * 0.12);
      if (y < -0.79) p.setY(i, y + (p.getX(i) > 0 === s > 0 ? -0.18 : 0.16));
    }
    t.computeVertexNormals();
    out.push(
      t
        .translate(0, -0.85, 0)
        .rotateZ(s * 0.42)
        .translate(s * 0.12, 0, 0),
    );
  }
  return weld(out).scale(k, k, k);
};
function cane() {
  // a striped tube, split into its two colours
  class Hook extends THREE.Curve {
    getPoint(t) {
      return t < 0.62
        ? new THREE.Vector3(-0.5, -1.5 + (t / 0.62) * 2.1, 0)
        : ((a) => new THREE.Vector3(Math.cos(a) * 0.5, 0.6 + Math.sin(a) * 0.5, 0))(
            Math.PI * (1 - (t - 0.62) / 0.38),
          );
    }
  }
  const L = 44,
    R = 10,
    g = new THREE.TubeGeometry(new Hook(), L, 0.23, R).toNonIndexed(),
    a = [[], []],
    n = [[], []];
  for (let f = 0; f < g.attributes.position.count / 6; f++) {
    const c = Math.floor((Math.floor(f / R) + (f % R) * 0.5) / 3.6) % 2;
    a[c].push(...g.attributes.position.array.slice(f * 18, f * 18 + 18));
    n[c].push(...g.attributes.normal.array.slice(f * 18, f * 18 + 18));
  }
  return [0, 1].map((i) => {
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute(a[i], 3));
    q.setAttribute('normal', new THREE.Float32BufferAttribute(n[i], 3));
    return q;
  });
}

// Each ornament is a list of [shape, material, its own fixed colour]. Parts with no fixed colour take the palette.
export function ornaments(gloss) {
  const paper = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, flatShading: true }),
    satin = gloss({ roughness: 0.38, metalness: 0.05, clearcoat: 0.3, side: 2 }),
    metal = gloss({ roughness: 0.2, metalness: 0.75, side: 2 }),
    candy = gloss({ metalness: 0 }),
    dull = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  const [red, white] = cane(),
    bell = new THREE.LatheGeometry(
      [
        [0, 1],
        [0.3, 0.94],
        [0.52, 0.6],
        [0.62, 0],
        [0.78, -0.45],
        [1.12, -0.78],
        [1.02, -0.86],
      ].map((p) => new THREE.Vector2(...p)),
      26,
    );
  const petals = (r, z, turn) =>
    starGeometry(r, r * 0.36, 0.3, [1, 0.78], 6)
      .rotateZ(turn)
      .translate(0, 0, z);
  return {
    bola: [[new THREE.SphereGeometry(1, 28, 20), gloss({})]],
    parol: [[starGeometry(1.65, 0.72, 0.55, [1, 0.72]), paper]],
    capiz: [
      [
        new THREE.CylinderGeometry(1.15, 1.15, 0.1, 24).rotateX(Math.PI / 2),
        new THREE.MeshPhysicalMaterial({
          roughness: 0.22,
          metalness: 0.1,
          iridescence: 1,
          iridescenceIOR: 1.6,
          iridescenceThicknessRange: [200, 500],
          clearcoat: 1,
        }),
        '#FFF6EA',
      ],
      [
        weld([
          new THREE.TorusGeometry(1.15, 0.08, 8, 30),
          new THREE.BoxGeometry(0.09, 2.3, 0.16),
          new THREE.BoxGeometry(2.3, 0.09, 0.16),
        ]),
        dull,
        '#B9975E',
      ],
    ],
    kampana: [
      [bell, metal],
      [ball(0.27, 0, -0.95), dull, '#6B3F12'],
    ],
    laso: [[bow(1.02), satin]],
    kendi: [
      [red.scale(1.1, 1.1, 1.1), candy],
      [white.scale(1.1, 1.1, 1.1), candy, '#FFFFFF'],
    ],
    sorbetes: [
      [ball(0.78, 0, 0.42, 0, 1, 0.95, 1), candy],
      [new THREE.ConeGeometry(0.66, 1.7, 18).rotateX(Math.PI).translate(0, -0.75, 0), dull, '#D89A4E'],
      [
        weld([
          ball(0.17, 0.08, 1.22),
          new THREE.TorusGeometry(0.66, 0.13, 8, 22).rotateX(Math.PI / 2).translate(0, 0.06, 0),
        ]),
        candy,
        '#FFF3DC',
      ],
    ],
    bulaklak: [
      [weld([petals(1.75, 0, 0), petals(1.25, 0.22, Math.PI / 6)]), paper],
      [
        weld([ball(0.16, 0, 0.16, 0.52), ball(0.16, 0.15, -0.08, 0.52), ball(0.16, -0.15, -0.08, 0.52)]),
        candy,
        '#FFC93D',
      ],
    ],
  };
}

export function garlands(envelope, gloss) {
  const spot = (a) => {
      const t = a / (Math.PI * 2 * 6),
        y = 9.5 + 34 * Math.pow(t, 0.86),
        r = envelope(y) * 0.98 + 0.5;
      return { t, y: y + Math.sin(a * 4) * 0.28, r, x: Math.sin(a) * r, z: Math.cos(a) * r, a };
    },
    END = Math.PI * 12;
  const along = (gap) => {
    const out = [];
    for (let a = 0; a < END;) {
      const p = spot(a);
      out.push(p);
      a += gap / Math.max(1.2, p.r);
    }
    return out;
  };
  const strip = (w, sway = 0) => {
    const pos = [],
      idx = [],
      ps = along(0.55);
    ps.forEach((p, i) => {
      const f = sway * Math.sin(i * 0.9);
      for (const s of [1, -1])
        pos.push(p.x * (1 + s * f * 0.02), p.y + (s * w) / 2, p.z * (1 + s * f * 0.02));
      if (i) {
        const b = i * 2;
        idx.push(b - 2, b - 1, b, b, b - 1, b + 1);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const m = new THREE.Matrix4(),
    c = new THREE.Color(),
    out = {};
  {
    const ps = along(1.05),
      mesh = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.36, 14, 10),
        gloss({ metalness: 0.5, transparent: true }),
        ps.length,
      );
    ps.forEach((p, i) => {
      m.makeTranslation(p.x, p.y, p.z);
      mesh.setMatrixAt(i, m);
    });
    mesh.userData.paint = (t, pal) => {
      ps.forEach((_, i) => mesh.setColorAt(i, c.set(i % 6 ? t.star : pal[2])));
      mesh.instanceColor.needsUpdate = true;
    };
    out.beads = mesh;
  }
  {
    const mesh = new THREE.Mesh(
      strip(1.5, 1),
      gloss({ side: 2, roughness: 0.3, metalness: 0.2, transparent: true }),
    );
    mesh.userData.paint = (t, pal) => mesh.material.color.copy(pal[0]);
    out.ribbon = mesh;
  }
  {
    const g = new THREE.Group(),
      ps = along(2.05),
      tri = new THREE.BufferGeometry();
    tri.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-0.86, 0, 0, 0, -2.1, 0.12, 0.86, 0, 0], 3),
    );
    tri.computeVertexNormals();
    const cord = new THREE.Mesh(
        strip(0.16),
        new THREE.MeshStandardMaterial({ side: 2, color: '#fff', transparent: true }),
      ),
      flags = new THREE.InstancedMesh(
        tri,
        new THREE.MeshStandardMaterial({ side: 2, roughness: 0.7, transparent: true }),
        ps.length,
      );
    ps.forEach((p, i) => {
      m.makeRotationY(p.a);
      m.setPosition(p.x * 1.01, p.y, p.z * 1.01);
      flags.setMatrixAt(i, m);
    });
    g.add(cord, flags);
    g.userData.paint = () => {
      ps.forEach((_, i) => flags.setColorAt(i, c.set(TINTS.makulay[i % 4])));
      flags.instanceColor.needsUpdate = true;
    };
    out.banderitas = g;
  }
  out.beads.frustumCulled = out.ribbon.frustumCulled = false;
  out.banderitas.children.forEach((x) => {
    x.frustumCulled = false;
  });
  return out;
}

export function toppers(gloss) {
  const lit = () =>
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        flatShading: true,
        roughness: 0.3,
        clearcoat: 0.6,
        emissiveIntensity: 0.35,
      }),
    out = {};
  {
    const g = new THREE.Group(),
      m = lit(),
      ringM = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.3 }),
      tails = new THREE.Group(),
      tailM = new THREE.MeshStandardMaterial({ side: 2, roughness: 0.7 });
    g.add(
      new THREE.Mesh(starGeometry(3.5, 1.5, 0.95, [1, 0.78]), m),
      new THREE.Mesh(new THREE.TorusGeometry(3.62, 0.16, 10, 60), ringM),
      tails,
    );
    for (const s of [-1, 1]) {
      const t = new THREE.Group();
      t.add(
        new THREE.Mesh(new THREE.ConeGeometry(0.6, 3.1, 14, 1, true).translate(0, -1.9, 0), tailM),
        new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), ringM),
      );
      t.position.set(s * 2.15, -2.75, 0);
      t.rotation.z = s * 0.22;
      tails.add(t);
    }
    g.userData = {
      lit: m,
      tails,
      paint: (t) => {
        m.color.set(t.star);
        m.emissive.set(t.star);
        ringM.color.set(t.ring);
        tailM.color.set(t.star);
      },
    };
    out.parol = g;
  }
  {
    const g = new THREE.Group(),
      m = lit();
    g.add(
      new THREE.Mesh(starGeometry(4, 0.85, 0.7, [1, 0.8], 4), m),
      new THREE.Mesh(starGeometry(2.5, 0.8, 0.6, [0.95, 0.72], 4).rotateZ(Math.PI / 4), m),
    );
    g.userData = {
      lit: m,
      paint: (t) => {
        m.color.set(t.star);
        m.emissive.set(t.star);
      },
    };
    out.tala = g;
  } // the star of Bethlehem
  {
    const g = new THREE.Group(),
      m = gloss({ roughness: 0.36, metalness: 0.05, clearcoat: 0.4, side: 2 });
    g.add(new THREE.Mesh(bow(2.05), m));
    g.position.y = -1.4;
    g.userData = { paint: (t, pal) => m.color.copy(pal[0]) };
    out.laso = g;
  }
  {
    const g = santaHat(2.5);
    g.position.y = -3.6;
    g.userData.stands = true;
    out.sumbrero = g;
  }
  return out;
}
function santaHat(r) {
  const g = new THREE.Group(),
    felt = new THREE.MeshStandardMaterial({ roughness: 0.85, side: 2 }),
    fur = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 1 }),
    pts = [];
  const cone = new THREE.CylinderGeometry(0.16 * r, r, 2.5 * r, 26, 14, true).translate(0, 1.25 * r, 0),
    p = cone.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = Math.max(0, p.getY(i) / (2.5 * r) - 0.35) / 0.65;
    p.setX(i, p.getX(i) + k * k * r * 1.15);
    p.setY(i, p.getY(i) - k * k * r * 0.75);
  }
  cone.computeVertexNormals();
  g.add(
    new THREE.Mesh(cone, felt),
    new THREE.Mesh(new THREE.TorusGeometry(r, 0.3 * r, 12, 32).rotateX(Math.PI / 2), fur),
    new THREE.Mesh(ball(0.36 * r, 1.2 * r, 1.72 * r, 0), fur),
  );
  g.userData = { paint: (t) => felt.color.set(t.band) };
  return g;
}

// A friend who waits beside the tree. All made of simple rounded shapes, about seven units tall.
export function makePet(kind) {
  if (kind === 'none') return null;
  const g = new THREE.Group(),
    mats = {},
    mat = (c) => (mats[c] ??= new THREE.MeshStandardMaterial({ color: c, roughness: 0.78 }));
  const add = (c, geo, to = g) => {
      const m = new THREE.Mesh(geo, typeof c === 'string' ? mat(c) : c);
      to.add(m);
      return m;
    },
    scarf = new THREE.MeshStandardMaterial({ roughness: 0.8 }),
    head = new THREE.Group(),
    tail = new THREE.Group();
  g.add(head, tail);
  const tube = (pts, r) =>
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 24, r, 10),
    eyes = (x, y, z, r) => {
      for (const s of [-1, 1]) {
        add('#1C1410', ball(r, s * x, y, z), head);
        add('#FFFFFF', ball(r * 0.34, s * x + r * 0.35, y + r * 0.4, z + r * 0.8), head);
      }
    };
  if (kind === 'aspin' || kind === 'puspin') {
    const dog = kind === 'aspin',
      coat = dog ? '#C98A4B' : '#F0933A',
      pale = '#FFF1DD',
      dark = dog ? '#8A5427' : '#C96A1B';
    add(coat, ball(1.75, 0, 1.95, -0.35, 1, 1.18, 1.02));
    add(pale, ball(1.15, 0, 2.2, 0.62, 0.92, 1.15, 0.75));
    for (const s of [-1, 1]) {
      add(coat, ball(0.95, s * 1.15, 0.9, -0.1, 0.8, 0.95, 1.25));
      add(coat, new THREE.CapsuleGeometry(0.42, 1.7, 6, 14).translate(s * 0.62, 1.15, 1.05));
      add(pale, ball(0.5, s * 0.62, 0.36, 1.35, 1, 0.72, 1.25));
    }
    add(
      scarf,
      new THREE.TorusGeometry(1.08, 0.36, 10, 26).rotateX(Math.PI / 2 - 0.2).translate(0, 3.6, 0.18),
    );
    add(scarf, ball(0.42, 0.75, 3.1, 1.15, 0.8, 1.7, 0.5));
    head.position.set(0, 4.9, 0.4);
    add(coat, ball(1.55, 0, 0, 0, 1.06, 0.96, 0.96), head);
    add(pale, ball(0.8, 0, -0.42, 1.02, dog ? 1 : 0.95, 0.74, dog ? 1.05 : 0.62), head);
    add('#1C1410', ball(dog ? 0.26 : 0.16, 0, -0.12, dog ? 1.82 : 1.5, 1.25, 0.85, 0.8), head);
    eyes(0.62, 0.22, 1.3, 0.2);
    for (const s of [-1, 1])
      dog
        ? add(dark, ball(0.62, s * 1.38, 0.1, 0.05, 0.5, 1.45, 0.85).rotateZ(s * 0.22), head)
        : (add(
            coat,
            new THREE.ConeGeometry(0.62, 1.15, 4)
              .rotateY(Math.PI / 4)
              .scale(1, 1, 0.6)
              .translate(s * 0.92, 1.5, 0.1),
            head,
          ),
          add(
            '#FFC7B8',
            new THREE.ConeGeometry(0.36, 0.75, 4)
              .rotateY(Math.PI / 4)
              .scale(1, 1, 0.5)
              .translate(s * 0.92, 1.4, 0.3),
            head,
          ));
    if (!dog) for (const x of [-0.45, 0, 0.45]) add(dark, ball(0.14, x, 1.2, 0.82, 0.8, 2.1, 0.7), head);
    add(dog ? pale : dark, ball(0.34, dog ? -0.15 : 0.9, dog ? 2.05 : 3, 0), tail);
    add(
      coat,
      tube(
        dog
          ? [
              [0, 0, 0],
              [0.2, 0.9, -0.7],
              [0.1, 1.9, -0.5],
              [-0.1, 2.05, 0],
            ]
          : [
              [0, 0, 0],
              [1.2, 0.3, -0.4],
              [1.7, 1.5, -0.2],
              [0.9, 2.9, 0],
            ],
        0.33,
      ),
      tail,
    );
    tail.position.set(0, 1, -1.9);
    g.userData.move = (t) => {
      head.rotation.z = Math.sin(t * 0.8) * 0.08;
      head.rotation.y = Math.sin(t * 0.5) * 0.16;
      tail.rotation.z = Math.sin(t * (dog ? 7 : 1.6)) * (dog ? 0.3 : 0.12);
    };
    const hat = santaHat(0.72);
    hat.position.set(0.35, 1.15, -0.1);
    hat.rotation.z = -0.2;
    head.add(hat);
    g.userData.hat = hat;
  } else {
    // kalabaw
    const hide = '#6B6A73',
      dark = '#3C3A42',
      pale = '#C9C2BE';
    add(hide, ball(2.25, 0, 3, -0.9, 1, 0.92, 1.38));
    for (const s of [-1, 1])
      for (const z of [0.75, -2.6]) {
        add(hide, new THREE.CapsuleGeometry(0.56, 1.4, 6, 14).translate(s * 1.15, 1.35, z));
        add(dark, new THREE.CylinderGeometry(0.6, 0.64, 0.5, 16).translate(s * 1.15, 0.26, z));
      }
    head.position.set(0, 4.05, 2.15);
    add(hide, ball(1.3, 0, 0, 0, 1, 0.98, 1.02), head);
    add(pale, ball(0.92, 0, -0.62, 0.78, 1.05, 0.74, 0.8), head);
    for (const s of [-1, 1]) {
      add(dark, ball(0.13, s * 0.32, -0.42, 1.48), head);
      add(hide, ball(0.5, s * 1.55, 0.18, -0.1, 1.25, 0.5, 0.6), head);
      add(
        '#E9DCC3',
        tube(
          [
            [s * 0.7, 0.85, -0.1],
            [s * 1.9, 1.15, -0.35],
            [s * 2.6, 2, -0.5],
            [s * 2.25, 2.75, -0.45],
          ],
          0.26,
        ),
        head,
      );
      add('#E9DCC3', ball(0.26, s * 2.25, 2.75, -0.45), head);
    }
    eyes(0.72, 0.3, 0.98, 0.19);
    add(scarf, new THREE.TorusGeometry(1.42, 0.34, 10, 26).rotateX(0.5).translate(0, 3.55, 1.35));
    add('#FFC23D', ball(0.46, 0, 2.35, 2.35));
    add(
      hide,
      tube(
        [
          [0, 0, 0],
          [0.1, -0.9, -0.5],
          [0, -2, -0.4],
        ],
        0.16,
      ),
      tail,
    );
    add(dark, ball(0.3, 0, -2.2, -0.4, 0.8, 1.4, 0.8), tail);
    tail.position.set(0, 3.6, -3.8);
    g.userData.move = (t) => {
      head.rotation.x = Math.sin(t * 0.7) * 0.07;
      head.rotation.y = Math.sin(t * 0.45) * 0.14;
      tail.rotation.z = Math.sin(t * 2) * 0.35;
    };
    g.scale.setScalar(1);
    const hat = santaHat(0.62);
    hat.position.set(0.1, 1.1, 0);
    hat.rotation.z = -0.15;
    head.add(hat);
    g.userData.hat = hat;
  }
  g.userData.paint = (t) => {
    scarf.color.set(t.band);
    g.userData.hat.userData.paint(t);
  };
  return g;
}
