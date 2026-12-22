import { icon } from './icons.js';
import { META, RESUMEN, OBJETIVO, INDISCUTIDOS, CONTROVERTIDOS, ROLES, PERSONAS, PRUEBAS, DEBATE, CALIFICACION, AVISO } from './content.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const li = (arr) => arr.map((x) => `<li>${esc(x)}</li>`).join('');
const SIDE_NAME = { def: 'Defensa', acus: 'Acusación', test: 'Testigo independiente', peri: 'Pericial', hipo: 'Hipótesis' };
const VIS_TXT = { ve: 've', parcial: 've a medias', tapado: 'tapado', 'no mira': 'no mira' };
const VIS_ICON = { ve: '●', parcial: '◐', tapado: '✕', 'no mira': '⊘' };
const mmss = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const POV_OK = ['alejandro', 'daniel', 'claudia', 'pablo', 'lucia', 'miguel'];

export function initUI(app) {
  // ───────────── modo móvil: solo línea de tiempo + botones laterales ─────────────
  const mq = matchMedia('(max-width: 820px), (max-height: 520px) and (pointer: coarse)');
  const applyM = () => { document.body.classList.toggle('m', mq.matches); if (mq.matches) { $('#drawer').classList.remove('open'); document.body.classList.remove('drawer-open'); } app.dirty = true; };
  mq.addEventListener('change', applyM); applyM();
  if (mq.matches && app.layers.pins) app.layer('pins', false);
  const isM = () => document.body.classList.contains('m');
  // ───────────── cabecera ─────────────
  $('#brand-title').textContent = META.titulo;
  $('#brand-sub').textContent = META.evento;
  $('#intro-title').textContent = META.titulo;
  $('#intro-meta').innerHTML = `${esc(META.fecha)}<br>${esc(META.lugar)}`;

  // ───────────── drawer ─────────────
  const drawer = $('#drawer'), body = $('#drawer-body');
  const TABS = [['caso', 'Caso'], ['personas', 'Personas'], ['pruebas', 'Pruebas'], ['debate', 'Debate'], ['derecho', 'Derecho']];
  $('#tabs').innerHTML = TABS.map(([k, n]) => `<button data-tab="${k}">${n}</button>`).join('');
  const panes = {};
  const pane = (k, html) => { const d = document.createElement('section'); d.className = 'pane'; d.dataset.pane = k; d.innerHTML = html; body.appendChild(d); panes[k] = d; return d; };

  pane('caso', `
    <div class="meta-chips"><span>📅 ${esc(META.fecha)}</span><span>📍 ${esc(META.lugar)}</span></div>
    <p class="lead">${esc(RESUMEN)}</p>
    <div class="two">
      <div class="box ind"><h4>Hechos indiscutidos</h4><ul>${li(INDISCUTIDOS)}</ul></div>
      <div class="box con"><h4>Hechos controvertidos</h4><ul>${li(CONTROVERTIDOS)}</ul></div>
    </div>
    <h3>Objetivo fundamental</h3><p>${esc(OBJETIVO)}</p>
    <h3>Roles del ejercicio</h3>
    <div class="roles">${ROLES.map((r) => `<div class="role" style="--c:${r.c}"><b>${r.n}</b><span>${esc(r.d)}</span></div>`).join('')}</div>
    <h3>Cómo leer esta reconstrucción</h3>
    <ul class="legend">
      <li><i class="k ind"></i> <b>Hecho indiscutido</b>: consta en el caso y las partes lo aceptan.</li>
      <li><i class="k con"></i> <b>Hecho controvertido</b>: hay versiones contrarias. Por defecto se muestra como incógnita (❓); compáralo con las versiones de defensa y acusación.</li>
      <li><i class="k hip"></i> <b>Hipótesis de escena</b>: posiciones, medidas, luz y cámara que el enunciado no fija. Es justo lo que se resolvería con una <b>inspección ocular</b>.</li>
    </ul>
    <p class="aviso">${esc(AVISO)}</p>`);

  const povBtn = (id) => POV_OK.includes(id) ? `<button class="mini pov" data-pov="${id}" title="Ver la escena desde sus ojos">Ver como ${esc(PERSONAS[id].corto)}</button>` : '';
  pane('personas', `
    <p class="lead small">Pulsa <b>Ver como…</b> para ver la escena desde los ojos de cada persona (con su orientación real en cada instante). El panel indica en directo <b>qué podía ver</b>.</p>
    ${Object.entries(PERSONAS).map(([id, p]) => `
    <article class="pcard side-${p.side}" data-id="${id}">
      <header>
        <span class="dot"></span>
        <div class="who"><h4>${esc(p.nombre)}${p.edad ? ` <em>· ${p.edad} años</em>` : ''}</h4><small>${esc(p.rol)}</small></div>
        <button class="chev" aria-label="Abrir ficha">⌄</button>
      </header>
      <div class="vis" data-vis="${id}"></div>
      <div class="more">
        <p class="doc">${esc(p.caso)}</p>
        ${p.cita ? `<blockquote>${esc(p.cita)}</blockquote>` : ''}
        <div class="vs">
          <div class="def"><h5>Útil para la defensa</h5><ul>${li(p.def)}</ul></div>
          <div class="acus"><h5>Útil para la acusación</h5><ul>${li(p.acus)}</ul></div>
        </div>
        <div class="row">${povBtn(id)}${POV_OK.includes(id) ? `<button class="mini focus" data-focus="${id}">🎯 Centrar</button>` : ''}</div>
      </div>
    </article>`).join('')}`);

  pane('pruebas', `
    <p class="lead small">Las ocho vías de prueba que el enunciado permite sugerir al Juez, ancladas a la escena. En el juicio simulado <b>no se proponen pruebas</b>, pero sí se pueden <b>sugerir las posibilidades</b> que se derivarían de haberlas practicado.</p>
    <div class="tools">
      <h4>Herramientas de «inspección ocular»</h4>
      <div class="chips">
        <button data-tool="cctv">Vista de la cámara</button>
        <button data-tool="blind">⛔ Zona ciega</button>
        <button data-tool="sight">🔦 Líneas de visión</button>
        <button data-tool="light">💡 Mapa de luz</button>
        <button data-tool="ruler">Regla</button>
      </div>
    </div>
    ${PRUEBAS.map((p) => `
    <article class="ev">
      <header><span class="ico">${p.icono}</span><h4>${esc(p.tipo)}</h4></header>
      <p class="quote">${esc(p.caso)}</p>
      <ul>${li(p.ideas)}</ul>
      ${p.cam ? `<button class="mini" data-cam="${p.cam}">Ver en la escena</button>` : ''}
    </article>`).join('')}`);

  pane('debate', `
    <p class="lead small">Los puntos de debate del enunciado (A–F y derecho de defensa), cada uno con las preguntas literales, qué mirar en la escena y la línea argumental para cada parte.</p>
    ${DEBATE.map((d) => `
    <details class="deb" data-cam="${d.cam}">
      <summary><b>${d.id}</b><span>${esc(d.titulo)}</span></summary>
      <ul class="qs">${li(d.q)}</ul>
      <p class="scene">🎬 <b>En la escena:</b> ${esc(d.escena)}</p>
      <div class="vs"><div class="def"><h5>Defensa</h5><p>${esc(d.def)}</p></div><div class="acus"><h5>Acusación</h5><p>${esc(d.acus)}</p></div></div>
      <p class="apunte"><b>Apunte orientativo:</b> ${esc(d.apunte)}</p>
      <button class="mini" data-cam="${d.cam}">Ver en la escena</button>
    </details>`).join('')}`);

  pane('derecho', `
    <p class="lead small">Calificación jurídica propuesta por el enunciado y líneas abiertas. Texto resumido; contrasta siempre con el Código Penal vigente.</p>
    ${CALIFICACION.map((c) => `
    <article class="cal ${c.tone}">
      <header><b>${esc(c.art)}</b><span class="tag">${esc(c.tag)}</span></header>
      <h4>${esc(c.tit)}</h4>
      <p>${esc(c.txt)}</p>
      ${c.pena ? `<p class="pena">⚖️ ${esc(c.pena)}</p>` : ''}
      <p class="nota">${esc(c.nota)}</p>
    </article>`).join('')}
    <p class="aviso">${esc(AVISO)}</p>`);

  function openTab(k) {
    $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === k));
    Object.entries(panes).forEach(([n, p]) => p.classList.toggle('on', n === k));
    drawer.classList.add('open'); document.body.classList.add('drawer-open');
    body.scrollTop = 0; localStorage.setItem('tab', k);
  }
  $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) openTab(b.dataset.tab); });
  $('#drawer-toggle').addEventListener('click', () => { const o = drawer.classList.toggle('open'); document.body.classList.toggle('drawer-open', o); });
  $('#drawer-close').addEventListener('click', () => { drawer.classList.remove('open'); document.body.classList.remove('drawer-open'); });
  let saved = null; try { saved = localStorage.getItem('tab'); } catch {}
  openTab(saved && panes[saved] ? saved : 'caso');
  if (matchMedia('(max-width: 1180px)').matches || isM()) { drawer.classList.remove('open'); document.body.classList.remove('drawer-open'); }

  // delegación en el drawer
  body.addEventListener('click', (e) => {
    const t = e.target;
    const pov = t.closest('[data-pov]'); if (pov) { app.pov(pov.dataset.pov); closeOnMobile(); return; }
    const foc = t.closest('[data-focus]'); if (foc) { app.goPreset('pareja'); return; }
    const cam = t.closest('button[data-cam]'); if (cam) { cam.dataset.cam === 'cctv' ? app.cctv() : app.goPreset(cam.dataset.cam); closeOnMobile(); return; }
    const head = t.closest('.pcard > header'); if (head) { head.parentElement.classList.toggle('open'); return; }
    const tool = t.closest('[data-tool]'); if (tool) toolAction(tool.dataset.tool, tool);
  });
  function closeOnMobile() { if (isM()) { drawer.classList.remove('open'); document.body.classList.remove('drawer-open'); } }
  body.addEventListener('toggle', (e) => { const d = e.target; if (d.matches && d.matches('details.deb') && d.open && d.dataset.cam) { app.goPreset(d.dataset.cam); } }, true);
  function toolAction(tool, el) {
    if (tool === 'cctv') { app.mode === 'cctv' ? app.goPreset('general') : app.cctv(); return; }
    if (tool === 'ruler') { app.setRuler(!app.ruler); el.classList.toggle('on', app.ruler); return; }
    app.layer(tool, !app.layers[tool]); el.classList.toggle('on', app.layers[tool]);
  }
  app.addEventListener('person', (e) => { openTab('personas'); const c = $(`.pcard[data-id="${e.detail}"]`); if (c) { $$('.pcard').forEach((x) => x.classList.remove('open', 'flash')); c.classList.add('open', 'flash'); c.scrollIntoView({ block: 'start', behavior: 'smooth' }); } });

  // ───────────── barra de vistas ─────────────
  const VIEWS = [
    ['general', 'ciudad', 'General'], ['cenital', 'planta', 'Cenital'], ['pareja', 'choque', 'Enfrentamiento'], ['impacto', 'bordillo', 'Impacto'],
    ['cctv', 'cctv', 'Cámara'], ['walk', 'paseo', 'Paseo'], ['cine', 'cine', 'Cine'],
  ];
  $('#views').innerHTML = VIEWS.map(([k, i, n]) => `<button data-view="${k}" title="${n}"><span>${icon(i)}</span><em>${n}</em></button>`).join('');
  $('#views').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const k = b.dataset.view;
    if (k === 'cctv') app.mode === 'cctv' ? app.goPreset('general') : app.cctv();
    else if (k === 'walk') app.mode === 'walk' ? app.goPreset('general') : app.setMode('walk');
    else if (k === 'cine') app.setCine(!app.cine);
    else { app.setCine(false); app.goPreset(k); }
  });
  const markViews = () => {
    $$('#views button').forEach((b) => {
      const k = b.dataset.view; b.classList.toggle('on', (k === 'cctv' && app.mode === 'cctv') || (k === 'walk' && app.mode === 'walk') || (k === 'cine' && app.cine) || (app.mode === 'orbit' && k === app.preset && !app.cine));
    });
  };
  ['mode', 'preset', 'cine'].forEach((n) => app.addEventListener(n, markViews));

  // ───────────── capas ─────────────
  const LAYERS = [
    ['names', 'Nombres de las personas'], ['bubbles', 'Burbujas (diálogo / estado)'], ['pins', 'Puntos de interés'],
    ['blind', 'Zona ciega de la cámara'], ['fov', 'Campo de visión de la cámara'], ['sight', 'Líneas de visión de testigos'],
    ['light', 'Mapa de luz estimado'], ['claro', 'Modo claro (didáctico)'], ['bloom', 'Brillos / neón'], ['slowmo', 'Cámara lenta en el golpe'],
  ];
  $('#layers').innerHTML = LAYERS.map(([k, n]) => `<label><input type="checkbox" data-layer="${k}" ${(k === 'slowmo' ? app.slowmo : app.layers[k]) ? 'checked' : ''}><span>${n}</span></label>`).join('');
  $('#layers').insertAdjacentHTML('afterend', `<div class="qrow"><span>Calidad gráfica</span><select id="quality"><option value="auto">Automática</option><option value="3">Máxima</option><option value="2">Alta</option><option value="1">Media</option><option value="0">Baja (móvil lento)</option></select></div><p class="qnote" id="qnote"></p>`);
  const qsel = $('#quality'), qnote = $('#qnote');
  const syncQ = () => { qsel.value = app.quality.auto ? 'auto' : String(app.quality.level); qnote.textContent = `Ahora: ${app.QCFG[app.quality.level].name}${app.quality.auto ? ' · se ajusta sola si va lento' : ''}`; };
  qsel.addEventListener('change', () => app.setQuality(qsel.value)); app.addEventListener('quality', syncQ); syncQ();
  $('#layers').addEventListener('change', (e) => { const k = e.target.dataset.layer; if (!k) return; if (k === 'slowmo') app.slowmo = e.target.checked; else app.layer(k, e.target.checked); syncTools(); });
  const syncLayers = () => { $$('#layers input').forEach((i) => { const k = i.dataset.layer; i.checked = k === 'slowmo' ? app.slowmo : app.layers[k]; }); syncTools(); };
  function syncTools() { $$('[data-tool]').forEach((b) => { const k = b.dataset.tool; b.classList.toggle('on', k === 'ruler' ? app.ruler : k === 'cctv' ? app.mode === 'cctv' : !!app.layers[k]); }); }
  app.addEventListener('layers', syncLayers); app.addEventListener('mode', syncTools);
  $('#btn-layers').addEventListener('click', (e) => { e.stopPropagation(); $('#layers-pop').classList.toggle('open'); });
  document.addEventListener('click', (e) => { if (!e.target.closest('#layers-pop') && !e.target.closest('#btn-layers')) $('#layers-pop').classList.remove('open'); });
  $('#btn-ruler').addEventListener('click', () => { app.setRuler(!app.ruler); $('#btn-ruler').classList.toggle('on', app.ruler); syncTools(); });
  app.addEventListener('ruler', (e) => { const m = $('#ruler-msg'); m.textContent = e.detail ? `Distancia: ${e.detail.toFixed(2)} m` : (app.ruler ? 'Regla: toca dos puntos del suelo' : ''); m.classList.toggle('on', app.ruler); });
  $('#btn-ruler').addEventListener('click', () => { const m = $('#ruler-msg'); m.textContent = app.ruler ? 'Regla: toca dos puntos del suelo' : ''; m.classList.toggle('on', app.ruler); });
  $('#btn-help').addEventListener('click', () => $('#help').classList.add('open'));
  $('#help').addEventListener('click', (e) => { if (e.target.id === 'help' || e.target.closest('.x')) $('#help').classList.remove('open'); });

  // ───────────── botones laterales (móvil) ─────────────
  const closeFloating = (except) => { if (except !== 'views') document.body.classList.remove('views-open'); if (except !== 'layers') $('#layers-pop').classList.remove('open'); if (except !== 'pop') $('#pop').classList.remove('open'); $('#e-views').classList.toggle('on', document.body.classList.contains('views-open')); };
  $('#e-views').addEventListener('click', () => { const o = !document.body.classList.contains('views-open'); closeFloating('views'); document.body.classList.toggle('views-open', o); $('#e-views').classList.toggle('on', o); });
  $('#e-ver').addEventListener('click', () => { const o = document.body.classList.toggle('row2-open'); $('#e-ver').classList.toggle('on', o); });
  $('#e-case').addEventListener('click', () => { closeFloating(); const o = drawer.classList.toggle('open'); document.body.classList.toggle('drawer-open', o); $('#e-case').classList.toggle('on', o); });
  $('#e-cap').addEventListener('click', () => { const o = document.body.classList.toggle('cap-open'); $('#e-cap').classList.toggle('on', o); });
  $('#e-layers').addEventListener('click', (e) => { e.stopPropagation(); closeFloating('layers'); const o = $('#layers-pop').classList.toggle('open'); $('#e-layers').classList.toggle('on', o); });
  $('#e-ruler').addEventListener('click', () => { $('#btn-ruler').click(); $('#e-ruler').classList.toggle('on', app.ruler); });
  $('#e-help').addEventListener('click', () => $('#help').classList.add('open'));
  document.addEventListener('click', (e) => { if (!e.target.closest('#layers-pop') && !e.target.closest('#e-layers')) $('#e-layers').classList.remove('on'); });
  $('#views').addEventListener('click', () => { if (isM()) { document.body.classList.remove('views-open'); $('#e-views').classList.remove('on'); } });
  $('#drawer-close').addEventListener('click', () => $('#e-case').classList.remove('on'));
  app.addEventListener('hotspot', () => { if (isM()) { document.body.classList.remove('views-open'); $('#layers-pop').classList.remove('open'); } });

  // ───────────── línea de tiempo ─────────────
  const track = $('#track'), scrub = $('#scrub'), play = $('#play');
  scrub.max = app.T_END;
  function buildSegs(story) {
    $('#segs').innerHTML = story.events.map((e, i) => `<button class="seg ${e.k}" data-i="${i}" style="left:${(e.t0 / app.T_END) * 100}%;width:${((e.t1 - e.t0) / app.T_END) * 100}%" title="${esc(e.tit)}"><span>${esc(e.fase)}</span></button>`).join('');
  }
  app.addEventListener('story', (e) => buildSegs(e.detail)); buildSegs(app.story);
  $('#segs').addEventListener('click', (e) => { const b = e.target.closest('.seg'); if (!b) return; app.seek(app.story.events[+b.dataset.i].t0); });
  let scrubbing = false;
  scrub.addEventListener('input', () => { app.seek(+scrub.value); });
  scrub.addEventListener('pointerdown', () => { scrubbing = true; });
  addEventListener('pointerup', () => { scrubbing = false; });
  play.addEventListener('click', () => (app.playing ? app.pause() : app.play()));
  $('#restart').addEventListener('click', () => { app.seek(0); app.play(); });
  app.addEventListener('play', () => { play.innerHTML = icon(app.playing ? 'pausa' : 'play'); play.setAttribute('aria-label', app.playing ? 'Pausar' : 'Reproducir'); });
  const clockNow = $('#clock b'), clockTot = $('#clock .tot'), ph = $('#playhead'), tc = $('#tc');
  let lastSec = -1;
  app.addEventListener('tick', (e) => {
    const t = e.detail.t; ph.style.left = `${(t / app.T_END) * 100}%`; if (!scrubbing) scrub.value = t;
    const s = Math.floor(t); if (s !== lastSec) { lastSec = s; clockNow.textContent = mmss(t); clockTot.textContent = ` / ${mmss(app.T_END)}`; tc.textContent = `T+${mmss(t)}`; }
  });
  $('#versions').innerHTML = Object.values(app.VERSIONS).map((v) => `<button data-v="${v.id}" title="${esc(v.desc)}">${v.corto}</button>`).join('');
  $('#versions').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; app.setVersion(b.dataset.v); if (app.t < 14.5 || app.t > 20.5) app.seek(14.5); app.play(); });
  const markVer = () => { $$('#versions button').forEach((b) => b.classList.toggle('on', b.dataset.v === app.version)); $('#ver-desc').textContent = app.VERSIONS[app.version].desc; document.body.dataset.ver = app.version; };
  app.addEventListener('version', markVer); markVer();
  $('#speed').addEventListener('change', (e) => { app.speed = +e.target.value; });

  // subtítulo narrativo
  const KIND = { ind: 'Hecho indiscutido', con: 'Hecho controvertido', ctx: 'Contexto' };
  app.addEventListener('event', (e) => {
    const { ev } = e.detail; const cap = $('#caption'); cap.dataset.k = ev.k;
    $('#cap-chip').textContent = KIND[ev.k]; $('#cap-title').textContent = ev.tit; $('#cap-text').textContent = ev.txt;
    cap.classList.remove('pulse'); void cap.offsetWidth; cap.classList.add('pulse');
    $$('#segs .seg').forEach((s, i) => s.classList.toggle('now', i === e.detail.i));
  });
  $('#cap-toggle').addEventListener('click', () => document.body.classList.toggle('cap-min'));

  // ───────────── visibilidad en directo ─────────────
  const chipHTML = (st) => `<span class="vc ${st.replace(' ', '-')}">${VIS_ICON[st]} ${VIS_TXT[st]}</span>`;
  const cache = {};
  app.addEventListener('vis', (e) => {
    const v = e.detail;
    for (const id of app.witnesses) {
      const el = $(`[data-vis="${id}"]`); if (!el || !v[id]) continue;
      const key = v[id].alejandro + '|' + v[id].daniel; if (cache[id] === key) continue; cache[id] = key;
      el.innerHTML = `<span class="lbl">En este instante:</span> <span>a Alejandro ${chipHTML(v[id].alejandro)}</span> <span>a Daniel ${chipHTML(v[id].daniel)}</span>`;
    }
    // HUD de POV / cámara
    if (app.mode === 'pov' && v[app.povId]) {
      $('#hud-vis').innerHTML = `A Alejandro ${chipHTML(v[app.povId].alejandro)} &nbsp; A Daniel ${chipHTML(v[app.povId].daniel)}`;
    } else if (app.mode === 'pov') { $('#hud-vis').innerHTML = ''; }
    if (v.camara && app.mode === 'cctv' && cache.cam !== v.camara.alejandro + v.camara.daniel) {
      cache.cam = v.camara.alejandro + v.camara.daniel;
      $('#cctv-verdict').innerHTML = `<b>Qué registra la cámara ahora</b><br>Alejandro: ${chipHTML(v.camara.alejandro)}<br>Daniel: ${chipHTML(v.camara.daniel)}`;
    }
  });

  // ───────────── HUD de modos ─────────────
  const hud = $('#hud');
  app.addEventListener('mode', (e) => {
    const { mode, id } = e.detail;
    if (mode === 'orbit') { hud.classList.remove('on'); }
    if (mode === 'walk') { hud.innerHTML = `<b>Paseo</b> <span>WASD / flechas · arrastra para mirar · Shift corre</span><button class="x">Salir (Esc)</button>`; hud.classList.add('on'); $('#joy').classList.toggle('on', matchMedia('(pointer: coarse)').matches); }
    else $('#joy').classList.remove('on');
    if (mode === 'pov') { hud.innerHTML = `<b>Viendo como ${esc(PERSONAS[id].corto)}</b> <span>arrastra para mirar alrededor</span><div id="hud-vis"></div><button class="x">Salir (Esc)</button>`; hud.classList.add('on'); }
    if (mode === 'cctv') { hud.innerHTML = `<b>Cámara de seguridad</b> <span>Así queda grabado: la columna oculta los segundos previos</span><button class="x">Salir (Esc)</button>`; hud.classList.add('on'); }
  });
  hud.addEventListener('click', (e) => { if (e.target.closest('.x')) app.goPreset('general'); });

  // ───────────── popover de hotspots ─────────────
  const pop = $('#pop');
  app.addEventListener('hotspot', (e) => {
    const h = app.HOTSPOTS.find((x) => x.id === e.detail); if (!h) return;
    pop.innerHTML = `<button class="x" aria-label="Cerrar">×</button><div class="ico">${h.icon}</div><h4>${esc(h.titulo)}</h4><span class="tag">${esc(h.tag)}</span><p>${esc(h.txt)}</p><p class="ask"><b>Qué se podría sugerir al Juez:</b> ${esc(h.ask)}</p>${h.cam ? `<button class="mini go">${h.cam === 'cctv' ? 'Ver lo que ve la cámara' : 'Acercar la vista'}</button>` : ''}`;
    pop.classList.add('open'); pop.dataset.cam = h.cam || '';
  });
  pop.addEventListener('click', (e) => {
    if (e.target.closest('.x')) pop.classList.remove('open');
    if (e.target.closest('.go')) { const c = pop.dataset.cam; c === 'cctv' ? app.cctv() : app.goPreset(c); pop.classList.remove('open'); }
  });

  // ───────────── joystick táctil (paseo) ─────────────
  const joy = $('#joy'), knob = $('#joy i'); let jp = null;
  joy.addEventListener('pointerdown', (e) => { jp = e.pointerId; joy.setPointerCapture(jp); mv(e); });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId === jp) mv(e); });
  const end = () => { jp = null; knob.style.transform = ''; app.setJoystick(0, 0); };
  joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
  function mv(e) { const r = joy.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } knob.style.transform = `translate(${x * 30}px,${y * 30}px)`; app.setJoystick(x, -y); }

  // ───────────── atajos ─────────────
  addEventListener('keydown', (e) => {
    if (e.target.matches('input,select,textarea')) return;
    if (e.key === 'ArrowRight' && app.mode !== 'walk') app.seek(app.t + 1);
    if (e.key === 'ArrowLeft' && app.mode !== 'walk') app.seek(app.t - 1);
    if (e.key === '?' || e.key === 'h') $('#help').classList.toggle('open');
    if (e.key === 'Escape') $('#help').classList.remove('open');
  });
  markViews(); syncTools();
}
