import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { buildWorld, G, HOTSPOTS, groundY } from './world.js';
import { Actor, STYLES } from './actors.js';
import { buildStory, T_END, VERSIONS, ambulanceX } from './story.js';
import { PERSONAS } from './content.js';
import { initUI } from './ui.js';
import { icon, paintIcons } from './icons.js';

paintIcons();

const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (u) => u * u * (3 - 2 * u);
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

// ───────────────────────── Aplicación (estado compartido con la UI) ─────────────────────────
export const app = new EventTarget();
app.emit = (type, detail) => app.dispatchEvent(new CustomEvent(type, { detail }));
const isTouch = matchMedia('(pointer: coarse)').matches;
Object.assign(app, {
  t: 0, playing: false, speed: 1, slowmo: true, version: 'neutra', mode: 'orbit', povId: null, cine: false, follow: null, ruler: false, dirty: true, isTouch,
  layers: { names: true, bubbles: true, pins: !(isTouch && innerWidth < 900), blind: false, fov: false, light: false, sight: false, claro: false, bloom: true },
  G, HOTSPOTS, VERSIONS, T_END, PERSONAS,
});

const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); // el antialias lo hace FXAA en el compositor
renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; const EXPOSURE = 1.15; renderer.toneMappingExposure = EXPOSURE;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
camera.rotation.order = 'YXZ';
const world = buildWorld(scene); app.world = world;
world.buildEnv(renderer);
world.freeze();

// ───────────────────────── Post-proceso ─────────────────────────
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.6, 1.0); composer.addPass(bloom);
const output = new OutputPass(); composer.addPass(output);
// Acabado de cine (viñeta, contraste suave y grano mínimo) dentro del mismo pase de salida: no cuesta un pase más
{ const m = output.material, f = m.fragmentShader, i = f.lastIndexOf('}'); m.fragmentShader = f.slice(0, i) + `
	vec2 q = vUv - .5; vec3 c = gl_FragColor.rgb;
	c = mix(c, c * c * (3. - 2. * c), .22); c *= vec3(1.015, 1., 1.02);
	c *= 1. - smoothstep(.32, .92, length(q * vec2(1., .92))) * .55;
	c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .016; // rompe las bandas del cielo
	gl_FragColor.rgb = c;
}`; m.needsUpdate = true; }
// Efecto «grabación de seguridad» en un solo pase de shader (antes eran filtros CSS, muy caros sobre un canvas animado)
const cctvPass = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, res: { value: new THREE.Vector2(1, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time; uniform vec2 res; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb; float g = dot(c, vec3(.299, .587, .114)); g = pow(clamp(g * 1.35, 0., 1.), .85);
      vec3 col = vec3(g * .82, g, g * .78);
      col *= .9 + .1 * sin(vUv.y * res.y * 3.14159);
      float n = fract(sin(dot(vUv * res + time, vec2(12.9898, 78.233))) * 43758.5453); col += (n - .5) * .07;
      col *= mix(.5, 1., smoothstep(.95, .3, distance(vUv, vec2(.5))));
      gl_FragColor = vec4(col, 1.);
    }`,
});
cctvPass.enabled = false; composer.addPass(cctvPass);
const fxaa = new ShaderPass(FXAAShader); composer.addPass(fxaa);

// ───────────────────────── Calidad adaptativa ─────────────────────────
// Misma escena en todos los niveles; cambia la resolución interna y el coste de sombras/brillos.
const dpr = window.devicePixelRatio || 1;
const QCFG = [
  { name: 'Baja', pr: Math.min(dpr, isTouch ? 0.9 : 1), bloom: false, moonMap: 1024, lampShadow: false, soft: false },
  { name: 'Media', pr: Math.min(dpr, 1.25), bloom: true, moonMap: 1024, lampShadow: false, soft: false },
  { name: 'Alta', pr: Math.min(dpr, isTouch ? 1.5 : 1.5), bloom: true, moonMap: 2048, lampShadow: true, soft: true },
  { name: 'Máxima', pr: Math.min(dpr, 2), bloom: true, moonMap: 2048, lampShadow: true, soft: true },
];
app.QCFG = QCFG;
app.quality = { auto: store.get('qauto') !== '0', level: 0 };
let pr = 1, resScale = 1, lastShadowKey = '';
// Mientras mueves la cámara se renderiza a ~70 % de resolución y vuelve a plena al parar (técnica estándar: movimiento fluido, imagen nítida en reposo)
let resTimer = 0;
function setResScale(k) { if (pr < 0.85) k = 1; if (k === resScale) return; resScale = k; renderer.setPixelRatio(pr * k); composer.setPixelRatio(pr * k); resize(); }
const startMoving = () => { clearTimeout(resTimer); setResScale(0.7); };
const stopMoving = () => { clearTimeout(resTimer); resTimer = setTimeout(() => setResScale(1), 320); };
function applyQuality(level) {
  level = clamp(level, 0, QCFG.length - 1); const c = QCFG[level]; app.quality.level = level;
  pr = c.pr; resScale = 1; renderer.setPixelRatio(pr); composer.setPixelRatio(pr);
  bloom.enabled = c.bloom && app.layers.bloom;
  fxaa.enabled = pr < 1.75; world.setReflections(level > 0);
  const moon = world.moon, lamp1 = world.lamps[0].spot;
  const key = `${c.moonMap}|${c.lampShadow}|${c.soft}`;
  if (key !== lastShadowKey) {
    lastShadowKey = key;
    if (moon.shadow.mapSize.x !== c.moonMap) { moon.shadow.mapSize.set(c.moonMap, c.moonMap); if (moon.shadow.map) { moon.shadow.map.dispose(); moon.shadow.map = null; } }
    const shadowCount = lamp1.castShadow !== c.lampShadow; lamp1.castShadow = c.lampShadow;
    const typeChanged = renderer.shadowMap.type !== (c.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap); renderer.shadowMap.type = c.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    if (shadowCount || typeChanged) scene.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.needsUpdate = true; }); });
  }
  app.shadowDirty = true; app.dirty = true; app.settle = 40;
  resize(); app.emit('quality');
}
app.setQuality = (v) => { // 'auto' | 0..3
  if (v === 'auto') { app.quality.auto = true; store.set('qauto', '1'); } else { app.quality.auto = false; store.set('qauto', '0'); applyQuality(+v); store.set('qlevel', String(+v)); }
  app.emit('quality');
};

// ───────────────────────── Controles ─────────────────────────
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.1; controls.maxPolarAngle = Math.PI * 0.495; controls.minDistance = 1.2; controls.maxDistance = 70;
controls.zoomSpeed = 1.4; controls.panSpeed = 1.0; controls.rotateSpeed = isTouch ? 0.8 : 1.0;
controls.addEventListener('end', stopMoving);
controls.addEventListener('start', () => { startMoving(); if (app.cine) { app.cine = false; app.emit('cine'); } app.follow = null; app.tween = null; });

// Zoom propio con la rueda / trackpad. OrbitControls (r160) divide el gesto entre devicePixelRatio y no escala bien los deltas
// pequeños del trackpad de un Mac, por eso el zoom iba "muy muy lento". Aquí es proporcional al gesto y se acerca al punto bajo el cursor.
window.addEventListener('wheel', (e) => {
  if (e.target !== canvas) return;
  e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
  if (app.mode !== 'orbit') return;
  const px = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
  const factor0 = Math.exp(-px * (e.ctrlKey ? 0.009 : 0.0022)); // >1 = acercar
  const off = camera.position.clone().sub(controls.target), dist = off.length();
  const nd = clamp(dist / factor0, controls.minDistance, controls.maxDistance), factor = dist / nd;
  if (Math.abs(factor - 1) < 1e-4) return;
  // punto bajo el cursor (suelo o, si no hay, a la profundidad del objetivo)
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  const P = V3(0, 0, 0);
  if (!(ray.ray.intersectPlane(plane1, P) && P.z < 0 && P.distanceTo(camera.position) < 90) && !(ray.ray.intersectPlane(plane0, P) && P.z >= 0 && P.distanceTo(camera.position) < 90)) ray.ray.at(dist, P);
  camera.position.sub(P).multiplyScalar(1 / factor).add(P); controls.target.sub(P).multiplyScalar(1 / factor).add(P);
  if (app.cine) { app.cine = false; app.emit('cine'); } app.follow = null; app.tween = null;
  startMoving(); stopMoving(); app.dirty = true;
}, { passive: false, capture: true });

// ───────────────────────── Personajes ─────────────────────────
const actors = {}; app.actors = actors;
for (const id of Object.keys(STYLES)) { actors[id] = new Actor(id, STYLES[id]); scene.add(actors[id].root); }
const witnesses = ['claudia', 'pablo', 'lucia', 'miguel']; app.witnesses = witnesses;

let story = buildStory(app.version); app.story = story;
app.setVersion = (v) => {
  if (!VERSIONS[v]) return; app.version = v; story = buildStory(v); app.story = story; app.snap = true; app.lastEv = -1; app.dirty = true;
  app.emit('version', v); rebuildBubbles(); app.emit('story', story);
};

// ───────────────────────── Etiquetas HTML sobre la escena ─────────────────────────
const labelsEl = $('#labels');
const mk = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; labelsEl.appendChild(d); return d; };
const tags = {};
for (const id of Object.keys(actors)) {
  const P = PERSONAS[id === 'amigoA' || id === 'amigoB' ? 'amigos' : id]; const st = STYLES[id];
  const el = mk(`tag side-${st.side}`, `<b>${st.ghost ? (id === 'amigoA' ? '¿Amigo de Alejandro?' : '¿Amigo/a?') : st.name}</b><i>${st.ghost ? 'no consta en el caso' : (P.rol.split('·').pop().trim().toLowerCase())}</i>`);
  el.addEventListener('click', () => app.emit('person', id.startsWith('amigo') ? 'amigos' : id));
  tags[id] = el;
}
const pins = HOTSPOTS.map((h) => {
  const el = mk('pin', icon(h.icon)); el.title = h.titulo; el.dataset.id = h.id;
  el.addEventListener('click', (e) => { e.stopPropagation(); app.emit('hotspot', h.id); });
  return { h, el, v: new THREE.Vector3(...h.pos) };
});
let bubbleEls = [];
function rebuildBubbles() { bubbleEls.forEach((b) => b.el.remove()); bubbleEls = story.bubbles.map((b) => ({ b, el: mk(`bubble ${b.tone || ''}`, b.txt) })); }
rebuildBubbles();
const zonaEl = mk('zona', '⛔ Zona ciega de la cámara<br><small>lo que la columna oculta</small>');
const lightEl = mk('zona luz', '💡 Iluminación estimada (hipótesis)');
const rulerEl = mk('rulerlabel', '');

const tmpV = new THREE.Vector3();
// Reparte las etiquetas para que no se pisen: las de delante conservan su sitio y las demás suben lo justo
const placed = [];
function flushLabels() {
  placed.sort((a, b) => a.z - b.z); const done = [];
  for (const o of placed) {
    if (!o.el._w || o.el._cw !== canvas.clientWidth) { o.el._w = o.el.offsetWidth; o.el._h = o.el.offsetHeight; o.el._cw = canvas.clientWidth; }
    const w = o.el._w / 2 + 2, h = o.el._h + 3;
    for (let n = 0; n < 12; n++) { const hit = done.find((d) => Math.abs(d.x - o.x) < d.w + w && o.y > d.y - d.h && o.y - h < d.y); if (!hit) break; o.y = hit.y - hit.h; }
    done.push({ x: o.x, y: o.y, w, h });
    const tf = `translate(${o.x}px, ${o.y}px) translate(-50%,-100%)`; if (o.el._tf !== tf) { o.el.style.transform = tf; o.el._tf = tf; }
  }
  placed.length = 0;
}
function place(el, v, dy = 0, spread = false) { // escribe en el DOM solo si cambia (evita recalcular estilos en cada frame)
  tmpV.copy(v).project(camera);
  const ok = tmpV.z < 1 && tmpV.z > -1 && Math.abs(tmpV.x) < 1.15 && Math.abs(tmpV.y) < 1.15;
  if (!ok) { if (el._d !== 'none') { el.style.display = 'none'; el._d = 'none'; } return false; }
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const tf = `translate(${Math.round((tmpV.x * 0.5 + 0.5) * w)}px, ${Math.round((-tmpV.y * 0.5 + 0.5) * h + dy)}px) translate(-50%,-100%)`;
  if (el._d !== '') { el.style.display = ''; el._d = ''; }
  if (spread) { placed.push({ el, x: Math.round((tmpV.x * 0.5 + 0.5) * w), y: Math.round((-tmpV.y * 0.5 + 0.5) * h + dy), z: tmpV.z }); return true; }
  if (el._tf !== tf) { el.style.transform = tf; el._tf = tf; }
  return true;
}
const hide = (el) => { if (el._d !== 'none') { el.style.display = 'none'; el._d = 'none'; } };

// ───────────────────────── Cámara: presets, modos ─────────────────────────
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const PRESETS = {
  general: () => ({ p: V3(9.5, 6.2, 12.5), t: V3(2.5, 1.0, -2.2) }),
  cenital: () => ({ p: V3(3.6, 21, 3.2), t: V3(3.6, 0, -1.4) }),
  pareja: () => ({ p: V3(8.0, 2.3, 2.8), t: V3(3.4, 1.0, -2.2) }),
  pareja2: () => ({ p: V3(8.6, 3.2, 4.2), t: V3(3.6, 0.6, -1.8) }),
  golpe: () => ({ p: V3(7.0, 2.0, -0.4), t: V3(3.4, 1.3, -2.25) }),
  impacto: () => ({ p: V3(5.6, 0.95, 1.5), t: V3(3.4, 0.25, -0.6) }),
  columna: () => ({ p: V3(5.2, 2.2, 0.6), t: V3(1.4, 1.5, -3.2) }),
  iluminacion: () => ({ p: V3(2.5, 3.0, 5.5), t: V3(-1.5, 3.5, -5) }),
  entrada: () => ({ p: V3(-2.2, 1.9, 4.4), t: V3(-2.2, 2.0, -5) }),
  lucia: () => ({ p: V3(10.5, 2.4, 0.6), t: V3(6.5, 1.5, -3.6) }),
  seguir: () => ({ p: V3(2.0, 2.6, 2.6), t: V3(0.5, 1.2, -3) }),
};
app.presets = Object.keys(PRESETS);
app.goPreset = (name, dur = 1.5) => {
  const f = PRESETS[name]; if (!f) return;
  if (app.mode !== 'orbit') app.setMode('orbit', { keep: true });
  const to = f(); app.follow = name === 'seguir' ? 'daniel' : null;
  if (name === 'seguir') { const d = actors.daniel.root.position; to.p.copy(d).add(V3(3.8, 2.1, 4.6)); to.t.copy(d).add(V3(0, 1.2, 0)); app.followOff = V3(3.8, 2.1, 4.6); }
  app.tween = { t0: performance.now(), dur: dur * 1000, fp: camera.position.clone(), ft: controls.target.clone(), tp: to.p, tt: to.t };
  startMoving(); clearTimeout(resTimer); app.tween.onEnd = stopMoving;
  app.preset = name; app.dirty = true; app.emit('preset', name);
};
const nativeFov = 55;

app.setMode = (m, opts = {}) => {
  const prev = app.mode;
  if (prev === 'pov' && app.povId) actors[app.povId].head.visible = true;
  document.body.dataset.mode = m;
  world.cctv.visible = m !== 'cctv'; // la carcasa de la cámara taparía su propia imagen
  cctvPass.enabled = m === 'cctv';
  if (m === 'orbit') {
    app.mode = 'orbit'; app.povId = null; controls.enabled = true; camera.fov = nativeFov; camera.updateProjectionMatrix();
    if (prev !== 'orbit') {
      const fwd = camera.getWorldDirection(V3(0, 0, 0));
      controls.target.copy(camera.position).addScaledVector(fwd, prev === 'cctv' ? 6 : 4);
      if (!opts.keep) camera.position.y = Math.max(camera.position.y, 2.5);
    }
    document.body.classList.remove('cctv');
  } else if (m === 'walk') {
    app.mode = 'walk'; app.povId = null; controls.enabled = false; app.follow = null; app.tween = null; camera.fov = 70; camera.updateProjectionMatrix();
    walk.pos.set(7.8, 0, 6.5); walk.yaw = Math.atan2(7.8 - 3.4, 6.5 + 2.2); walk.pitch = -0.05; document.body.classList.remove('cctv');
  } else if (m === 'pov') {
    app.mode = 'pov'; app.povId = opts.id; controls.enabled = false; app.follow = null; app.tween = null; camera.fov = 78; camera.updateProjectionMatrix(); document.body.classList.remove('cctv');
    actors[app.povId].head.visible = false; povLook.yaw = 0; povLook.pitch = 0;
  } else if (m === 'cctv') {
    app.mode = 'cctv'; app.povId = null; controls.enabled = false; app.follow = null; app.tween = null; camera.fov = world.cctvCam.fov; camera.updateProjectionMatrix(); document.body.classList.add('cctv');
  }
  app.dirty = true; app.emit('mode', { mode: app.mode, id: app.povId });
};
app.pov = (id) => app.setMode('pov', { id });
app.cctv = () => app.setMode('cctv');
app.setCine = (on) => { app.cine = on; if (on) { app.lastEv = -1; if (!app.playing) app.play(); } app.emit('cine'); };

// paseo (primera persona)
const walk = { pos: new THREE.Vector3(), yaw: 0, pitch: 0, keys: new Set(), drag: false, joy: { x: 0, y: 0 } };
const povLook = { yaw: 0, pitch: 0 };
addEventListener('keydown', (e) => {
  if (e.target.matches('input,select,textarea')) return;
  const k = e.key.toLowerCase();
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) { walk.keys.add(k); if (app.mode === 'walk') e.preventDefault(); }
  if (k === 'escape') { if (app.mode !== 'orbit') app.goPreset('general'); }
  if (k === ' ') { e.preventDefault(); app.playing ? app.pause() : app.play(); }
  app.dirty = true;
});
addEventListener('keyup', (e) => { walk.keys.delete(e.key.toLowerCase()); app.dirty = true; });
canvas.addEventListener('pointerdown', (e) => { if (['walk', 'pov'].includes(app.mode)) { walk.drag = true; walk.lx = e.clientX; walk.ly = e.clientY; canvas.setPointerCapture(e.pointerId); } });
canvas.addEventListener('pointermove', (e) => {
  if (!walk.drag) return; const dx = e.clientX - walk.lx, dy = e.clientY - walk.ly; walk.lx = e.clientX; walk.ly = e.clientY;
  if (app.mode === 'walk') { walk.yaw -= dx * 0.004; walk.pitch = clamp(walk.pitch - dy * 0.004, -1.2, 1.2); }
  else if (app.mode === 'pov') { povLook.yaw -= dx * 0.004; povLook.pitch = clamp(povLook.pitch - dy * 0.004, -1.0, 1.0); }
  app.dirty = true;
});
canvas.addEventListener('pointerup', () => { walk.drag = false; });
app.setJoystick = (x, y) => { walk.joy.x = x; walk.joy.y = y; app.dirty = true; };

function updateWalk(dt) {
  const k = walk.keys, sp = (k.has('shift') ? 5.5 : 2.6) * dt;
  const f = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0) - walk.joy.y;
  const r = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0) + walk.joy.x;
  const fx = -Math.sin(walk.yaw), fz = -Math.cos(walk.yaw);
  walk.pos.x += (fx * f + -fz * r) * sp; walk.pos.z += (fz * f + fx * r) * sp;
  walk.pos.x = clamp(walk.pos.x, -50, 50); walk.pos.z = clamp(walk.pos.z, -4.55, 11.6);
  const gy = groundY(walk.pos.z) + 1.68; walk.pos.y = walk.pos.y ? walk.pos.y + (gy - walk.pos.y) * 0.2 : gy;
  camera.position.copy(walk.pos); camera.rotation.set(walk.pitch, walk.yaw, 0);
}

// ───────────────────────── Línea de visión (raycast) ─────────────────────────
const ray = new THREE.Raycaster();
function lineClear(from, to) {
  const d = tmpV.copy(to).sub(from); const len = d.length(); if (len < 0.01) return true;
  ray.set(from, d.normalize()); ray.far = len - 0.05;
  return ray.intersectObjects(world.occluders, true).length === 0;
}
const bodyPts = (a) => [a.head.getWorldPosition(new THREE.Vector3()), a.arms.L.sh.getWorldPosition(new THREE.Vector3()), a.hips.getWorldPosition(new THREE.Vector3())];
function seeing(fromPos, fwd, fovCos, target) { // 've' | 'parcial' | 'tapado' | 'no mira'
  const pts = bodyPts(target); let clear = 0, inView = 0;
  for (const p of pts) {
    const dir = p.clone().sub(fromPos).normalize();
    if (fwd.dot(dir) < fovCos) continue; inView++;
    if (lineClear(fromPos, p)) clear++;
  }
  if (inView === 0) return 'no mira';
  if (clear === 0) return 'tapado';
  return clear >= 2 ? 've' : 'parcial';
}
const vis = {}; app.vis = vis;
const camFwd = world.cctvCam.getWorldDirection(V3(0, 0, 0)), camCos = Math.cos(THREE.MathUtils.degToRad(40));
function computeVisibility() {
  const out = {};
  for (const id of witnesses) {
    const a = actors[id], eye = a.eye(), fwd = a.forward();
    out[id] = { alejandro: seeing(eye, fwd, Math.cos(1.05), actors.alejandro), daniel: seeing(eye, fwd, Math.cos(1.05), actors.daniel) };
  }
  out.camara = { alejandro: seeing(G.cam, camFwd, camCos, actors.alejandro), daniel: seeing(G.cam, camFwd, camCos, actors.daniel) };
  Object.assign(vis, out); app.emit('vis', out);
}
const mkLine = () => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(), V3()]), new THREE.LineBasicMaterial({ color: '#5cffb0', transparent: true, opacity: 0.85, toneMapped: false })); l.frustumCulled = false; l.visible = false; scene.add(l); return l; };
const sightLines = {}; for (const id of witnesses) sightLines[id] = mkLine();
const camLine = mkLine();
function updateSightLines() {
  const mid = actors.alejandro.head.getWorldPosition(V3()).add(actors.daniel.head.getWorldPosition(V3())).multiplyScalar(0.5);
  const setL = (l, a, b, ok) => { const p = l.geometry.attributes.position; p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, b.x, b.y, b.z); p.needsUpdate = true; l.material.color.set(ok ? '#5cffb0' : '#ff4d6d'); l.visible = true; };
  for (const id of witnesses) { const eye = actors[id].eye(); setL(sightLines[id], eye, mid, lineClear(eye, mid)); }
  setL(camLine, G.cam, mid, lineClear(G.cam, mid));
}

// ───────────────────────── Regla de medidas ─────────────────────────
const ruler = { pts: [], line: null, dots: [] };
const plane1 = new THREE.Plane(V3(0, 1, 0), -G.walkH), plane0 = new THREE.Plane(V3(0, 1, 0), 0);
function groundPick(e) {
  const r = canvas.getBoundingClientRect(); const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera); ray.far = 400; const hit = V3();
  if (ray.ray.intersectPlane(plane1, hit) && hit.z < 0) return hit;
  if (ray.ray.intersectPlane(plane0, hit) && hit.z >= 0) return hit;
  return null;
}
let downAt = null;
canvas.addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', (e) => {
  app.dirty = true;
  if (!app.ruler || !downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5) return;
  const p = groundPick(e); if (!p) return;
  if (ruler.pts.length >= 2) clearRuler();
  ruler.pts.push(p.clone());
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), new THREE.MeshBasicMaterial({ color: '#ffd24a', toneMapped: false })); dot.position.copy(p).setY(p.y + 0.05); scene.add(dot); ruler.dots.push(dot);
  if (ruler.pts.length === 2) {
    const [a, b] = ruler.pts; ruler.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a.clone().setY(a.y + 0.06), b.clone().setY(b.y + 0.06)]), new THREE.LineBasicMaterial({ color: '#ffd24a', toneMapped: false })); scene.add(ruler.line);
    ruler.dist = a.distanceTo(b); rulerEl.textContent = `${ruler.dist.toFixed(2)} m`; ruler.mid = a.clone().add(b).multiplyScalar(0.5).setY(a.y + 0.4);
    app.emit('ruler', ruler.dist);
  }
});
function clearRuler() { ruler.pts = []; ruler.dots.forEach((d) => scene.remove(d)); ruler.dots = []; if (ruler.line) scene.remove(ruler.line); ruler.line = null; ruler.mid = null; hide(rulerEl); app.emit('ruler', null); }
app.setRuler = (on) => { app.ruler = on; document.body.classList.toggle('ruler', on); if (!on) clearRuler(); };

// ───────────────────────── Reproducción y capas ─────────────────────────
app.play = () => { if (app.t >= T_END - 0.05) app.seek(0); app.playing = true; app.dirty = true; app.emit('play'); };
app.pause = () => { app.playing = false; app.dirty = true; app.emit('play'); };
app.seek = (t) => { app.t = clamp(t, 0, T_END); app.snap = true; app.dirty = true; };
app.layer = (k, on) => {
  app.layers[k] = on;
  if (k === 'blind') world.layers.blind.visible = on;
  if (k === 'fov') world.layers.fov.visible = on;
  if (k === 'light') { if (on) world.ensureLight(); if (world.layers.light) world.layers.light.visible = on; }
  if (k === 'sight') { for (const id of witnesses) sightLines[id].visible = on; camLine.visible = on; }
  if (k === 'claro') applyBrightness(on);
  if (k === 'bloom') bloom.enabled = on && QCFG[app.quality.level].bloom;
  document.body.classList.toggle(`no-${k}`, !on);
  app.dirty = true; app.emit('layers');
};
function applyBrightness(on) {
  world.setBright(on); renderer.toneMappingExposure = on ? 1.25 : EXPOSURE;
}
const focusCtx = {
  focus(look) {
    if (look === 'none') return null;
    if (look === 'A') return actors.alejandro.head.getWorldPosition(V3(0, 0, 0));
    if (look === 'D') { const p = actors.daniel.head.getWorldPosition(V3(0, 0, 0)); if (app.t > 21) p.y = 1.2; return p; }
    if (look === 'amb') return world.ambulance.g.position.clone().setY(1.2);
    const a = actors.alejandro.head.getWorldPosition(V3(0, 0, 0)), d = actors.daniel.head.getWorldPosition(V3(0, 0, 0));
    return a.add(d).multiplyScalar(0.5);
  },
};

// ───────────────────────── Bucle: solo se dibuja cuando algo cambia ─────────────────────────
let shadowTurn = 0, last = performance.now(), visClock = 0, lastT = -1, prevRendered = false, ema = 0.016, slow = 0, lastCamKey = '';
app.lastEv = -1; app.settle = 0;
const SLOW = [18.75, 21.9];
const camKey = () => { const e = camera.matrixWorld.elements; return `${e[12].toFixed(3)},${e[13].toFixed(3)},${e[14].toFixed(3)},${e[0].toFixed(4)},${e[2].toFixed(4)},${e[6].toFixed(4)},${camera.fov}`; };

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  let dirty = app.dirty; app.dirty = false;
  if (app.playing) {
    const f = app.slowmo && app.t > SLOW[0] && app.t < SLOW[1] ? 0.33 : 1;
    app.t += dt * app.speed * f; dirty = true;
    if (app.t >= T_END) { app.t = T_END; app.pause(); app.emit('end'); }
  }
  if (app.tween || app.follow) dirty = true;
  if (app.mode === 'walk' && (walk.keys.size || walk.joy.x || walk.joy.y)) dirty = true;
  const t = app.t;
  if (t !== lastT) { dirty = true; }

  // cámara (siempre, es barato; controls.update() devuelve true si se movió: inercia incluida)
  if (app.tween) {
    const k = smooth(clamp((performance.now() - app.tween.t0) / app.tween.dur, 0, 1));
    camera.position.lerpVectors(app.tween.fp, app.tween.tp, k); controls.target.lerpVectors(app.tween.ft, app.tween.tt, k);
    if (k >= 1) { const e = app.tween.onEnd; app.tween = null; if (e) e(); }
  } else if (app.follow && app.mode === 'orbit') {
    const d = actors[app.follow].root.position, want = d.clone().add(app.followOff || V3(3.8, 2.1, 4.6));
    camera.position.add(want.sub(camera.position).multiplyScalar(0.06)); controls.target.lerp(V3(d.x, 1.2, d.z), 0.08);
  }
  if (app.cine && app.playing && app.mode === 'orbit' && !app.tween && !app.follow) { const o = camera.position.clone().sub(controls.target).applyAxisAngle(V3(0, 1, 0), dt * 0.028); camera.position.copy(controls.target).add(o); } // travelling lento
  if (app.mode === 'orbit') { if (controls.update()) dirty = true; }
  else if (app.mode === 'walk') updateWalk(dt);
  else if (app.mode === 'pov') {
    const a = actors[app.povId]; const e = a.eye(); a.head.updateWorldMatrix(true, false);
    const q = new THREE.Quaternion(); a.head.getWorldQuaternion(q); q.multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), Math.PI));
    q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(povLook.pitch, povLook.yaw, 0, 'YXZ')));
    camera.quaternion.copy(q); camera.position.copy(e).addScaledVector(a.forward(), 0.1);
  } else if (app.mode === 'cctv') { camera.position.copy(world.cctvPos || world.cctvCam.position); camera.quaternion.copy(world.cctvCam.quaternion); }
  camera.updateMatrixWorld();
  const ck = camKey(); if (ck !== lastCamKey) { lastCamKey = ck; dirty = true; }

  if (!dirty) { prevRendered = false; return; } // nada cambió: no se gasta GPU ni batería

  // — detalle de los personajes según el tamaño con el que se ven (con margen para que no parpadee)
  const near = (app.quality.level === 0 ? 3 : app.quality.level === 1 ? 5 : 7) * (55 / camera.fov);
  for (const id in actors) { const a = actors[id], d = a.root.position.distanceTo(camera.position); a.setLod(d > near + (a.lod ? -0.4 : 0.4) ? 1 : 0); }

  // — actualizar personajes solo si avanzó el tiempo
  const moved = t !== lastT || app.snap; lastT = t;
  const snap = app.snap || !app.playing; app.snap = false;
  if (moved) {
    for (const id in actors) { const tr = story.tracks[id]; actors[id].apply(tr.sample(t), tr.walk(t), t, focusCtx, snap); }
    app.shadowDirty = true;
  }
  const ei = story.events.findIndex((e) => t >= e.t0 && t < e.t1);
  const evNow = ei < 0 ? story.events.length - 1 : ei;
  if (evNow !== app.lastEv) { app.lastEv = evNow; app.emit('event', { i: evNow, ev: story.events[evNow] }); if (app.cine && app.playing) app.goPreset(story.events[evNow].cam, 1.8); }
  // ambulancia + anillo de impacto (parpadean solo reproduciendo)
  const ax = ambulanceX(t), A = world.ambulance;
  A.g.visible = ax !== null;
  if (ax !== null) { A.g.position.x = ax; const fl = app.playing ? Math.floor(now / 220) % 2 === 0 : true; A.barA.visible = fl; A.barB.visible = !fl; A.light.color.set(fl ? '#2f6bff' : '#ff3b4a'); A.light.intensity = 26; app.shadowDirty = true; }
  const ir = world.impactRing; ir.ring.visible = t > 21.5;
  if (ir.ring.visible) { const p = app.playing ? (now / 900) % 1 : 0.3; ir.r1.scale.setScalar(1 + p * 0.25); ir.r1.material.opacity = 0.95 - p * 0.6; ir.r2.scale.setScalar(1.8 + p * 0.5); ir.r2.material.opacity = 0.5 - p * 0.45; }
  world.update(now / 1000);
  cctvPass.uniforms.time.value = (now / 1000) % 100;

  // — etiquetas
  for (const id in actors) {
    const a = actors[id], show = app.layers.names && !(app.mode === 'pov' && app.povId === id) && app.mode !== 'cctv';
    if (show) { a.labelPoint(tmpV); place(tags[id], tmpV.clone(), 0, true); } else hide(tags[id]);
  }
  for (const p of pins) { if (app.layers.pins && app.mode !== 'cctv') place(p.el, p.v, 0, true); else hide(p.el); }
  for (const { b, el } of bubbleEls) {
    if (app.layers.bubbles && t >= b.t0 && t < b.t1 && app.mode !== 'cctv') { actors[b.id].labelPoint(tmpV); place(el, tmpV.clone(), -24, true); } else hide(el);
  }
  flushLabels();
  if (app.layers.blind && app.mode !== 'cctv') place(zonaEl, world.blindCenter); else hide(zonaEl);
  if (app.layers.light && app.mode !== 'cctv') place(lightEl, V3(1.5, 0.5, 4.5)); else hide(lightEl);
  if (ruler.mid) place(rulerEl, ruler.mid); else hide(rulerEl);

  // — visibilidad (raycasts) a ~6 Hz y solo si alguien la mira
  visClock += dt;
  if (visClock > 0.16) {
    visClock = 0;
    if (app.mode === 'pov' || app.mode === 'cctv' || app.layers.sight || document.body.dataset.pane === 'personas' || document.body.classList.contains('drawer-open')) computeVisibility();
    if (app.layers.sight) updateSightLines();
  }
  app.emit('tick', { t });

  // — sombras solo cuando algo se movió
  // (al reproducir se alternan: luna un fotograma, farola el siguiente; el retraso de 1/60 s no se aprecia y cuesta la mitad)
  if (app.shadowDirty) {
    const both = !app.playing || !world.lamps[0].spot.castShadow && !(shadowTurn & 1); shadowTurn++;
    const mo = both || (shadowTurn & 1) === 1, la = both || !mo;
    world.moon.shadow.autoUpdate = world.lamps[0].spot.shadow.autoUpdate = false; world.moon.shadow.needsUpdate = mo; world.lamps[0].spot.shadow.needsUpdate = la;
    renderer.shadowMap.needsUpdate = true; app.shadowDirty = false;
  } else renderer.shadowMap.needsUpdate = false;
  composer.render();

  // — calidad adaptativa: si los frames consecutivos tardan demasiado, baja un nivel
  if (prevRendered && app.quality.auto && document.visibilityState === 'visible') {
    if (app.settle > 0) app.settle--;
    else {
      const d = Math.min(0.2, dt); ema = ema * 0.92 + d * 0.08;
      if (ema > 0.030) { if (++slow > 50 && app.quality.level > 0) { slow = 0; ema = 0.016; applyQuality(app.quality.level - 1); store.set('qlevel', String(app.quality.level)); } } else slow = Math.max(0, slow - 2);
    }
  }
  prevRendered = true;
}

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (w < 2 || h < 2) { app.hidden = true; return; } // panel oculto: no tocar los buffers
  app.hidden = false;
  renderer.setSize(w, h, false); composer.setSize(w, h);
  const P = pr * resScale, ew = w * P, eh = h * P;
  bloom.setSize(ew * 0.5, eh * 0.5); // el brillo se calcula a cuarto de resolución: casi idéntico y mucho más barato
  fxaa.material.uniforms['resolution'].value.set(1 / ew, 1 / eh);
  cctvPass.uniforms.res.value.set(ew, eh);
  camera.aspect = w / h; camera.updateProjectionMatrix(); app.dirty = true;
}
new ResizeObserver(resize).observe(canvas);

// ───────────────────────── Arranque ─────────────────────────
// GPU integrada (Intel/Apple básica, móviles): se arranca en «Media»; la calidad automática sube/baja desde ahí
const gpu = (() => { try { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; } catch { return ''; } })();
const integrated = /Intel|Mali|Adreno|PowerVR|SwiftShader|llvmpipe/i.test(gpu);
const rawQ = store.get('qlevel'), savedLevel = rawQ === null ? NaN : +rawQ;
const startLevel = !app.quality.auto && Number.isFinite(savedLevel) ? savedLevel : (isTouch || integrated ? Math.min(1, Number.isFinite(savedLevel) ? savedLevel : 1) : Math.min(Number.isFinite(savedLevel) ? savedLevel : 2, 2));
applyQuality(startLevel);
world.ambulance.g.visible = true; renderer.compile(scene, camera); world.ambulance.g.visible = false; // evita el tirón cuando aparece la ambulancia
initUI(app);
app.goPreset('general', 0.01);
app.setVersion('neutra');
app.seek(0);
requestAnimationFrame(frame);
$('#intro .go').addEventListener('click', () => { $('#intro').classList.add('hide'); app.goPreset('general', 2.2); setTimeout(() => app.play(), 900); });
document.addEventListener('visibilitychange', () => { app.dirty = true; });
document.body.classList.add('ready');
window.__app = app; app.camera = camera; app.scene = scene; app.renderer = renderer; // útil para depurar en consola
