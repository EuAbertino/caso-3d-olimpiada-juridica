// Personajes articulados + sistema de fotogramas clave (animación procedural, sin ficheros externos).
// Convenciones: el personaje mira hacia +z local (yaw = 0). L = izquierda del personaje (+x local), R = derecha (-x local).
// Ángulos de miembros "positivo = hacia delante" (hipX, shX), flexión positiva (kneeX, elX), abducción positiva = hacia fuera.
import * as THREE from 'three';
import { groundY } from './world.js';

export const POSE0 = {
  x: 0, z: 0, yaw: 0, drop: 0, lean: 0, twist: 0, headYaw: 0, headPitch: 0,
  hipL: 0, hipR: 0, kneeL: 0, kneeR: 0, shL: 0, shR: 0, abdL: 0, abdR: 0, elL: 0, elR: 0, fall: 0, tilt: 0, fistL: 0, fistR: 0,
};
const NUM = Object.keys(POSE0);
const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const EASE = {
  s: (u) => u * u * (3 - 2 * u),
  l: (u) => u,
  i: (u) => u * u * u,          // ease-in (caída por gravedad)
  o: (u) => 1 - Math.pow(1 - u, 3),
  q: (u) => u * u,             // arranque de la caída
  a: (u) => 0.62 * u + 0.38 * u * u, // final de la caída, ya con velocidad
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
// Las mallas (cuerpo, ropa, cabeza, manos) se esculpen con tools/bake-actors.js y se cargan de assets/*.bin.gz.
// Aquí se reparten los pesos entre huesos y se montan esqueleto, ojos y materiales.
const BN = ['hips', 'spine', 'spine1', 'spine2', 'neck', 'head', 'uArmL', 'fArmL', 'handL', 'uArmR', 'fArmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
const BI = Object.fromEntries(BN.map((n, i) => [n, i]));
const sstep = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
const L1 = 0.44, L2 = 0.41, ANKLE = 0.08; // muslo, pantorrilla, altura del tobillo (m, antes de escalar)
const ARM_A = 0.42, SH_Y = 1.462, UP = 0.29, FO = 0.26, CA = Math.cos(ARM_A), SA = Math.sin(ARM_A); // deben coincidir con tools/bake-actors.js
const EYE = [0.0312, 0.1045, 0.0716];

const LIB = { meshes: {} };
await Promise.all(['alejandro', 'daniel', 'claudia', 'pablo', 'lucia', 'miguel', 'amigo', 'hands'].map(async (n) => {
  const r = await fetch(new URL(`../assets/${n}.bin.gz`, import.meta.url));
  if (!r.ok) throw new Error(`No se pudo cargar el personaje ${n}`);
  let buf = await r.arrayBuffer(); const m = new Uint8Array(buf, 0, 2);
  if (m[0] === 0x1f && m[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); // algunos servidores ya lo entregan descomprimido
  const hl = new Uint32Array(buf, 0, 1)[0], { meshes } = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl - 4)));
  for (const k in meshes) LIB.meshes[k] = { ...meshes[k], buf, hl };
}));
const LIN = Uint16Array.from({ length: 256 }, (_, i) => { const c = i / 255; return Math.round((c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * 65535); });

function geom(name, { mirror = false, tint = null } = {}) {
  const M = LIB.meshes[name], o = M.hl, n = M.nv, sx = mirror ? -1 : 1;
  const p = new Int16Array(M.buf, o + M.p, n * 3), nr = new Int8Array(M.buf, o + M.n, n * 3), c = new Uint8Array(M.buf, o + M.c, n * 4);
  const P = new Float32Array(n * 3), N = new Int8Array(n * 4), K = new Uint16Array(n * 4), tc = tint ? new THREE.Color(tint) : null;
  for (let i = 0; i < n; i++) {
    P[i * 3] = sx * p[i * 3] / 12000; P[i * 3 + 1] = p[i * 3 + 1] / 12000; P[i * 3 + 2] = p[i * 3 + 2] / 12000;
    N[i * 4] = sx * nr[i * 3]; N[i * 4 + 1] = nr[i * 3 + 1]; N[i * 4 + 2] = nr[i * 3 + 2];
    for (let k = 0; k < 3; k++) K[i * 4 + k] = LIN[c[i * 4 + k]] * (tc ? [tc.r, tc.g, tc.b][k] : 1);
    K[i * 4 + 3] = c[i * 4 + 3] * 257; // rugosidad del material
  }
  let I = n > 65535 ? new Uint32Array(M.buf, o + M.i, M.ni) : new Uint16Array(M.buf, o + M.i, M.ni);
  if (mirror) { I = I.slice(); for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(K, 4, true));
  g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}

/** pesos de piel según la posición en la pose de referencia (brazos en «A») */
function skin(g, name) {
  const M = LIB.meshes[name], P = g.attributes.position.array, n = M.nv, si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), jx = M.jx ?? LIB.meshes[name.replace(/_(lo|m)$/, '')].jx;
  for (const [kind, from, cnt] of M.kinds) for (let v = from; v < from + cnt; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], s = x >= 0 ? 'L' : 'R', W = [];
    const dx = Math.abs(x) - jx, dy = y - SH_Y, t = dx * SA - dy * CA, inner = -(dx * CA + dy * SA);
    const aw = sstep(-0.05, 0.075, t) * (1 - sstep(0.05, 0.115, inner)), skirt = kind === 'skirt';
    if (aw > 0.002) { const el = sstep(UP - 0.045, UP + 0.045, t), wr = sstep(UP + FO - 0.02, UP + FO + 0.02, t); W.push(['uArm' + s, aw * (1 - el)], ['fArm' + s, aw * el * (1 - wr)], ['hand' + s, aw * el * wr]); }
    const lw = (1 - aw) * (skirt ? 0.85 * sstep(1.0, 0.72, y) : sstep(0.985, 0.835, y)), tw = 1 - aw - lw;
    if (lw > 0.002) {
      const l = sstep(skirt ? -0.12 : -0.022, skirt ? 0.12 : 0.022, x), kn = skirt ? 0 : sstep(0.545, 0.435, y), ft = sstep(0.13, 0.085, y);
      for (const [q, u] of [['L', l], ['R', 1 - l]]) if (u > 0.002) W.push(['thigh' + q, lw * u * (1 - kn)], ['shin' + q, lw * u * kn * (1 - ft)], ['foot' + q, lw * u * kn * ft]);
    }
    if (tw > 0.002) { let c = 1; const ch = [['hips', 1.02, 0.06], ['spine', 1.18, 0.07], ['spine1', 1.33, 0.07], ['spine2', 1.52, 0.035], ['neck', 1.615, 0.03]]; for (const [b, j, h] of ch) { const u = sstep(j - h, j + h, y); W.push([b, tw * c * (1 - u)]); c *= u; } W.push(['head', tw * c]); }
    W.sort((a, b) => b[1] - a[1]); let sum = 0; for (let k = 0; k < 4; k++) sum += W[k] ? W[k][1] : 0;
    let left = 255; for (let k = 3; k >= 0; k--) { const w = W[k] ? W[k][1] / sum : 0; si[v * 4 + k] = W[k] ? BI[W[k][0]] : 0; const q = k ? Math.round(w * 255) : left; sw[v * 4 + k] = q; left -= q; }
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); return g;
}

/** ojos con párpados y pestañas (la forma de almendra se pinta por vértice: siempre nítida) */
function eyesGeo(skinHex, iris, fem) {
  const sk = new THREE.Color(skinHex).multiply(new THREE.Color('#f0dcd4')), ir = new THREE.Color(iris), ird = ir.clone().multiplyScalar(0.35), P = [], N = [], K = [], I = [], nu = 36, nv = 30;
  for (const s of [1, -1]) {
    const base = P.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = (i / nu - 0.5) * 2.7, v = (j / nv - 0.5) * 2.5, out = u * s, k = Math.max(0, 1 - (u / 0.98) ** 2), up = (fem ? 0.42 : 0.35) * Math.sqrt(k) + 0.05 * out, lo = -0.29 * Math.sqrt(k) + 0.05 * out;
      const openD = Math.abs(u) > 0.98 ? -1 : Math.min(up - v, v - lo), lid = openD < 0, r = lid ? 0.0136 : 0.0125, cv = Math.cos(v);
      const n = [Math.sin(u) * cv, Math.sin(v), Math.cos(u) * cv], d = Math.hypot(u, v - 0.02); let c, ro = 0.55;
      if (lid) { c = sk; if (v > lo && up - v > -(fem ? 0.2 : 0.11) && Math.abs(u) < 1.05) c = new THREE.Color('#120c0a'); }
      else { ro = 0.12; c = d < 0.17 ? new THREE.Color('#050505') : d < 0.4 ? ir.clone().lerp(ird, sstep(0.28, 0.4, d)) : new THREE.Color('#d8d2cc').multiplyScalar(0.62 + 0.38 * sstep(0, 0.2, openD)); if (Math.hypot(u - 0.13, v - 0.16) < 0.075) c = new THREE.Color('#ffffff'); c = c.clone().multiplyScalar(0.55 + 0.45 * sstep(0, 0.22, up - v)); }
      P.push(s * EYE[0] + n[0] * r, EYE[1] + n[1] * r, EYE[2] + n[2] * r); N.push(...n); K.push(c.r, c.g, c.b, ro);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, b, d, a, d, c); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 4)); g.setIndex(I); return g;
}

// Material único para todos: color y rugosidad por vértice + un leve contraluz que separa la figura del fondo nocturno
export const RIM = { value: new THREE.Color('#7f8cff').multiplyScalar(0.16) };
const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 1 });
bodyMat.onBeforeCompile = (sh) => {
  sh.uniforms.uRim = RIM;
  sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 uRim;\nvoid main() {')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vColor.a;')
    .replace('#include <emissivemap_fragment>', 'float rimF = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0); totalEmissiveRadiance += uRim * rimF * (0.35 + diffuseColor.rgb);');
};
const ghostMat = new THREE.ShaderMaterial({
  transparent: true, uniforms: { c: { value: new THREE.Color('#7f9dff') } },
  vertexShader: '#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 vN; varying vec3 vV;\nvoid main(){\n#include <skinbase_vertex>\n#include <beginnormal_vertex>\n#include <skinnormal_vertex>\n#include <defaultnormal_vertex>\nvN = normalize(transformedNormal);\n#include <begin_vertex>\n#include <skinning_vertex>\n#include <project_vertex>\nvV = -mvPosition.xyz; }',
  fragmentShader: 'uniform vec3 c; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6); gl_FragColor = vec4(c * (0.35 + f), 0.10 + 0.55 * f); }',
});
const shadowOnly = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

export class Actor {
  /** style: { name, side, h, iris, ghost, mesh } — la forma del cuerpo y la ropa están en tools/bake-actors.js */
  constructor(id, style) {
    this.id = id; this.style = style; this.root = new THREE.Group(); this.root.name = id;
    const s = (style.h || 1.78) / 1.82, src = style.mesh || id, info = LIB.meshes[src]; this.scale = s;
    const mat = style.ghost ? ghostMat : bodyMat;
    const ringColor = { def: '#43b8ff', acus: '#ff5c6c', test: '#ffc857', hipo: '#9aa7c9' }[style.side] || '#fff';
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.435, 56), new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: style.ghost ? 0.3 : 0.75, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012; this.ring = ring; this.root.add(ring);
    const fall = new THREE.Group(); this.fall = fall; this.root.add(fall); fall.scale.setScalar(s);

    // — esqueleto
    const B = {}, bones = [], armX = info.jx, legX = info.lx;
    const mk = (name, parent, x, y, z) => { const b = new THREE.Bone(); b.name = name; b.position.set(x, y, z); (parent || fall).add(b); B[name] = b; return b; };
    mk('hips', null, 0, 0.93, 0); mk('spine', B.hips, 0, 0.09, 0); mk('spine1', B.spine, 0, 0.16, 0); mk('spine2', B.spine1, 0, 0.15, 0); mk('neck', B.spine2, 0, 0.17, 0); mk('head', B.neck, 0, 0.1, 0);
    for (const [q, k] of [['L', 1], ['R', -1]]) {
      mk('uArm' + q, B.spine2, k * armX, SH_Y - 1.33, 0); mk('fArm' + q, B['uArm' + q], 0, -UP, 0); mk('hand' + q, B['fArm' + q], 0, -FO, 0);
      mk('thigh' + q, B.hips, k * legX, 0, 0); mk('shin' + q, B['thigh' + q], 0, -L1, 0); mk('foot' + q, B['shin' + q], 0, -L2, 0);
      B['uArm' + q].rotation.z = k * ARM_A; // pose de referencia de la malla
    }
    for (const n of BN) bones.push(B[n]); this.B = B;
    fall.updateMatrixWorld(true); const skeleton = new THREE.Skeleton(bones); this.skeleton = skeleton;
    const skinned = (name, m) => { const o = new THREE.SkinnedMesh(skin(geom(name), name), m); o.frustumCulled = false; fall.add(o); o.updateMatrixWorld(true); o.bind(skeleton, o.matrixWorld); return o; };
    this.body = skinned(src, mat); this.body.receiveShadow = !style.ghost;
    this.lods = [[this.body], []]; if (!style.ghost) { const mid = skinned(src + '_m', mat); mid.receiveShadow = true; mid.visible = false; this.lods[1].push(mid); }
    if (!style.ghost) { const lo = skinned(src + '_lo', shadowOnly); lo.castShadow = true; this.shadow = lo; }
    const rigid = (g, bone) => { const o = new THREE.Mesh(g, mat); o.receiveShadow = !style.ghost; B[bone].add(o); return o; };
    this.lods[0].push(rigid(geom(src + '_head'), 'head')); if (!style.ghost) { const h = rigid(geom(src + '_head_m'), 'head'); h.visible = false; this.lods[1].push(h); } this.lod = 0;
    if (!style.ghost) rigid(eyesGeo(info.skin, style.iris || '#4a2f1c', style.female), 'head');
    this.hands = {}; for (const q of ['L', 'R']) this.hands[q] = ['hand', 'fist'].map((n) => { const o = rigid(geom(n, { mirror: q === 'R', tint: info.skin }), 'hand' + q); if (style.female) o.scale.setScalar(0.88); return o; });
    this.head = B.head; this.hips = B.hips;
    this.arms = { L: { sh: B.uArmL, el: B.fArmL }, R: { sh: B.uArmR, el: B.fArmR } };
    this.legs = { L: { hip: B.thighL, knee: B.shinL }, R: { hip: B.thighR, knee: B.shinR } };
    this.eyeNode = new THREE.Object3D(); this.eyeNode.position.set(0, EYE[1], 0.09); B.head.add(this.eyeNode);
    this.hy = 0; this.hp = 0; this.seed = [...id].reduce((a, c) => a + c.charCodeAt(0), 0);
  }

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
    B.hips.position.set(0.022 * w * -cos + idle, grounded + 0.005 * Math.sin(t * 1.6) * (1 - w), 0);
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
    for (const q of ['L', 'R']) { const f = S['fist' + q] > 0.5; this.hands[q][0].visible = !f; this.hands[q][1].visible = f; }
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

  /** nivel de detalle según la distancia a la cámara: 0 = malla completa, 1 = malla ligera */
  setLod(n) { if (n === this.lod || !this.lods[1].length) return; this.lod = n; for (const i of [0, 1]) for (const o of this.lods[i]) o.visible = i === n; }

  eye(out = new THREE.Vector3()) { return this.eyeNode.getWorldPosition(out); }
  forward(out = new THREE.Vector3()) { this.head.updateWorldMatrix(true, false); return out.set(0, 0, 1).transformDirection(this.head.matrixWorld); }
  labelPoint(out = new THREE.Vector3()) { this.head.getWorldPosition(out); out.y += 0.3 * this.scale; return out; }
}
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

// ───────────── personajes del caso ─────────────
export const STYLES = {
  alejandro: { name: 'Alejandro', side: 'def', h: 1.78, iris: '#4a2f1c' },
  daniel: { name: 'Daniel', side: 'acus', h: 1.84, iris: '#3f6076' },
  claudia: { name: 'Claudia', side: 'acus', female: true, h: 1.66, iris: '#5a3a20' },
  pablo: { name: 'Pablo', side: 'acus', h: 1.76, iris: '#2c1b12' },
  lucia: { name: 'Lucía', side: 'test', female: true, h: 1.69, iris: '#56683a' },
  miguel: { name: 'Miguel Ángel', side: 'test', h: 1.86, iris: '#3a2416' },
  amigoA: { name: 'Amigo A', side: 'hipo', h: 1.80, ghost: true, mesh: 'amigo' },
  amigoB: { name: 'Amigo B', side: 'hipo', h: 1.72, ghost: true, mesh: 'amigo' },
};
