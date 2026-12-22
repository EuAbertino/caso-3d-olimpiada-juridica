// Entorno 3D: calle de ocio de Alicante, Sala Eclipse, acera, bordillo, columna, cámara de seguridad.
// Unidades: metros. +x a la derecha mirando al local desde la calle, +z hacia la calzada, y arriba.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const G = {
  facadeZ: -5,          // fachada de la discoteca
  curbZ: 0,             // arista del bordillo
  walkH: 0.15,          // altura de la acera sobre la calzada
  cam: new THREE.Vector3(-2.9, 3.3, -4.82),         // [HIPÓTESIS] posición de la cámara de seguridad
  camAim: new THREE.Vector3(4.6, 0.9, -1.4),        // [HIPÓTESIS] hacia dónde apunta
  col: { x: 0.7, z: -3.38, r: 0.28, h: 3.55 },      // [HIPÓTESIS] columna del porche que tapa la cámara
  pairX: 3.4,           // x del enfrentamiento
  impact: new THREE.Vector3(3.4, 0.17, -0.03),      // punto donde la cabeza golpea el bordillo
};
export const groundY = (z) => (z < -0.02 ? G.walkH : 0);

// ───────────── texturas procedurales (sin ficheros externos) ─────────────
let seedN = 7; const rand = () => { seedN = (seedN * 16807) % 2147483647; return seedN / 2147483647; }; // semilla fija: la calle es siempre la misma
const rnd = (a, b) => a + rand() * (b - a);
const pick = (a) => a[Math.floor(rand() * a.length)];
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d', { willReadFrequently: true }), w, h); return c; }
function tex(c, { repeat, srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); } return t;
}
function canvasTex(w, h, draw, o) { return tex(canvas(w, h, draw), o); }
function normalMap(c, k, o) { // relieve a partir de la luminosidad de un lienzo de alturas
  const w = c.width, h = c.height, s = c.getContext('2d').getImageData(0, 0, w, h).data;
  return canvasTex(w, h, (x) => { const im = x.createImageData(w, h), d = im.data, H = (i, j) => s[(((j + h) % h) * w + ((i + w) % w)) * 4]; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = (H(i - 1, j) - H(i + 1, j)) * k, b = (H(i, j + 1) - H(i, j - 1)) * k, l = Math.hypot(a, b, 255), q = (j * w + i) * 4; d[q] = 127.5 + 127.5 * a / l; d[q + 1] = 127.5 + 127.5 * b / l; d[q + 2] = 127.5 + 127.5 * 255 / l; d[q + 3] = 255; } x.putImageData(im, 0, 0); }, { ...o, srgb: false });
}
function speckle(c, w, h, n, cols, a0 = 0.05, a1 = 0.35, s = 3) { for (let i = 0; i < n; i++) { c.fillStyle = pick(cols); c.globalAlpha = rnd(a0, a1); c.fillRect(rand() * w, rand() * h, rnd(1, s), rnd(1, s)); } c.globalAlpha = 1; }
function blotch(c, w, h, n, col, a, r0, r1) { for (let i = 0; i < n; i++) { const x = rand() * w, y = rand() * h, r = rnd(r0, r1); for (const ox of [0, -w, w]) for (const oy of [0, -h, h]) { if (x + ox + r < 0 || x + ox - r > w || y + oy + r < 0 || y + oy - r > h) continue; const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } } }

function paving() { // baldosa de 40 cm; el lienzo cubre 3,2 × 3,2 m
  const n = 8, S = 1024, s = S / n;
  const col = canvas(S, S, (c) => {
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = `hsl(${rnd(24, 34)} ${rnd(8, 14)}% ${rnd(47, 58)}%)`; c.fillRect(i * s, j * s, s, s); }
    speckle(c, S, S, 26000, ['#d6cfc2', '#4a443c', '#8d8374'], 0.05, 0.3, 3); blotch(c, S, S, 26, '30,24,20', 0.24, 40, 190); blotch(c, S, S, 60, '18,16,16', 0.55, 4, 9);
    c.strokeStyle = 'rgba(26,22,19,.85)'; c.lineWidth = 4; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, S); c.moveTo(0, i * s); c.lineTo(S, i * s); c.stroke(); }
  });
  const hgt = canvas(512, 512, (c, w) => { const q = w / n; c.fillStyle = '#b0b0b0'; c.fillRect(0, 0, w, w); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = Math.floor(rnd(165, 190)); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(i * q, j * q, q, q); } speckle(c, w, w, 9000, ['#fff', '#444'], 0.05, 0.14, 2); c.strokeStyle = '#303030'; c.lineWidth = 3; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * q, 0); c.lineTo(i * q, w); c.moveTo(0, i * q); c.lineTo(w, i * q); c.stroke(); } });
  return { map: tex(col, { repeat: [1, 1] }), normalMap: normalMap(hgt, 1.6, { repeat: [1, 1] }) };
}
function asphalt() {
  const map = canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = '#2b2d33'; c.fillRect(0, 0, w, h); blotch(c, w, h, 30, '12,13,16', 0.4, 60, 240); blotch(c, w, h, 14, '78,80,86', 0.2, 60, 200); speckle(c, w, h, 42000, ['#6d7078', '#0d0e11', '#474a52'], 0.08, 0.5, 3); c.strokeStyle = 'rgba(6,6,8,.7)'; c.lineWidth = 2; for (let i = 0; i < 7; i++) { let x = rnd(0, w), y = rnd(0, h); c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 9; k++) { x += rnd(-50, 50); y += rnd(-50, 50); c.lineTo(x, y); } c.stroke(); } }, { repeat: [1, 1] });
  const hgt = canvas(512, 512, (c, w, h) => { c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); speckle(c, w, h, 30000, ['#fff', '#000'], 0.1, 0.5, 3); });
  return { map, normalMap: normalMap(hgt, 0.8, { repeat: [1, 1] }) };
}
function wetMap() { // charcos: verde = rugosidad; se reutiliza como transparencia para dejar ver el reflejo
  return canvas(1024, 256, (c, w, h) => { c.fillStyle = 'rgb(205,205,205)'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = rand() * w, y = rand() < 0.45 ? rnd(0, 26) : rand() * h, r = rnd(10, 46); c.save(); c.translate(x, y); c.scale(rnd(1.2, 3), rnd(0.35, 0.8)); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(38,38,38,.95)'); g.addColorStop(0.62, 'rgba(56,56,56,.8)'); g.addColorStop(1, 'rgba(120,120,120,0)'); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); } });
}
function plaster(base, o = {}) { return canvasTex(512, 512, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); blotch(c, w, h, 22, '0,0,0', 0.13, 40, 170); blotch(c, w, h, 14, '255,240,220', 0.07, 40, 150); speckle(c, w, h, 9000, ['#fff', '#000'], 0.02, 0.09, 3); for (let i = 0; i < 16; i++) { const x = rand() * w, g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(10,8,8,.18)'); g.addColorStop(1, 'rgba(10,8,8,0)'); c.fillStyle = g; c.fillRect(x, 0, rnd(3, 14), h * rnd(0.3, 0.9)); } }, { repeat: [1, 1], ...o }); }
const FONT = '"Avenir Next Condensed", "Helvetica Neue", "Arial Narrow", Arial, sans-serif';
function signTex(txt, { fg = '#fff', glow: gl = fg, bg = null, w = 1024, h = 256, size = 150, tube = false, weight = 700, blur = 26 } = {}) {
  return canvasTex(w, h, (c) => {
    if (bg) { c.fillStyle = bg; c.fillRect(0, 0, w, h); }
    let s = size; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${weight} ${s}px ${FONT}`; const m = c.measureText(txt).width; if (m > w * 0.86) { s *= w * 0.86 / m; c.font = `${weight} ${s}px ${FONT}`; }
    if (tube) { c.lineJoin = c.lineCap = 'round'; for (const [lw, a, b] of [[s * 0.1, 0.35, blur * 1.6], [s * 0.06, 0.9, blur]]) { c.shadowColor = gl; c.shadowBlur = b; c.strokeStyle = gl; c.globalAlpha = a; c.lineWidth = lw; c.strokeText(txt, w / 2, h / 2); } c.globalAlpha = 1; c.shadowBlur = 6; c.strokeStyle = fg; c.lineWidth = s * 0.026; c.strokeText(txt, w / 2, h / 2); } else { c.shadowColor = gl; c.shadowBlur = blur; c.fillStyle = fg; c.fillText(txt, w / 2, h / 2 + 4); }
  });
}
function frondTex() { return canvasTex(512, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.lineCap = 'round'; for (let i = 0; i < 74; i++) { const x = 14 + i * (w - 30) / 74, u = i / 74, l = h * 0.47 * Math.sin(Math.PI * Math.min(1, 0.16 + u * 0.86)); for (const s of [1, -1]) { c.strokeStyle = `hsl(${rnd(92, 118)} ${rnd(26, 40)}% ${rnd(17, 30)}%)`; c.lineWidth = rnd(3.2, 5.2); c.beginPath(); c.moveTo(x, h / 2); c.quadraticCurveTo(x + 10, h / 2 + s * l * 0.6, x + 26, h / 2 + s * l); c.stroke(); } } c.strokeStyle = '#6d6a3a'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w - 12, h / 2); c.stroke(); }); }
const radial = (r, g, b) => canvasTex(128, 128, (c) => { const q = c.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, `rgba(${r},${g},${b},1)`); q.addColorStop(0.25, `rgba(${r},${g},${b},.35)`); q.addColorStop(1, `rgba(${r},${g},${b},0)`); c.fillStyle = q; c.fillRect(0, 0, 128, 128); });

// ───────────── helpers de mallas: todo lo estático se funde por material (pocas llamadas de dibujo) ─────────────
const pbr = (color, o = {}) => { const { roughness = 0.85, metalness = 0, ...rest } = o; return roughness >= 0.6 && !metalness ? new THREE.MeshLambertMaterial({ color, ...rest }) : new THREE.MeshStandardMaterial({ color, roughness, metalness, ...rest }); }; // lo mate no necesita brillo especular: mucho más barato por píxel
const glow = (color, k = 2.5, o = {}) => { const m = new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o }); m.color.multiplyScalar(k); return m; };
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
class Batch {
  constructor() { this.m = new Map(); }
  add(mat, geo, m, uv) { // uv = metros por repetición: coordenadas de textura según la posición en el mundo
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (m) g.applyMatrix4(m);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (uv) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); if (ay > ax && ay > az) u.setXY(i, p.getX(i) / uv, -p.getZ(i) / uv); else if (ax > az) u.setXY(i, p.getZ(i) / uv, p.getY(i) / uv); else u.setXY(i, p.getX(i) / uv, p.getY(i) / uv); } }
    if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(g); return this;
  }
  box(mat, w, h, d, x, y, z, uv, ry = 0) { return this.add(mat, new THREE.BoxGeometry(w, h, d), M4(x, y, z, 0, ry), uv); }
  cyl(mat, rt, rb, h, x, y, z, seg = 14, rx = 0, rz = 0) { return this.add(mat, new THREE.CylinderGeometry(rt, rb, h, seg), M4(x, y, z, rx, 0, rz)); }
  build(parent, { cast = true, receive = true } = {}) { const out = []; for (const [mat, list] of this.m) { const o = new THREE.Mesh(mergeGeometries(list, false), mat); const lit = !mat.isMeshBasicMaterial; o.castShadow = cast && lit && !mat.userData.noCast; o.receiveShadow = receive && lit; parent.add(o); out.push(o); } return out; }
}

const TYRE = pbr('#0c0c0e', { roughness: 0.9 }), RIMM = pbr('#a9adb5', { roughness: 0.32, metalness: 0.85 }), TRIM = pbr('#0e0f13', { roughness: 0.5 }), GLASS = pbr('#05070c', { roughness: 0.06, metalness: 0.2 });
const PLATE = pbr('#e8e8e4', { roughness: 0.5 }), HEAD = glow('#fff1cf', 0.55), TAIL = glow('#c4101a', 0.5);
function wheel(b, x, z, r) { const s = Math.sign(z); b.cyl(TYRE, r, r, 0.22, x, r, z - s * 0.06, 28, Math.PI / 2); b.cyl(RIMM, r * 0.66, r * 0.66, 0.02, x, r, z + s * 0.056, 24, Math.PI / 2); for (let k = 0; k < 5; k++) b.add(TRIM, new THREE.BoxGeometry(r * 0.17, r * 0.42, 0.02), new THREE.Matrix4().makeTranslation(x, r, z + s * 0.06).multiply(new THREE.Matrix4().makeRotationZ(k * Math.PI * 0.4)).multiply(new THREE.Matrix4().makeTranslation(0, r * 0.4, 0))); b.cyl(TRIM, r * 0.12, r * 0.12, 0.03, x, r, z + s * 0.062, 10, Math.PI / 2); }
function extrude(pts, depth, bevel, holes) { // pts: [x,y] o [cx,cy,x,y] (curva cuadrática)
  const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length === 2 ? s.lineTo(...p) : p.length === 4 ? s.quadraticCurveTo(...p) : s.absarc(p[0], p[1], p[2], p[3], p[4], true);
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 14 }); g.translate(0, 0, -(depth - bevel * 2) / 2); return g;
}
function makeCar(color, x, z, dir = 1) {
  const g = new THREE.Group(), b = new Batch(), paint = pbr(color, { roughness: 0.24, metalness: 0.45 }), PI = Math.PI; g.userData.paint = paint;
  const arch = (cx) => [cx, 0.33, 0.4, PI * 0.98, 0.02 * PI]; // paso de rueda
  b.add(paint, extrude([[-2.02, 0.3], [-1.7, 0.27], arch(-1.28), [0.84, 0.25], arch(1.27), [1.95, 0.28], [2.1, 0.34, 2.1, 0.55], [2.08, 0.72, 1.92, 0.78], [1.5, 0.88, 0.98, 0.93], [-1.75, 0.98], [-2.08, 0.97, -2.1, 0.7], [-2.12, 0.42, -2.02, 0.3]], 1.74, 0.07));
  b.add(GLASS, extrude([[1.02, 0.9], [0.62, 1.3, 0.2, 1.41], [-0.5, 1.47, -1.2, 1.37], [-1.62, 1.2, -1.86, 0.93]], 1.42, 0.06));
  b.add(paint, extrude([[0.3, 1.385], [-0.4, 1.475, -1.24, 1.365], [-1.24, 1.39], [-0.4, 1.51, 0.3, 1.42]], 1.36, 0.03));
  for (const s of [1, -1]) { for (const [x0, y0, x1, y1, w] of [[1.0, 0.92, 0.26, 1.42, 0.07], [-0.32, 0.93, -0.3, 1.44, 0.08], [-1.78, 0.95, -1.18, 1.4, 0.13]]) { const l = Math.hypot(x1 - x0, y1 - y0); b.add(paint, new THREE.BoxGeometry(l, w, 0.03), M4((x0 + x1) / 2, (y0 + y1) / 2, s * 0.712, 0, 0, Math.atan2(y1 - y0, x1 - x0))); }
    b.add(paint, new THREE.SphereGeometry(0.1, 12, 8), M4(0.78, 0.99, s * 0.93, 0, 0, 0, 0.7, 0.62, 1)); b.box(TRIM, 0.006, 0.52, 0.012, -0.3, 0.64, s * 0.871); b.box(TRIM, 0.006, 0.52, 0.012, 0.76, 0.62, s * 0.871); b.box(RIMM, 0.17, 0.022, 0.03, -0.1, 0.83, s * 0.878); b.box(RIMM, 0.17, 0.022, 0.03, -1.08, 0.84, s * 0.878); b.box(TRIM, 1.9, 0.06, 0.03, 0, 0.3, s * 0.865);
    b.add(HEAD, new THREE.SphereGeometry(0.13, 14, 8), M4(1.98, 0.68, s * 0.62, 0, s * 0.35, 0, 0.5, 0.5, 1.35)); b.add(TAIL, new THREE.SphereGeometry(0.13, 12, 8), M4(-2.04, 0.8, s * 0.66, 0, -s * 0.3, 0, 0.45, 0.7, 1.1)); }
  b.box(TRIM, 0.03, 0.17, 1.05, 2.09, 0.5, 0); b.box(PLATE, 0.012, 0.11, 0.5, 2.112, 0.47, 0); b.box(PLATE, 0.012, 0.11, 0.5, -2.118, 0.62, 0); b.box(TRIM, 0.05, 0.12, 1.5, -2.09, 0.38, 0);
  for (const [wx, wz] of [[1.27, 0.8], [1.27, -0.8], [-1.28, 0.8], [-1.28, -0.8]]) wheel(b, wx, wz, 0.325);
  b.build(g); g.position.set(x, 0, z); g.rotation.y = dir > 0 ? 0 : Math.PI;
  const prox = [new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.62, 1.78)), new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.55, 1.6))]; prox[0].position.set(0, 0.62, 0); prox[1].position.set(-0.2, 1.18, 0); // volúmenes para el cálculo de visibilidad
  prox.forEach((p) => { p.visible = false; g.add(p); }); return { g, prox };
}

function makePalm(h, lean) {
  const g = new THREE.Group(), pts = []; for (let i = 0; i <= 6; i++) { const u = i / 6; pts.push(new THREE.Vector3(lean * u * u, h * u, lean * 0.4 * Math.sin(u * 2))); }
  const curve = new THREE.CatmullRomCurve3(pts), tg = new THREE.TubeGeometry(curve, 60, 0.17, 12), p = tg.attributes.position, V = new THREE.Vector3();
  for (let i = 0; i <= 60; i++) { const c = curve.getPointAt(i / 60), k = (1.35 - 0.5 * i / 60 + (i < 6 ? (6 - i) * 0.07 : 0)) * (i % 2 ? 1.1 : 0.95); for (let j = 0; j <= 12; j++) { const q = i * 13 + j; V.fromBufferAttribute(p, q).sub(c).multiplyScalar(k).add(c); p.setXYZ(q, V.x, V.y, V.z); } } tg.computeVertexNormals();
  const b = new Batch(); b.add(pbr('#6a5440', { roughness: 1 }), tg);
  const leaf = new THREE.MeshStandardMaterial({ map: frondTex(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.75 }), top = pts[6];
  for (let i = 0; i < 26; i++) { // cada hoja es una tira curvada por su peso, con las dos mitades en «V»
    const L = rnd(1.9, 2.5), up = i < 9 ? rnd(0.7, 1.1) : i < 18 ? rnd(0.15, 0.55) : rnd(-0.7, -0.1), droop = rnd(1.0, 1.6), P = [], U = [], I = [], n = 9;
    for (let k = 0; k <= n; k++) { const u = k / n, a = up - droop * u, x = L * u * Math.cos(up - droop * u * 0.5), y = L * u * Math.sin(up - droop * u * 0.5), w = 0.36; for (const s of [-1, 0, 1]) { P.push(x + Math.sin(a) * 0.1 * Math.abs(s), y - 0.13 * Math.abs(s) * Math.cos(a), s * w); U.push(u, 0.5 + s * 0.5); } }
    for (let k = 0; k < n; k++) for (const s of [0, 1]) { const a = k * 3 + s; I.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); f.setIndex(I); f.computeVertexNormals();
    b.add(leaf, f, M4(top.x, top.y, top.z, 0, i * 2.4 + rnd(-0.2, 0.2), 0));
  }
  b.build(g); const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, h, 10)); trunk.position.y = h / 2; trunk.visible = false; g.add(trunk); return { g, trunk };
}

function makeLamp(x, z, intensity, halo) {
  const g = new THREE.Group(), b = new Batch(), iron = pbr('#22262e', { roughness: 0.45, metalness: 0.6 }); g.position.set(x, G.walkH, z);
  b.cyl(iron, 0.13, 0.17, 0.5, 0, 0.25, 0, 16); b.cyl(iron, 0.15, 0.15, 0.05, 0, 0.52, 0, 16); b.cyl(iron, 0.055, 0.085, 5.5, 0, 3.2, 0, 14);
  b.add(iron, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 5.7, 0), new THREE.Vector3(0.05, 6.12, 0), new THREE.Vector3(0.95, 6.05, 0)), 14, 0.035, 8));
  b.add(iron, new THREE.SphereGeometry(0.3, 18, 10), M4(1.1, 6.02, 0, 0, 0, 0, 1.15, 0.28, 0.55)); b.add(glow('#ffc98a', 4), new THREE.SphereGeometry(0.24, 16, 8), M4(1.1, 5.965, 0, 0, 0, 0, 1.05, 0.16, 0.5)); b.build(g);
  // haz de luz en el aire húmedo + halo
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 2.9, 5.9, 32, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color('#ffb870') } }, vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }', fragmentShader: 'uniform vec3 c; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.2); gl_FragColor = vec4(c, f * pow(vUv.y, 2.4) * .13); }' })); cone.position.set(1.1, 2.98, 0); cone.castShadow = false; g.add(cone);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: '#ffb066', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.set(1.1, 5.92, 0); sp.scale.setScalar(2.4); g.add(sp);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 6, 10)); pole.position.y = 3; pole.visible = false; g.add(pole);
  const spot = new THREE.SpotLight('#ffbd7a', intensity, 34, 1.15, 0.8, 1.6); spot.position.set(x + 1.1, G.walkH + 5.9, z); spot.target.position.set(x + 1.1, 0, z + 0.5);
  spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0006; spot.shadow.normalBias = 0.03; spot.shadow.radius = 3; spot.shadow.camera.near = 1; spot.shadow.camera.far = 30;
  return { g, spot, pole };
}

// — bloque de viviendas mediterráneo: balcones, persianas, toldos, aires acondicionados
function apartments(b, mats, { x0, x1, z, floors, dir = 1, y0 = 3.6, fh = 3.05, wall, depth = 8 }) {
  const W = x1 - x0, H = floors * fh, zf = (d) => z + dir * d, n = Math.max(1, Math.round(W / 3.3)), bw = W / n, T = mats;
  b.box(wall, W, H, depth, (x0 + x1) / 2, y0 + H / 2, z - dir * depth / 2, 4); b.box(T.stone, W + 0.1, 0.25, 0.5, (x0 + x1) / 2, y0 + H + 0.05, zf(0.1), 3); b.box(T.stone, W, 0.16, 0.16, (x0 + x1) / 2, y0, zf(0.06), 3);
  for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
    const cx = x0 + (i + 0.5) * bw, y = y0 + f * fh, door = (i + f * (W > 20 ? 1 : 0)) % 3 !== 1, w = door ? 1.5 : 1.15, h = door ? 2.15 : 1.25, cy = y + (door ? 0.12 : 0.95) + h / 2, lit = rand();
    b.box(T.frame, w + 0.16, h + 0.14, 0.08, cx, cy, zf(0.02)); const sh = lit < 0.5 ? rnd(0.55, 1) : lit < 0.7 ? rnd(0.15, 0.5) : rnd(0, 0.35), gl = lit < 0.5 ? T.dark : lit < 0.62 ? T.cool : lit < 0.86 ? T.warm : T.warm2;
    b.add(gl, new THREE.PlaneGeometry(w, h), M4(cx, cy, zf(0.065), 0, dir > 0 ? 0 : Math.PI)); b.box(T.frame, 0.05, h, 0.03, cx, cy, zf(0.075)); if (sh > 0.06) b.add(T.blind, new THREE.BoxGeometry(w, h * sh, 0.04), M4(cx, cy + h / 2 - h * sh / 2, zf(0.085)), 0.6);
    if (door) { const d = 0.95; b.box(T.stone, bw * 0.82, 0.14, d, cx, y + 0.03, zf(d / 2), 2); const rw = bw * 0.82; for (const yy of [0.18, 1.05]) { b.box(T.iron, rw, 0.035, 0.035, cx, y + yy, zf(d - 0.04)); for (const s of [-1, 1]) b.box(T.iron, 0.035, 0.035, d - 0.06, cx + s * rw / 2, y + yy, zf(d / 2)); } const nb = Math.round(rw / 0.15); for (let k = 0; k <= nb; k++) b.box(T.iron, 0.014, 0.88, 0.014, cx - rw / 2 + k * rw / nb, y + 0.61, zf(d - 0.04)); for (const s of [-1, 1]) for (let k = 1; k < 5; k++) b.box(T.iron, 0.014, 0.88, 0.014, cx + s * rw / 2, y + 0.61, zf(d * k / 5));
      if (rand() < 0.3) b.add(rand() < 0.5 ? T.toldoA : T.toldoB, new THREE.BoxGeometry(rw * 0.92, 0.025, 1.15), M4(cx, y + 2.28, zf(0.52), dir * 0.5)); else if (rand() < 0.35) for (let k = 0; k < 3; k++) { b.cyl(T.pot, 0.11, 0.08, 0.2, cx - rw * 0.35 + k * 0.32, y + 0.2, zf(d - 0.2), 8); b.add(T.plant, new THREE.IcosahedronGeometry(0.17, 1), M4(cx - rw * 0.35 + k * 0.32, y + 0.42, zf(d - 0.2), rand() * 3, rand() * 3, 0, 1, 1.15, 1)); } }
    else if (rand() < 0.45) { b.box(T.ac, 0.8, 0.55, 0.3, cx + rnd(-0.2, 0.2), y + 0.42, zf(0.17)); b.cyl(T.iron, 0.2, 0.2, 0.02, cx, y + 0.42, zf(0.33), 16, Math.PI / 2); }
  }
}

// ───────────── construcción ─────────────
export function buildWorld(scene) {
  const W = { occluders: [], layers: {}, anim: [], lamps: [], lightSources: [] };
  const add = (o) => { scene.add(o); return o; }, B = new Batch(), E = new Batch(), CB = { izq: new Batch(), der: new Batch(), frenteI: new Batch(), frenteD: new Batch() }; // CB: edificios por zonas, para no dibujar los que quedan fuera de cámara · B: geometría iluminada · E: superficies que brillan (también se reflejan en el asfalto)

  // — cielo con estrellas y resplandor de la ciudad
  scene.fog = new THREE.FogExp2('#141327', 0.0115);
  const skyU = { b: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 d; uniform float b; float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    void main(){ vec3 n = normalize(d); float y = n.y; vec3 c = mix(vec3(.052, .036, .075), vec3(.0045, .0075, .024), smoothstep(-.02, .55, y)); c += vec3(.085, .04, .035) * exp(-max(y, 0.) * 9.) ; c *= smoothstep(-.12, .0, y);
      vec3 q = floor(n * 210.); float s = h(q); vec3 f = fract(n * 210.) - .5; c += step(.9965, s) * smoothstep(.34, .0, length(f)) * vec3(.75, .82, 1.) * (.25 + .7 * h(q + 3.)) * smoothstep(.08, .4, y);
      c = mix(c, mix(vec3(.10, .16, .30), vec3(.03, .07, .18), smoothstep(0., .6, y)), b); gl_FragColor = vec4(c, 1.); }` })); sky.renderOrder = 10; /* el último de los opacos: solo pinta los píxeles que quedan libres */ sky.frustumCulled = false; add(sky); W.sky = sky;
  // cerro y castillo al fondo (silueta de Alicante, solo ambiente)
  {
    const hill = new THREE.Shape(); hill.moveTo(-95, -2); [[-80, 6], [-58, 14], [-40, 25], [-31, 32], [-29, 36], [-22, 36.6], [-20, 33.5], [-12, 34], [-11, 38.5], [-5, 38.5], [-4.6, 35], [4, 34.5], [6, 30], [18, 22], [36, 13], [60, 6], [92, -2]].forEach((p) => hill.lineTo(...p));
    const hm = new THREE.Mesh(new THREE.ShapeGeometry(hill), new THREE.MeshBasicMaterial({ color: '#0b0a14', fog: false })); hm.position.set(34, 0, -150); add(hm); W.hill = hm;
    const up = new THREE.Mesh(new THREE.PlaneGeometry(56, 15), new THREE.MeshBasicMaterial({ map: canvasTex(512, 128, (c, w, h) => { c.clearRect(0, 0, w, h); for (let i = 0; i < 15; i++) { const x = 60 + i * 28 + rnd(-6, 6), g = c.createRadialGradient(x, h * 0.72, 0, x, h * 0.72, rnd(22, 40)); g.addColorStop(0, 'rgba(255,178,92,.62)'); g.addColorStop(1, 'rgba(255,150,70,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } }), transparent: true, depthWrite: false, fog: false, opacity: 0.62, blending: THREE.AdditiveBlending })); up.position.set(22, 32.5, -149.5); add(up);
  }

  // — luces generales
  const hemi = new THREE.HemisphereLight('#7f8fdc', '#3a2a35', 0.95);
  const moon = new THREE.DirectionalLight('#9fb2ff', 0.85);
  moon.position.set(-9, 22, 17); moon.castShadow = true; moon.target.position.set(3, 0, -1); add(moon.target);
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -19, right: 19, top: 13, bottom: -13, near: 1, far: 60 });
  moon.shadow.bias = -0.0005; moon.shadow.normalBias = 0.035; moon.shadow.radius = 2.5;
  add(hemi); add(moon); W.hemi = hemi; W.moon = moon;

  // — materiales
  const mats = {
    stone: pbr('#8f867a', { roughness: 0.9 }), frame: pbr('#d3cdc2', { roughness: 0.6 }), blind: new THREE.MeshLambertMaterial({ map: canvasTex(64, 128, (c) => { for (let i = 0; i < 16; i++) { const g = c.createLinearGradient(0, i * 8, 0, i * 8 + 8); g.addColorStop(0, '#d8d2c4'); g.addColorStop(0.8, '#aaa394'); g.addColorStop(1, '#3a3630'); c.fillStyle = g; c.fillRect(0, i * 8, 64, 8); } }, { repeat: [1, 1] }) }),
    iron: pbr('#17191f', { roughness: 0.5, metalness: 0.5 }), dark: pbr('#070a12', { roughness: 0.08, metalness: 0.1 }), ac: pbr('#c9c9c6', { roughness: 0.6 }), pot: pbr('#9a4f30'), plant: pbr('#2f5a2c', { roughness: 0.95 }), toldoA: pbr('#2f6b52', { side: THREE.DoubleSide }), toldoB: pbr('#b7793a', { side: THREE.DoubleSide }),
  };
  const winT = (a, bb) => canvasTex(128, 192, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, bb); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(40,20,8,.4)'; c.fillRect(rnd(70, 90), 100, 34, 92); c.fillRect(8, 128, 40, 64); for (const s of [0, 1]) for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(255,240,215,${0.12 + 0.07 * (i % 2)})`; c.fillRect(s ? w - 34 + i * 7 : i * 7, 0, 7, h); } });
  mats.warm = new THREE.MeshBasicMaterial({ map: winT('#ffcf8c', '#b8702c'), color: new THREE.Color(0.62, 0.62, 0.62) }); mats.warm2 = new THREE.MeshBasicMaterial({ map: winT('#ffe2b4', '#c98f4c'), color: new THREE.Color(0.8, 0.8, 0.8) }); mats.cool = new THREE.MeshBasicMaterial({ map: winT('#8fb6ff', '#2c4a86'), color: new THREE.Color(0.36, 0.36, 0.4) });
  const walls = ['#a08468', '#8c7466', '#a7937a', '#7f6f73', '#9a6f5a'].map((c) => new THREE.MeshLambertMaterial({ map: plaster(c) }));

  // — suelo: calzada mojada, acera y bordillo de granito
  const wet = wetMap(), pv = paving(), as = asphalt();
  const roadM = new THREE.MeshStandardMaterial({ map: as.map, normalMap: as.normalMap, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.95, transparent: true });
  roadM.roughnessMap = tex(wet, { repeat: [3, 1], srgb: false }); roadM.alphaMap = canvasTex(1024, 256, (c, w, h) => { c.drawImage(wet, 0, 0); const im = c.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = Math.round(255 * (0.72 + 0.23 * Math.min(1, Math.max(0, (d[i] - 45) / 150)))); c.putImageData(im, 0, 0); }, { repeat: [3, 1], srgb: false });
  as.map.repeat.set(27, 2.2); as.normalMap.repeat.set(80, 6.5);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(160, 13), roadM); road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 6.5); road.receiveShadow = true; road.renderOrder = 1; add(road); W.wetMats = [roadM];
  const pavM = new THREE.MeshStandardMaterial({ map: pv.map, normalMap: pv.normalMap, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.62 }); W.wetMats.push(pavM);
  const pavG = (z, d) => { const p = new Batch(); p.box(pavM, 160, G.walkH, d, 0, G.walkH / 2, z, 3.2); const [m] = p.build(scene, { cast: false }); return m; }; pavG(-2.61, 4.78); pavG(15, 4);
  const curbT = canvasTex(512, 64, (c, w, h) => { c.fillStyle = '#a7a39a'; c.fillRect(0, 0, w, h); speckle(c, w, h, 7000, ['#e6e2d8', '#5b5750', '#8a867d'], 0.1, 0.55, 3); blotch(c, w, h, 8, '30,26,24', 0.3, 14, 50); c.fillStyle = 'rgba(25,22,20,.8)'; c.fillRect(0, 0, 4, h); }, { repeat: [1, 1] });
  const curbM = new THREE.MeshStandardMaterial({ map: curbT, roughness: 0.7 }); // canto redondeado de 15 cm, piezas de 1 m
  for (const [zc, dir] of [[-0.11, 1], [12.9, -1]]) { const s = new THREE.Shape(); s.moveTo(-0.11, 0); s.lineTo(0.11, 0); s.lineTo(0.105, G.walkH - 0.025); s.quadraticCurveTo(0.1, G.walkH, 0.075, G.walkH); s.lineTo(-0.11, G.walkH); const g = new THREE.ExtrudeGeometry(s, { depth: 160, bevelEnabled: false, curveSegments: 5 }); g.translate(0, 0, -80); const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getZ(i), p.getX(i) * 2 + p.getY(i) * 2); const m = new THREE.Mesh(g, curbM); m.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2; m.position.set(0, 0.001, zc); m.receiveShadow = true; add(m); if (dir > 0) W.curb = m; }
  // pintura vial gastada, rejillas y tapas
  const paintT = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#d9d6cb'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-out'; speckle(c, w, h, 1500, ['#000'], 0.2, 0.9, 5); }), paintM = new THREE.MeshStandardMaterial({ map: paintT, transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); paintM.userData.noCast = true;
  const R = new Batch(), flat = (w, d, x, z, m = paintM) => R.add(m, new THREE.PlaneGeometry(w, d), M4(x, 0.006, z, -Math.PI / 2));
  for (let x = -60; x < 60; x += 5) flat(2.4, 0.13, x, 6.5); for (const z of [2.75, 10.3]) for (let x = -62; x < 62; x += 8) flat(8, 0.1, x, z); for (let x = -62; x < 62; x += 5.4) { flat(0.1, 2.4, x + 1.1, 1.45); flat(0.1, 2.4, x + 1.1, 11.6); } for (let k = 0; k < 13; k++) flat(4, 0.5, -24, 0.6 + k * 0.98);
  const ironF = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.6, map: canvasTex(128, 128, (c) => { c.fillStyle = '#4a4a4c'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#151517'; c.lineWidth = 5; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { c.strokeRect(i * 15, j * 15, 9, 9); } }), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); ironF.userData.noCast = true;
  R.add(ironF, new THREE.CircleGeometry(0.34, 28), M4(8.2, 0.007, 5.2, -Math.PI / 2)); R.add(ironF, new THREE.CircleGeometry(0.34, 28), M4(-9.5, 0.007, 7.9, -Math.PI / 2)); for (const x of [-8.6, 9.4, 20]) flat(0.75, 0.32, x, 0.2, ironF); R.build(scene, { cast: false }).forEach((m) => { m.renderOrder = 2; });

  // — Sala Eclipse: chapa negra nervada, entrada iluminada, rótulo de neón
  const ribH = canvas(256, 64, (c, w, h) => { for (let x = 0; x < w; x++) { const u = (x % 32) / 32, v = u < 0.14 ? u / 0.14 : u < 0.5 ? 1 : u < 0.64 ? 1 - (u - 0.5) / 0.14 : 0; c.fillStyle = `rgb(${v * 255},${v * 255},${v * 255})`; c.fillRect(x, 0, 1, h); } });
  const club = new THREE.MeshStandardMaterial({ color: '#2a2636', roughness: 0.42, metalness: 0.35, normalMap: normalMap(ribH, 1.4, { repeat: [1, 1] }) }), clubTrim = pbr('#15131c', { roughness: 0.35, metalness: 0.4 });
  B.box(club, 10.8, 8.5, 8, -8.6, 4.4, -9, 1.6); B.box(club, 6.8, 8.5, 8, 2.2, 4.4, -9, 1.6); B.box(club, 2.0, 5.7, 8, -2.2, 5.8, -9, 1.6);
  B.box(clubTrim, 19.7, 0.35, 0.3, -4.2, 8.72, -4.95); B.box(clubTrim, 19.6, 0.5, 0.12, -4.2, 0.4, -4.97);
  for (const [w, h, x, y] of [[0.14, 3.0, -3.27, 1.65], [0.14, 3.0, -1.13, 1.65], [2.28, 0.16, -2.2, 3.03]]) B.box(clubTrim, w, h, 0.3, x, y, -4.98);
  const violet = glow('#a24dff', 2.6), pink = glow('#ff3fd0', 2.3), cyan = glow('#36dcff', 1.7);
  for (const x of [-13.6, -10.9, 1.9, 5.3]) E.box(violet, 0.045, 7.4, 0.04, x, 4.6, -4.965); // tiras led verticales
  E.box(pink, 19.4, 0.04, 0.04, -4.2, 8.5, -4.94);
  // túnel de entrada con arcos de luz
  const tun = pbr('#120d1c', { roughness: 0.3 }); B.box(tun, 2.0, 0.04, 8, -2.2, 0.17, -9); B.box(tun, 0.04, 2.8, 8, -3.18, 1.55, -9.02); B.box(tun, 0.04, 2.8, 8, -1.22, 1.55, -9.02); B.box(tun, 2, 0.04, 8, -2.2, 2.93, -9.02);
  for (let i = 0; i < 6; i++) { const z = -5.7 - i * 1.25, m = i % 2 ? pink : violet; E.box(m, 0.035, 2.66, 0.05, -3.14, 1.5, z); E.box(m, 0.035, 2.66, 0.05, -1.26, 1.5, z); E.box(m, 1.9, 0.035, 0.05, -2.2, 2.86, z); }
  E.add(new THREE.MeshBasicMaterial({ map: canvasTex(128, 192, (c, w, h) => { const g = c.createRadialGradient(64, 90, 4, 64, 96, 120); g.addColorStop(0, '#ffc6ff'); g.addColorStop(0.35, '#a63cff'); g.addColorStop(1, '#1a0834'); c.fillStyle = g; c.fillRect(0, 0, w, h); }), toneMapped: false }), new THREE.PlaneGeometry(1.92, 2.7), M4(-2.2, 1.52, -12.9));
  const door = pbr('#1c1a22', { roughness: 0.35, metalness: 0.5 }); for (const s of [-1, 1]) { B.box(door, 0.06, 2.6, 0.95, -2.2 + s * 0.93, 1.47, -5.5, 0, 0); B.cyl(RIMM, 0.018, 0.018, 0.9, -2.2 + s * 0.87, 1.35, -5.85, 8); }
  B.box(pbr('#3b0f1c', { roughness: 1 }), 1.9, 0.015, 3.2, -2.2, G.walkH + 0.01, -3.35); // alfombra
  // carteles
  const poster = (t1, t2, a, bb) => new THREE.MeshStandardMaterial({ roughness: 0.4, emissive: '#ffffff', emissiveIntensity: 0.32, map: null, emissiveMap: canvasTex(256, 384, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, a); g.addColorStop(1, bb); c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalAlpha = 0.5; for (let i = 0; i < 9; i++) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(w / 2, 150, 18 + i * 13, 0, 7); c.stroke(); } c.globalAlpha = 1; c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `800 44px ${FONT}`; c.fillText(t1, w / 2, 300); c.font = `600 24px ${FONT}`; c.fillText(t2, w / 2, 340); }), color: '#000' });
  [[-6.0, poster('ECLIPSE', 'SÁBADO 18 · ABRIL', '#5a1bd0', '#ff3f9e')], [-7.6, poster('NOCHE', 'SESIÓN HASTA LAS 6', '#0c3f8a', '#27d3c4')]].forEach(([x, m]) => { B.box(RIMM, 1.12, 1.62, 0.05, x, 1.85, -4.97); B.add(m, new THREE.PlaneGeometry(1.02, 1.52), M4(x, 1.85, -4.94)); });
  // rótulo
  const nT = signTex('SALA ECLIPSE', { fg: '#fff0ff', glow: '#ff35dd', tube: true, w: 2048, h: 384, size: 250, weight: 600, blur: 42 }); const nM = new THREE.MeshBasicMaterial({ map: nT, transparent: true, toneMapped: false, depthWrite: false }); nM.color.setScalar(1.5);
  const sign = new THREE.Group(); const sp = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 1.125), nM); sp.position.set(0.75, 0, 0); sign.add(sp);
  const ringM = glow('#7fe9ff', 2.2), tor = (r, a, m, z = 0) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.026, 10, 60, a), m); t.position.set(-2.72, 0, z); return t; }; sign.add(tor(0.52, Math.PI * 2, ringM)); const cr = tor(0.4, Math.PI * 1.25, glow('#ff6be6', 2.4), 0.01); cr.position.x += 0.12; cr.rotation.z = -Math.PI * 0.625; sign.add(cr);
  sign.position.set(-2.4, 5.35, -4.86); add(sign); W.sign = sign;
  const signLight = new THREE.PointLight('#d46bff', 62, 24, 2); signLight.position.set(-2.2, 5.0, -3.4); add(signLight);
  W.lightSources.push({ x: -2.2, z: -4.9, h: 5.2, i: 1.0 }, { x: -4.5, z: -3.4, h: 4.5, i: 0.5 });

  // — porche + columnas (la de la derecha tapa la cámara)
  const conc = new THREE.MeshLambertMaterial({ map: plaster('#a29b92') });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.22, 1.97), conc); roof.position.set(-1.8, 3.66, -4.015); roof.castShadow = roof.receiveShadow = true; add(roof);
  B.box(clubTrim, 5.86, 0.07, 0.05, -1.8, 3.78, -3.02); E.box(pink, 5.8, 0.03, 0.03, -1.8, 3.57, -3.01);
  const column = (x) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(G.col.r, G.col.r, G.col.h, 40), conc); m.position.set(x, G.col.h / 2 + G.walkH, G.col.z); m.castShadow = m.receiveShadow = true; add(m); B.cyl(clubTrim, G.col.r + 0.03, G.col.r + 0.045, 0.16, x, G.walkH + 0.08, G.col.z, 36); B.cyl(clubTrim, G.col.r + 0.05, G.col.r + 0.01, 0.12, x, 3.49, G.col.z, 36); return m; };
  const colR = column(G.col.x), colL = column(-4.4); W.column = colR; W.occluders.push(colR, colL, roof);
  for (const x of [-4.2, -2.2, -0.2]) { B.cyl(clubTrim, 0.13, 0.13, 0.05, x, 3.535, -4.1, 20); E.cyl(glow('#ffdcae', 3), 0.095, 0.095, 0.012, x, 3.508, -4.1, 20); }
  const porchSpot = new THREE.SpotLight('#ffd3a0', 78, 15, 1.1, 0.7, 1.6);
  porchSpot.position.set(-1.8, 3.4, -4.1); porchSpot.target.position.set(-1.0, 0, -2.4); add(porchSpot); add(porchSpot.target);
  W.lightSources.push({ x: -2.2, z: -4.1, h: 3.5, i: 0.9 });

  // — cámara de seguridad (en la fachada, bajo el porche)
  const cam = new THREE.Group(); cam.position.copy(G.cam); { const cb = new Batch(), wh = pbr('#dcdcde', { roughness: 0.35 }); cb.add(wh, new THREE.CylinderGeometry(0.075, 0.075, 0.34, 20), M4(0, 0, 0, Math.PI / 2)); cb.box(wh, 0.18, 0.02, 0.42, 0, 0.085, 0.03); cb.add(TRIM, new THREE.CylinderGeometry(0.066, 0.066, 0.03, 20), M4(0, 0, 0.175, Math.PI / 2)); cb.add(GLASS, new THREE.SphereGeometry(0.04, 14, 8), M4(0, 0, 0.18, 0, 0, 0, 1, 1, 0.5)); cb.cyl(wh, 0.022, 0.022, 0.2, 0, 0.12, -0.1, 10); cb.build(cam); }
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), glow('#ff2b2b', 5)); led.position.set(0.045, -0.035, 0.19); cam.add(led);
  cam.lookAt(G.camAim); add(cam); W.cctv = cam; W.anim.push((t) => { led.visible = Math.floor(t * 1.5) % 2 === 0; });

  // — establecimiento próximo (donde trabaja Lucía): escaparate con interior real
  const shopW = new THREE.MeshLambertMaterial({ map: plaster('#8a7f74') }), wood = pbr('#5a3a25', { roughness: 0.6 }), inWall = pbr('#d8c4a2', { emissive: '#8a5a2c', emissiveIntensity: 0.55 }), inWood = pbr('#7a5031', { emissive: '#4a2810', emissiveIntensity: 0.5 });
  const sx0 = 5.6, sx1 = 15.2; B.box(shopW, 0.72, 3.2, 0.5, sx0 + 0.36, 1.75, -5.25, 3); B.box(shopW, 3.1, 3.2, 0.5, sx1 - 1.55, 1.75, -5.25, 3); B.box(shopW, 0.72, 3.2, 0.3, 8.03, 1.75, -5.15, 3); B.box(shopW, 9.6, 2.45, 8, 10.4, 4.42, -9, 3); B.box(shopW, 3.73, 0.62, 0.3, 10.24, 0.46, -5.15, 3); B.box(mats.stone, 9.8, 0.18, 0.4, 10.4, 5.72, -5.0);
  B.box(inWall, 9.4, 3, 0.1, 10.4, 1.7, -8.4); B.box(inWall, 0.1, 3, 3.4, 5.7, 1.7, -6.8); B.box(inWall, 0.1, 3, 3.4, 12.2, 1.7, -6.8); B.box(pbr('#8c7355', { roughness: 0.4, emissive: '#3a2410', emissiveIntensity: 0.6 }), 9.4, 0.05, 3.4, 10.4, 0.17, -6.8); B.box(inWall, 9.4, 0.06, 3.4, 10.4, 3.17, -6.8);
  B.box(inWood, 3.2, 1.05, 0.65, 10.2, 0.7, -7.3); B.box(pbr('#d9d2c4', { roughness: 0.3, emissive: '#5a4020', emissiveIntensity: 0.4 }), 3.3, 0.05, 0.75, 10.2, 1.25, -7.3);
  const goods = ['#b8452f', '#d39a3a', '#3f7a62', '#d8cfbd', '#3b5f8c', '#8c3a5a'].map((c) => pbr(c, { roughness: 0.6, emissive: c, emissiveIntensity: 0.32 }));
  for (const y of [1.55, 2.0, 2.45]) { B.box(inWood, 5.6, 0.04, 0.3, 9.4, y, -8.2); for (let x = 6.75; x < 12.1; x += rnd(0.13, 0.24)) { const h = rnd(0.14, 0.33); if (rand() < 0.5) B.cyl(pick(goods), 0.045, 0.05, h, x, y + 0.02 + h / 2, -8.18, 10); else B.box(pick(goods), 0.11, h, 0.16, x, y + 0.02 + h / 2, -8.2); } }
  for (const x of [9.2, 10.2, 11.2]) { B.cyl(TRIM, 0.008, 0.008, 0.7, x, 2.82, -7.1, 6); B.add(pbr('#1d2a33', { roughness: 0.4 }), new THREE.CylinderGeometry(0.05, 0.17, 0.16, 20), M4(x, 2.42, -7.1)); E.add(glow('#ffd59a', 2.4), new THREE.SphereGeometry(0.065, 12, 8), M4(x, 2.35, -7.1)); }
  for (const x of [8.4, 9.62, 10.86, 12.08]) B.box(wood, 0.08, 2.05, 0.1, x, 1.8, -5.03); for (const y of [0.8, 2.8]) B.box(wood, 3.76, 0.09, 0.1, 10.24, y, -5.03);
  for (const x of [6.3, 7.7]) B.box(wood, 0.09, 2.6, 0.12, x, 1.45, -5.03); B.box(wood, 1.5, 0.1, 0.12, 7.0, 2.75, -5.03); B.box(wood, 0.05, 2.45, 1.3, 7.64, 1.4, -5.68);
  const pane = new THREE.MeshStandardMaterial({ color: '#0a0f14', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.16 }); pane.userData.noCast = true; W.wetMats.push(pane); const pg = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 2), pane); pg.position.set(10.24, 1.8, -5.0); add(pg);
  const aw = new Batch(), awM = new THREE.MeshStandardMaterial({ map: canvasTex(256, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#e4ddcb' : '#8e2b2b'; c.fillRect(i * 32, 0, 32, 64); } }, { repeat: [3, 1] }), roughness: 0.9, side: THREE.DoubleSide }); aw.add(awM, new THREE.BoxGeometry(8.2, 0.03, 1.32), M4(8.9 + 0.6, 3.08, -4.35, 0.28)); const val = new THREE.PlaneGeometry(8.2, 0.24, 82, 1); { const p = val.attributes.position; for (let i = 0; i <= 82; i++) p.setY(82 + 1 + i, -0.1 - 0.05 * Math.abs(Math.sin(i * Math.PI / 4.1))); } aw.add(awM, val, M4(9.5, 2.8, -3.71)); aw.build(scene);
  const oM = new THREE.MeshBasicMaterial({ map: signTex('ABIERTO', { fg: '#fff0d4', glow: '#ff9a3c', tube: true, w: 512, h: 128, size: 90, weight: 600, blur: 16 }), transparent: true, toneMapped: false, depthWrite: false }); oM.color.setScalar(1.4); const openSign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.375), oM); openSign.position.set(10.24, 2.35, -4.96); add(openSign);
  const shopLight = new THREE.PointLight('#ffb870', 34, 13, 2); shopLight.position.set(8.5, 2.3, -3.5); add(shopLight);
  W.lightSources.push({ x: 8.5, z: -4.9, h: 1.8, i: 0.9 });

  // — edificios: viviendas sobre la tienda y a ambos lados; enfrente, bares y pisos
  CB.izq.box(walls[1], 40, 3.6, 8, -34, 1.8, -9, 4); CB.der.box(walls[3], 40, 3.6, 8, 35.2, 1.8, -9, 4);
  apartments(CB.der, mats, { x0: 5.6, x1: 15.2, z: -5.4, floors: 2, y0: 5.8, wall: walls[0] });
  apartments(CB.der, mats, { x0: 15.2, x1: 32, z: -5, floors: 4, wall: walls[4] }); apartments(CB.der, mats, { x0: 32, x1: 55, z: -5, floors: 3, wall: walls[2] });
  apartments(CB.izq, mats, { x0: -31, x1: -14, z: -5, floors: 4, wall: walls[2] }); apartments(CB.izq, mats, { x0: -54, x1: -31, z: -5, floors: 3, wall: walls[1] });
  [[-52, -36, 4, 0], [-36, -17, 3, 3], [-17, 1, 4, 2], [1, 18, 3, 4], [18, 37, 4, 1], [37, 54, 3, 0]].forEach(([x0, x1, f, w]) => { const Q = x1 <= 1 ? CB.frenteI : CB.frenteD; apartments(Q, mats, { x0, x1, z: 17, floors: f, dir: -1, wall: walls[w] }); Q.box(walls[w], x1 - x0, 3.6, 8, (x0 + x1) / 2, 1.8, 21, 4); });
  const shutM = new THREE.MeshStandardMaterial({ color: '#8d9094', map: mats.blind.map, roughness: 0.5, metalness: 0.4 });
  const bars = [['BAR LEVANTE', '#ff6a3c'], ['COPAS', '#4dffc0'], ['LA TERRETA', '#5c8bff'], ['TAPAS', '#ffcf4a'], ['KARAOKE', '#ff4fb8']];
  const barIn = new THREE.MeshBasicMaterial({ map: canvasTex(512, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6a3410'); g.addColorStop(0.45, '#e0913e'); g.addColorStop(1, '#5a2a10'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { c.fillStyle = pick(['#ffe2a8', '#7ad0a0', '#c23a2a', '#f7c25a', '#7a3a18']); c.fillRect(rnd(0, w), rnd(50, 74) + 36 * (i % 2), rnd(5, 10), rnd(16, 28)); } c.fillStyle = 'rgba(22,10,6,.92)'; for (let i = 0; i < 12; i++) { const x = rnd(0, w), y = rnd(130, 150); c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill(); c.fillRect(x - 21, y + 12, 42, 130); } c.fillStyle = '#1a0d08'; for (const x of [0, 168, 340, 504]) c.fillRect(x, 0, 9, h); c.fillRect(0, 0, w, 9); }), color: new THREE.Color(0.95, 0.95, 0.95) });
  bars.forEach(([t, c], i) => { const x = -22 + i * 11; E.add(barIn, new THREE.PlaneGeometry(4.6, 2.3), M4(x, 1.4, 16.96, 0, Math.PI)); B.box(clubTrim, 5, 0.8, 0.14, x, 3.0, 16.95); const m = new THREE.MeshBasicMaterial({ map: signTex(t, { fg: '#fff', glow: c, tube: true, w: 512, h: 128, size: 84, weight: 600, blur: 14 }), transparent: true, depthWrite: false, toneMapped: false }); m.color.setScalar(1.3); const s = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), m); s.position.set(x, 3.0, 16.86); s.rotation.y = Math.PI; add(s); (W.mirror ||= []).push(s); B.box(shutM, 2.6, 2.6, 0.08, x + 5.4, 1.45, 16.97, 0.8); });
  for (const x of [18.5, 24, 30.5, -17, -22.5, -29]) B.box(shutM, 3, 2.7, 0.08, x, 1.5, -4.97, 0.8);

  // — mobiliario urbano
  const halo = radial(255, 255, 255);
  const lamp1 = makeLamp(11.5, -0.55, 130, halo); add(lamp1.g); add(lamp1.spot); add(lamp1.spot.target);
  const lamp2 = makeLamp(-10.5, -0.55, 110, halo); add(lamp2.g); /* la farola lejana solo brilla (sin foco): una luz menos en cada píxel */
  for (const x of [-34, 34]) add(makeLamp(x, -0.55, 0, halo).g);
  W.occluders.push(lamp1.pole, lamp2.pole); W.lamps.push(lamp1, lamp2);
  W.lightSources.push({ x: 12.6, z: -0.5, h: 6, i: 1.2 }, { x: -9.4, z: -0.5, h: 6, i: 1.2 });
  const palm1 = makePalm(5.2, 0.5), palm2 = makePalm(5.8, -0.35); palm1.g.position.set(-7.4, G.walkH, -0.9); palm2.g.position.set(14.4, G.walkH, -0.9); add(palm1.g); add(palm2.g); W.occluders.push(palm1.trunk, palm2.trunk);
  for (const x of [-7.4, 14.4]) { B.add(mats.stone, new THREE.TorusGeometry(0.55, 0.05, 6, 28), M4(x, G.walkH + 0.01, -0.9, Math.PI / 2)); B.cyl(pbr('#2a1f17', { roughness: 1 }), 0.54, 0.54, 0.02, x, G.walkH + 0.006, -0.9, 26); }
  const binM = pbr('#2d4636', { roughness: 0.5, metalness: 0.3 }); B.cyl(binM, 0.24, 0.21, 0.72, -5.7, G.walkH + 0.5, -0.7, 20); B.cyl(TRIM, 0.255, 0.255, 0.06, -5.7, G.walkH + 0.88, -0.7, 20); B.cyl(TRIM, 0.1, 0.1, 0.14, -5.7, G.walkH + 0.07, -0.7, 12);
  [['#c9a227', -20.2], ['#2a5d9a', -18.6], ['#3c6b3f', -17.0]].forEach(([c, x]) => { const m = pbr(c, { roughness: 0.55 }); B.add(m, extrude([[-0.62, 0.12], [0.62, 0.12], [0.7, 1.1], [0.6, 1.42, 0, 1.46], [-0.6, 1.42, -0.7, 1.1]], 1.1, 0.05), M4(x, 0, 1.0)); B.box(TRIM, 0.7, 0.12, 0.04, x, 1.18, 1.56); }); // contenedores de reciclaje
  const post = pbr('#c2a35a', { metalness: 0.85, roughness: 0.28 }), ropeM = pbr('#7a1326', { roughness: 0.8 }); // cola de la sala
  const px = [-7.4, -5.9, -4.95]; for (const x of px) { B.cyl(post, 0.022, 0.022, 0.95, x, G.walkH + 0.5, -4.1, 12); B.cyl(post, 0.15, 0.17, 0.035, x, G.walkH + 0.02, -4.1, 24); B.add(post, new THREE.SphereGeometry(0.045, 12, 10), M4(x, G.walkH + 1.0, -4.1)); }
  for (let i = 0; i < 2; i++) { const a = px[i], c = px[i + 1]; B.add(ropeM, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(a, G.walkH + 0.92, -4.1), new THREE.Vector3((a + c) / 2, G.walkH + 0.72, -4.1), new THREE.Vector3(c, G.walkH + 0.92, -4.1)]), 16, 0.02, 8)); }

  // — coches aparcados
  const cars = [makeCar('#3c4a5e', -6.5, 1.5), makeCar('#6e1f2b', 13.8, 1.5), makeCar('#c9ccd2', -13.2, 1.5, -1), makeCar('#20242c', 19.4, 1.5, -1), makeCar('#8b8f96', 3.5, 11.6, -1), makeCar('#274a43', -8.2, 11.6)];
  cars.forEach((c, i) => { add(c.g); if (i < 4) W.occluders.push(...c.prox); W.wetMats.push(c.g.userData.paint); }); W.wetMats.push(GLASS, mats.dark, RIMM, club);

  // — ambulancia (llega al final de la secuencia)
  const amb = new THREE.Group(), ab = new Batch(), white = pbr('#eef0f2', { roughness: 0.3 }), hv = pbr('#e8d92a', { roughness: 0.45 }), red = pbr('#c9252b', { roughness: 0.45 }); W.wetMats.push(white);
  ab.add(white, extrude([[-2.65, 0.45], [2.2, 0.45], [2.72, 0.5, 2.74, 0.85], [2.7, 1.15, 2.35, 1.25], [1.72, 2.1], [1.6, 2.32, 1.3, 2.36], [-2.5, 2.4], [-2.68, 2.38, -2.68, 2.2]], 2.0, 0.07)); ab.add(GLASS, extrude([[2.3, 1.3], [1.74, 2.08], [1.7, 2.04], [2.24, 1.27]], 1.8, 0.02)); for (const s of [1, -1]) { ab.add(GLASS, extrude([[2.08, 1.3], [1.6, 1.98], [1.02, 1.98], [1.02, 1.3]], 0.02, 0), M4(0, 0, s * 1.012)); ab.add(GLASS, new THREE.BoxGeometry(1.1, 0.5, 0.02), M4(-0.6, 1.75, s * 1.005)); for (let k = 0; k < 14; k++) ab.box(k % 2 ? hv : red, 0.36, 0.17, 0.012, -2.45 + k * 0.36, 0.98, s * 1.004); ab.box(red, 5.0, 0.05, 0.012, -0.1, 1.12, s * 1.004); }
  ab.box(TRIM, 0.1, 0.2, 1.9, 2.72, 0.55, 0); for (const s of [1, -1]) { ab.add(glow('#fff4d8', 3), new THREE.SphereGeometry(0.14, 12, 8), M4(2.62, 0.92, s * 0.75, 0, 0, 0, 0.5, 0.7, 1.1)); ab.box(TAIL, 0.03, 0.4, 0.14, -2.7, 1.2, s * 0.86); } for (const [x, z] of [[1.75, 0.9], [1.75, -0.9], [-1.7, 0.9], [-1.7, -0.9]]) wheel(ab, x, z, 0.37); ab.build(amb);
  const aT = new THREE.MeshBasicMaterial({ map: signTex('AMBULANCIA', { fg: '#c4161c', glow: 'transparent', w: 1024, h: 160, size: 120, blur: 0, weight: 800 }), transparent: true, color: '#9a9aa2' }); for (const s of [1, -1]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.375), aT); t.position.set(-0.6, 2.2, s * 1.012); if (s < 0) t.rotation.y = Math.PI; amb.add(t); }
  const bar = (z) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.5, 6, 12), glow('#2f7bff', 2.6)); m.rotation.x = Math.PI / 2; m.position.set(1.05, 2.5, z); return m; }, barA = bar(0.5), barB = bar(-0.5); amb.add(barA, barB);
  const ambL = new THREE.PointLight('#3a7bff', 0, 22, 2); ambL.position.set(1.05, 3.5, 0); amb.add(ambL);
  amb.position.set(-30, 0, 4.2); amb.visible = false; add(amb); W.ambulance = { g: amb, barA, barB, light: ambL };

  // — se funde todo y se crea el reflejo en el asfalto: copia invertida de lo que brilla, vista a través de la calzada semitransparente
  B.build(scene); for (const k in CB) CB[k].build(scene, { cast: false, receive: k === 'der' }); const lit = E.build(scene, { cast: false });
  const refl = new THREE.Group(); refl.scale.y = -1; const dim = (m, k) => { const c = m.clone(); c.color.multiplyScalar(k); c.side = THREE.DoubleSide; c.fog = true; return c; };
  for (const o of [...lit, ...(W.mirror || []), sign, openSign]) { const c = o.clone(true); c.traverse((x) => { if (x.isMesh) { x.material = dim(x.material, 0.85); x.castShadow = x.receiveShadow = false; } }); refl.add(c); }
  for (const x of [11.5, -10.5, -34, 34]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 5), new THREE.MeshBasicMaterial({ map: halo, color: new THREE.Color('#ffb066').multiplyScalar(1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.set(x + 1.1, 5.9, -0.55); refl.add(s); }
  const farM = new THREE.MeshBasicMaterial({ color: '#0a0910' }); for (const z of [-60, 77]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(400, 120), farM); p.rotation.x = -Math.PI / 2; p.position.set(0, -0.02, z); add(p); }
  add(refl); W.refl = refl; W.setReflections = (on) => { refl.visible = on; };

  // Mapa de reflejos del entorno (se genera una vez) para carrocerías, cristales y suelo mojado
  W.buildEnv = (renderer) => {
    const s = new THREE.Scene(), bx = (c, k, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
    s.background = new THREE.Color('#0c0d1c'); bx('#1c1830', 1, 60, 9, 1, 0, 3, -9); bx('#241c22', 1, 60, 13, 1, 0, 5, 16); bx('#15151b', 1, 60, 0.1, 40, 0, -2, 0); bx('#ff4fe0', 14, 6, 1, 0.2, -5, 4, -8); bx('#ffc27a', 7, 5, 2, 0.2, 7, 0.4, -8); bx('#ffc27a', 40, 1.2, 0.3, 0.8, 9, 6, -1); bx('#ffc27a', 40, 1.2, 0.3, 0.8, -11, 6, -1); for (let i = 0; i < 9; i++) bx(['#ffb060', '#ff7a4a', '#5a8bff', '#ffd08a'][i % 4], 3.2, 1.6, 1.6, 0.2, -18 + i * 4.4, 1 + (i * 37 % 5) * 1.5, 15);
    const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(s, 0.02).texture; pm.dispose(); for (const m of W.wetMats) { m.envMap = env; m.envMapIntensity = m === roadM ? 0.75 : m === pavM ? 0.3 : m === club ? 0.45 : m === pane ? 1.6 : 1.1; m.needsUpdate = true; } W.env = env;
  };
  W.setBright = (on) => { hemi.intensity = on ? 2.6 : 0.95; moon.intensity = on ? 2.0 : 0.85; skyU.b.value = on ? 1 : 0; scene.fog.density = on ? 0.005 : 0.0115; scene.fog.color.set(on ? '#33466e' : '#141327'); W.hill.material.color.set(on ? '#1b2742' : '#0b0a14'); };

  // ───────── CAPAS DIDÁCTICAS ─────────
  // Zona ciega: sombra proyectada en el suelo por la columna desde la cámara
  {
    const C = new THREE.Vector2(G.cam.x, G.cam.z), K = new THREE.Vector2(G.col.x, G.col.z);
    const d = K.clone().sub(C), dist = d.length(), th = Math.atan2(d.y, d.x), a = Math.asin(G.col.r / dist);
    const tang = Math.sqrt(dist * dist - G.col.r * G.col.r);
    const dirs = [th - a, th + a].map(t => new THREE.Vector2(Math.cos(t), Math.sin(t)));
    const far = dirs.map(v => { const s = v.y > 0 ? (0 - C.y) / v.y : 40; return C.clone().add(v.clone().multiplyScalar(Math.min(s, 40))); });
    const near = dirs.map(v => C.clone().add(v.clone().multiplyScalar(tang)));
    const pts = [near[0], far[0], far[1], near[1]];
    const shape = new THREE.Shape(pts.map(p => new THREE.Vector2(p.x, -p.y)));
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: '#ff2d55', transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    mesh.rotation.x = -Math.PI / 2; mesh.position.y = G.walkH + 0.012;
    const outline = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts.map(p => new THREE.Vector3(p.x, G.walkH + 0.02, p.y))), new THREE.LineBasicMaterial({ color: '#ff6b86', toneMapped: false }));
    const g = new THREE.Group(); g.add(mesh, outline);
    // centro de la zona para la etiqueta
    W.blindCenter = new THREE.Vector3((near[0].x + far[0].x + far[1].x + near[1].x) / 4 + 0.4, 1.2, (near[0].y + far[0].y + far[1].y + near[1].y) / 4);
    W.blindPoly = pts;
    g.visible = false; add(g); W.layers.blind = g;
  }
  // Cono de visión de la cámara
  {
    const cc = new THREE.PerspectiveCamera(62, 16 / 9, 0.1, 40);
    cc.position.copy(G.cam); cc.lookAt(G.camAim); cc.updateMatrixWorld();
    W.cctvCam = cc;
    const c2 = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => new THREE.Vector3(x, y, 0.9).unproject(cc));
    const pos = [];
    c2.forEach((p, i) => { pos.push(G.cam.x, G.cam.y, G.cam.z, p.x, p.y, p.z); const q = c2[(i + 1) % 4]; pos.push(p.x, p.y, p.z, q.x, q.y, q.z); });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#7ad7ff', transparent: true, opacity: 0.6, toneMapped: false }));
    lines.visible = false; add(lines); W.layers.fov = lines;
  }
  // Mapa de iluminación orientativo (se genera solo cuando se activa la capa)
  W.ensureLight = () => {
    if (W.layers.light) return;
    const X0 = -12, X1 = 17, Z0 = -5, Z1 = 7, S = 24, w = (X1 - X0) * S, h = (Z1 - Z0) * S;
    const tex = canvasTex(w, h, (c) => {
      const img = c.createImageData(w, h);
      let max = 0; const vals = new Float32Array(w * h);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const x = X0 + i / S, z = Z0 + j / S; let v = 0;
        for (const L of W.lightSources) { const d2 = (x - L.x) ** 2 + (z - L.z) ** 2; v += L.i * L.h * L.h / Math.pow(d2 + L.h * L.h, 1.5) * 10; }
        vals[j * w + i] = v; if (v > max) max = v;
      }
      const ramp = [[0, [20, 30, 110]], [0.25, [60, 70, 200]], [0.5, [150, 80, 200]], [0.75, [255, 150, 60]], [1, [255, 235, 140]]];
      for (let k = 0; k < vals.length; k++) {
        const t = Math.min(1, Math.sqrt(vals[k] / max)); let a = ramp[0], b = ramp[1];
        for (let r = 0; r < ramp.length - 1; r++) if (t >= ramp[r][0]) { a = ramp[r]; b = ramp[r + 1]; }
        const u = (t - a[0]) / (b[0] - a[0] || 1);
        img.data[k * 4] = a[1][0] + (b[1][0] - a[1][0]) * u; img.data[k * 4 + 1] = a[1][1] + (b[1][1] - a[1][1]) * u; img.data[k * 4 + 2] = a[1][2] + (b[1][2] - a[1][2]) * u; img.data[k * 4 + 3] = 150;
      }
      c.putImageData(img, 0, 0);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.position.set((X0 + X1) / 2, G.walkH + 0.02, (Z0 + Z1) / 2); m.visible = false; add(m); W.layers.light = m; m.updateMatrix(); m.matrixAutoUpdate = false;
  };
  // Anillo de impacto (aparece tras la caída)
  {
    const ring = new THREE.Group();
    const r1 = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.325, 56), new THREE.MeshBasicMaterial({ color: '#ff3d5a', transparent: true, opacity: 0.95, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }));
    r1.rotation.x = -Math.PI / 2;
    const r2 = r1.clone(); r2.material = r1.material.clone(); r2.scale.setScalar(1.8);
    ring.add(r1, r2); ring.position.copy(G.impact); ring.visible = false; add(ring);
    W.impactRing = { ring, r1, r2 };
  }

  // Objetos estáticos: sus matrices no se recalculan en cada frame (ahorro de CPU)
  W.freeze = () => {
    scene.updateMatrixWorld(true);
    const skip = new Set([W.ambulance.g, W.impactRing.ring]);
    scene.traverse((o) => { let p = o, dyn = false; while (p) { if (skip.has(p)) { dyn = true; break; } p = p.parent; } if (!dyn) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
  };
  W.update = (t) => { for (const f of W.anim) f(t); };
  return W;
}

// ───────────── puntos de interés (hotspots) ─────────────
export const HOTSPOTS = [
  { id: 'camara', icon: 'cctv', titulo: 'Cámara de seguridad', pos: [-2.9, 4.0, -4.6], tag: 'CASO + HIPÓTESIS', cam: 'cctv',
    txt: 'La grabación de seguridad muestra parte de la discusión y el momento de la caída, pero una columna impide observar con claridad los segundos anteriores al puñetazo. (CASO). La posición exacta de la cámara es una hipótesis de esta reconstrucción.',
    ask: 'Pedir la grabación íntegra y su cadena de custodia; proponer inspección ocular para comprobar qué tapa realmente la columna.' },
  { id: 'columna', icon: 'columna', titulo: 'La columna', pos: [0.7, 2.6, -3.38], tag: 'CASO + HIPÓTESIS', cam: 'columna',
    txt: 'El caso solo dice que una columna impide ver los segundos previos al puñetazo. Aquí es la columna del porche; su posición exacta es hipotética.',
    ask: 'Fotografías y planos del local; inspección ocular desde la posición de la cámara.' },
  { id: 'bordillo', icon: 'bordillo', titulo: 'El bordillo', pos: [3.4, 0.9, -0.05], tag: 'CASO', cam: 'impacto',
    txt: 'Daniel perdió el equilibrio, cayó hacia atrás y golpeó violentamente la cabeza contra el bordillo de la acera. (CASO). Altura de la acera ≈ 15 cm y su arista son estimaciones.',
    ask: 'Fotografías de la posición del bordillo y características de la acera; medidas; dinámica de la caída (pericial).' },
  { id: 'iluminacion', icon: 'luz', titulo: 'Iluminación', pos: [-2.2, 4.4, -4.5], tag: 'CASO + HIPÓTESIS', cam: 'iluminacion',
    txt: 'El vigilante aporta información sobre la iluminación. (CASO). Qué luces hay y su alcance es una hipótesis: activa «Mapa de luz» para ver una estimación orientativa.',
    ask: 'Inspección ocular nocturna y medición de iluminancia en el punto del enfrentamiento; luminarias públicas.' },
  { id: 'puerta', icon: 'puerta', titulo: 'Sala Eclipse', pos: [-2.2, 3.1, -5], tag: 'CASO', cam: 'entrada',
    txt: 'Discoteca de la zona de ocio de Alicante. Daniel y Alejandro coinciden a la salida. Durante la noche hubo comentarios y miradas entre ambos grupos de amigos.',
    ask: 'Testifical del personal, hoja de reclamaciones, aforo, alcohol servido, otras cámaras del interior.' },
  { id: 'tienda', icon: 'tienda', titulo: 'Establecimiento próximo', pos: [7.0, 3.5, -4.9], tag: 'CASO + HIPÓTESIS', cam: 'lucia',
    txt: 'Lucía Beltrán trabaja en un establecimiento próximo. Su situación exacta es una hipótesis (aquí, junto al local, con vista lateral).',
    ask: 'Cámaras de ese establecimiento (grabación complementaria) y comprobar su campo de visión.' },
  { id: 'enfrentamiento', icon: 'choque', titulo: 'Punto del enfrentamiento', pos: [3.4, 3.3, -2.3], tag: 'HIPÓTESIS', cam: 'pareja',
    txt: 'Lugar aproximado de la discusión y del golpe. El caso no fija distancias: la reconstrucción coloca a Alejandro junto a la fachada y a Daniel de espaldas a la calzada.',
    ask: 'Reconstrucción con intervinientes; declaración detallada de posiciones.' },
];
