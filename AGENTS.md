# AGENTS.md — Pobre Conejo

Guía para agentes de código (Claude Code, OpenAI Codex) y personas que trabajen en el repositorio. Léela entera antes del primer cambio. Las personas del equipo son Alejandro y Paula; la interfaz del juego está en **español** y debe seguir así.

## 1. Qué es

Recreación fan de *Poor Bunny!* (Jussi Simpanen · Adventure Islands): un conejo en una arena de una sola pantalla come zanahorias mientras esquiva obstáculos que **se acumulan y no desaparecen**. Modos: un jugador, dos en el mismo ordenador (cooperativo / versus) y Arcade online para 2–4 (cooperativo / versus). Empezó como un artefacto de Claude de un solo archivo y se migró a este repositorio.

## 2. Cómo ejecutar y comprobar

```bash
npm start            # http://localhost:8080 (estáticos + relé online en /ws)
npm run check        # sintaxis de todos los scripts
npm test             # tests del servidor (node:test, sin dependencias)
npm run test:e2e     # arcade online e historia cooperativa (requiere Playwright)
npm run build:single # dist/pobre-conejo.html, todo en un archivo
```

Antes de dar un cambio por terminado: `npm run check && npm test`, y `npm run test:e2e` si tocas red, burbuja, fin de partida, salas o `applyW`/`packW`. Añade `?debug=1` a la URL para exponer `window.__PC` (`G`, `B`, `die`, `addHz`, `restart`, `NET`, `TW`), que usan los tests.

## 3. Arquitectura

Sin paso de compilación y sin dependencias. El navegador carga scripts clásicos:

| Archivo | Contenido |
|---|---|
| `public/js/net.js` | `window.PCNet`: elige transporte y expone una API de "sala". |
| `public/js/music.js` | `window.PCMusic`: música generada con WebAudio (canciones, secuenciador, remates). |
| `public/js/worlds.js` | `window.PCWorlds`: mundos del Arcade (plataformas, física, calendario de obstáculos) y sus escenarios pintados en código. Ver §4.6. |
| `public/js/arcade-world-skins.js` | 50 skins de los cuatro mundos, ropajes en píxeles, órbitas, partículas y estelas. |
| `public/js/arcade-ten-islands.js` | `window.PCTenIslands` dibuja Las diez islas y conserva el orden de la lámina aprobada. |
| `public/js/arcade-island-skins.js` | `window.PCIslandSkins`: 50 skins de El Ascensor y las diez islas, con el gorro, la ropa y la espalda en filas de texto. |
| `public/js/arcade-island-effects.js` | Halo, órbitas, partículas, contorno iluminado y estela propios de cada una de esas 50 skins. |
| `public/js/shop/` | Un módulo por sección de la tienda. `core.js` registra artículos, `market.js` presenta la tienda y `play.js` dibuja el equipo en Arcade. |
| `server/community.js` | Publicaciones de perfil y registro de donaciones al árbol. |
| `public/js/eclipse.js`, `public/js/umbra.js` | Arte y efectos de Aureón y Umbra, exclusivas de la sesión del creador. |
| `public/js/shop/skins.js` | Armario, búsqueda, filtros, paginación y vista previa del catálogo. |
| `public/js/arcade-wardrobe.js` | Catálogo de skins, equivalencias de IDs retirados y perfiles locales de Arcade. |
| `public/js/tower.js` | `window.PCTower`: lógica determinista de El Ascensor (generación de plantas, plataformas, trampas, taladro, cámara y snapshots), sin dibujo. Es de Codex; ver §4.7. |
| `public/js/game.js` | El núcleo del juego dentro de un único bloque `{ … }` (ámbito léxico compartido, sin globales salvo `window.__PC` en depuración). |
| `public/index.html` / `styles.css` | Marcado (cabecera, mueble de la máquina, canvas, superposiciones, ayuda) y estilos. En un móvil en horizontal (`orientation:landscape`, alto ≤ 540 px, `pointer:coarse`) el mueble ocupa toda la pantalla: barra fina arriba y, jugando, ◀ ▶ a la izquierda y ▼ / Saltar a la derecha (en la historia con dos jugadores, un mando completo a cada lado). Los menús usan todo el ancho y se reparten en dos columnas. |
| `server/server.js` | Servidor HTTP de `public/` + relé de presencia por WebSocket. |
| `server/ws.js` | WebSocket mínimo (RFC 6455, solo texto) sin dependencias. |
| `tools/build-single.mjs` | Inserta CSS y JS en un solo HTML (para publicarlo como artefacto de Claude). |

### 3.1 `game.js` por secciones (en este orden)

1. **Constantes**: lienzo lógico `W×H = 320×180`; arena entre troncos `AL=24`…`AR=296`; suelo `GY=152`; física `GR=1150` (gravedad), `JV=-345` (salto), `RUN=118`; maza `MX,MY,MR`. `PL` = plataformas (índice 0 = suelo; luego disposición fija 3-2-3 en y = 118, 83, 48).
2. **Sprites**: todo es pixel art generado en código. `spr()` pinta en un canvas y añade contorno oscuro (`OUT`) dilatando la silueta; `pixmap()` convierte filas de texto en sprites; `ballSpr()` cachea bolas sombreadas (con o sin pinchos). Conejos: `BUN_HEAD` + `BUN_BODY` (3 fotogramas: quieto, correr, salto), `BS[i].r` derecha / `.l` izquierda; colores en `COL`.
3. **Escenario**: se pre-renderiza una vez en dos capas: `BK` (cielo, nubes, montañas, árboles de fondo, arbustos) y `FG` (copa, troncos, suelo, plataformas). Las sierras y flechas se dibujan **entre** ambas capas para que entren en troncos y suelo. En el Bosque, las flechas se dibujan delante de la copa hasta alcanzar la altura de las plataformas superiores.
4. **Sonido y música**: `tone()`/`sfx()` efectos con WebAudio. La música está en `public/js/music.js` (`window.PCMusic`); `game.js` solo llama a `music()` cada fotograma (pasa escena, zanahorias, peligro y `G.q`), `sting(récord)` al acabar y `PCMusic.cont` al seguir. Ver §4.5. Botones Música/Efectos (y tecla M) guardados en `localStorage` (`pc-music`, `pc-sfx`). Sin archivos de audio.
5. **Entrada**: `keys` por `KeyboardEvent.code` + botones táctiles (`TL/TR/TJ/TD`); conjuntos `KS.wasd`, `KS.arr`, `KS.all`.
6. **Estado**: `G` (partida) y `B` (hasta cuatro conejos). Campos clave de `G`: `ph` (`menu|lobby|play|over`), `kind` (`solo|coop|vs`), `gt` (tiempo de juego), `q` (número de partida), `hz` (obstáculos), `lv` (índice en el calendario `WD.sched`), `sc` (zanahorias por puesto), `car`/`gd` (zanahoria / dorada), `endAt`. Conejo: `x,y` (pies), `mode` (0 vivo, 1 golpeado cayendo, 2 en burbuja), `loc` (lo controla este ordenador), `act` (participa), `inv` (invulnerable, s).
7. **Obstáculos** (ver §4.3): `hzPos(h, t)` es una **función pura** del tiempo; `hits()` colisiones círculo/rectángulo; `addHz(k)` crea uno; `spot()` busca un hueco libre.
8. **Flujo**: `start`, `restart`, `gameOver`, `die`, `stepB` (física y lógica de un conejo local), `tick(dt, now)` (bucle lógico).
9. **Dibujo**: `draw()` y ayudantes; `drawScr()` actualiza el reloj/contador HTML sobre la pantalla.
10. **HUD y menús**: `drawHud()` (barra superior), `screens` (HTML de cada pantalla superpuesta), `act()` (acciones de botones). Las pantallas de Arcade (dos jugadores, online, sala, espera y resultados) usan botones grandes con dibujo (`tile()`, iconos en pixel art en `ICON`/`ico()`) y llevan el panel de ajustes de sonido `settingsBar()` (acciones `set-mus`/`set-sfx`, sincronizado con los botones de la barra por `setBtns()`).
11. **Online**: `netCreate`, `netJoin`, `netIn` (leer a los demás), `netOut` (publicar lo mío), `packB/applyB`, `packW/applyW`.
12. **Bucle**: `requestAnimationFrame` → `runFrame()`. El Arcade va en tiempo real: si un fotograma tarda, se divide en pasos de como mucho 1/60 s (hasta 0,25 s por fotograma) en vez de ir a cámara lenta. En una partida online con la pestaña oculta, un temporizador en un *worker* sigue llamando a `runFrame` 30 veces por segundo sin dibujar, para que los demás no vean congelarse la partida. Historia divide hasta 150 ms en pasos de física de 1/60 s como máximo. Solo se dibuja una vez por fotograma. La geometría de cada obstáculo de Arcade se reutiliza mientras no avance el reloj.

### 3.2 Modelo de red

El relé comparte una trama por formato entre los destinatarios. Los clientes WebSocket que incluyen `motion:1` al entrar pueden recibir `motion` entre dos presencias completas del Arcade. Se restituye el estado completo en cada cambio de sala, ronda, marcador, obstáculos o identidad y al menos una vez por segundo mientras se juega. Si se llena el búfer de un destinatario, conserva únicamente el último estado por emisor hasta que el socket vuelva a admitir datos. Una salida descarta el estado pendiente del jugador que se va.

- **Todo viaja como "presencia"**: cada pestaña publica un objeto con su estado completo (~30 veces/s, solo si cambió o cada segundo). No hay eventos sueltos; así una pérdida de mensajes o una reconexión no rompe nada.
- **Anfitrión autoritativo del mundo** (obstáculos, zanahorias, puntuación, fases, fin de partida). **Cada cliente es autoritativo de su propio conejo** (física, colisiones, muerte, burbuja). El invitado reclama zanahorias y el anfitrión las concede.
- **Obstáculos deterministas**: solo se envían sus parámetros y su `t0`; cada lado calcula la posición con `hzPos(h, G.gt)`. El invitado sigue `ahora + desfase`, con el desfase de la actualización que llegó con menos retraso (`NET.clkOff`): así los mensajes que llegan tarde no aceleran ni frenan los obstáculos. Corrige el ritmo como mucho un 10 %. Sin novedades sigue 80 ms y luego frena del todo en 200 ms (por si la pestaña del anfitrión está congelada) y puede seguir moviendo a su conejo. Si va más de medio segundo desfasado, salta.
- **Puestos de Arcade**. El anfitrión reserva P1 y asigna P2–P4 en el vestíbulo. Publica `w.players` por puesto con filas `[tk,nm,gone]` (el servidor valida el nombre y añade un cuarto campo booleano `creator`) o `null` para huecos. Cada cliente identifica su índice `NET.me` por el token de sesión `tk` y recibe directamente las muestras de cada compañero para la misma partida `q` y continuación `cn`. Al perder una conexión se esperan 3 s. El jugador ausente conserva su puntuación hasta la siguiente partida, sin ocupar el puesto de otro. Se puede volver a invitar al cambiar de mapa.
- **Aureón y Umbra**. En Arcade e Historia el servidor elimina `eclipse` y `umbra` de la presencia entrante. Solo añade el indicador de la skin elegida si la sesión del creador sigue activa. Los clientes solo aceptan estos indicadores del relé oficial. Las exclusivas carecen de ID de catálogo. Los dos endpoints `POST /api/ranks/eclipse` y `POST /api/ranks/umbra` comparten una preferencia en `creator-eclipse` que admite `true` (Aureón), `false` (sin exclusiva) y `"umbra"` (Umbra).
- **Movimiento remoto**: cada conejo `b` lleva el reloj de quien lo envía. El receptor guarda las últimas posiciones (`b.buf`) y dibuja al otro conejo un poco en el pasado (18 ms más 1,8 veces la variación suavizada del retraso, entre 18 y 110 ms, con ajuste gradual del reloj de reproducción), interpolando entre muestras; si se queda sin muestras, extrapola con la velocidad como mucho 65 ms. Se conservan hasta cuatro muestras intermedias de la misma ronda y modo entre fotogramas. Los cambios de dirección, salto, acción y modo pueden adelantar el siguiente envío del Arcade clásico hasta un máximo de 70 envíos/s por jugador en el relé web. Los cambios de estado (golpe, burbuja, rescate) y los saltos de más de 60 px se aplican al recibirlos y vacían el búfer.
- Rescate de la burbuja (radio `RESCUE = 26`): lo detectan los dos lados. El atrapado se libera si ve a cualquier compañero dentro del radio; el rescatador, si la toca en su pantalla, la revienta al momento y sube el contador `sv[i]` del puesto rescatado en su presencia; al ver subir su contador, el atrapado se libera (`freeB`). Durante 1,5 s se ignora el `mode 2` que aún llegue del otro (`saveT`), para que no parpadee.

Formatos (cambiar uno obliga a cambiar `pack*` y `apply*` a la vez y a actualizar esta tabla):

| Quién | Presencia |
|---|---|
| Anfitrión | `{r:'h', nm, creator?, eclipse?, umbra?, b, sv:[v0,v1,v2,v3], w:{mod?, wd, bk, players, ph, k, q, cn, cp, mapChange, shop, next, gt, s:[s0,s1,…], c:[id,x,y]\|0, g:[id,x,y,u]\|0, h:[[id,k,t0,a,b,c,d],…], tw?, trial?, ak?, ag?}}` (`trial`, `ak` y `ag` solo en minijuegos, ver abajo; `tw` solo en El Ascensor: `{sd, v, cam, fl:[f0,f1,…], gt, d?}` = semilla, versión, borde superior de la cámara, plantas, reloj y, tras un cambio o cada 0,25 s, `d` = `PCTower.serialize` en texto) |
| Invitado | `{r:'g', nm, creator?, eclipse?, umbra?, b, keys?, kj?, ka?, ts?, cl:[idZanahoria, idDorada], rq, mr, q, sv:[v0,v1,v2,v3], ct, cw, cn, shop, ready, bk, pd, tk}` (`rq` sube al pedir revancha; `q` = partida que cree estar jugando; `sv[i]` sube al rescatar al jugador i; `ct` sube al pedir seguir; `cw` 1 si paga con su cartera de Arcade, 0 si con el banco común; `cn` = continuación que cree estar jugando; `bk`/`pd` su copia del banco y su cambio pendiente, `tk` identificador de esta sesión para la fusión; en El Ascensor añade `tc` = últimas zanahorias de la torre que ha cogido y `tp` = últimas plataformas frágiles que ha pisado, hasta 8 identificadores cada una) |
| Relé → cliente compatible | `{t:"motion",peer,b,gt?}` sustituye únicamente `b` y, para el anfitrión, `w.gt` sobre el último estado del emisor. El relé comprueba antes que el resto de la presencia validada es idéntico. |
| Conejo `b` | `[x, y, dir, fotograma, mode, invulnerable?1:0, skinId, vx, vy, t, nubes?, equipo?]` (`skinId` 0 u omitido = clásico; `vx`/`vy` omitidos = 0; `t` reloj del emisor en s, módulo 100 000; omitido = sin búfer). Solo en Cielo, `nubes` lleva los tres tiempos de pisada en segundos de `G.gt`. El anfitrión acepta el primero de cada ciclo y lo publica para todos. |

El índice 11 de `b` es opcional, con `[aspecto, gesto?, instante?]`. Usa `null` en la posición 10 cuando falten nubes. `PCShop.unpack` admite solo identificadores conocidos y niveles acotados. `w.mod` contiene la regla privada seleccionada por el anfitrión. La validez se comprueba en `PCMods` y la ronda se excluye de las marcas tanto en el cliente como en el servidor. Los mundos comunitarios se añaden al final de la lista para respetar los índices existentes.

En minijuegos, el invitado envía `keys` (teclas mantenidas: bits 1 izquierda, 2 derecha, 4 salto, 8 acción), `kj`/`ka` (contadores de pulsaciones de salto y acción, módulo 1000: una pulsación corta no se pierde aunque dos presencias lleguen en el mismo fotograma) y `ts` (su reloj al enviar, en s). Envía al momento cada cambio de teclas o pulsación (como mucho 70 veces/s) y si no, a 30 Hz. El anfitrión simula las interacciones con `PCParty.create` (a las entradas remotas les añade el bit 256 y las pulsaciones en los bits 64 y 128) y publica a 60 Hz (30 Hz con el transporte `claude`) `w.trial` con índice, tema, tiempos, mensajes, marcadores, ronda, jugadores y objetos visibles; `w.ak[i]` = `ts` de la última presencia del puesto i ya aplicada y `w.ag[i]` = ms simulados desde entonces. `PCParty.receive` valida y limita los datos. La secuencia de pruebas, los historiales de Ecos y la simulación se quedan en el anfitrión. La presencia completa no debe superar 8192 bytes.

- `trial`: además de lo anterior, `tm` (tiempo de la prueba, s), `pw` (poder de Mutación), `od` (orden de La madriguera infinita) y `bs` (jefe). Cada jugador: `[i, x, y, dir, anim, muerto, invulnerable, puntos, vidas, escala, luz, vx, vy, flags, velocidad]` con `x`/`y` a una décima (en Conejos orbitales, posición y velocidad a milésimas para conservar la dirección de salida) y `flags` = 1 en el suelo, 2 dimensión de El eclipse, 4 atrapado, 8 enfriamiento al excavar, bits 4–7 margen de salto en centésimas, bits 8–10 planeta + 1. Objetos `[k, x, y, a, b, color, dueño?]`: `dueño` = puesto + 1 si va pegado a un conejo (negativo si es su reflejo en espejo); en las plataformas, `b` = dimensión + 1 en El eclipse o 100 + centésimas que faltan para que se rompa la baldosa en Suelo de cristal.
- **Predicción del invitado** (`PCParty.predictor`): el invitado mueve su propio conejo al instante con el mismo código de movimiento que el anfitrión (`move` en `arcade-party.js`, sin puntos, muertes, sonidos ni desplazamiento del escenario). Con cada imagen parte del estado que manda el anfitrión, repite las entradas posteriores a `ak` (descontando `ag` de tiempo, pero sin perder pulsaciones) sobre las plataformas de esa imagen, y las correcciones se desvanecen en unos 70 ms (más de 48 px se aplican de golpe). Predice también la rotura de baldosas, el cambio de dimensión, el topo de La gran cosecha, la órbita y la cuerda (con la última posición del compañero). Los objetos pegados a su conejo se dibujan con la posición predicha.
- **Búfer del mundo**: el invitado dibuja el resto (obstáculos, objetos y los demás conejos) un poco en el pasado, interpolando entre las dos imágenes que lo rodean (`PCParty.blend`); el retraso es 22 ms más 1,8 veces la variación suavizada de los tiempos de llegada (entre 22 y 120 ms). En los minijuegos con desplazamiento (ola, mina, cadena) su conejo se recoloca en el escenario dibujado.
- Margen de salto de 0,12 s en todas las pruebas (como en el Arcade), que además absorbe las diferencias de tiempo de la red.

En los resultados, `shop` indica si ese invitado está en la tienda. El anfitrión publica en `w.shop` si hay alguien en la tienda. El anfitrión publica la acción pendiente en `next` y espera a que todos los invitados la confirmen en `ready` para la misma ronda y continuación. Así todos pueden cerrar sus tiendas antes de volver a jugar o regresar al selector de mapas. `mr` sube cuando el invitado pide cambiar de mapa y `mapChange` anuncia que el anfitrión admite la petición.

**Competitivo**. `public/js/aliases.js` comparte entre navegador y servidor las reglas para los alias. Las cuentas antiguas mantienen el acceso. El servidor sustituye el nombre y el campo `creator` de la presencia y las filas de `w.players` a partir de las conexiones de la sala. El cliente solo acepta la insignia del servidor propio. La API de cuentas y tablas devuelve `creator` como índice en `names` (-1 si no está). En las salas de Arcade el servidor envía `rank-ready` con un booleano al entrar o salir alguien y `rank` con el puesto y el número de ronda al concluir una marca válida. Los nombres de la tabla proceden de cuentas autenticadas por cookie. El servidor vincula las plazas a sus conexiones mediante `tk` y comprueba que el mismo equipo termine la partida. No incluir cookies, contraseñas ni identificadores de sesión en las presencias.

El cliente `public/js/ranks.js` usa `/api/ranks/` para las cuentas, consultas e inicio y fin de partidas locales. El servidor `server/ranks.js` mantiene la lista de mundos en el mismo orden que `PCWorlds` y `PCIslands`. Excluye minijuegos, Historia y continuaciones. Hay una marca por equipo y tabla y un historial de 20 partidas por cuenta. Las tablas de equipos se separan por cooperativo y versus. La persistencia se configura en `server/rank-store.js` y se explica en README. Al añadir scripts actualiza también `tools/build-single.mjs`.

### 3.3 Transportes (`net.js`)

Todos ofrecen la misma API que la capacidad `room` de los artefactos de Claude: `getRoom() → join(name) → {presence(obj), peers(), connected(), leave()}`. `peers()` incluye a uno mismo con `sameTab:true` y **sustituye** (no muta) el objeto de presencia de un par cuando cambia, porque `game.js` detecta cambios con `===`.

- `claude`: `window.claude.use('room')` (si la página está dentro de un artefacto).
- `ws`: el relé de `server/server.js` en `/ws` del mismo origen, o `?server=wss://…` / `window.PC_SERVER`. Reconecta y vuelve a entrar en la sala si se corta.
- `local`: `BroadcastChannel` entre pestañas de un mismo navegador (`?net=local`), solo para desarrollo.

Protocolo del relé (JSON): cliente `join{room,alias?,motion?:1}`, `presence{p}`, `leave`; servidor `welcome{peer, identity?, peers:[{peer,p}]}`, `presence{peer,p}`, `motion{peer,b,gt?}`, `left{peer}`, `error{code,message}`. Límites: nombre `^[a-z0-9][a-z0-9_.-]{0,47}$`, presencia ≤ 8 KB, 4 pares por sala de Arcade (`pobre-` y cuatro letras), 8 en las demás, 80 mensajes/s por conexión, ping cada 25 s. El servidor valida identidades y observa las rondas de Competitivo.

## 4. Mecánicas actuales

### 4.1 Conejo
Aceleración horizontal 2200 en suelo y 1500 en el aire; *coyote time* 0,08 s; *buffer* de salto 0,12 s; salto variable (soltar recorta la subida a −150); plataformas atravesables desde abajo y ↓ para dejarse caer (no en el suelo); caja de colisión 7×9 sobre los pies. Invulnerable 1,2 s al empezar y 1,6 s tras un rescate.

### 4.2 Zanahorias
Una zanahoria normal (+1) siempre presente, en el aire o junto a plataformas, lejos de los conejos y de los obstáculos. Dorada (+3): la primera aparece entre los 10 y 16 s, luego cada 12–20 s; dura 4,5 s y parpadea al final.

### 4.3 Obstáculos (`k`, parámetros `a,b,c,d`)
Todos avisan antes: flechas con un triángulo rojo arriba (0,6 s), el resto con un triángulo amarillo ⚠ (1 s).

| k | Obstáculo | Parámetros | Notas |
|---|---|---|---|
| 0 | Flecha | `a` x, `b` velocidad inicial | Cae con aceleración 55: `y = −14 + b·t + 27,5·t²` (unos 2 s hasta el suelo). `b = min(36, 18 + 0,12·n)`. Atraviesa todo y sale por abajo. Intervalo `max(0,9; 2,2·0,98ⁿ)·[0,85–1,15]` s y como mucho `min(4, 2 + ⌊n/30⌋)` flechas a la vez; el 55 % apunta a un conejo. |
| 1 | Sierra del borde | `a` inicio, `b` sentido, `c` velocidad | Recorre el perímetro de la arena (paredes, techo, suelo) medio incrustada. |
| 2 | Mina de pinchos | `a,b` inicio, `c,d` velocidad | Rebota en los límites de la arena. |
| 3 | Maza giratoria | `a` ángulo, `b` vel. angular, `c,d` ancla | Bola de radio 12 en una cadena de radio 50. Anclas aleatorias entre (96,64), (128,84), (160,64), (192,84) y (224,64). Se elige un ancla libre mientras queden disponibles. |
| 4 | Cañón | `a` lado (−1/1), `b` altura, `c` periodo, `d` velocidad | En un tronco; dispara bolas horizontales cada 2,6 s; destella antes de disparar. |
| 5 | Prensa (Fábrica) | `a` x, `b` superficie donde golpea, `c` periodo | Baja del techo hasta la primera plataforma (o el suelo) bajo ella; tiembla y marca en rojo 0,8 s antes de caer. Debajo de esa plataforma se está a salvo. Choca como rectángulos (`s.rects`). |
| 6 | Engranaje rodante (Fábrica) | `a` x inicial, `c` velocidad | Rueda por el suelo y rebota en las columnas. |
| 7 | Bola de nieve (Nieve) | `a` x inicial, `c` velocidad | Rueda dando botes por el suelo; crece de radio 6 a 10 en 32 s. |
| 8 | Ventisca (Nieve) | `a` sentido, `c` periodo | No mata: cada `c` s sopla 3 s y empuja a los conejos 62 px/s; avisa 1,2 s antes con flechas en el lado del que viene. |
| 9 | Meteorito (Luna) | `a` x de salida arriba, `b` x de impacto | Sustituye a las flechas en la Luna (mismo ritmo y límite). Avisa 1 s con una línea ámbar y una marca de impacto, que siguen señalando el tramo por recorrer durante la caída de 1,25 s. |
| 10 | Láser (Luna) | `a` altura o columna, `b` orientación (0 horizontal, 1 vertical), `c` periodo | Elige al azar una orientación con carriles libres y un carril de esa orientación. La línea discontinua avisa 1 s antes del disparo de 0,7 s. |
| 11 | Respiradero (Fábrica) | `a` centro de la rejilla | Las luces y los hilos de vapor avisan de una columna de hasta 48 px. Ciclo de 4,6 s y una rejilla por hueco. |
| 12 | Cinta electrificada (Fábrica) | `a` centro de la cinta, `b` altura de la plataforma | Las luces ámbar marcan el tramo de 32 px que se electrifica durante 0,65 s. Se esquiva saltando. Ciclo de 5,2 s y un tramo por cinta. |
| 13 | Pinza robótica (Fábrica) | `a` centro del raíl, `b` altura de trabajo, `d` sentido (±1) | Marca su recorrido, baja, barre 48 px y vuelve arriba. La pinza golpea durante la bajada, el barrido y la subida. Ciclo de 6,4 s y una pinza por raíl. |
| 14 | Grieta de hielo (Nieve) | `a` centro del tramo, `d` sentido (±1) | La grieta recorre tres secciones del suelo. Cada sección avisa durante 0,72 s antes de levantar el hielo. Ciclo de 5,8 s. |
| 15 | Onda de escarcha (Nieve) | `a,b` centro del cristal | El cristal se ilumina y emite un marco cuadrado que se expande. El daño se limita a su borde. Ciclo de 6,8 s. |
| 16 | Alud (Nieve) | `d` sentido (±1) | Una cornisa nevada marca la trayectoria. La masa cae en diagonal hacia el centro y se deshace al tocar el suelo. Ciclo de 8,2 s y un alud por ladera. |
| 17 | Pozo gravitatorio (Luna) | `a,b` centro | Los puntos anuncian un campo de 40 px de radio que atrae al conejo horizontalmente. Solo el núcleo activo hace daño. Ciclo de 5,8 s. |
| 18 | Compuerta orbital (Luna) | `b` centro del hueco, `d` sentido (±1) | Sortea el lado libre y una de cinco alturas disponibles para el hueco de 48 px. Las luces marcan el hueco y el sentido antes del cruce. Ciclo de 9,4 s. |
| 19 | Sonda de fase (Luna) | `c` primera parada (0–2), `d` recorrido normal o reflejado (±1) | Marca su próxima aparición, materializa un pulso durante 0,52 s y se desplaza a la siguiente de tres posiciones. Cada parada dura 2,5 s. |

Los tipos 20–59 son los de las islas (§4.6). Para los tipos 11–19, `addHz` elige al azar entre las ubicaciones libres compatibles con el escenario. Según el tipo, también varía el sentido, la altura del hueco o la primera parada. En online solo el anfitrión elige y publica los parámetros en `h`; todos los navegadores simulan los mismos ciclos.

`n` = zanahorias (las del jugador en solitario; la suma de todos en multijugador). Calendario del Bosque (`sched` en `worlds.js`; los otros mundos en §4.6) de obstáculos permanentes por zanahorias: 5 sierra · 14 mina · 24 maza · 34 mina · 44 cañón · 54 sierra (sentido contrario) · 64 cañón · 74 mina · 86 maza · 98 cañón · 110 mina · 122 cañón · 134 mina; después, uno más cada 12 (mina y cañón alternos). Estas cifras son estimaciones a partir de vídeos, no las del original.

### 4.4 Modos y fin de partida
- **Solo**: un golpe y fin.
- **Cooperativo**: el conejo golpeado sale despedido; a los 5 s reaparece dentro de una **burbuja** que flota (su dueño puede guiarla despacio) y vuelve al juego cuando cualquier compañero la toca. Si todos están fuera (cayendo o en burbuja) a la vez, se acaba.
- **Versus**: un golpe elimina; gana quien tenga más zanahorias cuando caen todos.
- La partida termina 1,3 s después de que no quede nadie vivo (para ver la caída). Récords por modo en `localStorage` (`pc-best-solo|coop|vs`).
- **Carteras personales de Arcade**: al terminar, cada ordenador acredita el marcador individual a sus jugadores locales. En cooperativo se conserva el total para el récord y para los obstáculos. Tras una continuación solo se acredita la diferencia nueva. En online, el anfitrión manda las puntuaciones y cada ordenador guarda solo la de su propio jugador, sin enviar la cartera.
- **Departamentos de la tienda**. Mantén cada familia en su archivo de `public/js/shop/`. Guarda sus datos opcionales en `extras` a través de la misma transacción de cartera. Los artículos tienen claves permanentes y grupos de equipamiento mutuamente excluyentes. No uses estas claves para la insignia o la skin del creador. La comunidad conserva los límites de confianza de las carteras locales. Comprueba compras, persistencia, red y desbloqueos con `tests/shop.test.js` y `tests/e2e/shop.e2e.mjs`.
- **Tienda de Arcade**: `pc-arcade-profiles` guarda saldos y colecciones separados para Jugador 1 (también solitario y online) y Jugador 2 local. Cada compra cuesta 100 zanahorias de Arcade, equipa una skin aleatoria de las que faltan y no cobra si la colección está completa.
- **Skins de los mundos**. El catálogo tiene 72 skins generales, 50 de los cuatro primeros mundos (IDs 101–150), 50 de El Ascensor y las islas (IDs 151–200, con `island:true`) y las 50 de Las diez islas (IDs 201–250, con `tenIslands:true`). `PCTenIslands.sprite` prepara las tres posturas del cuerpo clásico antes de usar `draw`. Solo los efectos se muestrean a 30 Hz y se mantienen en un lienzo por diseño. Los IDs guardados y de red son estables y tienen huecos. Usa `PCArcade.skin(id)`, nunca la posición en el catálogo. `retired` conserva la elección de las 28 sustituciones. `read()` normaliza la colección y la skin equipada, devuelve 100 zanahorias por compra duplicada y el siguiente `update` guarda la migración junto al saldo. Los sprites de 24×24 se anclan a los pies, sin modificar colisiones. `PCWorldSkins.aura` y `trailPoint` dibujan localmente con el reloj existente. `PCIslandSkins` ofrece las mismas funciones, `body` (contorno, brillo y 8 fases de luz) y `warm`, que prepara los fotogramas antes de jugar. `skinArt(design)` elige el módulo. En ese archivo, `SHOW[nombre]` y `TAIL[nombre]` van por el nombre de la skin, sus sprites son de 28×26 y los efectos no pasan de unos 21 px desde el centro. Al añadir IDs sube el límite de `server/community.js`. Solo se transmite `skinId`. El catálogo ofrece una vista previa incluso si la skin está bloqueada. El armario guarda `extras.favorites` y `extras.recent` (hasta 10 IDs, incluido el clásico 0) en la cartera de cada perfil local. La búsqueda y los filtros se conservan al equipar en la misma visita.
- **Banco común**: se mantienen `pc-bank` y `pc-pend` para Historia, zanahorias guardadas antes de la tienda y como reserva para pagar continuaciones. Al admitir a cada invitado, el anfitrión combina el último saldo común con los cambios pendientes de cada uno y publica el saldo compartido.
- **Seguir para batir el récord**: en la pantalla final, **Seguir** continúa la misma partida: se mantienen puntuación, tiempo y obstáculos permanentes, se borran las flechas en el aire, los conejos vuelven a su sitio con 3 s de invulnerabilidad y `G.cn` sube. Sin límite de continuaciones, pero el precio sube en cada una (`contCost`): 25, 50, 100, 150, 200… zanahorias.
  - Se paga con la **cartera de Arcade** (que ya incluye las zanahorias de la partida recién terminada). En dos jugadores locales paga quien tenga más; si ninguna cartera llega, se usa el banco común (`contPlan`). Si no alcanza nada, el botón se desactiva y se indica cuánto falta.
  - Online cualquiera puede pulsar. El invitado sube `ct` y dice con `cw` cómo paga. En `doContinue(payer)` y `w.cp`, 0 indica que el anfitrión paga con su cartera o el banco, −1 que un invitado usa el banco y 1–3 que ese invitado paga con su cartera local al ver subir `cn`. El anfitrión trata a cada invitado como vivo hasta que su presencia trae el mismo `q` y `cn`.

### 4.5 Música (`music.js`)
- **Pistas**: menú y vestíbulo «Madriguera» (Do mayor, 108 ppm). En partida, un acto según las zanahorias (`n`): 0 «Pradera nerviosa» (La menor) o «Brincos» (Mi menor), alternas según `G.q` · 20 «Tormenta» (Re menor) · 50 «Frenesí» (Fa menor) · 90 «Última zanahoria» (La menor, sube 0/+2/+4 semitonos en cada vuelta). El tempo sube un poco con las zanahorias dentro de cada acto.
- **Capas por intensidad** (`levelOf`): 0 bajo + bombo + charles → 1 arpegio y caja → 2 melodía con eco y vibrato → 3 colchón de acordes, contramelodía, bombo doble, charles a semicorcheas y platillo al empezar la vuelta. El primer acto empieza en 0 y los demás en 1 (4 y 10 zanahorias después del inicio del acto suben un nivel).
- **Música de cada mundo** (`WORLD_ACTS`): el Bosque usa las pistas de arriba. Los otros tienen dos canciones (la segunda desde 30 zanahorias) y, desde 80, la segunda más rápida y subiendo de tono en cada vuelta. Cada una lleva su kit de batería (`KITS`), sus timbres y un ambiente (`amb`):
  - **Fábrica**: «Cadena de montaje» (Mi menor, 132 ppm) y «Turno de noche» (Sol menor, 150). Batería metálica (yunque, tics), bajo de pulso, arpegio de máquina, golpes metálicos y escapes de vapor.
  - **Nieve**: «Copos» (Mi menor, 116) y «Ventisca» (Si menor, 146). Melodía de caja de música con campanita una octava arriba, cascabeles, colchón suave, campanitas al azar y rachas de viento cada 4 compases.
  - **Luna**: «Mar de la Tranquilidad» (Fa# menor, 108, batería a medio tiempo) y «Lluvia de meteoritos» (Do menor, 136). Sintes de onda senoidal que se deslizan entre notas, eco largo, disparos láser en la caja y un sónar cada 2 compases.
  - En el menú de Arcade y en la sala online suena la primera canción del mundo elegido (con el Bosque, «Madriguera»). `game.js` la pide con `world` en `PCMusic.update`.
- **Transiciones**: el cambio de acto espera al final de una frase de 4 compases, con redoble de caja y timbales, y entra con platillo.
- **Peligro** (algún conejo caído o en burbuja): un filtro paso bajo apaga la mezcla y suenan un latido, una sirena aguda y charles a semicorcheas.
- **Remates**: fanfarria en Do mayor si hay récord nuevo (`saveBest()` devuelve si lo hubo); si no, caída triste en La menor. Arpegio ascendente al pagar para seguir.
- **Escribir música**: cada canción en `SONGS` tiene acordes (`'Am F C G'`, uno por compás) y melodía en texto, un compás por `|` con 8 corcheas: nota (`a4`, `c#5`, `bb4`), `.` silencio, `-` alarga, `e5_g5` dos semicorcheas. Si las longitudes no cuadran, el script lanza un error al cargarse.

### 4.6 Mundos del Arcade (`worlds.js`)
Se elige mundo en la pantalla de Arcade (se guarda en `pc-world` y vale para un jugador y para dos en el mismo ordenador) y, online, en la sala del anfitrión: el anfitrión publica `wd` (índice en `WORLDS`, que concatena `PCWorlds.list`, `PCIslands.list` y `PCParty.list`) y el invitado lo aplica sin cambiar su propia elección. Récords por mundo: `pc-best-<modo>` en el Bosque (los de siempre) y `pc-best-<modo>-<mundo>` en los demás. Cada mundo define plataformas (`pl`, `cv` = cinta transportadora en px/s), física (`phys`: gravedad, salto, aceleración en suelo y aire, caída máxima, recorte del salto), calendario (`sched`, y `after` para los alternos a partir del último), el obstáculo que cae (`faller`) y el aspecto de las minas.

| Mundo | Mecánica | Obstáculos propios | Calendario (zanahorias) |
|---|---|---|---|
| Bosque | — | flechas, sierra, mina, maza, cañón | §4.3 |
| Fábrica | cintas que arrastran (±30–38 px/s) | tornillos, prensa, engranaje, respiradero, cinta electrificada y pinza robótica | 5 prensa · 14 engranaje · 24 respiradero · 34 prensa · 44 cinta electrificada · 54 engranaje · 64 prensa · 74 pinza · 86 respiradero · 98 prensa · 110 cinta electrificada · 122 engranaje · 134 prensa · después alternan pinzas y prensas. Cuando se ocupan todos los raíles, se omiten las pinzas adicionales. |
| Nieve | hielo: aceleración 430 en suelo (resbala al arrancar y al frenar) | carámbanos, bola de nieve, ventisca, grieta de hielo, onda de escarcha y alud | 5 bola · 12 ventisca · 20 grieta · 30 bola · 40 onda · 50 ventisca · 60 grieta · 72 bola · 84 alud · 96 grieta · 108 bola · 120 onda · después alternan aludes y bolas. Se omiten aludes adicionales si las dos laderas ya están ocupadas. |
| Luna | gravedad 470, salto −285 (unos 85 px), caída máxima 230 | meteoritos, láser, pozo gravitatorio, compuerta orbital y sonda de fase | 5 láser · 14 pozo · 24 láser · 34 compuerta · 44 pozo · 54 láser · 64 sonda · 74 pozo · 86 láser · 98 compuerta · 110 pozo · después alternan sondas y láseres. Se omiten sondas adicionales si ambos recorridos están ocupados. |
| El Ascensor | vertical: la cámara sube sola y acelera; plataformas normales, frágiles, móviles, muelles y de hielo; física del tramo | piedras con sombra, flechas laterales, pinchos y el taladro del Barón Topo | ninguno: lo genera `tower.js` (§4.7) |

Los temas recuerdan a los mundos del juego original (Bosque, Fábrica, Nieve y Luna, según su ficha en las tiendas y en Poki), pero los obstáculos, mecánicas, plataformas y dibujos son diseño propio. Para añadir un mundo: entrada en `PCWorlds.list` y su función de pintado en `worlds.js`; si trae obstáculos nuevos, sigue la norma de §6.

Las diez islas de `arcade-islands.js` (`window.PCIslands`) funcionan como los mundos clásicos. Tienen un obstáculo que cae desde los 3 s (`faller`, con `fallRate` y `fallCap` propios si hace falta) y tres obstáculos que se acumulan desde las 5 zanahorias con el mismo calendario para todas: 5 · 14 · 24 · 34 · 44 · 54 · 64 · 74 · 86 · 98 · 110 · 122, y después alternan los dos primeros. Cuando no quedan huecos libres para un tipo, se omite. Usan los tipos `k` 20–59 de `G.hz`: cuatro por isla, en el orden de la tabla. `game.js` delega en `PCIslands.pos`, `warnAt`, `add`, `valid` y `drawHz`; las definiciones están en el objeto `D`. Los obstáculos permanentes avisan con el triángulo durante 1 s al aparecer y cada ciclo se anuncia con su propio aviso (`ch`). Los que caen dibujan su aviso (`cue`).

Los ciclos de cada isla siguen el reloj `G.gt`. Los efectos de contacto se calculan para cada conejo y las pisadas de Cielo se comparten por la red (§3.2). `prep` mueve las galletas de Azúcar (empujan como las cintas, con `cv`) y devuelve la lava. `touch` decide si la lava alcanza al conejo, `active` qué plataformas admiten aterrizaje, `push` el empuje horizontal, y `drift` y `land` aplican el agua, la ingravidez, las corrientes y los trampolines al jugador local.

| Mundo | Mecánica | Cae | Obstáculos propios |
|---|---|---|---|
| Volcán | Marea de lava desde los 20 s, cada 30 s: avisa 3 s, cubre el suelo unos 7 s (las rocas agrietadas se funden y las oscuras aguantan) | Bomba volcánica con marca de impacto | Salto de magma, fumarola en la pared, géiser en una plataforma |
| Abismo | Nado vertical con ↑ y ↓, remolino y 15 s de aire. Se respira en la superficie y en la burbuja móvil | Pez de pared a pared | Medusa que sube y baja, anguila que sale de la pared, pez globo que se infla |
| Mansión | Apagón de 6 s cada 24 s desde los 16 s, con un farol por jugador local. Los cuadros avisan de los suelos falsos | Murciélago en picado | Fantasma que flota y se desvanece (sin daño), armadura con hacha, baúl que salta |
| Desierto | Tormenta de 5 s cada 22 s desde los 14 s: empuja 48 px/s, alterna el sentido y avisa 2 s | Cactus rodante | Escorpión que patrulla, arena movediza con 0,65 s para escapar, cactus que dispara púas |
| Setas | Rosa lanza, verde acelera y azul protege 1,4 s cada 6 s. ↓ atraviesa | Espora que baja balanceándose | Planta carnívora, seta explosiva, seta saltarina que sube por una columna |
| Neón | Los puentes laterales se apagan cada 8 pulsos (4 s) y parpadean el último segundo; los centrales no se apagan | Nota que cae al compás | Dron que rodea una plataforma, arco eléctrico entre postes, tren anunciado por altavoces |
| Azúcar | Las galletas centrales transportan al conejo. La gelatina lo lanza y el caramelo lo frena | Caramelo que bota | Gominola que rebota, cascada de chocolate hasta la primera superficie, piruleta giratoria |
| Tiempo | Cada 26 s hay 5 s de cámara lenta, 2,5 s de retroceso y 2 s de prisa. Solo la maquinaria fija retrocede (`machinery`). Los engranajes siguen `warp` | Engranaje | Péndulo, manecillas, campana con onda circular |
| Vacío | Gravedad baja inicial. Desde los 12 s gira cada 6 s con aviso previo. Los planetas y agujeros negros atraen al conejo | Asteroide lento | Planeta en órbita, grieta vertical, agujero negro que crece y encoge |
| Cielo | Las tres nubes superiores se deshacen 1,15 s después de pisarlas y vuelven a los 3,1 s. Dos corrientes ascendentes y caída suave | Rayo anunciado por una nube | Pájaro, tornado por el suelo, nube de granizo |

Los minijuegos usan `scene`, la máscara de luz `lights` y las funciones de dibujo.

**Minijuegos en pausa** (a petición de Alejandro y Paula). `MINIGAMES_OPEN` en `game.js` es `false`: `paused(w)` cierra todo lo que lleva `mini` y también Cosecha de estrellas (`harvest`). `worldOf` nunca devuelve un juego en pausa, y `worldPicker` los muestra con cadenas y candado sin cambiar el mundo elegido (`pausedShelf`). No borres su código ni los saques de `WORLDS`, porque los índices de red dependen del orden. Para reactivarlos basta con poner `MINIGAMES_OPEN` a `true` y quitar el aviso del README. Las pruebas de extremo a extremo los abren definiendo `window.PC_MINIGAMES` antes de cargar la página.

### 4.7 El Ascensor (`tower.js` + `game.js`)
Mundo vertical (`vertical:true` en `PCWorlds.list`; se oculta si falta `window.PCTower`). Récords `pc-best-<modo>-ascensor` en **plantas**.

- **Reparto**: `tower.js` (Codex) genera la torre y simula plataformas, trampas y el taladro con una semilla (`create`, `step`, `updateThreat`, `cameraSpeed`, `floorAt`, `section`, `serialize`/`deserialize`). Plantas cada 24 px desde el suelo (y = 152, arriba es negativo). `game.js` (sección `TW`, entre `stepEffects` y `tick`) hace la cámara, la física de los conejos, el dibujo, el HUD y la red. No edites `tower.js` desde la integración: deja una nota a Codex.
- **Cámara** (`TW.cam`, borde superior en coordenadas del mundo): sube a `cameraSpeed` y sigue al conejo vivo más alto (74 px por encima); nunca baja. Quien sale por abajo tiene 3 s (flecha y cuenta atrás) para volver o cae.
- **Conejos** (`twStepB`): física del tramo (`section(floor).phys`, aplicada a `moveB` con `TWP`); hielo con aceleración 430; plataformas atravesables desde abajo y ↓ para bajar (salvo el suelo); muelle `jv·1,75`; frágil → `touchPlatform` (1 s, tiembla y se rompe); las móviles arrastran a quien va encima. El taladro mata si el conejo está por debajo de `threatY`; las trampas (`rock` círculo r 5, `arrow` 14×4, `spikes` toda su plataforma) solo dañan con `warn` en 0. La planta cuenta al posarse.
- **Tramos**: cada 25 plantas cambia el mundo (Bosque → Fábrica → Nieve → Luna → …): fondo del mundo con decorado en paralaje y fundido, paredes con las tiras de los troncos de cada escenario, cartel «¡Fábrica!» y música del mundo (con `n` = plantas).
- **Multijugador** (2 locales o hasta 4 online): misma cámara; en cooperativo, burbuja dentro de la vista; en versus gana la planta más alta y desempatan las zanahorias. «Seguir» quita piedras y flechas, aleja el taladro bajo la pantalla y coloca a los conejos en una plataforma de la parte baja de la vista.
- **Online**: el anfitrión simula y publica `w.tw`; el invitado simula también (cámara mínima con la del anfitrión) y sustituye su torre por cada snapshot, avanzándolo el retraso estimado (≤ 0,25 s). Las zanahorias del invitado van en `tc` (el anfitrión llama a `takeCarrot` y `award`) y sus pisadas en frágiles en `tp`. Los efectos locales (polvo, muelle encogido) se guardan fuera del estado compartido.

## 5. Decisiones tomadas (y por qué)

1. **Obstáculos que se acumulan y flechas lentas que aceleran**: así lo hace el juego real según vídeos de partidas (vídeo oficial cooperativo, un récord mundial en solitario y una partida en Poki). Las flechas se ralentizaron tres veces y se limitó cuántas caen a la vez, a petición de los jugadores: no volver a acelerarlas ni a aumentar su número sin que lo pidan.
2. **Rescate con burbuja a los 5 s** en vez de reaparecer por tiempo: comportamiento del original.
3. **Estilo visual parecido al original, pero con dibujos propios**: paleta saturada, contorno oscuro, copa de árbol arriba, nubes, montañas lilas nevadas, plataformas con flecos, tierra a rayas onduladas, reloj y contador en pantalla. **No** se copian sprites, logotipos ni el nombre del juego; todo el arte se genera en código.
4. **Lienzo lógico 320×180** escalado con `image-rendering: pixelated`.
5. **Sin dependencias ni compilación**: cualquiera (o cualquier agente) puede abrir y ejecutar el proyecto con solo Node.js. Si una funcionalidad necesita una librería, consultarlo antes.
6. **Sincronización solo por presencia + obstáculos deterministas**: robusta a pérdidas, poco tráfico y compatible con la sala de los artefactos de Claude.
7. **API de transporte idéntica a la de Claude**: el mismo `game.js` funciona en el repositorio y como artefacto (`npm run build:single`).
8. **Confianza entre amigos**: cada cliente decide sus propias colisiones; no hay antitrampas.

## 6. Normas para cambiar el código

- Mantén la interfaz en español y el tono actual.
- Datos de otros jugadores (nombres, presencia) son **no confiables**: valida y limita números (`num`, `clamp`), limpia nombres (`cleanName`) y escapa con `esc()` todo lo que vaya a `innerHTML`.
- No rompas el determinismo: todo lo que afecte a la posición de un obstáculo debe depender solo de sus parámetros y de `G.gt`, nunca de `Math.random()` ni del fotograma.
- Si añades un tipo de obstáculo: `hzPos`, `hzWarnAt`, `hits` (si aplica), `addHz`, `drawHz`, el filtro de tipos válidos en `applyW` y la tabla de §4.3. En las islas basta con su entrada en `D` (`arcade-islands.js`), con `add`, `pos`, `warn`, `draw` y `ok`, y la tabla de §4.6.
- Si cambias la presencia: `packB/applyB` o `packW/applyW` a la vez, y la tabla de §3.2. Comprueba con `npm run test:e2e`.
- Lo nuevo en el estado de un conejo que el otro deba ver tiene que viajar en `b`.
- Respeta `prefers-reduced-motion` y los objetivos táctiles de 44 px de la interfaz HTML.
- No añadas recursos de terceros con licencia dudosa. Para imágenes o audio, mejor generarlos en código o crearlos nosotros.

## 7. Errores y limitaciones conocidos (pendientes)

1. **Pestaña en segundo plano**: online sigue funcionando con el temporizador del *worker*, pero si el navegador suspende la pestaña del todo (ahorro de energía agresivo), el mundo se congela hasta que vuelva.
2. En Historia se simulan hasta 150 ms por fotograma, en pasos de 1/60 s o menos. Las pausas más largas descartan el exceso.
3. La interpolación dibuja al otro conejo entre 32 y 120 ms en el pasado; los obstáculos van casi en tiempo real, así que a veces parece rozar un obstáculo sin que le dé (cada uno decide sus propios golpes).
4. No se comprueba si ya hay otro anfitrión con el mismo código (colisión improbable: 23⁴ códigos).
5. La zanahoria que coge el invitado suma al instante en su pantalla (`claimScore`, `NET.claim`); si el anfitrión no la confirma en 1,2 s (la cogió él antes), el marcador vuelve atrás.
6. Sin antitrampas (ver §5.8).
7. Las fuentes Silkscreen y Rubik se cargan de Google Fonts; sin conexión se ve con fuentes del sistema. Pendiente: incluirlas en `public/fonts/` (licencia OFL).
8. Las etiquetas de jugador pueden coincidir con el reloj al saltar cerca del borde superior izquierdo.
9. No hay pausa; en solitario el juego sigue si cambias de ventana (aunque las teclas se sueltan).
10. Móvil: falta probar en dispositivos reales. En horizontal todo cabe a partir de unos 340 px de alto; en móviles más bajos (iPhone SE) algunos menús necesitan desplazarse un poco. El botón **Pantalla completa** (`#bfull`) solo aparece en pantallas táctiles que admiten la API e intenta fijar la orientación horizontal (Android). En iPhone no existe esa API: al empezar una partida en vertical se sugiere girar el móvil. En vertical los menús siguen necesitando desplazamiento.
11. El servidor no tiene TLS propio (ponerlo detrás de un proxy o servicio con HTTPS), ni límite de salas. La autenticación es opcional y solo para Competitivo. Las conexiones que nunca entran en una sala no reciben ping.
12. `game.js` es un archivo grande y denso; no hay tests unitarios del motor (solo del servidor y de extremo a extremo).
13. Minijuegos online: lo que solo decide el anfitrión sobre el conejo del invitado (pisotones, golpes, reapariciones, la cuerda moviendo al compañero, las baldosas verdes que regeneran a sus vecinas) le llega con un viaje de ida y vuelta de retraso y se corrige suavemente. Los efectos de sonido de los minijuegos solo suenan en el ordenador del anfitrión.

## 8. Funcionalidades que queremos implementar

Propuestas surgidas del desarrollo y del juego original. **Confirmar prioridades con Alejandro y Paula antes de empezar una grande.**

- [x] **Más mundos**: Fábrica, Nieve y Luna con diseño propio, récord por mundo y selector (§4.6). Pendiente: música y modo historia por mundo.
- [ ] **Enemigo grande azul con dientes** que aparece en partidas largas del original (falta estudiar cómo se mueve).
- [x] El precio de seguir sube en cada continuación de una misma partida y se paga con la cartera de Arcade (§4.4).
- [ ] **Pantalla de resultados como la del original**: zanahorias y tiempo, con insignia de récord nuevo.
- [ ] **Enlace de invitación** (`?sala=ABCD`) que entre directamente en la sala.
- [ ] **Reconexión a mitad de partida** y aviso claro cuando el anfitrión se congela.
- [ ] **Pausa y ajustes**: volumen de música y efectos por separado, reasignar teclas, mando (Gamepad API).
- [x] **Clasificación online** de mundos de Arcade (§3.2).
- [ ] **Despliegue fácil**: `Dockerfile` y guía para un servicio concreto.
- [ ] **Refactor** de `game.js` en módulos ES (`physics`, `hazards`, `render`, `net-sync`, `ui`) con tests unitarios de `hzPos`, `hits` y `stepB`, sin cambiar el comportamiento.

## 9. Glosario rápido

`G` estado de la partida (`cn` continuaciones, `banked` zanahorias ya guardadas) · `BANK` banco común (copia de este ordenador) · `PEND` cambio del banco desde la última sesión online · `B` conejos · `hz` obstáculos · `gt` tiempo de juego · `q` número de partida (cambia en cada revancha) · `NET` estado de red (`role` `h` anfitrión / `g` invitado, `clockGt` y `clockAt` última muestra del reloj, `clkOff` desfase estimado con el anfitrión, `cl` reclamaciones, `rq` peticiones de revancha) · `WD` mundo actual y `WORLDS` lista de mundos (`sched` calendario de obstáculos de cada uno) · `TW` estado local de El Ascensor (`s` torre de `PCTower`, `cam` cámara, `seed`, `sec` tramo) y `G.fl` planta de cada conejo · `spot()` hueco libre · `PCNet` capa de transporte.

## 10. Modo historia

`public/js/levels.js` contiene los mapas y el lector `PCLevels.load()`. `public/js/story.js` gestiona el mapa del Bosque, las viñetas, la cámara, la partida y los resultados. Se cargan antes de `game.js`, que entrega el movimiento base, los controles de teclado y táctiles, los sprites, los efectos y `bankAdd()`. La historia actualiza sus propios conejos y peligros. Sus salas usan el mismo relé, con un prefijo y una presencia propios. Durante el nivel, el bucle usa la música de partida existente.

La física mantiene la aceleración, el salto variable, el búfer y el margen al salir de una plataforma del modo arcade. El doble salto se repone al tocar suelo o al accionar un muelle. Las plataformas `=` y `~` se atraviesan desde abajo y permiten bajar con ↓. Los peligros y plataformas móviles usan el tiempo del intento. Un golpe reinicia el nivel para todo el equipo. Cualquier jugador puede recoger objetos, accionar interruptores y empujar cajas. Para completar un nivel cooperativo, los dos deben llegar a la burbuja. Cada zanahoria acredita una unidad al banco la primera vez que el equipo la recoge durante una entrada al nivel. El contador de resultados refleja el intento completado. El progreso `pc-story-forest` guarda identificadores de niveles completados, semillas y si se vio o saltó la introducción.

### Cooperativo

- **Local**: J1 usa W A S D y J2 las flechas. En pantallas táctiles hay un mando por jugador. La cámara se centra entre los dos conejos y limita su separación horizontal.
- **Online**: el anfitrión elige nivel y simula ambos conejos y el mundo. Cada navegador sigue con su cámara al conejo que controla. Una desconexión pausa la simulación hasta que la misma sesión vuelva.
- `story-room.js` usa salas `pobre-historia-<código>`. Intercambia `{story:{role,id,to,serial,data}}` con el compañero de la sesión. El anfitrión publica a una media de 30 Hz durante el nivel. El invitado envía cambios de control hasta 60 veces por segundo y estima el movimiento entre mensajes durante un máximo de 50 ms para dibujar el conejo y seguirlo con la cámara. Las presencias del arcade siguen el formato de §3.2.
- El invitado envía el intento, el estado de cada control y un contador de pulsaciones de salto. El anfitrión devuelve fase, nivel, intento, tiempo, posiciones y animaciones en `b`, objetos recogidos, puertas, cajas, estado del jefe y máscara del puzle. El invitado envía además un contador de activaciones con ↓ en niveles con secuencia. El invitado valida y aplica esos datos y guarda los rescates y las semillas obtenidos en la sala.
- El banco se fusiona al enlazar la pareja con las mismas reglas del arcade. El anfitrión abona las zanahorias del equipo y el invitado copia el saldo.

### Leyenda de los mapas

Cada carácter ocupa 16 × 16 píxeles. Los puntos representan aire y los espacios de separación se ignoran.

| Carácter | Elemento |
|---|---|
| `#`, `=`, `~` | Suelo sólido, plataforma atravesable, plataforma móvil horizontal |
| `S`, `E`, `R` | Inicio, bandera de meta y burbuja. Coloca la burbuja una fila encima de la bandera |
| `c`, `*` | Zanahoria y semilla dorada |
| `^`, `J` | Pinchos y muelle |
| `v`, `O`, `o`, `@` | Flecha periódica, sierra deslizante, mina que rebota y maza oscilante |
| `B`, `q`, `p`, `P`, `D` | Caja, interruptor permanente, placa que necesita una caja, placa con memoria y puerta |
| `T`, `1`, `2`, `3`, `K` | Jefe, tres pulsadores para soltar troncos y salida del jefe |
| `a`, `b`, `d`, `f` | Muestras o estaciones. `puzzle.order` indica qué símbolos usa el nivel y en qué orden, si es una secuencia |
| `?`, `G` | Carteles con pistas (en orden de lectura, de arriba abajo y de izquierda a derecha) y reja del puzle |

Para editar o añadir un nivel, duplica una entrada de `levels` con un identificador nuevo, título y diálogo. Usa filas del mismo ancho y un solo `S`, `E`, `R` y `*`. El orden del array determina el desbloqueo. Empareja los interruptores y placas con sus puertas de izquierda a derecha. Las puertas se dibujan desde la parte superior del mapa hasta la casilla `D` o `K`. En el nivel de jefe coloca una vez cada símbolo del circuito y pon la burbuja tras `K`. Actualiza la ruta en `story-map.js`, las pistas y la lista del mundo en `tests/story.test.js` al añadir un nivel. Ejecuta las pruebas y recorre el nivel para verificar el alcance de los saltos y la ruta hasta la semilla.
