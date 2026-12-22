# Pobre Conejo

Recreación fan, en pixel art, de **Poor Bunny!** (Jussi Simpanen · Adventure Islands). Un conejo, muchas zanahorias y demasiadas trampas. Se juega solo, a dos en el mismo ordenador o **online con hasta cuatro jugadores en Arcade**.

![Partida cooperativa](docs/screenshot.png)

- Sin dependencias: el juego son archivos estáticos (HTML, CSS y JavaScript) y el servidor usa solo módulos de Node.js.
- Todos los gráficos y sonidos se generan en código; no hay imágenes ni audio del juego original.
- Nació como un artefacto de Claude y sigue pudiendo publicarse como tal (ver [Publicarlo como artefacto de Claude](#publicarlo-como-artefacto-de-claude)).

## Requisitos

- [Node.js](https://nodejs.org/) 18.17 o superior (22 recomendado; los tests del servidor necesitan Node 22 para el cliente WebSocket integrado).
- Un navegador moderno (Chrome, Edge, Firefox o Safari).

No hace falta `npm install`: el proyecto no tiene dependencias.

## Competitivo de Arcade

En **Arcade → Competitivo → Mi cuenta**, crea un alias de 3 a 12 letras y una contraseña de 8 a 128 caracteres. Usa un apodo público sin datos personales y una contraseña exclusiva. No se pide correo y no hay recuperación de contraseña. El alias aparecerá en las tablas. La colección de la tienda y las carteras siguen en el dispositivo.

Los alias de cuenta son únicos aunque cambies las mayúsculas. Se admiten la ñ, las vocales con tilde y la ü. No se admiten números, espacios ni símbolos en los alias nuevos. Si ya tenías una cuenta con números o guion bajo, puedes seguir entrando con tu alias original.

En una sala online cada nombre debe ser distinto. Si juegas como invitado, elige un nombre libre o deja el campo vacío para recibir uno automático. Para usar el nombre de una cuenta hay que iniciar sesión. La insignia azul de creador pertenece exclusivamente a la cuenta **Alejoo**.

**Aureón, Dios del Eclipse** y **Umbra, Corazón del Vacío** son exclusivas de esa cuenta. Aureón se equipa al iniciar sesión por primera vez. Para alternar entre las dos o quitar la que llevas, entra en **Arcade → Tienda de Arcade → Skins**. Umbra usa el mismo cuerpo y las mismas animaciones que el conejo clásico. El agujero negro y sus estrellas orbitan por detrás de la cola. El servidor recuerda la elección y la muestra en Arcade e Historia. Ambas son cosméticas, sin cambios de física ni de puntuación. Quedan fuera de los sorteos y de la copia sin conexión.

- **Individual** guarda la partida si has iniciado sesión antes de empezar.
- **Dúos** admite dos cuentas en el mismo teclado. Añade al jugador 2 desde Mi cuenta y cierra su sesión al terminar. En una sala online, cada persona debe entrar con su propia cuenta antes de unirse.
- **Escuadrones** reúne equipos de tres y cuatro jugadores online. La sala indica si todos tienen cuentas distintas. Si alguien abandona, esa ronda queda fuera de la tabla.

Al terminar se publica automáticamente la marca y se muestra el puesto. Hay un top 50 para cada mundo y modalidad, con tablas separadas para cooperativo y versus. Si tu puesto queda fuera de los 50 primeros, también lo verás debajo. Cada jugador o equipo conserva su mejor resultado aunque cambie de orden en la sala. Gana quien suma más zanahorias, incluso en El Ascensor. En caso de empate cuenta la mayor duración y después la fecha más antigua. El cronómetro de competición excluye la animación final de 1,3 segundos. Se puede seguir jugando, pero las continuaciones no alteran la marca. **Mis partidas** muestra los últimos 20 resultados. Historia, minijuegos y Fiesta quedan fuera.

### Almacenamiento del servidor

El juego y la API deben servirse desde el mismo origen con HTTPS en producción. La copia HTML independiente ofrece un enlace al servidor y no pide contraseñas. El juego admite una instancia del servidor para las salas y las escrituras de clasificación.

- Con `npm start`, las cuentas y las marcas se guardan en `.pc-data/`, fuera del directorio público. Para un disco persistente se puede indicar otra ruta mediante `PC_DATA_DIR`. No subas ese directorio al repositorio ni lo expongas al navegador.
- **En Render gratuito el disco es temporal**. Para conservar las cuentas y los resultados, crea una base Redis de Upstash y configura en Render → Environment las variables privadas `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN` de esa base. Usa el token de lectura y escritura. Guarda los cambios y comprueba que desaparece el aviso de almacenamiento temporal, que puedes registrar una cuenta y que sigue disponible tras reiniciar e iniciar sesión. Mantén los dos valores solo en el servidor.
- Configura la persistencia **antes** de invitar a la gente a competir. Cambiar de almacenamiento no migra archivos anteriores. Un reinicio cierra las sesiones y cancela las rondas en curso. Los alias y marcas se mantienen si el almacenamiento es persistente.
- La contraseña se verifica con scrypt y sal aleatoria. Los identificadores de sesión van en cookies HttpOnly. El servidor comprueba cuentas, duración, límites de puntuación y rondas únicas. Las físicas y colisiones aún se calculan en los dispositivos, así que las tablas son de competición amistosa.

## Subirlo a GitHub

Descomprime el ZIP, crea un repositorio vacío en GitHub y, dentro de la carpeta:

```bash
git init -b main
git add .
git commit -m "Pobre Conejo: primera versión"
git remote add origin https://github.com/<usuario>/pobre-conejo.git
git push -u origin main
```

## Arrancar

```bash
git clone <url-del-repositorio> pobre-conejo
cd pobre-conejo
npm start
```

Abre **http://localhost:8080**. En la consola aparecen también las direcciones de tu red local (por ejemplo `http://192.168.1.40:8080`) para jugar desde otro ordenador de la misma red.

Variables de entorno opcionales: `PORT` (8080 por defecto), `HOST` (0.0.0.0) y `QUIET=1` para no registrar entradas y salidas de sala.

Durante el desarrollo, `npm run dev` reinicia el servidor al cambiar sus archivos (los del juego se recargan con F5).

## Modo historia

En **El Barón Topo y los conejitos perdidos**, el conejo sigue el rastro de una cesta de semillas doradas robada y rescata a los conejitos que el Barón dejó en burbujas. Desde el menú principal, abre **Modo historia** para ver la introducción y el mapa del Bosque. Puedes saltar la introducción con **Esc**.

1. **El sendero de las migas** · aprende a moverte, saltar y hacer un doble salto.
2. **El barranco de los helechos** · cruza con plataformas móviles y muelles.
3. **La aduana de raíces** · abre puertas con interruptores y empuja una caja hasta la placa.
4. **El casco de Cascarroca** · esquiva las embestidas y rocas del topo y pulsa en orden los tres interruptores que sueltan troncos.
5. **El vivero de las tres semillas** · busca muestras de dispersión y vuelve al vivero.
6. **Las compuertas de la lluvia** · lee las pistas y activa las estaciones del ciclo del agua en orden.
7. **El observatorio del bosque** · usa una caja para abrir paso y sigue la energía a través de una cadena alimentaria.


Pulsa salto otra vez en el aire para hacer un doble salto. Puedes usar los botones táctiles. Un golpe reinicia el intento y la meta se alcanza al tocar la burbuja. En los niveles con puzles puedes leer pistas junto a los carteles. Pulsa **↓** o **S** junto a una estación para activarla. Cada nivel esconde una semilla y desbloquea el siguiente al rescatar a su conejito. Las zanahorias que recoges van al banco común. El progreso y las semillas se guardan en el navegador. El Bosque es el mundo disponible. El diálogo final adelanta la Fábrica.

Después de la introducción puedes elegir **Un jugador**, **Dos en este ordenador** o **Cooperativo online**.

- **En el mismo ordenador**, J1 usa **W A S D** y J2 las **flechas**. En pantallas táctiles aparecen dos mandos.
- **Online**, un jugador pulsa **Crear sala** y comparte el código de cuatro letras. El otro, desde la misma dirección del juego, elige **Cooperativo online**, escribe el código y pulsa **Unirse**. El anfitrión elige el nivel cuando los dos están conectados.

En cooperativo, basta con que uno recoja una semilla para que cuente para el equipo. Los dos tienen que reunirse junto a la burbuja para rescatar al conejito. Si cualquiera recibe un golpe, ambos vuelven al inicio del nivel.

Los mapas editables están en [`public/js/levels.js`](public/js/levels.js). La leyenda y el proceso para añadir niveles están en la sección **Modo historia** de [`AGENTS.md`](AGENTS.md).

## Controles

| | Un jugador / online | Jugador 1 (mismo ordenador) | Jugador 2 (mismo ordenador) |
|---|---|---|---|
| Moverse | ← → o A D | A D | ← → |
| Saltar | ↑, W o Espacio | W | ↑ |
| Bajar de una plataforma | ↓ o S | S | ↓ |
| Guiar la burbuja (cooperativo) | flechas / WASD | WASD | flechas |
| Quitar / poner la música | M | M | M |

En pantallas táctiles aparecen botones debajo del juego. Arriba a la derecha hay botones para activar o desactivar la música y los efectos por separado.

## Arcade · 15 mundos y 18 minijuegos

> **Los minijuegos están deshabilitados por el momento.** Rivales, Desafíos, En equipo, Ingenio y Fiesta Conejil aparecen en el menú con cadenas y candado y no se pueden abrir. Su código se conserva. Los 15 mundos funcionan como siempre.

Elige una categoría, pulsa una tarjeta y lee el objetivo debajo. La ficha muestra cuántas personas pueden jugar. Para dos jugadores en el mismo ordenador usa WASD y las flechas. En los minijuegos, ↓ o S también sirve para acciones como excavar, cultivar o cambiar de dimensión.

| Categoría | Qué puedes elegir |
|---|---|
| Clásicos | Bosque, Fábrica, Nieve, Luna y El Ascensor |
| Aventura | El Volcán, El Abismo, Mansión Encantada, El Desierto y Bosque de Setas |
| Fantasía | Ciudad Neón, Reino de Azúcar, Torre del Tiempo, El Vacío y El Cielo |
| Rivales | El ladrón de zanahorias, El rey de la colina, El último huevo, La gran cosecha y Guerra de pintura |
| Desafíos | ¡Que viene la ola!, Suelo de cristal, Al centro de la Tierra, Mutación y Ecos del pasado |
| En equipo | El gusano gigante, Apagón, Conejos orbitales y Cazajefes |
| Ingenio | El reflejo, Conejos encadenados, La madriguera infinita y El eclipse |

**Pistas para las islas**

- En Volcán busca la roca oscura cuando suba la lava. En Mansión fíjate en los ojos de los cuadros para saber qué suelo va a desaparecer. En Cielo la primera pisada inicia la cuenta atrás de la nube para toda la sala.
- En Abismo nada con ↑ y ↓ y busca burbujas de aire. En Desierto salta antes de hundirte. En Vacío la flecha amarilla anticipa hacia dónde vas a caer.
- En Setas, el rosa te lanza, el verde te acelera y el azul te protege. En Azúcar salta desde la gelatina verde y usa el caramelo dorado para frenar.
- En Neón cuenta ocho pulsos antes de cambiar de puente. En Tiempo las manecillas retroceden durante el rebobinado, pero los engranajes siguen cayendo.

**Retos para probar en compañía**

En El ladrón de zanahorias puedes recuperar el botín que se le cae a un rival. En El reflejo los dos conejos tienen que aterrizar en sus casas a la vez. En El eclipse cada sello crea un puente en la otra dimensión. En Conejos encadenados, mantened la cuerda corta al saltar y llegad juntos a la bandera del peldaño 16.

En **Fiesta Conejil** elige 5, 10 o 15 rondas para 2–4 personas. Las pruebas se sortean sin repetir y duran como máximo 35 segundos. Cazajefes elige un jefe al azar para la fiesta. En una partida independiente se lucha contra los seis. Las pruebas competitivas otorgan 5, 3, 2 y 1 puntos por posición. Si superáis una prueba cooperativa, todos ganáis 5. La última ronda puntúa doble. El podio incluye las victorias y los saltos de cada jugador.

En los minijuegos puedes volver a jugar o cambiar de prueba al terminar. Cada jugador recibe una zanahoria por punto, hasta 50 por partida. En los mundos se mantienen las continuaciones habituales. Para jugar por internet, todos debéis abrir la misma versión en un servidor con el relé de salas.

## Banco común de zanahorias y seguir partida

Las partidas fuera de Historia están en **Arcade**. Al terminar una partida, cada jugador guarda en su perfil las zanahorias que ha recogido. Si jugáis dos en el mismo ordenador, cada puesto tiene su propio perfil. En solitario y online se usa el perfil Jugador 1 de este navegador.

### Tienda de Arcade

Elige el jugador y la sección. En móvil puedes deslizar la fila de categorías. Pulsa el nombre de un artículo para probarlo y el botón de precio para comprarlo. La colección, las evoluciones, los consumibles y los saldos son locales a cada perfil del navegador. La compra equipa el artículo y conserva los anteriores.

- **Efectos y reliquias** incluyen alas, auras, estelas, sonidos y adornos. Puedes combinar artículos de distintos tipos.
- **Mascotas** ofrece siete compañeros con tres mejoras por mascota. En **Evoluciones** cada skin pasa por cinco niveles. Los cuatro pasos cuestan 300, 700, 1.500 y 3.000 zanahorias.
- **Emotes** se activa con la carita en pantalla o con los números del 1 al 9 en Arcade.
- **Perfil, títulos y madriguera** permiten decorar tu tarjeta y tu casa. Desde Madriguera, inicia sesión y pulsa **Publicar tarjeta y casa** para compartir una instantánea. Vuelve a publicarla después de cambiarla o retírala cuando quieras. Se visita pulsando el alias en una sala o en la clasificación.
- **Modificadores** se compran con Jugador 1. El anfitrión elige uno por partida de mundo antes de empezar, salvo en El Ascensor. La revancha vuelve al modo normal. Las reglas especiales excluyen récords y clasificación.
- **Gran árbol** acepta aportaciones de 250, 500 o 1.000 zanahorias con sesión iniciada, hasta 5.000 por cuenta al día UTC. El total se actualiza cada 12 segundos en esa sección. Si se corta la conexión, confirma la aportación pendiente en el mismo perfil. El servidor comprueba cuenta, cantidades y reintentos, aunque no puede verificar el origen del saldo local.
- Con 10.000 brota el árbol, con 50.000 florece y con 100.000 decora el menú. A las 250.000 se abre **Cosecha de estrellas** en Desafíos. A las 500.000 llega **Copa del árbol** en Clásicos. Ambos admiten partidas de uno a cuatro jugadores y guardan récords locales.

En la **Tienda de Arcade**, 100 zanahorias personales desbloquean una de las 222 skins al azar entre las que aún te faltan. La nueva skin se equipa en el momento y puedes cambiarla desde **Mis skins**. El saldo, las skins y la elección se guardan en el navegador. Algunas skins llevan estelas al moverse. Si abres la tienda desde los resultados, puedes volver a ellos o jugar otra vez desde la tienda. En online cada jugador puede visitar su tienda y la partida se reanuda en la misma sala cuando todos salen de ella.

En **Arcade → Tienda de Arcade → Skins** puedes buscar por nombre o mundo sin escribir las tildes. Elige un mundo, una colección o **Las diez islas · 50** y ordena por nombre o familia.

- **Mis skins** muestra las que puedes equipar con un toque. Pulsa la estrella de una skin para añadirla a **Favoritas** o quitarla.
- **Recientes** recuerda los últimos diez diseños equipados desde la actualización. Cada perfil del navegador conserva su propia lista y sus favoritas.
- **Catálogo** permite ver las animaciones sin cambiar de skin. Usa las flechas para recorrer los resultados y pulsa **Equipar** si ya tienes la que te gusta. El filtro **Por desbloquear** muestra las que te faltan.

Hemos retirado 28 variantes muy parecidas. Si tenías una, conservas la equivalente de su familia. Por cada compra que se convierta en un duplicado recibes 100 zanahorias en el perfil correspondiente.

El **banco común** conserva el saldo anterior y las zanahorias de Historia. Si la cartera personal no alcanza para continuar, se puede usar el banco común. La primera continuación cuesta 25 zanahorias y las siguientes suben de precio. Si continuáis, al terminar solo se guardan en los perfiles las zanahorias nuevas. Online cualquiera puede pulsar **Seguir**.

## El Ascensor

El quinto mundo del Arcade es vertical. La pantalla sube sola, cada vez más deprisa, y desde abajo sube el taladro del **Barón Topo**: si te alcanza, pierdes. Salta de plataforma en plataforma para no quedarte atrás. Si sales por abajo de la pantalla, tienes 3 segundos para volver a subir.

- **Plantas**: el marcador grande muestra la planta más alta en la que te has posado. El récord de cada modo guarda las plantas y las zanahorias se suman a tu perfil, como en el resto del Arcade.
- **Plataformas**: normales, frágiles (tiemblan y se rompen un segundo después de pisarlas), móviles (te llevan encima), muelles (te lanzan muy alto) y de hielo (resbalan). Con **↓** te dejas caer a través de ellas.
- **Trampas**: piedras que caen junto a las paredes (una sombra marca dónde caerán), flechas que cruzan de lado y pinchos sobre algunas plataformas laterales.
- **Tramos**: cada 25 plantas cambia el escenario y la física: Bosque, Fábrica, Nieve y Luna, y vuelta a empezar.
- **Multijugador**: la pantalla sigue al conejo más alto. En cooperativo, el compañero caído vuelve en una burbuja y se rescata tocándola. En versus gana quien llegue a la planta más alta (con empate, quien tenga más zanahorias). La torre es la misma para todos: una plataforma frágil que se rompe desaparece para toda la sala.

## Jugar online en Arcade

En cada sala caben **de 2 a 4 jugadores**, incluido el anfitrión.

1. Uno pulsa **Jugar online → Crear sala** y recibe un código de 4 letras.
2. Cada invitado abre la **misma dirección**, entra en **Jugar online**, escribe el código y pulsa **Entrar**.
3. Quien creó la sala elige el mapa y el modo (**Cooperativo** o **Versus**) y pulsa **Empezar** cuando todos estén dentro.

Cada conejo lleva su número (P1–P4). Busca el tuyo subrayado en el marcador. En cooperativo, cualquier compañero puede rescatarte al tocar tu burbuja. En versus, gana quien tenga más zanahorias cuando caiga el último conejo, salvo en El Ascensor, donde prima la altura.

Para incorporar a alguien más, esperad al final de la partida y pulsad **Cambiar mapa**. Todo el grupo vuelve a la sala con el mismo código y el anfitrión elige el mapa siguiente.

Quien crea la sala es el anfitrión y la partida corre en su navegador: debe mantener la pestaña visible (si el navegador la manda a segundo plano, la partida se congela).

Para jugar desde casas distintas, el servidor tiene que ser accesible desde internet. Opciones:

- **Desplegarlo** en cualquier servicio que ejecute Node.js y admita WebSockets (un VPS, Render, Railway, Fly.io…). Comando de arranque: `npm start`; el servicio debe pasar la variable `PORT`. Con HTTPS, el juego usa `wss://` automáticamente.
- **Un túnel temporal** desde tu ordenador, por ejemplo `cloudflared tunnel --url http://localhost:8080` o `ngrok http 8080`, y compartir la URL que te den.
- **Páginas estáticas** (GitHub Pages, Netlify…) para la carpeta `public/` y el servidor en otro sitio: abre el juego con `?server=wss://tu-servidor` en la dirección (o define `window.PC_SERVER` antes de cargar `js/net.js`). El modo solo y el de dos en un ordenador funcionan sin servidor.

Para probar el online en un solo navegador sin servidor: abre entre dos y cuatro pestañas con `?net=local` para Arcade.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm start` | Sirve `public/` y el relé de partidas online en `/ws`. |
| `npm run dev` | Igual, reiniciando el servidor al cambiar sus archivos. |
| `npm run check` | Comprueba la sintaxis de todos los scripts. |
| `npm test` | Pruebas del servidor, de los mapas del Bosque y de la torre de El Ascensor. |
| `npm run test:e2e` | Comprueba el arcade online, la Nieve, El Ascensor (solo y online) y la historia local y online en Chromium. Necesita Playwright: `npm i -D playwright && npx playwright install chromium`. |
| `npm run build:single` | Genera `dist/pobre-conejo.html`, todo el juego en un único archivo. |

## Estructura

```
public/            el juego (se sirve tal cual)
  index.html       marcado de la página
  styles.css       estilos
  js/net.js        transportes de red (artefacto de Claude, WebSocket propio, local)
  js/worlds.js     mundos del Arcade y sus escenarios
  js/arcade-islands.js   escenarios de Aventura y Fantasía
  js/arcade-party.js     minijuegos, jefes y Fiesta Conejil
  js/tower.js      El Ascensor: generación de la torre, trampas y taladro (sin dibujo)
  js/game.js       motor, dibujo, interfaz y sincronización online
  favicon.svg
server/
  server.js        servidor de archivos estáticos + relé de salas
  ranks.js         cuentas, sesiones, clasificaciones e historial
  rank-store.js    almacenamiento privado en disco o Redis REST
  ws.js            implementación mínima de WebSocket (sin dependencias)
tests/             tests del servidor y test de extremo a extremo
tools/             build-single.mjs
docs/              captura de pantalla
AGENTS.md          guía técnica para personas y agentes (Claude Code, Codex)
```

## Publicarlo como artefacto de Claude

`npm run build:single` crea `dist/pobre-conejo.html`. Al publicarlo como artefacto hay que declarar la capacidad `room` (`{"room": {}}`); el juego detecta que está dentro de Claude y usa su sala en lugar del servidor.

## Créditos

Pobre Conejo es un proyecto de fans sin ánimo de lucro, inspirado en el funcionamiento de *Poor Bunny!* de Jussi Simpanen (Adventure Islands). El código, los gráficos y los sonidos son propios. Las fuentes Silkscreen y Rubik (licencia SIL Open Font) se cargan desde Google Fonts; sin conexión se usan las del sistema.
