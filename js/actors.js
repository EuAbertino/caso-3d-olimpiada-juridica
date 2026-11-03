// Personajes articulados + sistema de fotogramas clave (animación procedural, sin ficheros externos).
// Convenciones: el personaje mira hacia +z local (yaw = 0). L = izquierda del personaje (+x local), R = derecha (-x local).
// Ángulos de miembros "positivo = hacia delante" (hipX, shX), flexión positiva (kneeX, elX), abducción positiva = hacia fuera.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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

const SKIN = ['#f0c8a4', '#e0ac85', '#c98f66', '#8d5a3b'];
// Piezas rígidas: se construyen como geometrías con color por vértice y se funden en UNA malla por articulación
// (≈11 mallas por persona en lugar de ≈21: menos llamadas de dibujo, que es lo que más pesa en GPUs integradas).
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
function piece(geo, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0) {
  const g = geo.clone(); _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, 0, 0)), _s.set(sx, sy, sz)); g.applyMatrix4(_m);
  const c = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); return g;
}
const cap = (r, len) => new THREE.CapsuleGeometry(r, len, 4, 10);
const sph = (r, w = 14, h = 10, ...rest) => new THREE.SphereGeometry(r, w, h, ...rest);
function solid(list, mat, parent, shadow = true) {
  const mesh = new THREE.Mesh(mergeGeometries(list, false), mat); mesh.castShadow = shadow; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}

export class Actor {
  /** style: { name, side, h, w, skin, hair, hairStyle, top, sleeve, bottom, shoes, dress, apron, vest, ghost } */
  constructor(id, style) {
    this.id = id; this.style = style; this.root = new THREE.Group(); this.root.name = id;
    const s = (style.h || 1.78) / 1.82; this.scale = s;
    const wS = style.w || 1;
    const skin = SKIN[style.skin ?? 0], top = style.top || '#555', sleeve = style.sleeve === 'long' ? top : skin;
    const bottom = style.bottom || '#222', shoes = style.shoes || '#111', hair = style.hair || '#222';
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.mats = [mat];
    if (style.ghost) { mat.transparent = true; mat.opacity = 0.28; mat.depthWrite = false; mat.emissive = new THREE.Color('#3a5cff'); mat.emissiveIntensity = 0.5; }
    const ringColor = { def: '#43b8ff', acus: '#ff5c6c', test: '#ffc857', hipo: '#9aa7c9' }[style.side] || '#fff';
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 40), new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: style.ghost ? 0.35 : 0.8, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.025; this.ring = ring; this.root.add(ring);

    const fall = new THREE.Group(); this.fall = fall; this.root.add(fall); fall.scale.setScalar(s);
    this.hipsY = 0.93;
    const hips = new THREE.Group(); hips.position.y = this.hipsY; fall.add(hips); this.hips = hips;
    // pelvis (+ falda)
    const pel = [piece(cap(0.14 * wS, 0.08), bottom, 0, 0, 0, 1.25, 0.8, 0.85)];
    if (style.dress) pel.push(piece(new THREE.CylinderGeometry(0.16, 0.26, 0.42, 14), top, 0, -0.14, 0));
    solid(pel, mat, hips);
    // tronco (+ cuello, delantal)
    const chest = new THREE.Group(); hips.add(chest); this.chest = chest;
    const tor = [piece(cap(0.15, 0.3), top, 0, 0.33, 0, 1.3 * wS, 1, 0.85), piece(new THREE.CylinderGeometry(0.045, 0.05, 0.1, 8), skin, 0, 0.66, 0)];
    if (style.apron) tor.push(piece(new THREE.BoxGeometry(0.34, 0.5, 0.02), style.apron, 0, 0.2, 0.135));
    solid(tor, mat, chest);
    if (style.vest) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.42 * wS, 0.07, 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(style.vest).multiplyScalar(1.4), toneMapped: false })); v.position.set(0, 0.42, 0.005); chest.add(v); }
    // cabeza (cráneo, ojos, nariz y pelo en una sola malla)
    const head = new THREE.Group(); head.position.y = 0.78; chest.add(head); this.head = head;
    const hd = [piece(sph(0.118, 18, 14), skin, 0, 0, 0, 0.92, 1.1, 1), piece(sph(0.014, 6, 6), '#10131a', -0.04, 0.015, 0.108), piece(sph(0.014, 6, 6), '#10131a', 0.04, 0.015, 0.108), piece(sph(0.016, 6, 6), skin, 0, -0.012, 0.118)];
    const hs = style.hairStyle || 'short';
    if (hs !== 'bald') {
      hd.push(piece(sph(0.126, 16, 12, 0, Math.PI * 2, 0, Math.PI * (hs === 'buzz' ? 0.46 : 0.58)), hair, 0, 0.012, -0.012, 0.95, 1.12, 1.05, -0.18));
      if (hs === 'long') hd.push(piece(cap(0.075, 0.2), hair, 0, -0.1, -0.075, 1.35, 1, 0.8));
      if (hs === 'pony') hd.push(piece(cap(0.04, 0.14), hair, 0, -0.06, -0.15, 1, 1, 1, -0.4));
    }
    solid(hd, mat, head);
    // piernas: muslo | pantorrilla + pie
    this.legs = {};
    const legC = style.dress ? skin : bottom;
    for (const [key, sx] of [['L', 1], ['R', -1]]) {
      const hip = new THREE.Group(); hip.position.set(sx * 0.095 * wS, -0.02, 0); hips.add(hip);
      solid([piece(cap(0.07, 0.3), legC, 0, -0.22, 0)], mat, hip);
      const knee = new THREE.Group(); knee.position.y = -0.44; hip.add(knee);
      solid([piece(cap(0.055, 0.3), legC, 0, -0.22, 0), piece(new THREE.BoxGeometry(0.095, 0.07, 0.25), shoes, 0, -0.455, 0.055)], mat, knee);
      this.legs[key] = { hip, knee };
    }
    // brazos: brazo | antebrazo + mano
    this.arms = {};
    for (const [key, sx] of [['L', 1], ['R', -1]]) {
      const sh = new THREE.Group(); sh.position.set(sx * 0.235 * wS, 0.57, 0); chest.add(sh);
      solid([piece(cap(0.047, 0.22), top, 0, -0.16, 0)], mat, sh);
      const el = new THREE.Group(); el.position.y = -0.31; sh.add(el);
      solid([piece(cap(0.04, 0.2), sleeve, 0, -0.14, 0), piece(sph(0.05, 8, 8), skin, 0, -0.31, 0)], mat, el, false);
      this.arms[key] = { sh, el };
    }
    this.hy = 0; this.hp = 0;
  }

  setOpacity(o) { for (const m of this.mats) { m.transparent = o < 1; m.opacity = o; } }

  /** aplica la muestra de animación S y la fase de marcha; ctx.focus(look) devuelve el punto al que mira la cabeza */
  apply(S, walkInfo, t, ctx, snap) {
    const { dist, speed } = walkInfo;
    const w = Math.min(1.4, speed / 1.1), ph = (dist / 1.45) * Math.PI * 2;
    this.root.position.set(S.x, groundY(S.z) + S.fall * 0.118 * this.scale, S.z);
    this.root.rotation.y = S.yaw;
    this.fall.rotation.set(-S.fall * Math.PI / 2, 0, S.tilt);
    this.hips.position.y = this.hipsY - S.drop + Math.abs(Math.cos(ph)) * 0.025 * Math.min(1, w);
    const breathe = Math.sin(t * 1.7 + this.id.length) * 0.01;
    this.chest.rotation.set(S.lean + 0.06 * Math.min(1, w) + breathe, S.twist, 0);
    const sL = Math.sin(ph) * w, sR = -sL;
    const fL = Math.max(0, Math.cos(ph)) * Math.min(1, w), fR = Math.max(0, -Math.cos(ph)) * Math.min(1, w);
    const { L: lL, R: lR } = this.legs; const { L: aL, R: aR } = this.arms;
    lL.hip.rotation.x = -(S.hipL + sL * 0.55); lR.hip.rotation.x = -(S.hipR + sR * 0.55);
    lL.knee.rotation.x = S.kneeL + fL * 0.9; lR.knee.rotation.x = S.kneeR + fR * 0.9;
    const armBase = 0.06 + breathe;
    aL.sh.rotation.set(-(S.shL - sL * 0.45), 0, S.abdL + armBase); aR.sh.rotation.set(-(S.shR - sR * 0.45), 0, -(S.abdR + armBase));
    aL.el.rotation.x = -(S.elL + 0.15 * Math.min(1, w)); aR.el.rotation.x = -(S.elR + 0.15 * Math.min(1, w));
    // mirada
    let ty = 0, tp = 0;
    const tgt = ctx && S.look && S.look !== 'away' ? ctx.focus(S.look) : null;
    if (tgt) {
      const dx = tgt.x - S.x, dz = tgt.z - S.z;
      ty = Math.max(-1.25, Math.min(1.25, wrap(Math.atan2(dx, dz) - S.yaw - S.twist)));
      tp = Math.max(-0.4, Math.min(0.4, -Math.atan2(1.6 - (tgt.y ?? 1.5) - 0.0, Math.hypot(dx, dz)) * 0.5));
    }
    const k = snap ? 1 : 0.25;
    this.hy += (ty - this.hy) * k; this.hp += (tp - this.hp) * k;
    this.head.rotation.set(this.hp + S.headPitch - S.lean * 0.5, this.hy + S.headYaw, 0);
  }

  eye(out = new THREE.Vector3()) { this.head.getWorldPosition(out); return out; }
  forward(out = new THREE.Vector3()) { this.head.updateWorldMatrix(true, false); return out.set(0, 0, 1).transformDirection(this.head.matrixWorld); }
  labelPoint(out = new THREE.Vector3()) { this.head.getWorldPosition(out); out.y += 0.35 * this.scale; return out; }
}

// ───────────── personajes del caso ─────────────
export const STYLES = {
  alejandro: { name: 'Alejandro', side: 'def', h: 1.78, skin: 1, hair: '#1a1410', hairStyle: 'short', top: '#2f4f9a', sleeve: 'short', bottom: '#1d2230', shoes: '#e9e9ee' },
  daniel: { name: 'Daniel', side: 'acus', h: 1.84, skin: 0, hair: '#4a3020', hairStyle: 'short', top: '#d9d9de', sleeve: 'short', bottom: '#2b2f45', shoes: '#111', w: 0.98 },
  claudia: { name: 'Claudia', side: 'acus', h: 1.66, skin: 0, hair: '#3b2418', hairStyle: 'long', top: '#b0305a', sleeve: 'short', bottom: '#b0305a', shoes: '#222', dress: true, w: 0.86 },
  pablo: { name: 'Pablo', side: 'acus', h: 1.76, skin: 2, hair: '#101010', hairStyle: 'buzz', top: '#2f7a4a', sleeve: 'short', bottom: '#4a4a52', shoes: '#fafafa' },
  lucia: { name: 'Lucía', side: 'test', h: 1.69, skin: 1, hair: '#6a3a22', hairStyle: 'pony', top: '#e5e5e0', sleeve: 'short', bottom: '#2a2a30', shoes: '#222', apron: '#2a3f6a', w: 0.88 },
  miguel: { name: 'Miguel Ángel', side: 'test', h: 1.86, skin: 2, hair: '#111', hairStyle: 'bald', top: '#16161c', sleeve: 'long', bottom: '#16161c', shoes: '#0a0a0a', vest: '#d6ff4a', w: 1.18 },
  amigoA: { name: 'Amigo A', side: 'hipo', h: 1.80, skin: 1, top: '#aaa', sleeve: 'short', bottom: '#888', hairStyle: 'short', hair: '#333', ghost: true },
  amigoB: { name: 'Amigo B', side: 'hipo', h: 1.72, skin: 1, top: '#aaa', sleeve: 'short', bottom: '#888', hairStyle: 'short', hair: '#333', ghost: true },
};
