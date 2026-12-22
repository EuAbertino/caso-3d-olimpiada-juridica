// Contenido del caso "Un puñetazo, una vida cambiada" — IX Olimpiadas Jurídicas CEU Elche.
// Tres niveles de fiabilidad en toda la web:
//   [CASO]      lo que dice literalmente el enunciado
//   [HIPÓTESIS] posiciones/medidas de la escena que el enunciado NO fija (de ahí la utilidad de proponer inspección ocular)
//   [APUNTE]    apuntes jurídicos orientativos de apoyo (contrastar con el texto legal vigente)

export const META = {
  titulo: 'Un puñetazo, una vida cambiada',
  evento: 'IX Olimpiadas Jurídicas · Universidad CEU Cardenal Herrera · Elche',
  fecha: 'Sábado 18 de abril de 2026 · ≈ 03:15 h',
  lugar: 'Salida de la discoteca Sala Eclipse · zona de ocio de Alicante',
};

export const RESUMEN =
  'Una discusión entre dos jóvenes a la salida de una discoteca termina con uno de ellos gravemente lesionado. ' +
  'El otro reconoce haberle propinado un puñetazo, pero sostiene que actuó para defenderse de una agresión. ' +
  'Los testigos ofrecen versiones contradictorias, la grabación de seguridad es incompleta y el informe médico acredita lesiones graves, ' +
  'pero no aclara quién inició el enfrentamiento.';

export const OBJETIVO =
  'Que comprendan que el Derecho Penal no consiste únicamente en determinar quién ha sufrido un daño, sino en acreditar quién es jurídicamente responsable de él y si concurren circunstancias que excluyen o modifican esa responsabilidad.';

export const INDISCUTIDOS = [
  'Hubo una discusión.',
  'Alejandro propinó el golpe.',
  'Daniel sufrió lesiones graves tras caer.',
];

export const CONTROVERTIDOS = [
  'Quién inició la agresión física.',
  'Si existía una amenaza inmediata.',
  'Si la reacción fue necesaria.',
  'Si concurrió legítima defensa.',
  'Qué calificación jurídica corresponde a las lesiones.',
];

export const ROLES = [
  { n: 'Ministerio Fiscal', d: 'Acusación pública: defiende el interés social.', c: 'var(--c-fiscal)' },
  { n: 'Acusación particular', d: 'Representa a Daniel, formula acusación, interroga y solicita condena e indemnización.', c: 'var(--c-acus)' },
  { n: 'Defensa', d: 'Representa a Alejandro, cuestiona la acusación, propone prueba y solicita absolución o calificación subsidiaria.', c: 'var(--c-def)' },
  { n: 'Jurado académico', d: 'Evalúa argumentación, prueba, técnica procesal y respeto a los derechos fundamentales; valora pruebas y dicta un veredicto motivado.', c: 'var(--c-jurado)' },
];

// ───────────────────────── PERSONAJES ─────────────────────────
// side: def (defensa) | acus (acusación) | test (testigo independiente / neutral) | peri
export const PERSONAS = {
  alejandro: {
    nombre: 'Alejandro Serrano Martínez', corto: 'Alejandro', edad: 19, rol: 'ACUSADO', side: 'def',
    caso:
      'Estudiante de un ciclo superior de Administración y Finanzas. Trabaja algunos fines de semana en un restaurante familiar. Reservado, poco conflictivo, sin antecedentes penales. Practica deporte habitualmente. Reconoce haber dado un puñetazo a Daniel, pero afirma que actuó por miedo y para evitar ser golpeado. Insiste en que no pretendía causarle lesiones graves.',
    cita: '«Le di un golpe porque pensé que él iba a pegarme. No quería hacerle daño. Todo ocurrió muy rápido.» — declaración policial',
    def: [
      'Sin antecedentes y perfil poco conflictivo: refuerza su credibilidad y la versión del miedo.',
      'Permaneció en el lugar y colaboró con emergencias: conducta posterior incompatible con voluntad de dañar.',
      'Su declaración policial inmediata ya contenía la tesis defensiva (pensó que iba a ser golpeado).',
    ],
    acus: [
      'Practica deporte habitualmente: capacidad para graduar o contener el golpe.',
      'La acusación sostiene que hubo comentarios molestos previos suyos (provocación).',
      'Querer golpear a la cara asume un riesgo previsible: la caída contra una acera.',
    ],
  },
  daniel: {
    nombre: 'Daniel Romero García', corto: 'Daniel', edad: 18, rol: 'PERJUDICADO · ACUSACIÓN PARTICULAR', side: 'acus',
    caso:
      'Alumno de primer curso universitario. Sociable, impulsivo y muy protector con sus amigos. Había consumido alcohol aquella noche. Sostiene que Alejandro lo golpeó sin motivo suficiente. Como consecuencia de la caída sufrió un traumatismo craneoencefálico, fue intervenido quirúrgicamente y presenta secuelas que afectan a su vida académica y cotidiana.',
    def: [
      'Impulsivo y con alcohol: percepción alterada y actitud previsiblemente confrontativa (fue él quien se dirigió a Alejandro).',
      'Testigo independiente: se acercó «de forma agresiva» y «levantó un brazo antes del golpe».',
    ],
    acus: [
      'Solo acudió a pedir explicaciones; la reacción fue desproporcionada y cayó sin posibilidad de protegerse.',
      'Daño grave e indiscutible: TCE, cirugía y secuelas que afectan a su vida académica y cotidiana.',
    ],
  },
  claudia: {
    nombre: 'Claudia Morales Vidal', corto: 'Claudia', edad: 18, rol: 'TESTIGO · NOVIA DE DANIEL', side: 'acus',
    caso:
      'Estudiante de Bachillerato. Afirma que Alejandro había realizado comentarios molestos durante la noche y que Daniel únicamente acudió a pedirle explicaciones. Vio el golpe, pero reconoce que durante unos segundos estaba intentando apartarse de la discusión.',
    def: [
      'Es la pareja de la víctima: interés en el resultado.',
      'Reconoce que durante unos segundos NO miraba: no puede descartar un empujón o gesto previo de Daniel.',
    ],
    acus: [
      'Presencial del golpe y del contexto: sitúa el origen en comentarios de Alejandro.',
      'Su reconocimiento de la laguna temporal aumenta, no resta, su sinceridad.',
    ],
  },
  pablo: {
    nombre: 'Pablo Ferrer Soler', corto: 'Pablo', edad: 19, rol: 'TESTIGO · AMIGO DE DANIEL', side: 'acus',
    caso:
      'Amigo de Daniel desde la infancia. Presenció la discusión y sostiene que Alejandro fue quien actuó de forma violenta. Sin embargo, su primera declaración policial presenta diferencias respecto de la versión que ofrece posteriormente.',
    def: [
      'Amistad de la infancia → falta de imparcialidad.',
      'Contradicción entre su primera declaración policial y la posterior: confrontarlas en el interrogatorio (cf. art. 714 LECrim).',
    ],
    acus: [
      'Testigo presencial: coincide en lo esencial (Alejandro actuó con violencia).',
      'Las diferencias pueden ser de matiz y no sustanciales; el relato posterior es más completo.',
    ],
  },
  lucia: {
    nombre: 'Lucía Beltrán Ortiz', corto: 'Lucía', edad: 23, rol: 'TESTIGO', side: 'test',
    caso:
      'Trabajadora de un establecimiento próximo. No conoce personalmente a ninguno de los implicados. Afirma que vio a Daniel aproximarse de forma agresiva a Alejandro y levantar un brazo antes del golpe. No puede asegurar si pretendía agredirlo.',
    def: [
      'Única testigo independiente: confirma una aproximación agresiva y un brazo levantado ANTES del golpe → apariencia razonable de agresión inminente.',
      'Su prueba pesa más que la de los amigos de la víctima (sin interés en el resultado).',
    ],
    acus: [
      'No puede asegurar que Daniel pretendiera agredir: el brazo levantado es ambiguo (gesticular, apartar…).',
      'Sin agresión ilegítima acreditada no hay legítima defensa; «aproximarse» no es «agredir».',
    ],
  },
  miguel: {
    nombre: 'Miguel Ángel Torres Ruiz', corto: 'Miguel Ángel', edad: 46, rol: 'TESTIGO · VIGILANTE DE SEGURIDAD', side: 'test',
    caso:
      'Trabaja en la discoteca desde hace ocho años. Escuchó gritos y acudió cuando Daniel ya estaba en el suelo. Aporta información sobre la iluminación, la ubicación de los implicados y la existencia de una cámara de seguridad.',
    def: [
      'Testigo de referencia, no presencial: lo relevante es que revela la cámara y la iluminación → pedir la grabación íntegra.',
      'La iluminación condiciona la percepción de los testigos y del propio Alejandro.',
    ],
    acus: [
      'Vio el estado inmediato de ambos: quién estaba en el suelo y quién permanecía de pie.',
      'La cámara es una prueba objetiva que puede neutralizar el sesgo de los amigos.',
    ],
  },
  perito: {
    nombre: 'Dra. Médico forense', corto: 'Perito forense', edad: null, rol: 'PERITO', side: 'peri', fueraEscena: true,
    caso:
      'Especialista en valoración del daño corporal. Explica la gravedad de las lesiones, el mecanismo de producción y las secuelas. Puede afirmar que las lesiones son compatibles con una caída tras recibir un golpe, pero no determinar quién inició la discusión ni si existió legítima defensa.',
    def: [
      'El informe no fija una secuela médico-legal concreta y acreditada: sin ella no procede el art. 149 CP (nota de la organización).',
      'El mecanismo es la caída contra el bordillo: discutir causalidad e imputación objetiva del resultado.',
    ],
    acus: [
      'Lesiones compatibles con caída tras golpe: nexo causal acreditado.',
      'Si la secuela es permanente (grave enfermedad somática o psíquica / inutilidad funcional) → art. 149.1 CP.',
    ],
  },
  amigos: {
    nombre: '¿Amigos de Alejandro?', corto: 'Amigos de Alejandro', edad: null, rol: 'NO CONSTA EN EL CASO', side: 'hipo', fueraEscena: false,
    caso:
      'El enunciado habla de «comentarios y miradas entre ambos grupos de amigos», así que existe un grupo de Alejandro. Pero NO identifica a ningún testigo de ese lado. Se representan como siluetas fantasma.',
    def: [
      'Oportunidad para la defensa: identificar y proponer su testifical (¿vieron a Daniel empujar o levantar el brazo?).',
    ],
    acus: [
      'Si existieran y no declaran, la acusación puede subrayar la ausencia de testigos favorables a la defensa.',
    ],
  },
};

// ───────────────────────── PRUEBAS (§7 del caso) ─────────────────────────
// anchor: id de hotspot 3D ; cam: preset de cámara
export const PRUEBAS = [
  {
    id: 'interrogatorio', tipo: 'INTERROGATORIO', icono: '🎙️',
    caso: 'Con ella se puede pedir al Juez que declare el acusado.',
    ideas: ['Declaración de Alejandro: miedo, rapidez, ausencia de intención de lesionar gravemente.', 'Declaración de Daniel: ¿qué hizo con el brazo?, ¿cuánto había bebido?, ¿por qué se acercó?'],
  },
  {
    id: 'documentos', tipo: 'DOCUMENTOS', icono: '📄', anchor: 'bordillo', cam: 'impacto',
    caso: 'Atestado policial, informes médicos, gastos, fotografías de la posición del bordillo y características de la acera, así como todo documento que pueda aportar información sobre los hechos y relevancia para la dinámica de la caída.',
    ideas: ['Fotos y medidas del bordillo (altura, arista, estado de la acera): dinámica de la caída.', 'Informe de alta/ingreso hospitalario, parte de urgencias y facturas (responsabilidad civil).', 'Primera declaración policial de Pablo frente a la posterior.'],
  },
  {
    id: 'testifical', tipo: 'TESTIFICAL', icono: '🗣️', cam: 'general',
    caso: 'Podemos pedir al Juez que cite a juicio a todas aquellas personas que puedan tener conexión con este asunto.',
    ideas: ['Los cuatro testigos del caso (Claudia, Pablo, Lucía y Miguel Ángel) + los amigos de Alejandro (no identificados).', 'Otros clientes y personal de la sala; conductores o viandantes de la zona.', 'Personal sanitario / emergencias que atendió a Daniel.'],
  },
  {
    id: 'pericial', tipo: 'PERICIAL', icono: '🩺',
    caso: 'El Juez puede designar a expertos en la materia y también las partes pueden proponerlo para intentar defender su posición.',
    ideas: ['Forense: gravedad, mecanismo, secuelas permanentes y su concreción.', 'Pericial de parte: biomecánica de la caída; neuropsicología para las secuelas académicas.', 'Alcoholemia / toxicología de Daniel (si hay analítica hospitalaria).'],
  },
  {
    id: 'inspeccion', tipo: 'INSPECCIÓN OCULAR', icono: '🔦', anchor: 'camara', cam: 'cctv',
    caso: 'Se puede proponer que S.Sª pueda desplazarse a los escenarios donde ocurrieron los hechos denunciados a los efectos de ver en directo la situación exacta de todos los elementos.',
    ideas: ['Comprobar in situ qué cubre realmente la columna desde la cámara.', 'Iluminación nocturna real en el punto del enfrentamiento.', 'Distancias y visibilidad de cada testigo (herramientas «Regla» y «Líneas de visión» de esta web).'],
  },
  {
    id: 'interceptacion', tipo: 'INTERCEPTACIÓN DE COMUNICACIONES ORALES', icono: '📱',
    caso: 'Le puedo pedir al Juez la autorización para la intervención del teléfono del acusado o mensajes intercambiados.',
    ideas: ['Mensajes previos de Alejandro y Daniel (¿hubo amenazas o quedada?).', 'Requiere autorización judicial y proporcionalidad: argumento a favor y en contra de pedirla en un delito de lesiones.'],
  },
  {
    id: 'captacion', tipo: 'CAPTACIÓN Y GRABACIÓN DE COMUNICACIONES', icono: '📹', anchor: 'camara', cam: 'cctv',
    caso: 'Le podríamos pedir la grabación de las cámaras o la intervención de los teléfonos y/o redes sociales.',
    ideas: ['Grabación íntegra de la cámara de la sala (y su cadena de custodia: ¿por qué está incompleta?).', 'Cámaras de establecimientos próximos (el de Lucía) y de la vía pública.', 'Vídeos o historias en redes sociales de esa noche.'],
  },
  {
    id: 'otras', tipo: 'CUALESQUIERA OTRAS PRUEBAS', icono: '💡',
    caso: 'Dad libertad a vuestra imaginación para ofrecernos propuestas que pudieran acreditar la inocencia o culpabilidad de las partes.',
    ideas: ['Reconstrucción de los hechos con los intervinientes.', 'Registro de entradas/salidas y aforo de la sala; consumo de alcohol de los grupos.', 'Informe de las lesiones de Alejandro (¿le tocó o empujó Daniel? marcas en ropa / cuerpo).'],
  },
];

// ───────────────────────── PUNTOS DE DEBATE (§3 del caso) ─────────────────────────
export const DEBATE = [
  {
    id: 'A', titulo: 'Legítima defensa', cam: 'pareja',
    q: ['¿Existió una agresión ilegítima previa?', '¿Era necesario responder con un puñetazo?', '¿Provocó Alejandro suficientemente el enfrentamiento?', '¿Qué importancia tiene la rapidez de los acontecimientos?'],
    escena: 'Cambia entre «Versión defensa» y «Versión acusación» en la línea de tiempo y compara el instante anterior al golpe. Mira con la vista de Lucía qué se ve.',
    def: 'Aproximación agresiva + brazo levantado (Lucía) = agresión inminente. Reacción instintiva en un contexto de segundos: la necesidad racional se valora ex ante, sin exigir cálculo.',
    acus: 'Sin agresión actual no hay legítima defensa; un puñetazo a la cara ante una discusión verbal es desproporcionado. Alejandro habría provocado con comentarios.',
    apunte: 'Art. 20.4 CP: agresión ilegítima · necesidad racional del medio · falta de provocación suficiente. Si falta alguno (menos la agresión ilegítima, esencial) → eximente incompleta (art. 21.1 y 68 CP). Defensa putativa (creencia errónea) → error (art. 14 CP).',
  },
  {
    id: 'B', titulo: 'Intención y responsabilidad', cam: 'impacto',
    q: ['¿Querer golpear equivale a querer causar lesiones gravísimas?', '¿Puede existir responsabilidad penal por un resultado no deseado?', '¿Qué consecuencias eran previsibles?'],
    escena: 'El bordillo está a pocos centímetros de la cabeza de Daniel. ¿Era previsible la caída? Mide la distancia con la herramienta «Regla».',
    def: 'Quiso defenderse, no lesionar gravemente; el resultado (TCE) deriva del azar de la caída. Como mucho imprudencia (art. 152 CP) y no dolo.',
    acus: 'Un puñetazo en el rostro a una persona de pie junto a un bordillo asume el riesgo de caída (dolo eventual). Querer golpear = aceptar sus consecuencias previsibles.',
    apunte: 'Art. 5 CP: no hay pena sin dolo o imprudencia. Dolo directo / eventual / imprudencia grave o leve. Distinguirlos es una de las competencias que el caso pide trabajar.',
  },
  {
    id: 'C', titulo: 'Valoración de la prueba', cam: 'cctv',
    q: ['¿Qué credibilidad merece un amigo de la víctima frente a una testigo independiente?', '¿Qué puede demostrar una grabación incompleta?', '¿Cómo deben valorarse las contradicciones?'],
    escena: 'Pulsa «Cámara de seguridad»: la zona roja es lo que la columna oculta. Después prueba el POV de cada testigo para ver qué pudo observar de verdad.',
    def: 'La grabación es neutral pero incompleta: lo que no se ve no puede ir contra el reo. Pablo y Claudia tienen vínculo afectivo y laguna de visión; Lucía es independiente.',
    acus: 'La grabación sí muestra la caída y parte de la discusión; la columna no convierte en dudoso lo que sí consta. Las diferencias de Pablo son de matiz.',
    apunte: 'Valoración en conciencia y con motivación (arts. 741 LECrim y 120.3 CE). Contradicciones: art. 714 LECrim (confrontar declaración sumarial y de juicio).',
  },
  {
    id: 'D', titulo: 'Lesiones y causalidad', cam: 'impacto',
    q: ['¿El golpe causó jurídicamente todas las lesiones?', '¿Qué importancia tiene el impacto contra el bordillo?', '¿Qué acredita realmente el informe médico?'],
    escena: 'Foco en el impacto craneal contra el bordillo. Sugerir fotografías y medidas de la acera (prueba documental del caso).',
    def: 'La lesión grave nace del choque con el bordillo, no del puñetazo en sí; el informe no concreta una secuela permanente → no es 149 CP.',
    acus: 'Sin el golpe no hay caída: el bordillo es parte del curso causal previsible (imputación objetiva). El TCE grave con cirugía y secuelas encaja en 149.1.',
    apunte: 'Nota de la organización: no toda lesión cerebral grave permite aplicar automáticamente el art. 149 CP; hace falta una secuela médico-legal suficientemente concreta y acreditada.',
  },
  {
    id: 'E', titulo: 'Presunción de inocencia', cam: 'general',
    q: ['¿Qué debe probar la acusación?', '¿Qué ocurre cuando existen dos versiones plausibles?', '¿Es posible absolver a una persona pese a que el daño sufrido por la víctima sea indiscutible?'],
    escena: 'Mira los hechos indiscutidos (verde) y controvertidos (ámbar) de la línea de tiempo: la carga de acreditar los controvertidos recae en la acusación.',
    def: 'Dos versiones plausibles sobre quién inició la agresión → duda razonable → in dubio pro reo. Daño indiscutible ≠ responsabilidad penal.',
    acus: 'La duda debe ser razonable y no meramente hipotética: la mecánica es lesiva y reconocida; la legítima defensa debe acreditarla quien la alega.',
    apunte: 'Art. 24.2 CE. Hay prueba de cargo suficiente, lícita y practicada con garantías, o hay absolución. En la eximente, la jurisprudencia exige probar los presupuestos fácticos a quien la invoca, pero la duda sobre ellos tampoco puede perjudicar al reo.',
  },
  {
    id: 'F', titulo: 'Reparación del daño', cam: 'general',
    q: ['¿Qué gastos médicos, perjuicios personales, secuelas y consecuencias académicas podrían dar lugar a responsabilidad civil?', '¿Cómo se justifican y cuantifican?'],
    escena: 'Pestaña «Pruebas» → Documentos: facturas, informes, calificaciones y matrículas de Daniel.',
    def: 'Si hay condena: pedir moderación, consignar cantidad (atenuante de reparación del daño, art. 21.5 CP) y discutir la secuela.',
    acus: 'Gastos sanitarios, daño moral, secuelas, perjuicio académico (curso perdido, rendimiento) y lucro cesante futuro. Se cuantifica con informe pericial.',
    apunte: 'Responsabilidad civil derivada del delito: arts. 109 y ss. CP. El baremo de tráfico se usa con frecuencia de forma orientativa.',
  },
  {
    id: 'G', titulo: 'Derecho de defensa', cam: 'general',
    q: ['Si Daniel ha sufrido unas lesiones gravísimas y Alejandro reconoce haberle golpeado, ¿por qué sigue siendo imprescindible celebrar un juicio y garantizarle un abogado defensor?'],
    escena: 'Alejandro reconoce el golpe (hecho indiscutido) y aun así la historia no acaba: faltan las circunstancias que excluyen o modifican su responsabilidad.',
    def: 'Reconocer el hecho no es reconocer el delito: la legítima defensa, la calificación y la pena se debaten en juicio. Toda persona tiene derecho a una defensa efectiva.',
    acus: 'El derecho de defensa también protege a la víctima: un juicio con garantías legitima la condena y la reparación.',
    apunte: 'Arts. 17.3 y 24 CE; competencia ética fundamental del caso: derecho a una defensa efectiva con independencia de la gravedad de los hechos o de la opinión social.',
  },
];

// ───────────────────────── CALIFICACIÓN JURÍDICA (§1 del caso) ─────────────────────────
export const CALIFICACION = [
  {
    art: 'Art. 149.1 CP', tag: 'Acusación principal', tone: 'acus',
    tit: 'Lesiones muy graves',
    txt: 'Presunto delito de lesiones si el informe médico-forense acredita una secuela permanente que constituya grave enfermedad somática o psíquica o una de las pérdidas o inutilidades funcionales comprendidas en el precepto.',
    pena: 'Prisión de 6 a 12 años',
    nota: 'Nota de la organización: no toda lesión cerebral grave permite aplicar automáticamente el art. 149 CP; la secuela debe describirse de forma suficientemente concreta y acreditada.',
  },
  {
    art: 'Art. 147.1 CP', tag: 'Subsidiaria', tone: 'acus',
    tit: 'Lesiones básicas',
    txt: 'Lesión que menoscabe la integridad corporal o salud física o mental y que requiera objetivamente, además de una primera asistencia facultativa, tratamiento médico o quirúrgico.',
    pena: 'Prisión de 3 meses a 3 años o multa de 6 a 12 meses',
    nota: 'Aquí la cirugía sí cumple «tratamiento quirúrgico».',
  },
  {
    art: 'Art. 148.1 CP', tag: 'Eventual con 147.1', tone: 'acus',
    tit: 'Lesiones agravadas por el medio',
    txt: 'Si en la agresión se hubieren utilizado armas, instrumentos, objetos, medios, métodos o formas concretamente peligrosas para la vida o la salud. Solo si se acredita la concreta peligrosidad del medio empleado en las circunstancias del caso.',
    pena: 'Prisión de 2 a 5 años',
    nota: 'Debate: ¿es un puñetazo un «medio concretamente peligroso» junto a un bordillo? ¿cuenta el bordillo como medio?',
  },
  {
    art: 'Art. 20.4 CP', tag: 'Defensa principal', tone: 'def',
    tit: 'Legítima defensa (eximente)',
    txt: 'Defensa de la persona o derechos propios o ajenos con tres requisitos: agresión ilegítima; necesidad racional del medio empleado para impedirla o repelerla; falta de provocación suficiente por parte del defensor.',
    pena: 'Exención de responsabilidad criminal (absolución)',
    nota: 'Si no concurren todos los requisitos, apreciación incompleta (art. 21.1 CP): pena inferior en uno o dos grados (art. 68 CP) si hay agresión ilegítima.',
  },
  {
    art: 'Arts. 20, 21 y 22 CP', tag: 'Abierto', tone: 'def',
    tit: 'Eximentes, atenuantes y agravantes',
    txt: 'El caso permite usar «cuantos argumentos y legislación se consideren oportunos». Posibles líneas: atenuante de confesión (21.4: reconoció el golpe a la policía), reparación del daño (21.5), analógica (21.7); agravantes como abuso de superioridad (22.2), poco sostenible entre jóvenes de edad similar.',
    pena: '',
    nota: 'Alcohol de Daniel: no atenúa su responsabilidad (es la víctima) pero sí afecta a su credibilidad y a su percepción.',
  },
];

export const AVISO =
  'Material de apoyo para preparar la Olimpiada. El enunciado oficial es la única fuente de los hechos. ' +
  'Las posiciones, medidas, iluminación y trayectorias de la escena son una reconstrucción hipotética (marcadas como tal) porque el enunciado no las fija. ' +
  'Los apuntes jurídicos son orientativos: contrasta siempre con el texto legal vigente y con tu tutor.';
