// Coreografía de la escena. Los hechos INDISCUTIDOS son iguales en las tres versiones;
// solo cambian los segundos controvertidos previos al puñetazo (quién empujó / quién fue agresivo).
import { Track } from './actors.js';

export const T_END = 38;
export const VERSIONS = {
  neutra: { id: 'neutra', nombre: 'Hechos del caso', corto: 'Neutral', desc: 'Solo lo que consta: los segundos previos se muestran como incógnita.' },
  defensa: { id: 'defensa', nombre: 'Versión de la defensa', corto: 'Defensa', desc: 'Daniel empuja primero y levanta un brazo; Alejandro golpea por miedo.' },
  acusacion: { id: 'acusacion', nombre: 'Versión de la acusación', corto: 'Acusación', desc: 'Alejandro adopta una actitud agresiva; Daniel solo pedía explicaciones.' },
};

export const ambulanceX = (t) => {
  if (t < 26.5) return null;
  const u = Math.min(1, (t - 26.5) / 4.2);
  return -30 + 33.4 * (1 - Math.pow(1 - u, 2.2));
};

export function buildStory(ver = 'neutra') {
  const tr = {};
  const PI = Math.PI;

  // ───────── Alejandro ─────────
  const A = new Track({ x: 4.3, z: -3.2, yaw: -1.4, look: 'D' });
  A.k(4.5).k(8.6, { x: 3.4, z: -2.9, yaw: 0 }).k(10.8, { z: -2.75 });
  A.k(11.6, { shL: 0.9, elL: 1.3, headYaw: 0.15 }).k(12.6, { shL: 0.35, elL: 0.5, headYaw: -0.1 })
    .k(13.6, { shL: 1.05, elL: 1.5, shR: 0.5, elR: 1.0, twist: 0.1 }).k(14.7, { shL: 0.3, elL: 0.5, shR: 0.1, elR: 0.2, twist: -0.1 })
    .k(15.8, { shL: 0.8, elL: 1.2, twist: 0 }).k(16.3, { shL: 0.1, elL: 0.2, shR: 0, elR: 0.1, z: -2.7, headYaw: 0 });
  if (ver === 'neutra') {
    A.k(17.6, { z: -2.64, lean: 0.04, shL: 0.25, shR: 0.25, elL: 0.6, elR: 0.6 }).k(18.4, { z: -2.62 });
  } else if (ver === 'defensa') {
    A.k(16.95, { z: -3.1, lean: -0.32, shL: 0.7, shR: 0.7, abdL: 0.5, abdR: 0.5, elL: 0.5, elR: 0.5 }, 'o')
      .k(17.8, { z: -3.1, lean: -0.15, shL: 1.5, shR: 1.5, abdL: 0.15, abdR: 0.15, elL: 2.0, elR: 2.0 })
      .k(18.45, { z: -2.95, lean: 0.02 });
  } else {
    A.k(16.9, { z: -2.58, lean: 0.14, shL: 1.35, elL: 0.3, shR: 0.35, abdR: 0.6, elR: 1.0 }, 'o')
      .k(17.8, { z: -2.6, lean: 0.12, shL: 0.5, elL: 0.9, abdL: 0.5, abdR: 0.6, headPitch: 0.1 }).k(18.45, { z: -2.6 });
  }
  // puñetazo (común): el paso adelante deja el puño a la altura del rostro de Daniel en las tres versiones
  const PUNCH_Z = { neutra: -2.53, defensa: -2.74, acusacion: -2.52 }[ver];
  A.k(18.8, { shR: -0.35, elR: 2.4, twist: -0.4, shL: 1.2, elL: 1.9, abdL: 0.1, abdR: 0.1, lean: 0.0, fistL: 1, fistR: 1 })
    .k(19.16, { z: PUNCH_Z, shR: 2.02, elR: 0.1, abdR: -0.04, twist: 0.6, lean: 0.2, shL: 0.9, elL: 2.2, hipL: 0.38, kneeL: 0.3, hipR: -0.3, kneeR: 0.12 }, 's')
    .k(19.45, { shR: 1.95, twist: 0.7, elR: 0.35 }, 'o').k(20.2, { shR: 1.0, elR: 1.5, twist: 0.3, lean: 0.05, hipL: 0.1, kneeL: 0.1, hipR: -0.05, kneeR: 0.05 }).k(20.9, { shR: 0.5, elR: 0.9, shL: 0.5, elL: 0.9, twist: 0.1, lean: -0.04, fistL: 0, fistR: 0, hipL: 0, kneeL: 0, hipR: 0, kneeR: 0 });
  // después: manos a la cabeza y se aparta; permanece en el lugar
  A.k(22.0, { x: 3.7, z: -2.95, shL: 2.9, shR: 2.9, elL: 2.3, elR: 2.3, abdL: 0.7, abdR: 0.7, twist: 0, lean: 0.1, headPitch: 0.2, look: 'D' })
    .k(24.2, { x: 5.0, z: -2.3, shL: 0.0, shR: 0.0, elL: 0.2, elR: 0.2, abdL: 0, abdR: 0, headPitch: 0.1, yaw: -0.5 })
    .k(30.6, {}).k(32.0, { x: 5.1, z: -1.2, yaw: 0.2, shL: 1.0, elL: 1.2, look: 'amb' }).k(35.0, { shL: 0.5, elL: 0.9 });
  tr.alejandro = A;

  // ───────── Daniel ─────────
  const D = new Track({ x: -2.0, z: -6.0, yaw: 0, look: 'A' });
  D.k(0.8).k(3.8, { x: -1.3, z: -3.7, yaw: 0.25 }, 'l').k(5.2, { yaw: 0.9 })
    .k(6.9, { x: -0.4, z: -2.3, yaw: 1.2 }, 'l').k(9.7, { x: 2.7, z: -1.72, yaw: 1.5 }, 'l').k(10.8, { x: 3.4, z: -1.7, yaw: PI });
  D.k(11.7, { shR: 1.0, elR: 1.1, headYaw: -0.1 }).k(12.7, { shR: 0.3, elR: 0.5, shL: 0.7, elL: 1.0 }).k(13.8, { shR: 1.2, elR: 1.4, shL: 0.2, elL: 0.3, twist: 0.12 })
    .k(14.9, { shR: 0.2, elR: 0.4, shL: 0.9, elL: 1.2, twist: -0.1 }).k(15.9, { shR: 0.8, elR: 1.0, shL: 0.2, elL: 0.3, twist: 0 }).k(16.3, { shR: 0.1, elR: 0.2, shL: 0.1, elL: 0.2, headYaw: 0 });
  if (ver === 'neutra') {
    D.k(17.2, { z: -1.95, shL: 0.25, shR: 0.25, elL: 0.6, elR: 0.6 }).k(18.6, { z: -1.93 });
  } else if (ver === 'defensa') {
    // empuja primero: da un paso adelante con ambos brazos
    D.k(16.5, { z: -2.25, lean: 0.12, shL: 1.5, shR: 1.5, elL: 0.15, elR: 0.15 }, 'o')
      .k(17.35, { z: -2.12, lean: 0.0, shL: 0.5, shR: 0.4, elL: 0.8, elR: 0.8 })
      .k(17.85, { z: -2.12, shR: 2.5, elR: 1.1, abdR: 0.3, lean: 0.1 })      // levanta un brazo
      .k(18.6, { z: -2.15, shR: 2.4, elR: 1.0, lean: 0.12 });
  } else {
    D.k(16.8, { z: -1.93, shL: 0.3, shR: 0.3, abdL: 0.35, abdR: 0.35, elL: 0.8, elR: 0.8 })   // palmas abiertas: «pedir explicaciones»
      .k(17.6, { z: -1.92, shL: 0.35, shR: 0.3, elL: 0.9, elR: 0.8 }).k(18.6, { z: -1.92 });
  }
  // golpe recibido y caída hacia atrás
  D.k(19.13, {})
    .k(19.3, { headPitch: -0.6, headYaw: 0.35, lean: -0.22, twist: 0.25, shL: 0.6, shR: 0.7, abdL: 0.7, abdR: 0.8, elL: 0.6, elR: 0.5 }, 'o')
    .k(19.75, { z: -1.8, headPitch: -0.35, headYaw: 0.15, lean: -0.34, twist: 0.1, shL: 1.2, shR: 1.0, hipL: 0.3, kneeL: 0.5, hipR: -0.25, kneeR: 0.2 })
    .k(20.3, { z: -1.7, headPitch: 0.1, headYaw: 0, twist: 0, lean: -0.3, shL: 1.7, shR: 1.5, abdL: 1.0, abdR: 1.0, elL: 0.3, elR: 0.3, hipL: 0.35, kneeL: 0.45, hipR: 0.1, kneeR: 0.3, fall: 0.05 }, 's')
    .k(21.02, { fall: 0.46, hipL: 0.55, kneeL: 0.6, hipR: 0.4, kneeR: 0.5, headPitch: 0.25 }, 'q')
    .k(21.5, { fall: 1, lean: -0.1, shL: 0.7, shR: 0.55, abdL: 0.95, abdR: 0.85, elL: 0.35, elR: 0.3, headPitch: -0.15, hipL: 0.12, kneeL: 0.2, hipR: 0, kneeR: 0, look: 'none' }, 'a')
    .k(21.75, { headPitch: -0.02, shL: 0.55, shR: 0.45 }, 'o').k(22.3, { headPitch: -0.12, headYaw: 0.22, shL: 0.3, shR: 0.2, abdL: 0.75, abdR: 0.6 })
    .k(24.0, { hipL: 0.05, kneeL: 0.08 });
  tr.daniel = D;

  // ───────── Claudia ─────────
  const C = new Track({ x: -2.6, z: -6.5, yaw: 0, look: 'pair' });
  C.k(1.0).k(4.0, { x: -0.2, z: -3.9, yaw: 0.4 }, 'l').k(6.0, { yaw: 1.0 })
    .k(8.2, { x: 0.7, z: -2.5, yaw: 1.1 }, 'l').k(10.0, { x: 2.2, z: -1.15, yaw: 2.3 })
    .k(11.5, { shL: 0.9, elL: 2.2, shR: 0.9, elR: 2.2 }).k(14.7, {})
    // se aparta unos segundos de la discusión: NO mira (laguna de visión)
    .k(15.4, { x: 1.5, z: -0.9, yaw: -1.55, look: 'away', shL: 0.3, elL: 0.8, shR: 0.3, elR: 0.8 }, 'l').k(18.3, { x: 1.35, z: -0.9 })
    .k(18.8, { yaw: 2.4, look: 'pair' }).k(19.3, { shL: 1.0, elL: 2.0, shR: 1.0, elR: 2.0 })
    .k(21.7, { x: 1.7, z: -0.9, yaw: 1.4, look: 'D' }, 'l')
    .k(23.4, { x: 2.65, z: -0.95, yaw: 1.57, shL: 0.3, elL: 0.3, shR: 0.3, elR: 0.3 }, 'l')
    .k(24.4, { hipL: 0, kneeL: 1.57, hipR: 1.5, kneeR: 1.5, lean: 0.3, shL: 0.9, shR: 0.9, elL: 0.5, elR: 0.5 });
  tr.claudia = C;

  // ───────── Pablo ─────────
  const P = new Track({ x: -1.8, z: -6.7, yaw: 0, look: 'pair' });
  P.k(1.4).k(4.4, { x: -2.4, z: -4.0, yaw: 0.2 }, 'l').k(6.0, { yaw: 1.0 })
    .k(9.6, { x: 1.9, z: -2.5, yaw: 1.44 }, 'l').k(18.5, {})
    .k(19.4, { shL: 0.8, shR: 0.8, elL: 1.2, elR: 1.2 }).k(21.8, { x: 1.7, shL: 2.9, shR: 2.9, elL: 2.3, elR: 2.3, abdL: 0.6, abdR: 0.6, look: 'D' })
    .k(24.0, { x: 2.3, z: -2.0 }).k(26, {});
  tr.pablo = P;

  // ───────── Miguel Ángel (vigilante): llega cuando Daniel ya está en el suelo ─────────
  // no presencia nada antes: atiende la entrada, de espaldas a la discusión, y se gira al oír los gritos
  const M = new Track({ x: -0.2, z: -4.55, yaw: -1.35, look: 'none' });
  M.k(6, { headYaw: 0.25 }).k(12, { headYaw: -0.2 }).k(18, { headYaw: 0.1 }).k(21.0, { headYaw: 0 }).k(21.7, { yaw: 1.0, look: 'D' }).k(23.0, { x: -0.2, z: -2.9, yaw: 1.2, look: 'D' }, 'l').k(24.5, { x: 2.3, z: -2.5, yaw: 1.5 }, 'l')
    .k(25.8, { x: 4.1, z: -1.0, yaw: -1.57 }, 'l')
    .k(26.6, { hipL: 0, kneeL: 1.57, hipR: 1.5, kneeR: 1.5, lean: 0.25, shL: 0.9, shR: 0.9, elL: 0.5, elR: 0.5 });
  tr.miguel = M;

  // ───────── Lucía (testigo independiente) ─────────
  const L = new Track({ x: 6.9, z: -4.1, yaw: -0.35, look: 'D' });
  L.k(19.2).k(19.6, { shL: 2.4, shR: 2.4, elL: 2.3, elR: 2.3 }).k(22.4, {}).k(23.6, { x: 6.2, z: -3.2, shL: 0, shR: 0, elL: 0, elR: 0 }).k(24.6, {});
  tr.lucia = L;

  // ───────── Siluetas de los amigos de Alejandro (no identificados en el caso) ─────────
  const FA = new Track({ x: 5.2, z: -3.5, yaw: -1.6, look: 'A' }); FA.k(20).k(23, { x: 5.9, z: -3.7 }); tr.amigoA = FA;
  const FB = new Track({ x: 5.6, z: -2.6, yaw: -2.0, look: 'pair' }); FB.k(20).k(23, { x: 6.4, z: -2.7 }); tr.amigoB = FB;

  for (const k in tr) tr[k].prepare(T_END);

  // ───────── Sucesos para la línea de tiempo ─────────
  const contro = {
    neutra: 'Según algunos testigos, Daniel empujó primero a Alejandro. Otros sostienen que fue Alejandro quien adoptó una actitud agresiva. El caso no lo resuelve: por eso estos segundos se muestran como incógnita (❓).',
    defensa: 'VERSIÓN DE LA DEFENSA · Daniel empuja primero y levanta un brazo antes del golpe (Lucía). Alejandro piensa que va a ser golpeado y reacciona.',
    acusacion: 'VERSIÓN DE LA ACUSACIÓN · Alejandro adopta una actitud agresiva tras los comentarios; Daniel solo acudió a pedir explicaciones.',
  }[ver];
  const events = [
    { t0: 0, t1: 4.8, k: 'ctx', tit: 'Durante la noche', txt: 'Se habían producido comentarios y miradas entre ambos grupos de amigos. Daniel consideró que Alejandro había faltado al respeto a su novia, Claudia.', cam: 'general', fase: 'Antes' },
    { t0: 4.8, t1: 10.8, k: 'ctx', tit: 'Daniel se dirige a Alejandro', txt: 'Al salir del establecimiento, Daniel se dirige hacia Alejandro para pedirle explicaciones. ¿Pacífico o agresivo? Claudia: «solo pedir explicaciones». Lucía: «se aproximó de forma agresiva».', cam: 'seguir', fase: 'Aproximación' },
    { t0: 10.8, t1: 16.3, k: 'ind', tit: 'Discusión en voz alta', txt: 'Comienzan una discusión en voz alta, durante la cual se intercambian insultos.', cam: 'pareja', fase: 'Discusión' },
    { t0: 16.3, t1: 18.9, k: 'con', tit: '¿Quién inició la agresión física?', txt: contro, cam: ver === 'neutra' ? 'columna' : 'pareja', fase: 'Hecho controvertido' },
    { t0: 18.9, t1: 19.9, k: 'ind', tit: 'El puñetazo', txt: 'En un momento del enfrentamiento, Alejandro propina un puñetazo a Daniel en el rostro. (Hecho indiscutido: Alejandro lo reconoce).', cam: 'golpe', fase: 'Puñetazo' },
    { t0: 19.9, t1: 22.0, k: 'ind', tit: 'La caída', txt: 'Daniel pierde el equilibrio, cae hacia atrás y golpea violentamente la cabeza contra el bordillo de la acera.', cam: 'impacto', fase: 'Caída' },
    { t0: 22.0, t1: 28.5, k: 'ctx', tit: 'Tras los hechos', txt: 'El vigilante escucha gritos y acude cuando Daniel ya estaba en el suelo. Alejandro permanece en el lugar y colabora con los servicios de emergencia.', cam: 'pareja2', fase: 'Después' },
    { t0: 28.5, t1: T_END, k: 'ind', tit: 'Hospital · secuelas', txt: 'Traumatismo craneoencefálico grave que precisó intervención quirúrgica. Después, alteraciones neurológicas y dificultades de concentración cuya entidad y permanencia serán objeto de valoración pericial.', cam: 'general', fase: 'Consecuencias' },
  ];

  const b = [];
  const bub = (t0, t1, id, txt, tone = '') => b.push({ t0, t1, id, txt, tone });
  bub(0.6, 4.6, 'daniel', 'miradas'); bub(0.6, 4.6, 'alejandro', 'miradas');
  bub(11.2, 16.2, 'daniel', 'insultos'); bub(11.8, 16.2, 'alejandro', 'insultos');
  if (ver === 'neutra') { bub(16.5, 18.7, 'daniel', '?', 'q'); bub(16.5, 18.7, 'alejandro', '?', 'q'); }
  if (ver === 'defensa') { bub(16.4, 17.5, 'daniel', 'empuja', 'acus'); bub(17.6, 18.8, 'daniel', 'levanta el brazo', 'acus'); bub(17.0, 18.8, 'alejandro', 'miedo', 'def'); }
  if (ver === 'acusacion') { bub(16.5, 18.7, 'alejandro', 'actitud agresiva', 'def'); bub(16.6, 18.7, 'daniel', 'pide explicaciones', 'acus'); }
  bub(19.2, 20.8, 'alejandro', 'puñetazo'); bub(19.5, 20.8, 'daniel', 'golpe en el rostro');
  
  bub(21.9, 25, 'miguel', 'acude');
  bub(27, 34, 'daniel', 'emergencias');
  bub(15.4, 18.3, 'claudia', 'mira hacia otro lado', 'test');
  return { tracks: tr, events, bubbles: b, T: T_END };
}
