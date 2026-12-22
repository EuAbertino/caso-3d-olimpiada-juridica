# Un puñetazo, una vida cambiada · Caso 3D

Reconstrucción 3D interactiva del caso de las **IX Olimpiadas Jurídicas · Universidad CEU Cardenal Herrera (Elche)**.
Salida de la discoteca *Sala Eclipse* (Alicante, 18 de abril de 2026, ≈ 03:15 h).

> **Ver en la web:** https://euabertino.github.io/caso-3d-olimpiada-juridica/
>
> Web estática (Three.js). Sin build ni dependencias de instalación: abre `index.html` desde un servidor estático.

## Qué permite hacer

- **Recorrer la escena** en órbita, cenital o en primera persona (paseo con WASD / joystick táctil).
- **Línea de tiempo** con los hechos *indiscutidos* (verde) y *controvertidos* (ámbar), cámara lenta en el golpe y modo «Cine» automático.
- **Tres versiones** del hecho controvertido: *hechos del caso* (los segundos previos como incógnita), *versión de la defensa* y *versión de la acusación*.
- **Ver como…** cada testigo: la cámara adopta los ojos y la orientación real de Claudia, Pablo, Lucía, Miguel Ángel, Alejandro o Daniel, con un indicador en directo de **qué podía ver** (ve / a medias / tapado / no mira).
- **Cámara de seguridad**: la grabación tal y como queda, con la **columna** que oculta los segundos previos al puñetazo y la **zona ciega** dibujada sobre el suelo.
- **Herramientas de inspección ocular**: líneas de visión, mapa de luz estimado, regla de distancias.
- **Paneles** con el caso, personajes (útil para defensa / acusación), las ocho vías de prueba del apartado 7, los puntos de debate A–G y la calificación jurídica (arts. 149.1, 147.1, 148.1, 20.4, 21, 22 CP).

## Rendimiento y móvil

- **Render bajo demanda**: si no cambia nada (pausa y cámara quieta) no se dibuja ningún frame: sin gasto de GPU ni batería.
- **Calidad adaptativa** (Capas → Calidad gráfica): Máxima / Alta / Media / Baja o *Automática*, que baja sola de nivel si el equipo va justo (y arranca en «Media» en GPUs integradas y móviles). Misma escena en todos los niveles; cambian la resolución interna, el coste de sombras y el brillo del neón.
- **Resolución dinámica**: mientras mueves la cámara se renderiza a ~70 % y vuelve a plena en cuanto paras.
- Materiales mates baratos (Lambert) y físicos solo donde se nota (asfalto, coches, cristal), geometría fundida por material y por zonas, personajes con dos niveles de detalle, sombras solo cuando algo se mueve y repartidas entre fotogramas, FXAA, bloom a cuarto de resolución y efecto de cámara de seguridad en un shader.
- Zoom propio con rueda/trackpad/pinch, proporcional al gesto y hacia el cursor.
- **Personajes**: esculpidos por código (`tools/bake-actors.js`) y guardados en `assets/*.bin.gz` (unos 4,8 MB en total). Cara, manos, pelo, ropa con pliegues y sombreado incluidos; esqueleto de 18 huesos animado en `js/actors.js`. La marcha se sincroniza con la distancia recorrida y el pie más bajo siempre apoya en el suelo.
- **Escenario**: calle, fachadas, tienda, coches, palmeras, asfalto mojado con reflejos y cielo generados por código en `js/world.js`, sin modelos ni imágenes descargados.
- **Móvil**: solo se ve la línea de tiempo; el resto (vistas, versión y velocidad, narración, capas, regla, panel del caso, ayuda) se abre con botones pequeños a los lados.

## Qué es hecho y qué es hipótesis

| Etiqueta | Significado |
|---|---|
| **CASO** | Consta literalmente en el enunciado. |
| **HIPÓTESIS** | Posiciones, distancias, luz, columna, cámara… El enunciado **no** los fija; es una reconstrucción razonable y es justo lo que una *inspección ocular* aclararía. |
| **APUNTE** | Apuntes jurídicos orientativos de apoyo. Contrástalos con el texto legal vigente. |

## Ejecutar en local

```bash
python3 -m http.server 8000
# abre http://localhost:8000
```

## Estructura

```
index.html        estructura y panel de ayuda
css/style.css     interfaz
js/content.js     TODOS los textos del caso (editable sin tocar el 3D)
js/world.js       entorno 3D, columna, cámara, capas didácticas, puntos de interés
js/actors.js      personajes articulados + sistema de fotogramas clave
js/icons.js       iconos SVG
js/story.js       coreografía y línea de tiempo (3 versiones)
js/main.js        motor: render, cámaras, visibilidad (raycast), regla
js/ui.js          paneles y controles
assets/           personajes ya esculpidos (los carga la web)
tools/            generador de personajes: tools/bake.sh (macOS, unos segundos)
js/vendor/three/  Three.js r160 (MIT) incluido para funcionar sin CDN
```

Para cambiar una posición (p. ej. mover la columna o la cámara) edita `G` en `js/world.js`; las líneas de visión y la zona ciega se recalculan solas.

## Licencias

Código propio: MIT. Three.js: MIT (ver `js/vendor/three/LICENSE`). El enunciado del caso pertenece a la organización de las Olimpiadas Jurídicas (CEU); aquí solo se reproduce lo necesario para la visualización y **no** se incluye el PDF original.
