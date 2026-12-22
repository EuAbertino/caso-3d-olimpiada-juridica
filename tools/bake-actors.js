// Esculpe los personajes con campos de distancia (SDF) y guarda las mallas en assets/<personaje>.bin.gz.
// Se ejecuta sin conexión (no lo carga la web):  tools/bake.sh
// Unidades: metros, para una persona de 1,82 m. +x = izquierda del personaje, +y arriba, +z hacia delante.
// Los brazos se esculpen en «A» (ARM_A) para que axila y mano no se fundan con el tronco.
'use strict';
const { sin, cos, sqrt, abs, min, max, floor, PI, atan2, exp } = Math;
const ARM_A = 0.42, SH_Y = 1.462, UP = 0.29, FO = 0.26;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const ell = (x, y, z, rx, ry, rz) => { const a = x / rx, b = y / ry, c = z / rz, k0 = sqrt(a * a + b * b + c * c); const d = x / (rx * rx), e = y / (ry * ry), f = z / (rz * rz), k1 = sqrt(d * d + e * e + f * f); return k1 < 1e-9 ? -min(rx, ry, rz) : k0 * (k0 - 1) / k1; };
const rc = (x, y, z, ax, ay, az, bx, by, bz, r1, r2) => { const px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az; const t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); const u = px - dx * t, v = py - dy * t, w = pz - dz * t; return sqrt(u * u + v * v + w * w) - (r1 + (r2 - r1) * t); };
const sph = (x, y, z, r) => sqrt(x * x + y * y + z * z) - r;
const rbox = (x, y, z, hx, hy, hz, r) => { const a = abs(x) - hx + r, b = abs(y) - hy + r, c = abs(z) - hz + r; const A = max(a, 0), B = max(b, 0), D = max(c, 0); return sqrt(A * A + B * B + D * D) + min(max(a, b, c), 0) - r; };
const hash = (i, j, k) => { let h = (i * 374761393 + j * 668265263 + k * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const noise = (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const L = (a, b, t) => a + (b - a) * t; return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w) * 2 - 1; };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const mc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// ───────────── mallado (surface nets) ─────────────
function mesh(f, b, h, grow) {
  const nx = Math.ceil((b[3] - b[0]) / h) + 1, ny = Math.ceil((b[4] - b[1]) / h) + 1, nz = Math.ceil((b[5] - b[2]) / h) + 1;
  const G = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), S = 4, lim = S * h * 0.87 * 1.6 + 0.012;
  for (let k0 = 0; k0 < nz; k0 += S) for (let j0 = 0; j0 < ny; j0 += S) for (let i0 = 0; i0 < nx; i0 += S) {
    const c = f(b[0] + (i0 + S / 2) * h, b[1] + (j0 + S / 2) * h, b[2] + (k0 + S / 2) * h), skip = abs(c) > lim;
    for (let k = k0; k < min(nz, k0 + S); k++) for (let j = j0; j < min(ny, j0 + S); j++) for (let i = i0; i < min(nx, i0 + S); i++) G[id(i, j, k)] = skip ? c : f(b[0] + i * h, b[1] + j * h, b[2] + k * h);
  }
  const V = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], I = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const g = new Float64Array(8), e = 0.0025;
  const grad = (x, y, z) => { const a = f(x + e, y, z) - f(x - e, y, z), c = f(x, y + e, z) - f(x, y - e, z), d = f(x, y, z + e) - f(x, y, z - e), l = sqrt(a * a + c * c + d * d) || 1; return [a / l, c / l, d / l]; };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let c = 0; c < 8; c++) { g[c] = G[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]; if (g[c] < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, c] of E) { if ((g[a] < 0) === (g[c] < 0)) continue; const t = g[a] / (g[a] - g[c]); x += mix(a & 1, c & 1, t); y += mix((a >> 1) & 1, (c >> 1) & 1, t); z += mix(a >> 2, c >> 2, t); n++; }
    x = b[0] + (i + x / n) * h; y = b[1] + (j + y / n) * h; z = b[2] + (k + z / n) * h;
    let nn = grad(x, y, z);
    for (let q = 0; q < 2; q++) { const d = clamp(f(x, y, z), -h * 0.6, h * 0.6); x -= nn[0] * d; y -= nn[1] * d; z -= nn[2] * d; nn = grad(x, y, z); }
    V[id(i, j, k)] = P.length / 3; P.push(x, y, z); N.push(nn[0], nn[1], nn[2]);
  }
  const quad = (a, b2, c, d, fl) => { if (a < 0 || b2 < 0 || c < 0 || d < 0) return; if (fl) I.push(a, b2, c, a, c, d); else I.push(a, c, b2, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = G[id(i, j, k)] < 0;
    if (s !== G[id(i + 1, j, k)] < 0) quad(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j, k)], V[id(i, j - 1, k)], s);
    if (s !== G[id(i, j + 1, k)] < 0) quad(V[id(i - 1, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], V[id(i, j, k - 1)], s);
    if (s !== G[id(i, j, k + 1)] < 0) quad(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i, j, k)], V[id(i - 1, j, k)], s);
  }
  return { P, N, I };
}

// ───────────── anatomía ─────────────
const CA = cos(ARM_A), SA = sin(ARM_A);
function anatomy(S) {
  const { sw, hw, bulk, fem } = S, JX = 0.171 * sw;
  const b = bulk;
  const torso = (x, y, z) => {
    const a = abs(x);
    let d = ell(x, y - 1.29, z + 0.004, 0.147 * sw * b, 0.2, 0.108 * b);
    d = smin(d, rc(a, y, z, 0.05, 1.425, -0.012, 0.128 * sw, 1.442, -0.014, 0.06 * b, 0.042 * b), 0.06);
    if (fem) d = smin(d, ell(a - 0.068, y - 1.29, z - 0.078, 0.06, 0.058, 0.056), 0.03); else d = smin(d, ell(a - 0.066 * sw, y - 1.345, z - 0.068 * b, 0.078, 0.052, 0.04), 0.04);
    d = smin(d, ell(x, y - 1.1, z - (b > 1.08 ? 0.012 : 0), (fem ? 0.112 : 0.133) * hw * b, 0.18, (fem ? 0.088 : 0.096) * b * b), 0.07);
    d = smin(d, ell(x, y - 0.95, z + 0.004, (fem ? 0.168 : 0.156) * hw, 0.115, 0.108), 0.07);
    d = smin(d, ell(a - 0.07, y - 0.905, z + 0.058, 0.082 * hw, 0.085, 0.072), 0.04);
    d = smin(d, rc(a, y, z, 0.0, 1.545, -0.028, 0.125 * sw, 1.468, -0.026, 0.043, 0.032 * b), 0.045);
    return d;
  };
  const neck = (x, y, z) => rc(x, y, z, 0, 1.44, -0.02, 0, 1.65, 0.002, (fem ? 0.05 : 0.058) * (0.5 + b / 2), (fem ? 0.044 : 0.053) * (0.5 + b / 2));
  // coordenadas locales del brazo colgando (q): s = +1 izquierda
  const armQ = (x, y, s) => { const dx = x - s * JX, dy = y - SH_Y; return [s * (dx * CA + dy * s * SA), -dx * s * SA + dy * CA]; };
  const am = (fem ? 0.84 : 1) * b;
  const armL = (qx, qy, z) => {
    let d = rc(qx, qy, z, 0, 0, 0, 0, -UP, 0, 0.046 * am, 0.036 * am);
    d = smin(d, ell(qx + 0.002, qy + 0.045, z, 0.049 * am, 0.085, 0.053 * am), 0.03);
    d = smin(d, ell(qx, qy + 0.15, z - 0.012, 0.038 * am, 0.085, 0.041 * am), 0.02);
    d = smin(d, ell(qx, qy + 0.17, z + 0.014, 0.036 * am, 0.09, 0.036 * am), 0.02);
    d = smin(d, rc(qx, qy, z, 0, -UP, 0, 0, -UP - FO - 0.03, 0.004, 0.036 * am, 0.0245 * am), 0.025);
    d = smin(d, ell(qx - 0.004, qy + UP + 0.075, z, 0.04 * am, 0.085, 0.041 * am), 0.02);
    return d;
  };
  const leg = (a, y, z) => {
    const L = 0.095 * hw, k = (fem ? 0.96 : 1) * (0.4 + 0.6 * b);
    let d = rc(a, y, z, L, 0.9, 0, 0.093, 0.49, 0.004, 0.084 * k * hw, 0.052 * k);
    d = smin(d, ell(a - L - 0.004, y - 0.71, z - 0.016, 0.077 * k, 0.19, 0.076 * k), 0.03);
    d = smin(d, sph(a - 0.093, y - 0.495, z - 0.012, (fem ? 0.044 : 0.047) * k), 0.03);
    d = smin(d, rc(a, y, z, 0.093, 0.48, 0, 0.092, 0.075, -0.012, 0.046 * k, 0.031 * k), 0.03);
    d = smin(d, ell(a - 0.095, y - 0.335, z + 0.026, 0.05 * k, 0.115, 0.048 * k), 0.025);
    return d;
  };
  return { torso, neck, armQ, armL, leg, JX };
}

// ───────────── vestuario ─────────────
function dress(S) {
  const A = anatomy(S), P = [], { sw, hw, bulk: b, fem } = S;
  const skin = hex(S.skin), blush = mc(skin, [0.8, 0.32, 0.26], 0.22);
  const skinCol = (x, y, z) => { const t = noise(x * 60, y * 60, z * 60) * 0.03; return [skin[0] * (1 + t), skin[1] * (1 + t), skin[2] * (1 + t), 0.56]; };
  const top = hex(S.top), top2 = hex(S.top2 || S.top), sl = S.sleeve, hem = S.hem || 0.9, ease = S.ease || 0.013;
  const ridge = (x, y, z) => { const n = noise(x, y, z) / 0.34; return exp(-n * n); };
  const folds = (x, y, z, th) => { // pliegues de tela
    const wa = ss(1.24, 1.08, y) * ss(0.86, 0.96, y), arm = ss(0.14, 0.2, abs(x)) * ss(1.2, 1.35, y);
    const sx = x > 0 ? 1 : -1, dg = y * 0.8 + abs(x) * 0.6;
    return -0.005 * wa * ridge(th * 0.8 + 4, y * 10 + 0.8 * sin(th * 2 + sx), 2.5) - 0.006 * arm * ridge(z * 6, dg * 12, sx * 3) - 0.0055 * ss(1.0, 1.12, y) * ss(1.42, 1.3, y) * ridge(x * 5, (y - abs(x) * 0.9) * 7, z * 4 + 5) + 0.0035 * noise(x * 11, y * 8, z * 11) + 0.0012 * noise(x * 40, y * 26, z * 40) + 0.003;
  };
  const sleeve = (x, y, z, s) => {
    const q = A.armQ(x, y, s), t = -q[1], loose = sl > 0.3 ? 0.012 + 0.008 * ss(0.2, 0.5, t) : 0.011 + 0.014 * ss(0.02, sl, t);
    let d = A.armL(q[0], q[1], z) - loose * (S.loose || 1);
    const el = exp(-(((t - UP) / 0.07) ** 2)); const an = atan2(z, q[0]); d -= (sl > 0.3 ? 0.007 : 0.003) * (0.35 + 0.65 * el) * ridge(an * 0.7 + s, t * 15 + 0.6 * sin(an + s), 7) - 0.002;
    if (sl > 0.4) { const cu = ss(sl - 0.05, sl - 0.035, t); d += 0.006 * cu - 0.007 * ss(sl - 0.14, sl - 0.05, t) * (1 - cu) * ridge(an * 0.7, t * 18, 3); }
    return smax(d, t - sl - 0.003 * sin(atan2(z, q[0]) * 2), 0.014);
  };
  const shirt = (x, y, z, ring) => {
    const th = atan2(z, x), t0 = A.torso(x, y, z);
    const w = mix((fem ? 0.128 : 0.146) * sw * b, (fem ? 0.158 : 0.15) * hw * b, ss(1.25, 0.95, y)), dp = mix(0.108, 0.114, ss(1.2, 0.95, y)) * b;
    const tube = max((sqrt((x / w) ** 2 + ((z - 0.002) / dp) ** 2) - 1) * min(w, dp), y - 1.33);
    let d = smin(t0 - ease, tube - ease * 0.5, 0.05) + folds(x, y, z, th);
    d = smin(d, min(sleeve(x, y, z, 1), sleeve(x, y, z, -1)), 0.03);
    d = smax(d, hem + 0.006 * sin(th * 3) + 0.01 * z / 0.1 - y, 0.016);
    if (S.hood) { d = smin(d, ell(x, y - 1.485, z + 0.085, 0.105, 0.05, 0.05) + 0.004 * noise(x * 30, y * 30, z * 30), 0.02); d = smin(d, sqrt((sqrt(x * x + (z + 0.012) ** 2) - 0.082) ** 2 + (y - 1.505 + z * 0.35) ** 2) - 0.02, 0.02); }
    const nk = rc(x, y, z, 0, 1.43, -0.018, 0, 1.72, 0.01, 0.058 + (S.neckW || 0.008), 0.075) - (S.vneck ? 0.02 * ss(-0.02, 0.1, z) : 0) + (S.collar ? 0.03 * ss(0.01, -0.06, z) : 0); // con cuello camisero, la espalda sube hasta la nuca
    if (ring) return sqrt(nk * nk + (d + 0.004) ** 2) - (S.dress ? 0.0065 : 0.009); // ribete del escote: sigue la curva del corte
    return smax(d, -nk, 0.01);
  };
  const shirtCol = (x, y, z) => {
    let c = top; const q = A.armQ(x, y, x > 0 ? 1 : -1), t = -q[1], n = noise(x * 90, y * 90, z * 90) * 0.05 + noise(x * 8, y * 8, z * 8) * 0.05;
    if (S.stripe && abs(x) < 0.4) { const v = y > 1.0 && ((y * 22) % 1) < 0.28; if (v) c = top2; }
    if (S.placket && z > 0.05 && abs(x) < 0.012) c = mc(top, [0.4, 0.4, 0.45], 0.25);
    if (S.zip && z > 0.05 && abs(x) < 0.007) c = [0.35, 0.36, 0.4];
    if (t > sl - 0.018 && abs(x) > 0.2) c = mc(c, [0, 0, 0], 0.14);
    if (y < hem + 0.022) c = mc(c, [0, 0, 0], 0.14);
    return [c[0] * (1 + n), c[1] * (1 + n), c[2] * (1 + n), S.topR || 0.9];
  };
  const bot = hex(S.bottom), fit = S.fit || 0;
  const pants = (x, y, z) => {
    const f = (s) => { const a = x * s; let d = smin(A.leg(a, y, z) - 0.009, rc(a, y, z, 0.095 * hw, 0.86, 0, 0.093, 0.06, -0.004, 0.08 + fit, 0.05 + fit), 0.03); const kn = exp(-(((y - 0.49) / 0.075) ** 2)), an = ss(0.24, 0.1, y); const th = atan2(z, a - 0.094); d += -0.008 * kn * ridge(th * 0.7, y * 15 + 0.7 * sin(th), s * 4) - 0.01 * an * ridge(th * 0.6 + 2, y * 18 + 0.5 * sin(th * 2), s * 5) - 0.004 * ridge(th * 1.2, y * 6, s * 7) * ss(0.3, 0.5, y) + 0.003 * noise(x * 14, y * 7, z * 14) + 0.003; return d; };
    let d = smin(f(1), f(-1), 0.02);
    d = smin(d, smax(A.torso(x, y, z) - 0.009, 0.84 - y, 0.03), 0.03) + 0.004 * ss(0.8, 0.9, y) * ss(0.98, 0.9, y) * sin(abs(x) * 90 + y * 70);
    d += 0.014 * ss(0.885, 0.95, y); // la cintura queda holgada bajo la camisa
    return smax(smax(d, y - 1.0, 0.004), 0.062 - y, 0.014);
  };
  const pantsCol = (x, y, z) => {
    let c = bot; const n = noise(x * 110, y * 45, z * 110) * (S.denim ? 0.16 : 0.06);
    if (S.denim) c = mc(c, [0.55, 0.64, 0.78], 0.26 * ss(0.03, 0.07, z) * (exp(-(((y - 0.68) / 0.12) ** 2)) + 0.8 * exp(-(((y - 0.48) / 0.05) ** 2))));
    const out = abs(abs(x) - 0.095); if (z < 0.012 && z > -0.012 && out > 0.045) c = mc(c, [0, 0, 0], 0.18);
    return [c[0] * (1 + n), c[1] * (1 + n), c[2] * (1 + n), 0.88];
  };
  const shoeC = hex(S.shoes), soleC = hex(S.sole || '#e6e4de');
  const shoe = (x, y, z) => {
    const a = abs(x) - 0.095, tw = a - (z - 0.03) * 0.09;
    let d = ell(tw, y - 0.036, z - 0.048, 0.046, 0.05, 0.138);
    d = smin(d, ell(tw - 0.002, y - 0.03, z - 0.115, 0.047, 0.036, 0.062), 0.03);
    d = smin(d, rc(a, y, z, 0, 0.04, -0.03, 0, 0.1 + (S.boot || 0), -0.012, 0.044, 0.041), 0.03);
    d = smax(d, y - 0.1 - (S.boot || 0) - 0.12 * -z * 0.3, 0.006);
    const sole = max(ell(tw, (y - 0.012) * 0.35, z - 0.046, 0.0515, 0.05, 0.146), abs(y - 0.0125) - 0.0125);
    return min(smax(d, 0.012 - y, 0.004), sole);
  };
  const shoeCol = (x, y, z) => { if (y < 0.026) return [...soleC, 0.7]; let c = shoeC; if (z > 0.03 && z < 0.105 && abs(abs(x) - 0.095 - (z - 0.03) * 0.09) < 0.017 && y > 0.05) c = mc(c, soleC, ((z * 90) % 1) > 0.5 ? 0.75 : 0.1); return [...c, S.shoeR || 0.55]; };

  const add = (k, f, b2, h, col) => P.push({ k, f, b: b2, h, col });
  const armB = [-0.62, 0.95, -0.12, 0.62, 1.56, 0.14];
  // piel: cuello/escote y brazos por debajo de la manga
  const open = S.dress ? 0.15 : 0.1;
  add('body', (x, y, z) => smax(smin(A.torso(x, y, z), A.neck(x, y, z), 0.035), max(sqrt(x * x + z * z) - open, (S.dress ? 1.33 : 1.42) - y), 0.004), [-0.18, 1.3, -0.14, 0.18, 1.7, 0.14], 0.0115, skinCol);
  const armSkin = (x, y, z) => { const s = x > 0 ? 1 : -1, q = A.armQ(x, y, s); return max(A.armL(q[0], q[1], z), (sl - 0.035) + q[1], -q[1] - (UP + FO + 0.02)); };
  if (sl < 0.5) add('body', armSkin, armB, 0.0115, skinCol);
  if (S.dress) {
    const skirt = (x, y, z) => { const u = clamp((1.06 - y) / 0.5, 0, 1), th = atan2(z, x), w = mix(0.125, 0.225, u ** 0.8) * hw, dp = mix(0.098, 0.185, u ** 0.8), wv = 0.016 * u * sin(th * 9 + 1.5 * sin(th * 2)); return smax(smax((sqrt((x / w) ** 2 + (z / dp) ** 2) - 1) * min(w, dp) * 0.92 - wv - 0.008, y - 1.08, 0.02), 0.585 - y, 0.014); };
    add('skirt', (x, y, z) => smin(skirt(x, y, z), smax(shirt(x, y, z), 1.0 - y, 0.01), 0.03), [-0.42, 0.55, -0.26, 0.42, 1.56, 0.26], 0.0145, (x, y, z) => { const n = noise(x * 60, y * 60, z * 60) * 0.05; const belt = y > 1.05 && y < 1.085; const c = belt ? mc(top, [0, 0, 0], 0.55) : top; return [c[0] * (1 + n), c[1] * (1 + n), c[2] * (1 + n), 0.6]; });
    add('body', (x, y, z) => max(A.leg(abs(x), y, z), y - 0.7, 0.05 - y), [-0.2, 0.02, -0.14, 0.2, 0.74, 0.14], 0.011, skinCol);
  } else {
    add('body', shirt, [-0.62, 0.84, -0.2, 0.62, 1.58, 0.2], 0.0152, shirtCol);
    add('body', pants, [-0.26, 0.04, -0.2, 0.26, 1.03, 0.2], 0.0158, pantsCol);
  }
  add('body', shoe, [-0.18, -0.01, -0.13, 0.18, 0.2, 0.22], 0.0105, shoeCol);
  if (!S.collar) add('body', (x, y, z) => shirt(x, y, z, true), [-0.16, 1.33, -0.16, 0.16, 1.6, 0.17], 0.0062, (x, y, z) => { const c = shirtCol(x, y, z); return [c[0] * 0.94, c[1] * 0.94, c[2] * 0.94, c[3]]; });
  if (S.collar) add('body', (x, y, z) => { const r = sqrt(x * x + (z + 0.012) ** 2), yy = y - 1.512 + z * 0.42, open2 = z > 0.02 ? abs(x) - 0.014 - (0.03 - yy) * 0.35 : 1; let d = abs(r - 0.073 - max(0, -yy) * 0.45) - 0.0055; d = smax(d, abs(yy) - 0.026, 0.006); return smax(d, -open2, 0.006); }, [-0.13, 1.42, -0.13, 0.13, 1.6, 0.13], 0.0045, shirtCol);
  if (S.vest) { const v = hex(S.vest); add('body', (x, y, z) => { let d = shirt(x, y, z) - 0.011; d = smax(d, 0.96 - y, 0.012); d = smax(d, abs(x) - 0.158 * sw + 0.02 * ss(1.3, 1.45, y), 0.012); d = smax(d, y - 1.5, 0.012); d = smax(d, -max(rc(x, y, z, 0, 1.3, 0.12, 0, 1.6, 0.06, 0.03, 0.1), -z), 0.006); return smax(d, -(rc(x, y, z, 0, 1.43, -0.018, 0, 1.72, 0.01, 0.08, 0.09)), 0.005); }, [-0.24, 0.93, -0.22, 0.24, 1.55, 0.24], 0.012, (x, y, z) => { const band = (abs(y - 1.07) < 0.026 || abs(y - 1.21) < 0.026 || (y > 1.21 && abs(abs(x) - 0.095) < 0.024)); if (z > 0 && abs(x) < 0.006) return [0.15, 0.16, 0.1, 0.6]; return band ? [0.93, 0.95, 0.96, 0.25] : [...v, 0.75]; }); }
  if (S.apron) { const v = hex(S.apron); add('skirt', (x, y, z) => { const u = ss(1.0, 0.6, y); let d = smin(shirt(x, y, z), min(pants(x, y, z), smax((sqrt((x / (0.165 + 0.02 * u)) ** 2 + (z / (0.118 + 0.03 * u)) ** 2) - 1) * 0.12, y - 1.02, 0.01)), 0.05) - 0.01 + 0.003 * sin(x * 60) * u; d = smax(d, 0.62 - y, 0.01); d = smax(d, y - 1.33, 0.01); d = smax(d, abs(x) - mix(0.17, 0.1, ss(1.02, 1.12, y)), 0.012); return smax(d, 0.02 - z, 0.006); }, [-0.2, 0.58, -0.02, 0.2, 1.36, 0.22], 0.011, (x, y, z) => { const pk = abs(x) < 0.09 && y > 0.8 && y < 0.95 && (abs(y - 0.95) < 0.012 || abs(abs(x) - 0.09) < 0.01); const c = pk ? mc(v, [0, 0, 0], 0.35) : v; const n = noise(x * 80, y * 80, 1) * 0.06; return [c[0] * (1 + n), c[1] * (1 + n), c[2] * (1 + n), 0.92]; }); }
  // campo completo para la oclusión ambiental
  const full = (x, y, z) => { let d = min(shirt(x, y, z), S.dress ? A.leg(abs(x), y, z) : pants(x, y, z), shoe(x, y, z), A.neck(x, y, z)); const q = A.armQ(x, y, x > 0 ? 1 : -1); d = min(d, A.armL(q[0], q[1], z)); if (S.dress) d = min(d, P.find((p) => p.k === 'skirt').f(x, y, z)); return min(d, ell(x, y - 1.7, z, 0.075, 0.12, 0.095)); };
  return { parts: P, full, A };
}

// ───────────── cabeza (origen = hueso de la cabeza, y = 1,60) ─────────────
function headParts(S) {
  const fem = S.fem, skin = hex(S.skin), hairC = hex(S.hair), jw = (fem ? 0.9 : 1) * (S.jaw || 1), P = [];
  const cran = (x, y, z) => smin(ell(x, y - 0.135, z + 0.012, 0.0755, 0.086, 0.097), ell(x, y - 0.118, z - 0.03, 0.064, 0.066, 0.062), 0.03);
  const lipU = (x, y, z) => ell(x, y - 0.0372 + abs(x) * 0.09 - 0.0018 * exp(-((abs(x) - 0.007) ** 2) / 4e-5), z - 0.0885 + x * x * 13, 0.0262, fem ? 0.0058 : 0.0046, 0.0095);
  const lipL = (x, y, z) => ell(x, y - 0.0275 - abs(x) * 0.05, z - 0.0865 + x * x * 13, 0.0225, fem ? 0.0068 : 0.0058, 0.0095);
  const face = (x, y, z) => {
    const a = abs(x);
    let d = cran(x, y, z);
    d = smin(d, ell(x, y - 0.074, z - 0.02, 0.0615 * jw, 0.082, 0.066), 0.02);
    d = smin(d, rc(a, y, z, 0.05 * jw, 0.045, -0.006, 0.016, 0.003, 0.064, 0.018, 0.0185), 0.035);
    d = smin(d, sph(x, y - 0.0015, z - 0.0745, fem ? 0.0155 : 0.0185), 0.02);
    d = smin(d, ell(a - 0.041, y - 0.078, z - 0.052, 0.025, 0.021, 0.022), 0.035);
    d = smin(d, ell(a - 0.034 * jw, y - 0.045, z - 0.046, 0.026, 0.034, 0.029), 0.035);
    d = smin(d, rc(a, y, z, 0.01, 0.1255, 0.0815, 0.046, 0.1235, 0.0615, fem ? 0.0095 : 0.0115, 0.009), 0.016);
    d = smax(d, -ell(a - 0.0312, y - 0.1045, z - 0.0945, 0.0205, 0.0115, 0.0135), 0.014);
    // nariz
    d = smin(d, rc(x, y, z, 0, 0.115, 0.0835, 0, 0.069, 0.1055, 0.0062, fem ? 0.0088 : 0.0102), 0.012);
    d = smin(d, sph(x, y - 0.0655, z - 0.106, fem ? 0.0092 : 0.0108), 0.007);
    d = smin(d, ell(a - 0.0115, y - 0.0615, z - 0.0965, 0.0072, 0.0068, 0.0098), 0.006);
    d = smax(d, -ell(a - 0.0062, y - 0.0555, z - 0.1035, 0.0036, 0.004, 0.0055), 0.003);
    // boca
    d = smin(d, ell(x, y - 0.034, z - 0.057, 0.034 * jw, 0.027, 0.031), 0.02);
    d = smin(d, lipU(x, y, z), 0.006); d = smin(d, lipL(x, y, z), 0.006);
    d = smax(d, -max(sqrt((y - 0.0322 + a * 0.03) ** 2 + (z - 0.1 + a * a * 13) ** 2) - 0.0032, a - 0.023), 0.005);
    // orejas
    const ex = a - 0.0765 - (y - 0.09) * 0.12, ey = y - 0.093, ez = z + 0.012 + (y - 0.09) * 0.18;
    let e = ell(ex, ey, ez, 0.0085, 0.031, 0.0185); e = smax(e, -ell(ex - 0.0085, ey - 0.002, ez - 0.002, 0.0062, 0.02, 0.0105), 0.004); d = smin(d, e, 0.007);
    // base del cráneo y cuello (queda dentro del cuello del cuerpo)
    d = smin(d, rc(x, y, z, 0, 0.0, -0.022, 0, 0.09, -0.03, 0.045, 0.055), 0.03);
    return smax(d, -0.03 - y, 0.01);
  };
  const st = S.hairStyle, lipC = fem ? [0.7, 0.24, 0.27] : mc(skin, [0.55, 0.2, 0.18], 0.5), beard = S.beard || 0;
  const hl = (x, y, z) => { // >0 dentro de la zona con pelo
    const a = abs(x), top = y - 0.176 + 0.7 * a * a + 0.004 * exp(-((a / 0.012) ** 2)) + 0.45 * max(0, 0.02 - z) + 0.003 * noise(x * 60, 1, 2);
    const low = z > -0.004 ? 0.082 : mix(0.09, 0.026, ss(-0.004, -0.06, z)), side = min(y - low, (0.026 + 0.5 * max(0, y - 0.13) - z) * 0.9);
    return smax(top, side, 0.02) - 0.002 * noise(x * 120, 3, z * 120);
  };
  const faceCol = (x, y, z) => {
    const a = abs(x); let c = skin, r = 0.52; const n = noise(x * 150, y * 150, z * 150) * 0.022;
    c = mc(c, [0.78, 0.33, 0.27], 0.2 * exp(-((a - 0.042) ** 2 + (y - 0.075) ** 2) / 3e-4) * ss(0.02, 0.06, z) + 0.2 * exp(-(a * a + (y - 0.064) ** 2) / 1.5e-4) * ss(0.08, 0.1, z));
    c = mc(c, [c[0] * 0.62, c[1] * 0.52, c[2] * 0.52], 0.5 * exp(-((a - 0.0312) ** 2 / 3e-4 + (y - 0.1045) ** 2 / 1.1e-4)) * ss(0.05, 0.07, z));
    const lp = min(lipU(x, y, z), lipL(x, y, z)); if (z > 0.06) { c = mc(c, lipC, ss(0.0024, -0.001, lp) * 0.85); if (abs(y - 0.0322 + a * 0.03) < 0.0022 && a < 0.022) c = mc(c, [0.2, 0.06, 0.06], 0.75); if (lp < 0.001) r = 0.4; }
    const by = y - 0.1265 - 0.006 * sin((a - 0.012) * 62) , bw = a > 0.011 && a < 0.051 && z > 0.04; if (bw) c = mc(c, mc(hairC, [0, 0, 0], 0.2), ss(fem ? 0.0046 : 0.0064, 0.0005, abs(by)) * (fem ? 0.8 : 0.92));
    if (beard) { const m = ss(0.062, 0.046, y) * ss(-0.02, 0.01, z) + ss(0.055, 0.047, y) * ss(0.07, 0.085, z); c = mc(c, mc(hairC, skin, 0.15), beard * clamp(m, 0, 1) * ss(0.0, 0.004, lp) * (0.8 + 0.2 * noise(x * 300, y * 300, z * 300))); }
    if (st === 'buzz' || st === 'bald') { const m = ss(-0.002, 0.004, hl(x, y, z)) * (st === 'bald' ? 0.22 : 0.92); c = mc(c, hairC, m); if (m > 0.5) r = 0.9; }
    if (z > 0.095 && abs(a - 0.0062) < 0.004 && abs(y - 0.0555) < 0.004) c = mc(c, [0.15, 0.05, 0.05], 0.7);
    return [c[0] * (1 + n), c[1] * (1 + n), c[2] * (1 + n), r];
  };
  P.push({ k: 'head', f: face, b: [-0.1, -0.045, -0.13, 0.1, 0.24, 0.125], h: 0.0048, col: faceCol });
  if (st !== 'bald' && st !== 'buzz') {
    const strand = (x, y, z, f) => { const th = atan2(x, z + 0.012); return 0.0021 * sin(th * f + 5 * noise(x * 25, y * 25, z * 25)) + 0.0035 * noise(x * 45, y * 14, z * 45) + 0.0016 * noise(x * 130, y * 30, z * 130); };
    const hair = (x, y, z) => {
      const a = abs(x), vol = (st === 'short' ? 0.004 + 0.015 * ss(0.12, 0.2, y) : st === 'fringe' ? 0.006 + 0.019 * ss(0.12, 0.2, y) * ss(-0.1, 0.05, z) : 0.012) * mix(0.25, 1, ss(-0.004, 0.026, hl(x, y, z)));
      let d = cran(x, y, z) - vol; d = smax(d, -(hl(x, y, z) - (st === 'short' || st === 'fringe' ? 0 : -0.004)), 0.004);
      if (st === 'fringe') d = smin(d, ell(x - 0.012, y - 0.19, z - 0.066, 0.05, 0.02, 0.034), 0.02);
      if (st === 'long') {
        d = smin(d, smax(ell(x, y - 0.06, z + 0.052, 0.086, 0.15, 0.058), -0.1 - y, 0.02), 0.03);
        d = smin(d, rc(a, y, z, 0.073, 0.125, -0.004, 0.083, -0.055, 0.012, 0.0135, 0.0175), 0.02);
        d = smin(d, rc(a, y, z, 0.012, 0.205, 0.05, 0.071, 0.125, 0.04, 0.012, 0.0115), 0.015);
      }
      if (st === 'pony') { d = smin(d, rc(x, y, z, 0, 0.165, -0.115, 0, 0.13, -0.155, 0.02, 0.024), 0.012); d = smin(d, rc(x, y, z, 0, 0.13, -0.155, 0.008, -0.04, -0.15, 0.026, 0.01), 0.015); d = smin(d, rc(a, y, z, 0.067, 0.13, 0.022, 0.07, 0.07, 0.022, 0.0045, 0.003), 0.008); }
      return d + strand(x, y, z, st === 'long' ? 46 : 38);
    };
    P.push({ k: 'head', f: hair, b: [-0.13, -0.14, -0.21, 0.13, 0.26, 0.13], h: 0.0068, col: (x, y, z) => { const n = 0.22 * noise(x * 140, y * 20, z * 140) + 0.12 * noise(x * 30, y * 8, z * 30); let c = hairC; if (st === 'pony' && sqrt(x * x + (y - 0.15) ** 2 + (z + 0.135) ** 2) < 0.026 && z < -0.12) c = [0.1, 0.1, 0.12]; return [c[0] * (1 + n), c[1] * (1 + n), c[2] * (1 + n), 0.5]; } });
  }
  const full = (x, y, z) => { let d = P[0].f(x, y, z); if (P[1]) d = min(d, P[1].f(x, y, z)); return min(d, rc(x, y, z, 0.12, -0.13, -0.02, -0.12, -0.13, -0.02, 0.06, 0.06)); };
  return { parts: P, full };
}

// ───────────── manos (izquierda; la derecha es su espejo). Origen = muñeca, palma hacia −x, pulgar hacia +z ─────────────
function handSDF(fist) {
  const F = []; const fz = [0.029, 0.0098, -0.0095, -0.0275], fl = [0.94, 1.04, 0.97, 0.78];
  fz.forEach((z0, i) => {
    let x = 0.002, y = -0.086 + (i === 0 || i === 3 ? 0.006 : 0) + (i === 3 ? 0.004 : 0), z = z0, a = fist ? 1.35 : 0.16 + i * 0.07; const L = [0.043, 0.027, 0.021], R = [0.0092, 0.0084, 0.0077, 0.0066], C = fist ? [0, 1.65, 1.25] : [0, 0.3 + i * 0.05, 0.28];
    for (let k = 0; k < 3; k++) { a += C[k]; const l = L[k] * fl[i], nx = x - sin(a) * l, ny = y - cos(a) * l, nz = z + (fist ? 0 : (z0 * 0.08)); F.push([x, y, z, nx, ny, nz, R[k], R[k + 1]]); x = nx; y = ny; z = nz; }
  });
  const T = fist ? [[-0.004, -0.02, 0.03, -0.03, -0.056, 0.04, 0.0125, 0.0105], [-0.03, -0.056, 0.04, -0.05, -0.078, 0.02, 0.0105, 0.009], [-0.05, -0.078, 0.02, -0.051, -0.082, 0.0, 0.009, 0.0078]] : [[-0.003, -0.018, 0.026, -0.014, -0.052, 0.048, 0.0135, 0.011], [-0.014, -0.052, 0.048, -0.02, -0.082, 0.055, 0.0105, 0.0088], [-0.02, -0.082, 0.055, -0.026, -0.104, 0.053, 0.0088, 0.0072]];
  return (x, y, z) => {
    let d = smin(rbox(x, y + 0.05, z, 0.0125, 0.042, 0.037, 0.012), rc(x, y, z, 0, 0.02, 0, 0, -0.03, 0, 0.0225, 0.022), 0.02);
    d = smin(d, ell(x + 0.01, y + 0.045, z - 0.018, 0.012, 0.028, 0.016), 0.01);
    let fd = 1; for (const s of F) fd = smin(fd, rc(x, y, z, s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7]), 0.0025);
    d = smin(d, fd, 0.007); let td = 1; for (const s of T) td = smin(td, rc(x, y, z, s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7]), 0.004);
    return smin(d, td, 0.007);
  };
}

// ───────────── reparto ─────────────
const CAST = {
  alejandro: { sw: 1.0, hw: 1, bulk: 1.03, skin: '#d9a480', hair: '#1d1512', hairStyle: 'short', beard: 0.32, top: '#2d5bb0', sleeve: 0.17, bottom: '#2a3650', denim: 1, shoes: '#ecebe6', sole: '#ffffff' },
  daniel: { sw: 1.02, hw: 1, bulk: 0.99, skin: '#ecbd9c', hair: '#5a3a24', hairStyle: 'fringe', top: '#dfe4ec', sleeve: 0.33, hem: 0.88, collar: 1, placket: 1, topR: 0.8, neckW: 0.012, vneck: 1, bottom: '#4a4033', shoes: '#6a4327', sole: '#cbb893' },
  claudia: { fem: 1, sw: 0.86, hw: 0.95, bulk: 0.92, skin: '#efc3a6', hair: '#3a2215', hairStyle: 'long', dress: 1, top: '#a8284f', sleeve: 0.1, neckW: 0.026, vneck: 1, hem: 0.9, ease: 0.007, bottom: '#a8284f', shoes: '#16161a', sole: '#16161a' },
  pablo: { sw: 1.0, hw: 1, bulk: 1.02, skin: '#b67e58', hair: '#0f0d0d', hairStyle: 'buzz', beard: 0.5, top: '#2f7d50', sleeve: 0.54, hood: 1, neckW: 0.012, ease: 0.02, loose: 1.5, bottom: '#23252c', fit: 0.006, shoes: '#f2f2f0', sole: '#d8402f' },
  lucia: { fem: 1, sw: 0.88, hw: 0.97, bulk: 0.94, skin: '#dcaa88', hair: '#6d3b22', hairStyle: 'pony', top: '#e9e6dd', sleeve: 0.15, hem: 0.9, ease: 0.01, bottom: '#2c3142', denim: 1, shoes: '#2a2a30', apron: '#27477c' },
  miguel: { sw: 1.08, hw: 1.06, bulk: 1.13, jaw: 1.08, skin: '#c08a66', hair: '#241d1b', hairStyle: 'bald', beard: 0.75, top: '#1b1d25', sleeve: 0.545, ease: 0.018, zip: 1, topR: 0.65, bottom: '#17181f', fit: 0.006, shoes: '#0d0d10', sole: '#0a0a0a', boot: 0.05, vest: '#d3f13a' },
  amigo: { sw: 1.0, hw: 1, bulk: 1.0, skin: '#b9c6ea', hair: '#8fa0d0', hairStyle: 'short', top: '#a9b8e6', sleeve: 0.18, bottom: '#8c9ccd', shoes: '#a9b8e6', sole: '#a9b8e6', lite: 1.5 },
};

const out = { v: 1, meshes: {} }, chunks = []; let off = 0;
const put = (arr) => { const u = new Uint8Array(arr.buffer); const o = off; chunks.push(u); off += u.length; const pad = (4 - (off % 4)) % 4; if (pad) { chunks.push(new Uint8Array(pad)); off += pad; } return o; };
function bake(name, set, lite, origin) {
  const P = [], N = [], C = [], I = [], kinds = []; const t0 = Date.now();
  for (const p of set.parts) {
    const m = mesh(p.f, p.b, p.h * lite), base = P.length / 3; kinds.push([p.k, base, m.P.length / 3]);
    for (let v = 0; v < m.P.length; v += 3) {
      const x = m.P[v], y = m.P[v + 1], z = m.P[v + 2], a = m.N[v], b = m.N[v + 1], c = m.N[v + 2]; let ao = 1;
      for (const [h, w] of set.ao || [[0.02, 0.22], [0.05, 0.26], [0.1, 0.24]]) ao -= w * clamp((h - set.full(x + a * h, y + b * h, z + c * h)) / h, 0, 1);
      const col = p.col(x, y, z), k = clamp(ao, 0.25, 1);
      P.push(Math.round(x * 12000), Math.round(y * 12000), Math.round(z * 12000)); N.push(Math.round(a * 127), Math.round(b * 127), Math.round(c * 127));
      const g = k ** 0.45; C.push(...[0, 1, 2].map((q) => Math.round(clamp(col[q] * g, 0, 1) * 255)), Math.round(col[3] * 255));
    }
    for (const i of m.I) I.push(i + base);
  }
  const nv = P.length / 3; out.meshes[name] = { nv, ni: I.length, p: put(new Int16Array(P)), n: put(new Int8Array(N)), c: put(new Uint8Array(C)), i: put(nv > 65535 ? new Uint32Array(I) : new Uint16Array(I)), kinds, ...(origin || {}) };
  print(name, nv, 'v', I.length / 3, 'tri', Date.now() - t0, 'ms');
}
const only = (typeof arguments !== 'undefined' && arguments[1]) || '';
for (const [id, S] of Object.entries(CAST)) {
  if (only && !only.split(',').includes(id)) continue;
  const d = dress(S), L = S.lite || 1;
  if (!S.lite) { // versión de media distancia (menos de la mitad de triángulos)
    bake(id + '_m', d, 1.5, { jx: d.A.JX });
    bake(id + '_head_m', { ...headParts(S), ao: [[0.006, 0.2], [0.016, 0.24], [0.04, 0.26]] }, 1.7);
  }
  bake(id, d, L * 1.08, { jx: d.A.JX, lx: 0.095 * S.hw, skin: S.skin });
  bake(id + '_head', { ...headParts(S), ao: [[0.006, 0.2], [0.016, 0.24], [0.04, 0.26]] }, L * 1.1);
  // malla ligera para las sombras (y para calidad baja no se usa en pantalla)
  const f = (x, y, z) => d.full(x, y, z) + 0.012; // algo más delgada: evita que la figura se sombree a sí misma
  bake(id + '_lo', { parts: [{ k: S.dress ? 'skirt' : 'body', f, b: [-0.62, 0, -0.27, 0.62, 1.86, 0.27], h: 0.026, col: () => [1, 1, 1, 1] }], full: () => 1 }, 1);
}
if (!only || only === 'hands') for (const [n, k] of [['hand', false], ['fist', true]]) { const f = handSDF(k); bake(n, { parts: [{ k: 'hand', f, b: [-0.09, -0.21, -0.06, 0.04, 0.04, 0.085], h: 0.0056, col: (x, y, z) => [1, 1 - 0.03, 1 - 0.05, 0.55] }], full: f, ao: [[0.004, 0.2], [0.01, 0.25], [0.02, 0.2]] }, 1); }
const head = JSON.stringify(out), hb = new Uint8Array(Math.ceil((head.length + 4) / 4) * 4); new Uint32Array(hb.buffer, 0, 1)[0] = hb.length; for (let i = 4; i < hb.length; i++) hb[i] = i - 4 < head.length ? head.charCodeAt(i - 4) : 32;
const all = new Uint8Array(hb.length + off); all.set(hb); let o = hb.length; for (const c of chunks) { all.set(c, o); o += c.length; }
writeFile(arguments[0], all); print('total', all.length);
