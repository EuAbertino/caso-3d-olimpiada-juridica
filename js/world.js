// Entorno 3D: calle de ocio de Alicante, Sala Eclipse, acera, bordillo, columna, cámara de seguridad.
// Unidades: metros. +x a la derecha mirando al local desde la calle, +z hacia la calzada, y arriba.
import * as THREE from 'three';

export const G = {
  facadeZ: -5,          // fachada de la discoteca
  curbZ: 0,             // arista del bordillo
  walkH: 0.15,          // altura de la acera sobre la calzada
  cam: new THREE.Vector3(-2.9, 3.3, -4.82),         // [HIPÓTESIS] posición de la cámara de seguridad
  camAim: new THREE.Vector3(4.6, 0.9, -1.4),        // [HIPÓTESIS] hacia dónde apunta
  col: { x: 0.7, z: -3.45, r: 0.26, h: 3.55 },      // [HIPÓTESIS] columna del porche que tapa la cámara
  pairX: 3.4,           // x del enfrentamiento
  impact: new THREE.Vector3(3.4, 0.17, -0.03),      // punto donde la cabeza golpea el bordillo
};
export const groundY = (z) => (z < -0.02 ? G.walkH : 0);

// ───────────── texturas procedurales (sin ficheros externos) ─────────────
function canvasTex(w, h, draw, { repeat, srgb = true, aniso = 8 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
const rnd = (a, b) => a + Math.random() * (b - a);
function speckle(ctx, w, h, n, light, dark) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? light : dark;
    ctx.globalAlpha = rnd(0.05, 0.35);
    ctx.fillRect(Math.random() * w, Math.random() * h, rnd(1, 3), rnd(1, 3));
  }
  ctx.globalAlpha = 1;
}
function asphaltTex() {
  return canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#23252d'; c.fillRect(0, 0, w, h);
    speckle(c, w, h, 9000, '#4a4e5a', '#0e0f13');
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) { c.beginPath(); let x = rnd(0, w), y = rnd(0, h); c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += rnd(-40, 40); y += rnd(-40, 40); c.lineTo(x, y); } c.stroke(); }
  }, { repeat: [40, 3.5] });
}
function pavingTex() {
  return canvasTex(512, 512, (c, w, h) => {
    const n = 4, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const l = 52 + Math.random() * 12;
      c.fillStyle = `hsl(32 8% ${l}%)`; c.fillRect(i * s, j * s, s, s);
    }
    c.strokeStyle = 'rgba(20,18,16,.75)'; c.lineWidth = 4;
    for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, h); c.stroke(); c.beginPath(); c.moveTo(0, i * s); c.lineTo(w, i * s); c.stroke(); }
    speckle(c, w, h, 5000, '#cfc9bd', '#2b2823');
  }, { repeat: [80, 2.5] });
}
function stuccoTex(base = '#3a3552', stripe = false) {
  return canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    speckle(c, w, h, 6000, '#ffffff', '#000000');
    if (stripe) { c.fillStyle = 'rgba(0,0,0,.35)'; for (let x = 0; x < w; x += 64) c.fillRect(x, 0, 6, h); }
  }, { repeat: [6, 3] });
}
function windowsTex(emissive, seed = 1) {
  let s = seed * 9301;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = emissive ? '#000' : '#2a2c38'; c.fillRect(0, 0, w, h);
    if (!emissive) speckle(c, w, h, 3000, '#ffffff', '#000000');
    const cols = 5, rows = 6, ww = 52, wh = 64;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const x = 22 + i * (w - 44) / cols, y = 24 + j * (h - 48) / rows, k = r();
      let col = '#0e1018';
      if (k > 0.55) col = '#ffd18c'; else if (k > 0.42) col = '#7fb2ff'; else if (k > 0.35) col = '#ffb36b';
      if (emissive && col === '#0e1018') continue;
      c.fillStyle = col; c.fillRect(x, y, ww, wh);
      if (!emissive) { c.fillStyle = '#05060a'; c.fillRect(x + ww / 2 - 1, y, 2, wh); }
    }
  }, { repeat: [3, 1.5] });
}
function neonTex() {
  return canvasTex(1500, 320, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const glow = (col, blur) => { c.shadowColor = col; c.shadowBlur = blur; };
    // logo eclipse
    const cx = 170, cy = 160;
    c.lineWidth = 12; c.strokeStyle = '#ff4df0'; glow('#ff2be0', 40);
    c.beginPath(); c.arc(cx, cy, 100, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#ffe8ff'; glow('#ff2be0', 30);
    c.beginPath(); c.arc(cx, cy, 78, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#12061c'; glow('transparent', 0);
    c.beginPath(); c.arc(cx + 30, cy - 6, 78, 0, Math.PI * 2); c.fill();
    // texto
    c.font = '700 150px "Arial Black", Impact, sans-serif'; c.textBaseline = 'middle';
    c.shadowColor = '#00e0ff'; c.shadowBlur = 36; c.fillStyle = '#c8fbff';
    c.fillText('SALA', 340, 168);
    c.shadowColor = '#ff2be0'; c.fillStyle = '#ffd6fb';
    c.fillText('ECLIPSE', 690, 168);
  }, {});
}
function openTex() {
  return canvasTex(512, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.font = '700 84px "Arial Black", sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center';
    c.shadowColor = '#ffb347'; c.shadowBlur = 26; c.fillStyle = '#ffe3b5'; c.fillText('ABIERTO', w / 2, h / 2);
  }, {});
}
function awningTex() {
  return canvasTex(256, 64, (c, w, h) => {
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#e8e4d8' : '#9c2b2b'; c.fillRect(i * 32, 0, 32, h); }
  }, { repeat: [3, 1] });
}

// ───────────── helpers de mallas ─────────────
const std = (color, o = {}) => (o.metalness > 0.3
  ? new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, ...o })
  : new THREE.MeshLambertMaterial({ color, ...(o.side ? { side: o.side } : {}) }));
const glow = (color, k = 2.5) => { const m = new THREE.MeshBasicMaterial({ color, toneMapped: false }); m.color.multiplyScalar(k); return m; };
function box(w, h, d, mat, x, y, z, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = receive; return m;
}
function cyl(rt, rb, h, mat, x, y, z, seg = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
}

function makeCar(color) {
  const g = new THREE.Group();
  const paint = std(color, { roughness: 0.35, metalness: 0.5 });
  const glass = std('#0a0f18', { roughness: 0.1, metalness: 0.8 });
  g.add(box(4.2, 0.62, 1.78, paint, 0, 0.62, 0));
  g.add(box(2.3, 0.55, 1.6, glass, -0.2, 1.18, 0));
  g.add(box(2.0, 0.08, 1.45, paint, -0.2, 1.5, 0));
  for (const [x, z] of [[1.3, 0.85], [1.3, -0.85], [-1.3, 0.85], [-1.3, -0.85]]) {
    const w = cyl(0.34, 0.34, 0.24, std('#0b0b0d'), x, 0.34, z, 18); w.rotation.x = Math.PI / 2; g.add(w);
  }
  g.add(box(0.06, 0.14, 1.3, glow('#fff3c4', 1.8), 2.11, 0.7, 0, { cast: false }));
  g.add(box(0.06, 0.12, 1.3, glow('#ff2b2b', 1.2), -2.11, 0.74, 0, { cast: false }));
  return g;
}

function makePalm(h = 5.2) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, h, 10), std('#4a3a2a', { roughness: 1 }));
  trunk.position.y = h / 2; trunk.castShadow = true; g.add(trunk);
  const leaf = std('#1f5a34', { roughness: 0.9, side: THREE.DoubleSide });
  const cone = new THREE.ConeGeometry(0.28, 2.6, 4); cone.translate(0, 1.3, 0);
  for (let i = 0; i < 9; i++) {
    const holder = new THREE.Group(); holder.position.y = h; holder.rotation.y = (i / 9) * Math.PI * 2;
    const f = new THREE.Mesh(cone, leaf); f.scale.z = 0.12; f.rotation.z = -1.15 - (i % 2) * 0.25; f.castShadow = true;
    holder.add(f); g.add(holder);
  }
  return { g, trunk };
}

function makeLamp(x, z, intensity = 90) {
  const g = new THREE.Group();
  g.position.set(x, G.walkH, z);
  const pole = cyl(0.07, 0.1, 6, std('#1a1d24', { metalness: 0.6, roughness: 0.5 }), 0, 3, 0, 10);
  g.add(pole);
  const arm = box(1.2, 0.08, 0.08, std('#1a1d24'), 0.55, 6, 0); g.add(arm);
  const head = box(0.5, 0.12, 0.28, std('#2a2d36'), 1.1, 5.98, 0); g.add(head);
  const bulb = box(0.38, 0.04, 0.2, glow('#ffc27a', 3.5), 1.1, 5.9, 0, { cast: false }); g.add(bulb);
  const spot = new THREE.SpotLight('#ffb76e', intensity, 34, 1.15, 0.7, 1.6);
  spot.position.set(x + 1.1, G.walkH + 5.9, z); spot.target.position.set(x + 1.1, 0, z + 0.5);
  spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0004; spot.shadow.camera.near = 1; spot.shadow.camera.far = 30;
  return { g, spot, pole };
}

// ───────────── construcción ─────────────
export function buildWorld(scene) {
  const W = { occluders: [], layers: {}, anim: [], lamps: [], lightSources: [] };
  const add = (o) => { scene.add(o); return o; };

  // — cielo / niebla
  scene.background = new THREE.Color('#070a16');
  scene.fog = new THREE.FogExp2('#0a0e1f', 0.016);

  // — luces generales
  const hemi = new THREE.HemisphereLight('#6d86d6', '#1a1424', 0.55);
  const moon = new THREE.DirectionalLight('#8fa8ff', 0.55);
  moon.position.set(-9, 22, 17); moon.castShadow = true; moon.target.position.set(3, 0, -1); add(moon.target);
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -19, right: 19, top: 13, bottom: -13, near: 1, far: 60 });
  moon.shadow.bias = -0.0003; moon.shadow.normalBias = 0.03;
  add(hemi); add(moon);
  W.hemi = hemi; W.moon = moon;

  // — suelo: calzada + acera + bordillo
  const road = new THREE.Mesh(new THREE.PlaneGeometry(160, 13), new THREE.MeshLambertMaterial({ map: asphaltTex() }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 6.5); road.receiveShadow = true; add(road);
  const farGround = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), std('#0c0e14'));
  farGround.rotation.x = -Math.PI / 2; farGround.position.y = -0.02; add(farGround);

  const pav = new THREE.MeshLambertMaterial({ map: pavingTex() });
  const walk = box(160, G.walkH, 5, pav, 0, G.walkH / 2, -2.5); add(walk);
  const curb = box(160, G.walkH, 0.22, std('#9a968c', { roughness: 0.7 }), 0, G.walkH / 2, -0.11); add(curb);
  W.curb = curb;
  const walk2 = box(160, G.walkH, 4, pav, 0, G.walkH / 2, 15); add(walk2);
  add(box(160, G.walkH, 0.22, std('#9a968c'), 0, G.walkH / 2, 12.9));
  // pintura vial
  const paint = std('#d9d6c8', { roughness: 0.9 });
  for (let x = -60; x < 60; x += 5) add(box(2.4, 0.01, 0.16, paint, x, 0.006, 6.5, { cast: false }));

  // — edificios continuos de la acera del local
  const winA = windowsTex(false, 3), winE = windowsTex(true, 3);
  const bMat = (rx = 3) => new THREE.MeshLambertMaterial({ map: winA.clone(), emissiveMap: winE.clone(), emissive: '#ffffff', emissiveIntensity: 0.85 });
  // bloque izquierdo
  const left = box(40, 11, 10, bMat(), -34, 5.5 + 0.15, -10); left.material.map.repeat.set(10, 2); left.material.emissiveMap.repeat.set(10, 2); add(left);
  // sala (fachada) en tres piezas + dintel
  const clubMat = new THREE.MeshLambertMaterial({ map: stuccoTex('#2c2540', true) });
  clubMat.map.repeat.set(3, 2);
  const clubL = box(10.8, 8.5, 8, clubMat, -8.6, 4.25 + 0.15, -9); add(clubL);
  const clubR = box(6.8, 8.5, 8, clubMat, 2.2, 4.25 + 0.15, -9); add(clubR);
  const lintel = box(2.0, 5.7, 8, clubMat, -2.2, 5.8, -9); add(lintel);
  // vestíbulo (túnel de entrada) resplandeciente
  const hall = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.65), new THREE.MeshBasicMaterial({ color: new THREE.Color('#8a46ff').multiplyScalar(1.6), toneMapped: false }));
  hall.position.set(-2.2, 0.15 + 1.325, -12.9); add(hall);
  const hallFloor = box(2.0, 0.04, 8, std('#1a1226'), -2.2, 0.17, -9, { cast: false }); add(hallFloor);
  // rótulo de neón
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.37), new THREE.MeshBasicMaterial({ map: neonTex(), transparent: true, toneMapped: false, depthWrite: false }));
  sign.material.color.setScalar(1.8);
  sign.position.set(-2.2, 5.25, -4.96); add(sign);
  const signLight = new THREE.PointLight('#d46bff', 75, 24, 2); signLight.position.set(-2.2, 5.0, -3.6); add(signLight);
  W.sign = sign;
  W.lightSources.push({ x: -2.2, z: -4.9, h: 5.2, i: 1.0 }, { x: -4.5, z: -3.4, h: 4.5, i: 0.5 });

  // — porche + columnas (la de la derecha tapa la cámara)
  const concrete = std('#6b6866', { roughness: 0.9 });
  const roof = box(5.8, 0.22, 1.85, concrete, -1.8, 3.66, -4.075); add(roof);
  const colMat = std('#8b8780', { roughness: 0.75 });
  const colR = cyl(G.col.r, G.col.r, G.col.h, colMat, G.col.x, G.col.h / 2 + G.walkH, G.col.z, 24); add(colR);
  const colL = cyl(G.col.r, G.col.r, G.col.h, colMat, -4.4, G.col.h / 2 + G.walkH, G.col.z, 24); add(colL);
  W.column = colR; W.occluders.push(colR, colL, roof);
  // focos del porche
  for (const x of [-4.2, -2.2, -0.2]) {
    add(box(0.5, 0.05, 0.24, glow('#ffd9a0', 2.6), x, 3.52, -4.1, { cast: false }));
  }
  const porchSpot = new THREE.SpotLight('#ffcf94', 70, 15, 1.1, 0.6, 1.6);
  porchSpot.position.set(-1.8, 3.4, -4.1); porchSpot.target.position.set(-1.0, 0, -2.4); add(porchSpot); add(porchSpot.target);
  W.lightSources.push({ x: -2.2, z: -4.1, h: 3.5, i: 0.9 });

  // — cámara de seguridad (en la fachada, bajo el porche)
  const cam = new THREE.Group(); cam.position.copy(G.cam);
  cam.add(box(0.2, 0.22, 0.3, std('#d8d8dc', { roughness: 0.4 }), 0, 0, 0));
  const lens = cyl(0.07, 0.07, 0.16, std('#0a0a0e'), 0, 0, 0.18, 12); lens.rotation.x = Math.PI / 2; cam.add(lens);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), glow('#ff2b2b', 4)); led.position.set(0.07, 0.1, 0.1); cam.add(led);
  cam.lookAt(G.camAim); add(cam);
  W.cctv = cam; W.anim.push((t) => { led.visible = Math.floor(t * 1.5) % 2 === 0; });

  // — establecimiento próximo (donde trabaja Lucía)
  const shopMat = new THREE.MeshLambertMaterial({ map: stuccoTex('#3b3a40') });
  const shop = box(9.6, 5.5, 8, shopMat, 10.4, 2.75 + 0.15, -9); add(shop);
  const shopWin = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.9), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc788').multiplyScalar(1.1), toneMapped: false }));
  shopWin.position.set(10.2, 1.75, -4.99); add(shopWin);
  const shopDoor = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.4), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a8').multiplyScalar(1.0), toneMapped: false }));
  shopDoor.position.set(7.0, 1.35, -4.99); add(shopDoor);
  const aw = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.08, 1.3), new THREE.MeshLambertMaterial({ map: awningTex() }));
  aw.position.set(8.9, 3.05, -4.35); aw.rotation.x = 0.28; aw.castShadow = true; add(aw);
  const openSign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshBasicMaterial({ map: openTex(), transparent: true, toneMapped: false })); openSign.position.set(12.6, 3.7, -4.98); add(openSign);
  const shopLight = new THREE.PointLight('#ffb870', 30, 12, 2); shopLight.position.set(8.5, 2.4, -3.6); add(shopLight);
  W.lightSources.push({ x: 8.5, z: -4.9, h: 1.8, i: 0.9 });

  // — acera derecha del bloque + edificio al fondo derecho
  const right = box(40, 11, 10, bMat(), 39, 5.65, -10); right.material.map.repeat.set(10, 2); right.material.emissiveMap.repeat.set(10, 2); add(right);

  // — edificios de enfrente (bares, pisos)
  const front = box(160, 14, 10, bMat(), 0, 7.15, 20); front.material.map.repeat.set(30, 2.3); front.material.emissiveMap.repeat.set(30, 2.3); add(front);
  // neones de bares de enfrente (ambiente de zona de ocio)
  const barColors = ['#ff5a3c', '#3cffb1', '#4d7bff', '#ffd23c', '#ff3cb0'];
  barColors.forEach((c, i) => {
    const n = box(2.4, 0.5, 0.06, glow(c, 2.6), -20 + i * 11, 3.2, 14.92, { cast: false }); add(n);
  });

  // — mobiliario urbano
  const lamp1 = makeLamp(11.5, -0.55, 110); add(lamp1.g); add(lamp1.spot); add(lamp1.spot.target);
  const lamp2 = makeLamp(-10.5, -0.55, 110); add(lamp2.g); /* la farola lejana solo brilla (sin foco): una luz menos en cada píxel */
  W.occluders.push(lamp1.pole, lamp2.pole);
  W.lamps.push(lamp1, lamp2);
  W.lightSources.push({ x: 12.6, z: -0.5, h: 6, i: 1.2 }, { x: -9.4, z: -0.5, h: 6, i: 1.2 });

  const palm1 = makePalm(); palm1.g.position.set(-7.4, G.walkH, -0.9); add(palm1.g);
  const palm2 = makePalm(5.8); palm2.g.position.set(14.4, G.walkH, -0.9); add(palm2.g);
  W.occluders.push(palm1.trunk, palm2.trunk);
  palm1.trunk.updateMatrixWorld(); palm2.trunk.updateMatrixWorld();
  const bin = cyl(0.26, 0.24, 0.9, std('#2d3a2e'), -5.7, G.walkH + 0.45, -0.7, 12); add(bin);
  // vallas con cuerda (cola de la sala)
  const post = std('#b99b4a', { metalness: 0.8, roughness: 0.3 });
  for (const x of [-7.4, -5.9]) { add(cyl(0.035, 0.05, 1.0, post, x, G.walkH + 0.5, -4.1, 10)); add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), post)).position.set(x, G.walkH + 1.02, -4.1); }
  const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-7.4, G.walkH + 0.95, -4.1), new THREE.Vector3(-6.65, G.walkH + 0.8, -4.1), new THREE.Vector3(-5.9, G.walkH + 0.95, -4.1)]), 12, 0.022, 6), std('#7a1120')); add(rope);

  // — coches aparcados
  const car1 = makeCar('#4a5568'); car1.position.set(-6.5, 0, 1.5); add(car1);
  const car2 = makeCar('#7a2330'); car2.position.set(13.8, 0, 1.5); add(car2);
  const car3 = makeCar('#cfd2d8'); car3.position.set(-15.5, 0, 1.5); add(car3);
  W.occluders.push(...[car1, car2, car3].flatMap(c => c.children.filter(m => m.geometry && m.geometry.type === 'BoxGeometry' && m.material.metalness > 0.4)));

  // — ambulancia (llega al final de la secuencia)
  const amb = new THREE.Group();
  const white = std('#f0f1f4', { roughness: 0.4 });
  amb.add(box(5.2, 1.9, 2.1, white, 0, 1.45, 0));
  amb.add(box(1.5, 1.1, 2.0, std('#d7dae0'), 1.9, 1.05, 0));
  amb.add(box(0.1, 1.0, 1.9, std('#0a1220', { metalness: 0.8, roughness: 0.1 }), 2.62, 1.35, 0));
  amb.add(box(5.22, 0.28, 2.12, std('#d6342b'), 0, 0.85, 0));
  for (const [x, z] of [[1.7, 0.95], [1.7, -0.95], [-1.7, 0.95], [-1.7, -0.95]]) { const w = cyl(0.4, 0.4, 0.28, std('#0b0b0d'), x, 0.4, z, 18); w.rotation.x = Math.PI / 2; amb.add(w); }
  const barA = box(0.3, 0.16, 0.9, glow('#2f7bff', 4), 0.5, 2.5, 0.45, { cast: false });
  const barB = box(0.3, 0.16, 0.9, glow('#2f7bff', 4), 0.5, 2.5, -0.45, { cast: false });
  amb.add(barA, barB);
  const crossH = box(0.6, 0.16, 0.02, glow('#2fd16a', 1.5), 0, 1.7, 1.06, { cast: false }), crossV = box(0.16, 0.6, 0.02, glow('#2fd16a', 1.5), 0, 1.7, 1.06, { cast: false });
  amb.add(crossH, crossV);
  const ambL = new THREE.PointLight('#3a7bff', 0, 22, 2); ambL.position.set(0.5, 2.8, 0); amb.add(ambL);
  amb.position.set(-30, 0, 4.2); amb.rotation.y = 0; amb.visible = false; add(amb);
  W.ambulance = { g: amb, barA, barB, light: ambL };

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
    const r1 = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.33, 40), new THREE.MeshBasicMaterial({ color: '#ff3d5a', transparent: true, opacity: 0.95, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }));
    r1.rotation.x = -Math.PI / 2;
    const r2 = r1.clone(); r2.material = r1.material.clone(); r2.scale.setScalar(1.8);
    ring.add(r1, r2); ring.position.copy(G.impact); ring.visible = false; add(ring);
    W.impactRing = { ring, r1, r2 };
  }

  // Objetos estáticos: sus matrices no se recalculan en cada frame (ahorro de CPU)
  W.freeze = () => {
    scene.traverse((o) => { if (o.isMesh && o.geometry.type === 'BoxGeometry') { const g = o.geometry.parameters; if (Math.max(g.width, g.height, g.depth) > 6) o.castShadow = false; } });
    scene.updateMatrixWorld(true);
    const skip = new Set([W.ambulance.g, W.impactRing.ring]);
    scene.traverse((o) => { let p = o, dyn = false; while (p) { if (skip.has(p)) { dyn = true; break; } p = p.parent; } if (!dyn) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
  };
  W.update = (t) => { for (const f of W.anim) f(t); };
  return W;
}

// ───────────── puntos de interés (hotspots) ─────────────
export const HOTSPOTS = [
  { id: 'camara', icon: '📹', titulo: 'Cámara de seguridad', pos: [-2.9, 4.0, -4.6], tag: 'CASO + HIPÓTESIS', cam: 'cctv',
    txt: 'La grabación de seguridad muestra parte de la discusión y el momento de la caída, pero una columna impide observar con claridad los segundos anteriores al puñetazo. (CASO). La posición exacta de la cámara es una hipótesis de esta reconstrucción.',
    ask: 'Pedir la grabación íntegra y su cadena de custodia; proponer inspección ocular para comprobar qué tapa realmente la columna.' },
  { id: 'columna', icon: '⬤', titulo: 'La columna', pos: [0.7, 2.6, -3.45], tag: 'CASO + HIPÓTESIS', cam: 'columna',
    txt: 'El caso solo dice que una columna impide ver los segundos previos al puñetazo. Aquí es la columna del porche; su posición exacta es hipotética.',
    ask: 'Fotografías y planos del local; inspección ocular desde la posición de la cámara.' },
  { id: 'bordillo', icon: '🧱', titulo: 'El bordillo', pos: [3.4, 0.9, -0.05], tag: 'CASO', cam: 'impacto',
    txt: 'Daniel perdió el equilibrio, cayó hacia atrás y golpeó violentamente la cabeza contra el bordillo de la acera. (CASO). Altura de la acera ≈ 15 cm y su arista son estimaciones.',
    ask: 'Fotografías de la posición del bordillo y características de la acera; medidas; dinámica de la caída (pericial).' },
  { id: 'iluminacion', icon: '💡', titulo: 'Iluminación', pos: [-2.2, 4.4, -4.5], tag: 'CASO + HIPÓTESIS', cam: 'iluminacion',
    txt: 'El vigilante aporta información sobre la iluminación. (CASO). Qué luces hay y su alcance es una hipótesis: activa «Mapa de luz» para ver una estimación orientativa.',
    ask: 'Inspección ocular nocturna y medición de iluminancia en el punto del enfrentamiento; luminarias públicas.' },
  { id: 'puerta', icon: '🚪', titulo: 'Sala Eclipse', pos: [-2.2, 3.1, -5], tag: 'CASO', cam: 'entrada',
    txt: 'Discoteca de la zona de ocio de Alicante. Daniel y Alejandro coinciden a la salida. Durante la noche hubo comentarios y miradas entre ambos grupos de amigos.',
    ask: 'Testifical del personal, hoja de reclamaciones, aforo, alcohol servido, otras cámaras del interior.' },
  { id: 'tienda', icon: '🏪', titulo: 'Establecimiento próximo', pos: [7.0, 3.5, -4.9], tag: 'CASO + HIPÓTESIS', cam: 'lucia',
    txt: 'Lucía Beltrán trabaja en un establecimiento próximo. Su situación exacta es una hipótesis (aquí, junto al local, con vista lateral).',
    ask: 'Cámaras de ese establecimiento (grabación complementaria) y comprobar su campo de visión.' },
  { id: 'enfrentamiento', icon: '⚔️', titulo: 'Punto del enfrentamiento', pos: [3.4, 3.3, -2.3], tag: 'HIPÓTESIS', cam: 'pareja',
    txt: 'Lugar aproximado de la discusión y del golpe. El caso no fija distancias: la reconstrucción coloca a Alejandro junto a la fachada y a Daniel de espaldas a la calzada.',
    ask: 'Reconstrucción con intervinientes; declaración detallada de posiciones.' },
];
