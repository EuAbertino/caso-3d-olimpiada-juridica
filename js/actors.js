// Personajes articulados + sistema de fotogramas clave (animación procedural, sin ficheros externos).
// Convenciones: el personaje mira hacia +z local (yaw = 0). L = izquierda del personaje (+x local), R = derecha (-x local).
// Ángulos de miembros "positivo = hacia delante" (hipX, shX), flexión positiva (kneeX, elX), abducción positiva = hacia fuera.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { groundY } from './world.js';

export const POSE0 = {
  x: 0, z: 0, yaw: 0, drop: 0, lean: 0, twist: 0, headYaw: 0, headPitch: 0,
  hipL: 0, hipR: 0, kneeL: 0, kneeR: 0, shL: 0, shR: 0, abdL: 0, abdR: 0, elL: 0, elR: 0, fall: 0, tilt: 0,
};
const NUM = Object.keys(POSE0);
const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const EASE = {
  s: (u) => u * u * (3 - 2 * u),
  l: (u) => u,
  i: (u) => u * u * u,          // ease-in (caída por gravedad)
  o: (u) => 1 - Math.pow(1 - u, 3),
};

export class Track {
  constructor(init = {}) { this.keys = [{ t: -1e9, ...POSE0, look: 'pair', ...init, e: 's' }]; this.cum = null; }
  /** fotograma clave en tiempo absoluto t. Lo no indicado se hereda del anterior. e = suavizado del tramo que LLEGA a esta clave. */
  k(t, p = {}, e = 's') {
    const prev = this.keys[this.keys.length - 1];
    this.keys.push({ ...prev, ...p, t, e });
    return this;
  }
  hold(t) { return this.k(t, {}, 'l'); }
  sample(t) {
    const K = this.keys; let i = 0;
    while (i < K.length - 1 && K[i + 1].t <= t) i++;
    const a = K[i], b = K[Math.min(i + 1, K.length - 1)];
    const u = a === b || b.t === a.t ? 1 : Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
    const f = (EASE[b.e] || EASE.s)(u);
    const out = { look: a.look };
    for (const n of NUM) out[n] = n === 'yaw' ? a.yaw + wrap(b.yaw - a.yaw) * f : a[n] + (b[n] - a[n]) * f;
    return out;
  }
  /** distancia recorrida acumulada para sincronizar las zancadas con el movimiento (compatible con arrastrar la línea de tiempo) */
  prepare(T, dt = 0.04) {
    const n = Math.ceil(T / dt) + 2; this.dt = dt; this.cum = new Float32Array(n); this.spd = new Float32Array(n);
    let px, pz, c = 0;
    for (let i = 0; i < n; i++) {
      const s = this.sample(i * dt);
      if (i) { const d = Math.hypot(s.x - px, s.z - pz); c += d; this.spd[i] = d / dt; }
      px = s.x; pz = s.z; this.cum[i] = c;
    }
  }
  walk(t) {
    const f = Math.max(0, t) / this.dt, i = Math.min(this.cum.length - 2, Math.floor(f)), u = f - i;
    const dist = this.cum[i] + (this.cum[i + 1] - this.cum[i]) * u;
    let sp = 0; for (let k = -2; k <= 2; k++) sp += this.spd[Math.min(this.spd.length - 1, Math.max(0, i + k))];
    return { dist, speed: sp / 5 };
  }
}

// ───────────────────────── Cuerpo humano con esqueleto ─────────────────────────
// Malla de piel suave (SkinnedMesh) generada por código: torso con cintura y hombros, muslos y gemelos con volumen, brazos, manos,
// pies con calzado; cabeza con rasgos y pelo. Pesos de piel con transiciones suaves en rodillas, codos, caderas y hombros.
// Vertex colors = piel + ropa (sin texturas). Sin ficheros externos: todo sale de este código.
const SKIN = ['#f1c9a8', '#e2ad86', '#c68e65', '#8a5a3c'];
const BN = ['hips', 'spine', 'spine1', 'spine2', 'neck', 'head', 'uArmL', 'fArmL', 'handL', 'uArmR', 'fArmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
const BI = Object.fromEntries(BN.map((n, i) => [n, i]));
const sstep = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
const C = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
const L1 = 0.44, L2 = 0.41, ANKLE = 0.08; // muslo, pantorrilla, altura del tobillo (m, antes de escalar)

/** pesos de piel a lo largo de una cadena de huesos: chain = [{b}, {b, j, h}, ...] (j = altura de la articulación con el hueso anterior, h = semiancho de la mezcla) */
function chainW(y, chain) {
  const w = []; let carry = 1;
  for (let i = 0; i < chain.length; i++) {
    if (i === chain.length - 1) { w.push(carry); break; }
    const n = chain[i + 1], t = sstep(n.j + n.h, n.j - n.h, y);
    w.push(carry * (1 - t)); carry *= t;
  }
  return chain.map((c, i) => [BI[c.b], w[i]]).filter((a) => a[1] > 1e-3);
}

class Acc { // acumulador de geometría de la piel
  constructor() { this.pos = []; this.nrm = []; this.col = []; this.si = []; this.sw = []; this.idx = []; this.n = 0; }
  push(p, nrm, col, weights) {
    this.pos.push(p[0], p[1], p[2]); this.nrm.push(nrm[0], nrm[1], nrm[2]); this.col.push(col[0], col[1], col[2]);
    const ws = weights.slice().sort((a, b) => b[1] - a[1]).slice(0, 4); const s = ws.reduce((a, b) => a + b[1], 0) || 1;
    for (let i = 0; i < 4; i++) { this.si.push(ws[i] ? ws[i][0] : 0); this.sw.push(ws[i] ? ws[i][1] / s : 0); }
    return this.n++;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    g.setIndex(this.idx); return g;
  }
}

/** tubo elíptico: rings = [{y, rx, rz, cx?, cz?, col, w}] de arriba abajo. */
function tube(acc, rings, { seg = 16, capBottom = false, capTop = false } = {}) {
  const P = [], I = [];
  rings.forEach((r) => { for (let k = 0; k < seg; k++) { const a = (k / seg) * Math.PI * 2; P.push((r.cx || 0) + r.rx * Math.cos(a), r.y, (r.cz || 0) + r.rz * Math.sin(a)); } });
  const ring = (i, k) => i * seg + (k % seg);
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < seg; k++) { const a = ring(i, k), b = ring(i, k + 1), c = ring(i + 1, k), d = ring(i + 1, k + 1); I.push(a, c, b, b, c, d); }
  let topC = -1, botC = -1;
  if (capTop) { topC = P.length / 3; const r = rings[0]; P.push(r.cx || 0, r.y, r.cz || 0); for (let k = 0; k < seg; k++) I.push(topC, ring(0, k), ring(0, k + 1)); }
  if (capBottom) { botC = P.length / 3; const r = rings[rings.length - 1]; P.push(r.cx || 0, r.y, r.cz || 0); const b = rings.length - 1; for (let k = 0; k < seg; k++) I.push(botC, ring(b, k + 1), ring(b, k)); }
  const tmp = new THREE.BufferGeometry(); tmp.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); tmp.setIndex(I); tmp.computeVertexNormals();
  const N = tmp.attributes.normal.array, base = acc.n;
  const nv = P.length / 3;
  for (let v = 0; v < nv; v++) {
    const ri = v < rings.length * seg ? Math.floor(v / seg) : (v === topC ? 0 : rings.length - 1), r = rings[ri];
    acc.push([P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]], r.col, r.w);
  }
  for (const i of I) acc.idx.push(base + i);
}

/** pieza rígida (calzado, pulgar…) fundida en la piel con un único hueso */
function rigid(acc, geo, bone, color, m) {
  const g = geo.clone(); g.applyMatrix4(m);
  const p = g.attributes.position.array, n = g.attributes.normal.array, base = acc.n;
  for (let v = 0; v < p.length / 3; v++) {
    const col = typeof color === 'function' ? color(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]) : color;
    acc.push([p[v * 3], p[v * 3 + 1], p[v * 3 + 2]], [n[v * 3], n[v * 3 + 1], n[v * 3 + 2]], col, [[BI[bone], 1]]);
  }
  for (const i of g.index.array) acc.idx.push(base + i);
}
const MX = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

// pieza de cabeza (rígida, color por vértice, sin uv para poder fundirlas)
function hpiece(geo, color, m) {
  const g = geo.clone(); g.deleteAttribute('uv'); g.applyMatrix4(m);
  const n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = color[0]; arr[i * 3 + 1] = color[1]; arr[i * 3 + 2] = color[2]; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); return g;
}
function headShape() {
  let g = new THREE.SphereGeometry(0.1, 26, 20); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-5);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = y / 0.1, jaw = Math.max(0, -n - 0.05);
    x *= 0.9 - 0.2 * jaw; y *= 1.13; z *= (z > 0 ? 1.0 - 0.06 * jaw : 1.04);
    if (n < -0.55 && z > 0) z += 0.012 * (-n - 0.55) * 2; // mentón
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals(); return g;
}

function buildBody(style, bones) {
  const acc = new Acc(), S = 16;
  const W = style.w || 1, fem = !!style.female, ath = style.ath || 1;
  const sw = (fem ? 0.9 : 1) * W * ath, hw = (fem ? 1.1 : 1) * W;
  const skin = C(SKIN[style.skin ?? 0]), skinD = C(SKIN[style.skin ?? 0], 0.86);
  const top = C(style.top || '#555'), bot = C(style.bottom || '#222'), shoeC = C(style.shoes || '#111'), soleC = C('#d8d8d8', 0.9);
  const armX = 0.2 * sw + 0.035, legX = 0.095 * hw;
  const chT = [{ b: 'hips' }, { b: 'spine', j: 1.02, h: 0.05 }, { b: 'spine1', j: 1.18, h: 0.06 }, { b: 'spine2', j: 1.33, h: 0.06 }, { b: 'neck', j: 1.53, h: 0.03 }];
  const wT = (y) => chainW(y, chT);
  const cloth = style.dress ? top : top;
  // — torso (de la pelvis al cuello)
  const bust = fem ? 1 : 0;
  const rt = (y, rx, rz, col, o = {}) => ({ y, rx, rz, col, w: wT(y), ...o });
  tube(acc, [
    rt(1.545, 0.062, 0.06, skin), rt(1.512, 0.062 * 1.6 * sw, 0.085, top), rt(1.505, 0.122 * sw, 0.086, top),
    rt(1.46, 0.178 * sw, 0.108, top), rt(1.38, 0.176 * sw, 0.118 + bust * 0.012, top, { cz: bust * 0.008 }), rt(1.30, (fem ? 0.148 : 0.168) * sw, 0.114 + bust * 0.01, top, { cz: bust * 0.006 }),
    rt(1.20, (fem ? 0.134 : 0.158) * W, 0.102, top), rt(1.10, (fem ? 0.136 : 0.152) * W, 0.100, cloth), rt(1.02, 0.172 * hw, 0.113, style.dress ? top : bot),
    rt(0.95, 0.182 * hw, 0.117, style.dress ? top : bot), rt(0.88, 0.16 * hw, 0.108, style.dress ? top : bot),
  ], { seg: 22, capBottom: true, capTop: true });
  // — cuello
  const chN = [{ b: 'spine2' }, { b: 'neck', j: 1.5, h: 0.04 }, { b: 'head', j: 1.6, h: 0.03 }];
  const nk = (y, r) => ({ y, rx: r, rz: r * 0.95, col: skin, w: chainW(y, chN), cz: 0.004 });
  tube(acc, [nk(1.64, 0.046), nk(1.58, 0.05), nk(1.52, 0.056), nk(1.49, 0.062)], { seg: 12, capTop: true });
  // — brazos
  const longSl = style.sleeve === 'long';
  for (const [sd, key] of [[1, 'L'], [-1, 'R']]) {
    const ch = [{ b: 'spine2' }, { b: 'uArm' + key, j: 1.47, h: 0.05 }, { b: 'fArm' + key, j: 1.18, h: 0.05 }, { b: 'hand' + key, j: 0.925, h: 0.03 }];
    const ar = (y, rx, rz, col, o = {}) => ({ y, rx, rz, col, w: chainW(y, ch), cx: sd * armX, ...o });
    const slv = longSl ? top : skin, hemY = longSl ? 0.95 : 1.31;
    const rings = [
      ar(1.545, 0.045, 0.05, top), ar(1.49, 0.058, 0.058, top), ar(1.43, 0.052, 0.052, top), ar(1.34, 0.046, 0.047, top),
    ];
    if (!longSl) { rings.push(ar(hemY + 0.003, 0.0455, 0.046, top), ar(hemY, 0.0455, 0.046, skin)); } else rings.push(ar(1.28, 0.043, 0.044, top));
    rings.push(ar(1.20, 0.039, 0.040, slv), ar(1.15, 0.042, 0.042, slv), ar(1.07, 0.037, 0.034, slv, { cz: -0.002 }));
    if (longSl) rings.push(ar(0.953, 0.03, 0.026, top), ar(0.95, 0.03, 0.026, skin));
    rings.push(ar(0.93, 0.027, 0.023, skin));
    // mano: palma + dedos ligeramente curvados
    rings.push(ar(0.90, 0.034, 0.018, skin, { cz: 0.002 }), ar(0.84, 0.040, 0.020, skin, { cz: 0.006 }), ar(0.785, 0.038, 0.020, skin, { cz: 0.015 }), ar(0.74, 0.031, 0.017, skin, { cz: 0.026 }), ar(0.715, 0.018, 0.012, skinD, { cz: 0.034 }));
    tube(acc, rings, { seg: 12, capBottom: true, capTop: true });
    rigid(acc, new THREE.CapsuleGeometry(0.0125, 0.045, 3, 8), 'hand' + key, skin, MX(sd * (armX - 0.034), 0.835, 0.026, 1, 1, 1, 0.55, 0, sd * -0.35)); // pulgar
  }
  // — piernas (con volumen de muslo y gemelo) y calzado
  for (const [sd, key] of [[1, 'L'], [-1, 'R']]) {
    const ch = [{ b: 'hips' }, { b: 'thigh' + key, j: 0.93, h: 0.06 }, { b: 'shin' + key, j: 0.49, h: 0.05 }, { b: 'foot' + key, j: ANKLE, h: 0.03 }];
    const lg = (y, rx, rz, col, o = {}) => ({ y, rx, rz, col, w: chainW(y, ch), cx: sd * legX, ...o });
    const pc = style.dress ? skin : bot;
    tube(acc, [
      lg(1.0, 0.098 * hw, 0.095, pc), lg(0.90, 0.092 * hw, 0.092, pc), lg(0.76, 0.080 * hw, 0.082, pc, { cz: 0.004 }), lg(0.62, 0.064, 0.066, pc),
      lg(0.50, 0.052, 0.054, pc), lg(0.42, 0.057, 0.062, pc, { cz: -0.012 }), lg(0.31, 0.049, 0.054, pc, { cz: -0.008 }), lg(0.17, 0.036, 0.04, pc), lg(0.095, 0.032, 0.034, pc), lg(0.085, 0.032, 0.034, style.dress ? skin : shoeC),
    ], { seg: 14, capTop: true });
    // calzado: elipsoide aplanada con suela clara
    rigid(acc, new THREE.SphereGeometry(1, 14, 10), 'foot' + key, (x, y) => (y < 0.014 ? soleC : shoeC), MX(sd * legX, 0.036, 0.05, 0.05, 0.042, 0.13));
    rigid(acc, new THREE.CylinderGeometry(0.038, 0.04, 0.05, 12), 'foot' + key, shoeC, MX(sd * legX, 0.085, -0.004));
  }
  // — falda del vestido (pesos repartidos entre pelvis y muslos para que acompañe la marcha)
  if (style.dress) {
    const sk = (y, rx, rz) => {
      const u = Math.min(1, (1.02 - y) / 0.34);
      return { y, rx, rz, col: top, w: [[BI.hips, 1 - 0.8 * u], [BI.thighL, 0.4 * u], [BI.thighR, 0.4 * u]], cz: 0 };
    };
    tube(acc, [sk(1.04, 0.17 * hw, 0.115), sk(0.95, 0.2 * hw, 0.136), sk(0.82, 0.235 * hw, 0.16), sk(0.70, 0.255 * hw, 0.175)], { seg: 22, capTop: true });
  }
  return { acc, skin, armX, legX };
}

function buildHead(style, skinHex) {
  const skin = C(skinHex), skinD = C(skinHex, 0.9), hairC = C(style.hair || '#222'), list = [];
  list.push(hpiece(headShape(), skin, MX(0, 0.095, 0.004)));
  list.push(hpiece(new THREE.SphereGeometry(0.0125, 10, 8), [0.95, 0.95, 0.95], MX(-0.036, 0.115, 0.086, 1, 0.85, 0.5)), hpiece(new THREE.SphereGeometry(0.0125, 10, 8), [0.95, 0.95, 0.95], MX(0.036, 0.115, 0.086, 1, 0.85, 0.5)));
  list.push(hpiece(new THREE.SphereGeometry(0.0072, 8, 8), [0.07, 0.05, 0.05], MX(-0.036, 0.115, 0.0925, 1, 1, 0.5)), hpiece(new THREE.SphereGeometry(0.0072, 8, 8), [0.07, 0.05, 0.05], MX(0.036, 0.115, 0.0925, 1, 1, 0.5)));
  const brow = C(style.hair || '#222', 0.8);
  list.push(hpiece(new THREE.BoxGeometry(0.034, 0.006, 0.008), brow, MX(-0.037, 0.139, 0.09, 1, 1, 1, 0, 0, 0.12)), hpiece(new THREE.BoxGeometry(0.034, 0.006, 0.008), brow, MX(0.037, 0.139, 0.09, 1, 1, 1, 0, 0, -0.12)));
  list.push(hpiece(new THREE.ConeGeometry(0.017, 0.034, 8), skinD, MX(0, 0.096, 0.1, 1, 1, 0.85, Math.PI / 2 - 0.25)));
  list.push(hpiece(new THREE.BoxGeometry(0.038, 0.006, 0.007), C('#9a4a4a'), MX(0, 0.061, 0.092)));
  list.push(hpiece(new THREE.SphereGeometry(0.02, 10, 8), skinD, MX(-0.094, 0.1, 0, 0.4, 1, 0.75)), hpiece(new THREE.SphereGeometry(0.02, 10, 8), skinD, MX(0.094, 0.1, 0, 0.4, 1, 0.75)));
  const hs = style.hairStyle || 'short';
  if (hs !== 'bald') {
    const cap = (r, th, rx, y = 0.105, z = -0.006, sy = 1.12) => hpiece(new THREE.SphereGeometry(r, 24, 14, 0, Math.PI * 2, 0, Math.PI * th), hairC, MX(0, y, z, 0.96, sy, 1.04, rx));
    if (hs === 'buzz') list.push(cap(0.103, 0.5, -0.5, 0.1));
    else { list.push(cap(0.108, 0.62, -0.42)); list.push(hpiece(new THREE.SphereGeometry(0.03, 8, 8), hairC, MX(-0.092, 0.135, 0.01, 0.7, 1.2, 1.3)), hpiece(new THREE.SphereGeometry(0.03, 8, 8), hairC, MX(0.092, 0.135, 0.01, 0.7, 1.2, 1.3))); }
    if (hs === 'long') list.push(hpiece(new THREE.CapsuleGeometry(0.078, 0.2, 4, 12), hairC, MX(0, 0.02, -0.062, 1.2, 1, 0.78)), hpiece(new THREE.CapsuleGeometry(0.025, 0.2, 3, 8), hairC, MX(-0.082, 0.045, 0.0, 0.8, 1, 1)), hpiece(new THREE.CapsuleGeometry(0.025, 0.2, 3, 8), hairC, MX(0.082, 0.045, 0.0, 0.8, 1, 1)));
    if (hs === 'pony') list.push(hpiece(new THREE.CapsuleGeometry(0.035, 0.15, 4, 10), hairC, MX(0, 0.04, -0.15, 1, 1, 1, -0.45)), hpiece(new THREE.SphereGeometry(0.03, 8, 8), C('#222'), MX(0, 0.13, -0.11)));
  }
  return mergeGeometries(list, false);
}

export class Actor {
  /** style: { name, side, h, w, ath, female, skin, hair, hairStyle, top, sleeve, bottom, shoes, dress, apron, vest, ghost } */
  constructor(id, style) {
    this.id = id; this.style = style; this.root = new THREE.Group(); this.root.name = id;
    const s = (style.h || 1.78) / 1.82; this.scale = s;
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); this.mats = [mat];
    if (style.ghost) { mat.transparent = true; mat.opacity = 0.28; mat.depthWrite = false; mat.emissive = new THREE.Color('#3a5cff'); mat.emissiveIntensity = 0.5; }
    const ringColor = { def: '#43b8ff', acus: '#ff5c6c', test: '#ffc857', hipo: '#9aa7c9' }[style.side] || '#fff';
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 40), new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: style.ghost ? 0.35 : 0.8, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.025; this.ring = ring; this.root.add(ring);
    const fall = new THREE.Group(); this.fall = fall; this.root.add(fall); fall.scale.setScalar(s);

    // — esqueleto (pose de referencia: de pie, brazos colgando, mirando a +z)
    const sw = (style.female ? 0.9 : 1) * (style.w || 1) * (style.ath || 1), hw = (style.female ? 1.1 : 1) * (style.w || 1);
    const armX = 0.2 * sw + 0.035, legX = 0.095 * hw;
    const B = {}, bones = [];
    const mk = (name, parent, x, y, z) => { const b = new THREE.Bone(); b.name = name; b.position.set(x, y, z); (parent || fall).add(b); B[name] = b; return b; };
    mk('hips', null, 0, 0.93, 0); mk('spine', B.hips, 0, 0.09, 0); mk('spine1', B.spine, 0, 0.16, 0); mk('spine2', B.spine1, 0, 0.15, 0); mk('neck', B.spine2, 0, 0.17, 0); mk('head', B.neck, 0, 0.1, 0);
    mk('uArmL', B.spine2, armX, 0.14, 0); mk('fArmL', B.uArmL, 0, -0.29, 0); mk('handL', B.fArmL, 0, -0.26, 0);
    mk('uArmR', B.spine2, -armX, 0.14, 0); mk('fArmR', B.uArmR, 0, -0.29, 0); mk('handR', B.fArmR, 0, -0.26, 0);
    mk('thighL', B.hips, legX, 0, 0); mk('shinL', B.thighL, 0, -L1, 0); mk('footL', B.shinL, 0, -L2, 0);
    mk('thighR', B.hips, -legX, 0, 0); mk('shinR', B.thighR, 0, -L1, 0); mk('footR', B.shinR, 0, -L2, 0);
    for (const n of BN) bones.push(B[n]); this.B = B;

    const { acc, skin } = buildBody(style, B);
    const geo = acc.geometry(); const body = new THREE.SkinnedMesh(geo, mat);
    body.castShadow = true; body.receiveShadow = true; body.frustumCulled = false;
    fall.add(body); fall.updateMatrixWorld(true);
    const skeleton = new THREE.Skeleton(bones); body.bind(skeleton, body.matrixWorld); this.body = body; this.skeleton = skeleton;
    const head = new THREE.Mesh(buildHead(style, SKIN[style.skin ?? 0]), mat); head.castShadow = true; head.receiveShadow = true; B.head.add(head);
    if (style.vest) { for (const y of [1.24, 1.38]) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.4 * sw, 0.045, 0.255), new THREE.MeshBasicMaterial({ color: new THREE.Color(style.vest).multiplyScalar(1.5), toneMapped: false })); v.position.set(0, y - 1.18 - 0.0, 0.0); v.position.y = y - (0.93 + 0.09 + 0.16); B.spine1.add(v); } }
    if (style.apron) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.46, 0.02), new THREE.MeshLambertMaterial({ color: style.apron })); a.position.set(0, 1.12 - 1.18, 0.112); a.castShadow = true; B.spine1.add(a); }
    this.head = B.head; this.hips = B.hips;
    this.arms = { L: { sh: B.uArmL, el: B.fArmL }, R: { sh: B.uArmR, el: B.fArmR } };
    this.legs = { L: { hip: B.thighL, knee: B.shinL }, R: { hip: B.thighR, knee: B.shinR } };
    this.eyeNode = new THREE.Object3D(); this.eyeNode.position.set(0, 0.113, 0.09); B.head.add(this.eyeNode);
    this.hy = 0; this.hp = 0; this.seed = [...id].reduce((a, c) => a + c.charCodeAt(0), 0);
  }

  setOpacity(o) { for (const m of this.mats) { m.transparent = o < 1; m.opacity = o; } }

  /** aplica la muestra de animación S (pose) + marcha sincronizada con la distancia recorrida */
  apply(S, walkInfo, t, ctx, snap) {
    const B = this.B, { dist, speed } = walkInfo;
    const w = Math.min(1, speed / 1.05), run = Math.min(1, Math.max(0, (speed - 1.7) / 2.0));
    const ph = (dist / (1.45 * (1 + 0.8 * run))) * Math.PI * 2;
    this.root.position.set(S.x, groundY(S.z) + S.fall * 0.12 * this.scale, S.z);
    this.root.rotation.y = S.yaw; this.fall.rotation.set(-S.fall * Math.PI / 2, 0, S.tilt);
    const sin = Math.sin(ph), cos = Math.cos(ph);
    // — marcha: cada pierna con su fase (cadera, rodilla con flexión en el balanceo, pie con despegue de puntera)
    const leg = (p, hipBase, kneeBase) => {
      const s = Math.sin(p), c = Math.cos(p), swing = Math.max(0, c);
      const hip = hipBase + (0.40 + 0.38 * run) * w * s;
      const knee = kneeBase + w * (0.12 + (0.72 + 0.75 * run) * Math.pow(swing, 1.25));
      const toeOff = Math.min(1, Math.max(0, (-s - 0.3) / 0.7)) * w;
      let foot = hip - knee + 0.55 * toeOff - 0.2 * swing * w;
      const sh = hip - knee; if (sh < -1.0) foot = sh + Math.PI * sstep(-1.0, -1.4, sh); // arrodillado: empeine apoyado
      return { hip, knee, foot, drop: L1 * Math.cos(hip) + L2 * Math.cos(sh) };
    };
    const lL = leg(ph, S.hipL, S.kneeL), lR = leg(ph + Math.PI, S.hipR, S.kneeR);
    // — pelvis: altura que mantiene el pie más bajo en el suelo (sin flotar ni hundirse), vaivén lateral y rotación al andar
    const idle = Math.sin(t * 0.45 + this.seed) * 0.012 * (1 - w);
    const grounded = Math.max(lL.drop, lR.drop) + ANKLE;
    B.hips.position.set(0.022 * w * -cos + idle, grounded * (1 - S.fall) + 0.93 * S.fall + 0.005 * Math.sin(t * 1.6) * (1 - w), 0);
    const pyaw = -0.1 * w * sin - 0.1 * run * sin;
    B.hips.rotation.set(0, pyaw, 0.035 * w * -cos + idle * 1.5);
    // — columna: inclinación, giro (con contra-giro al andar) y respiración repartidos en 3 vértebras
    const lean = S.lean + 0.045 * w + 0.17 * run, breathe = Math.sin(t * 1.7 + this.seed) * 0.012, counter = -pyaw * 1.1;
    B.spine.rotation.set(lean * 0.3, S.twist * 0.3 + counter * 0.3, -B.hips.rotation.z * 0.6);
    B.spine1.rotation.set(lean * 0.35, S.twist * 0.35 + counter * 0.35, 0);
    B.spine2.rotation.set(lean * 0.35 + breathe, S.twist * 0.35 + counter * 0.35, B.hips.rotation.z * 0.3);
    // — piernas
    const wr = w * 0.035;
    B.thighL.rotation.set(-lL.hip, 0.06 - pyaw * 0.7, 0.035 + wr); B.thighR.rotation.set(-lR.hip, -0.06 - pyaw * 0.7, -0.035 - wr);
    B.shinL.rotation.x = lL.knee; B.shinR.rotation.x = lR.knee; B.footL.rotation.x = lL.foot; B.footR.rotation.x = lR.foot;
    // — brazos: balanceo contrario a la pierna, codo que se flexiona al avanzar; en carrera codo a 90°
    const arm = (side, key, shB, abdB, elB, swingSign) => {
      const sw = swingSign * sin * 0.42 * w * (1 + 0.7 * run);
      const sh = shB + sw, el = elB + w * (0.16 + 0.3 * Math.max(0, sw / 0.42 / Math.max(w, 0.01))) + run * 1.05 + 0.1 * Math.sin(t * 1.7 + this.seed + side) * (1 - w);
      B['uArm' + key].rotation.set(-sh, 0, side * (abdB + 0.07 + 0.03 * w + breathe));
      B['fArm' + key].rotation.set(-el, 0, 0); B['hand' + key].rotation.set(-0.08, 0, 0);
    };
    arm(1, 'L', S.shL, S.abdL, S.elL, -1); arm(-1, 'R', S.shR, S.abdR, S.elR, 1);
    // — mirada: cabeza (65 %) y cuello (35 %) siguen al objetivo; se compensa la inclinación del tronco
    let ty = 0, tp = 0;
    const tgt = ctx && S.look && S.look !== 'away' ? ctx.focus(S.look) : null;
    if (tgt) {
      const dx = tgt.x - S.x, dz = tgt.z - S.z;
      ty = Math.max(-1.25, Math.min(1.25, wrapA(Math.atan2(dx, dz) - S.yaw - S.twist - pyaw * 0.5)));
      tp = Math.max(-0.4, Math.min(0.4, -Math.atan2(1.6 - (tgt.y ?? 1.5), Math.hypot(dx, dz)) * 0.5));
    }
    const k = snap ? 1 : 0.25; this.hy += (ty - this.hy) * k; this.hp += (tp - this.hp) * k;
    const micro = Math.sin(t * 0.55 + this.seed) * 0.03 * (1 - w);
    const Y = this.hy + S.headYaw + micro, P = this.hp + S.headPitch - 0.55 * lean;
    B.neck.rotation.set(P * 0.4, Y * 0.4, 0); B.head.rotation.set(P * 0.6, Y * 0.6, 0);
  }

  eye(out = new THREE.Vector3()) { return this.eyeNode.getWorldPosition(out); }
  forward(out = new THREE.Vector3()) { this.head.updateWorldMatrix(true, false); return out.set(0, 0, 1).transformDirection(this.head.matrixWorld); }
  labelPoint(out = new THREE.Vector3()) { this.head.getWorldPosition(out); out.y += 0.3 * this.scale; return out; }
}
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

// ───────────── personajes del caso ─────────────
export const STYLES = {
  alejandro: { name: 'Alejandro', side: 'def', h: 1.78, ath: 1.06, skin: 1, hair: '#1a1410', hairStyle: 'short', top: '#2f4f9a', sleeve: 'short', bottom: '#1d2230', shoes: '#e9e9ee' },
  daniel: { name: 'Daniel', side: 'acus', h: 1.84, skin: 0, hair: '#4a3020', hairStyle: 'short', top: '#d9d9de', sleeve: 'short', bottom: '#2b2f45', shoes: '#111', w: 0.98 },
  claudia: { name: 'Claudia', side: 'acus', female: true, h: 1.66, skin: 0, hair: '#3b2418', hairStyle: 'long', top: '#b0305a', sleeve: 'short', bottom: '#b0305a', shoes: '#222', dress: true, w: 0.92 },
  pablo: { name: 'Pablo', side: 'acus', h: 1.76, skin: 2, hair: '#101010', hairStyle: 'buzz', top: '#2f7a4a', sleeve: 'short', bottom: '#4a4a52', shoes: '#fafafa' },
  lucia: { name: 'Lucía', side: 'test', female: true, h: 1.69, skin: 1, hair: '#6a3a22', hairStyle: 'pony', top: '#e5e5e0', sleeve: 'short', bottom: '#2a2a30', shoes: '#222', apron: '#2a3f6a', w: 0.92 },
  miguel: { name: 'Miguel Ángel', side: 'test', h: 1.86, skin: 2, hair: '#111', hairStyle: 'bald', top: '#16161c', sleeve: 'long', bottom: '#16161c', shoes: '#0a0a0a', vest: '#d6ff4a', w: 1.18 },
  amigoA: { name: 'Amigo A', side: 'hipo', h: 1.80, skin: 1, top: '#aaa', sleeve: 'short', bottom: '#888', hairStyle: 'short', hair: '#333', ghost: true },
  amigoB: { name: 'Amigo B', side: 'hipo', h: 1.72, skin: 1, top: '#aaa', sleeve: 'short', bottom: '#888', hairStyle: 'short', hair: '#333', ghost: true },
};
