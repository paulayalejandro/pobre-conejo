# Último reparto · estado de trabajo

Rama [codex/historia-bosque](https://github.com/paulayalejandro/pobre-conejo/tree/codex/historia-bosque). Base `eae3e0e`. El alcance actual termina al entregar **el Bosque**, con su nivel secreto, para jugarlo y recibir comentarios. La última instrucción autoriza fusionar en `main` para probar el Bosque. Los mundos siguientes quedan en pausa.

## Punto de recuperación · 23 de diciembre

- Leídos los módulos y la guía de trabajo. Pasaron la sintaxis, 63 pruebas de Node y las diez suites de navegador de partida. Se completaron los 7 mapas antiguos en Chromium con eventos de teclado.
- [Investigación](investigacion.md) y [diseño](diseno.md) en `5bfe01a`. Hay 36 fichas y 10 jefes documentados por lectura. Los juegos en Poki y los vídeos en YouTube no cargaron en el navegador de Cloud. La configuración publicada del entorno impidió abrir esos dominios. Quedan sin comprobar los detalles indicados en las fichas.
- Recuperados después del corte el lector nuevo, el registro de entidades, la simulación de 60 pasos por segundo y cinco pruebas de movimiento. El prototipo se mantiene separado de la campaña que sirve la web mientras se completa. El primer boceto del arte permanece en el espacio de trabajo.
- Al recuperar la sesión pasaban tres pruebas del prototipo. Quedaba por investigar el redondeo de 48,875 px en el salto y la prueba de salto anticipado. La prueba de madriguera ya cruza dos giros y sale con impulso. El reinicio tras dos golpes tarda 12 pasos.

### Verificar el salto y la pulsación anticipada fotograma a fotograma

Pasan la sintaxis y 68 pruebas de Node, incluidas las cinco del prototipo. La altura real es 48,875 px. La prueba ahora mide milésimas y libera el botón antes de volver a pulsar justo antes del aterrizaje. Se ha conservado la física medida.

### Recordar giros breves al excavar y comprobar los cuatro sentidos

El mando conserva hasta el próximo cruce una dirección recién pulsada. Siete pruebas de movimiento en verde. En el ensayo aislado de Chromium, tanto el teclado como los eventos de los botones táctiles de game.js recorren tres giros y salen a −390 px/s, incluso soltando el botón entre dos imágenes.

### Dibujar los nueve paisajes del Bosque e incluir cada módulo en el archivo independiente

Fondos en capas desde el ocaso a la estafeta, suelo, ramas, piedra, veta y hueco de excavación revisados en Chromium. El índice carga el prototipo en paralelo a Historia antigua, aún sin exponer los mapas nuevos. El empaquetado lee el orden del índice. La comprobación de sintaxis incluye el servidor, todas las pruebas y todos los scripts de juego y herramientas. Pasan 70 pruebas y build:single.

### Dar peso a las cajas y movimiento a las ramas y al río

Cinco pruebas nuevas verifican el paso de los dos jugadores por una puerta ya abierta, la devolución de una caja sin atraparlos, una llave guardada y una zanahoria que no se duplica, el rebote de un paquete y la recuperación de ramas y troncos. Una placa mantiene el pestillo abierto hasta cambiar de intento o recuperar un buzón anterior. Pasan las veinte pruebas de Historia existentes hasta este punto.

### Añadir cinco enemigos, coberturas y persecución con excavadora

La patrulla del escarabajo, el topillo y el salto del pez no envían coordenadas. El pájaro avisa durante 48 pasos, sus disparos se bloquean al encontrar una caja y el guardián necesita una caja que caiga. La excavadora espera al jugador, arranca tras el aviso y elimina el suelo. Corregido el cambio continuo de buzón si los dos jugadores esperan en lugares distintos. Pasan 26 pruebas de Historia.

### Ilustrar los ocho destinos del Bosque y el desvío de Sin remite

El plano de nueve paradas muestra el correo ya entregado, una bandera de buzón y un ramal que nace en la estafeta. Comprobados el lienzo y los botones provisionales entre 490 y 1280 px, sin solapes. La integración con navegación, récords y guardado espera al nuevo coordinador. La campaña anterior sigue operativa mientras tanto.

### Probar las tres fases de Cascarroca en solitario y en pareja

La arena de ensayo se supera en 63,5 s con entradas reales de la simulación. Seis impactos únicos, embestida, piedras dirigidas, ondas de superficie y de madriguera. La grúa cruza la sala entre pases y sostiene el casco. Incluidos los sprites de los mecanismos y avisos. Pasan las 28 pruebas de Historia. Falta aún incorporar esta arena al mapa final.

### Validar la partida compartida antes de aplicarla

Formato de red v2, posiciones en centésimas y filas solo para objetos con estado. Tres ensayos verifican que los paquetes inválidos no alteran la partida, el mando del invitado y el peso de la presencia completa. La prueba se aplica también a cada mapa al incorporarlo. Queda conectar el coordinador al transporte.

### Orquestar el turno del Bosque y la batalla con WebAudio

Dos partituras de 32 compases, dos remates y 35 efectos generados en el navegador. Cinco pruebas de sonido y mezcla escuchada en Chromium. El pico conjunto medido es 0,375. El coordinador activará las partituras y filtrará los efectos por distancia.

### Escribir los nueve rescates y el correo de Remigia

Ensayadas de oído con voz sintetizada en castellano las sesenta réplicas y los nueve comentarios. Se incluyen la entrada, la carta del casco, el desenlace del Bosque y la carta certificada por las nueve semillas. No se descargan voces.

### Recorrer Otro martes y reproducir los mandos de ambos jugadores

Primer plano de 1-1 con regreso por arriba y desvío de flor. Ruta directa 16,93 s, con semilla 21,53 s y en pareja 16,98 s, sin muertes. El reproductor también valida las muestras del invitado a 30 Hz. Incluidos los trece retratos con 39 cuadros comprobados en Chromium. Pendientes las pruebas visuales y las críticas de los recorridos.

### Subir por el roble y recuperar la rama del desvío de Pipa

Segundo mapa con 1313 px de desnivel recorrido y seis giros en la ruta directa. Los dos robots fallan. Pasan las tres rutas, incluido el regreso por una rama que ha de volver a brotar. Se recuperó el acceso Git normal y se reunieron las copias con idéntico árbol en la rama del Bosque. Los sprites de depuración quedan accesibles para las láminas.

### Abrir las galerías de Brote y corregir el margen de la salida del río

Tres rutas por mapa para los tres primeros niveles. Los de abajo tiene una galería segura, dos apartaderos, una habitación lateral y una vuelta bajo las raíces. El salto de salida pasó de 14,12 % a 18,15 % de reserva al bajar la repisa. La salida lateral toma la dirección pulsada. Añadido cielo para no recortar las orejas en el doble salto. 25 comprobaciones de movimiento, red y rutas en verde.

### Mover el correo de Miga por cuatro pisos y exigir márgenes en cada ruta

1-4 se completa con cajas como escudo, contrapeso, escalón y muelle. Una patrulla y un buzón sustituyen el tramo de 163 px, ahora el mayor es de 128 px. Revisada la primera lámina. Se incorporan los instrumentos de medición y dibujo. Pasan 31 pruebas de recorrido, geometría y red sobre cuatro mapas.

### Abrir las dos alas de la estafeta de Baya en cualquier orden

1-5 tiene dos atajos de vuelta, un hueco de clasificación con salida en ambos sentidos y tres llaves. La ruta directa empieza por el ala izquierda y la de semilla por la derecha. Se ajustaron los descansos del patio y la veta bajo el cierre. Los márgenes mínimos son 22,19 % y 18,15 %.

### Cambiar de orilla y remontar el río de Gota

El primer cauce presenta la corriente y el hundimiento, el siguiente los combina con peces, un rebote y el regreso contra la corriente. La semilla se alcanza desde un embarcadero lateral, por una rama que cede. 28,70 s de ruta aprendida y 32,97 s con desvío, 122 px de separación máxima.

### Dar dos relevos a la excavadora de Franqueo urgente

La máquina retoma terreno sin saltos al salir de cámara y respeta a quien vaya detrás. En 1-7 hay un descanso vertical, dos pasos subterráneos y una vía alta con vuelta escalonada desde la semilla. Pasan 50 pruebas de recorridos, red y enemigos. Las rutas dejan 22,19 % de margen.

### Rescatar a Lino tras los seis golpes de madriguera

La arena de Cascarroca está integrada en 1-8. El buzón se guarda incluso si se salta por encima. Se puede desviar el primer impulso a las vigas por la semilla. Tras la pelea se rescata a Lino en dos saltos por las estanterías. 66,88 s en solitario, 71,23 con semilla y 66,85 en pareja. Las ocho pruebas de jefe y de nivel pasan.

### Devolver el sobre a Sello por las galerías de Sin remite

Cerrados los nueve planos iniciales y 27 grabaciones. El último circuito empieza junto a tres cierres y regresa al mismo lugar desde abajo. Corregidos descansos, retorno a la última llave y desvío de galería. Reserva mínima 28,43 % en las dos rutas del secreto.

### Migrar el acceso al Bosque sin borrar la partida anterior

La clave pc-story-reparto-v2 conserva récords en pasos de simulación. Siete rescates del juego anterior abren los nueve mapas sin completar ninguno. Una partida nueva requiere ocho semillas para abrir el desvío. Pasan ambas pruebas de persistencia.

### Preparar cámaras compartidas y conservar las nueve láminas

Recuperados el dibujante y las láminas tras el corte. Se separa la vista al alejarse dos conejos, se fija la arena del jefe y se reduce el movimiento a petición del dispositivo. Pendientes las pruebas en el cliente y la revisión independiente de las imágenes.

### Conectar Último reparto al menú, el lienzo y la sala de dos jugadores

Retirados el modo y los mapas antiguos. El nuevo cliente integra mandos, mapa, diálogos que se pueden saltar, guardado, cámara, WebAudio y el protocolo de la pareja. Se verificaron en Chromium el mapa y la introducción, los tres recorridos del primer nivel y la separación de cámaras táctil. Pasan la suite de fluidez, las diez pruebas de estructura y build:single. Resto de recorridos de navegador en curso.

### Evitar dos bloqueos de buzón y avisar aunque el taladro quede fuera de cámara

Las secuencias de la crítica fallaron antes de corregir. En 1-S se cerró el hueco que permitía caer sin activar la placa. En 1-7 el segundo buzón se guarda antes del arranque incluso al saltarlo y la alerta se ve en las dos cámaras. Pasan ambas regresiones y once comprobaciones de niveles y máquina.

### Obligar a cambiar de refugio durante la embestida de Cascarroca

La segunda fase se podía esperar casi entera sin moverse. Ahora dos caídas perforan la veta mientras el casco barre el suelo. El aviso señala toda la profundidad. Regeneradas y comprobadas las tres grabaciones de 1-8 y la arena de ensayo con uno y dos mandos.

### Llevar los troncos con la corriente y señalar las puertas que abre cada llave

En 1-6 los troncos llevan al conejo hasta el salto, muestran el tiempo antes de hundirse y vuelven bajo el agua. Cambian los apoyos y el ritmo de la vuelta. Las tres rutas y las siete pruebas específicas pasan con reserva de 18,15 %. En 1-5 los sellos viajan hasta las puertas al coger una llave. Se regeneraron las nueve láminas.

### Reproducir el Bosque en teclado, táctil y dos navegadores con el relé real

Las 27 partidas de Chromium coinciden con la simulación. También se completaron las nueve rutas de pareja online más 1-1 con semilla, comprobando saldo, progreso y récords en los dos clientes. Incluidas 30 capturas de mapa, partidas, rescates y fases del jefe.

### Probar caídas, rescates y rompecabezas sin mover al jugador desde las pruebas

En Chromium se verificaron los dos mandos, caída al río, rescate, caída conjunta, pausa, reinicio, cambio de nivel y desconexión. Se juegan 1-1 con semilla y 1-5 con llaves online. Otro ensayo comprueba que la primera llegada espera al segundo conejo.

### Dejar leer a Remigia en carrera y compartir el desenlace de la novena semilla

Revisadas las nueve láminas y las treinta capturas. El bocadillo dura al menos 2,2 s en la vista común y deja sitio a los sellos. El invitado recibe el guion de la sala sin heredar semillas ajenas. Comprobado en Chromium con nueve semillas frente a una. Pasan las doce comprobaciones de red, con un máximo de 805 bytes.

### Cierre del Bosque para jugar en producción

[Medidas, grabaciones y capturas](recorridos.md) · [Primera crítica](primera-critica.md) · [Segunda crítica](critica.md). La revisión independiente alcanza un mínimo de 8 en las siete dimensiones de los nueve planos. Ocho rutas superan dos pantallas de desnivel y ninguno de los dos robots llega al rescate.

Pasan la sintaxis, las pruebas de Node, la generación del HTML, la suite de Historia y las pruebas propias de los nueve niveles en Chromium y en pareja con el relé. Se pidió publicar ya, sin esperar una nueva pasada conjunta de las diez suites de extremo a extremo. El móvil se emuló en Chromium. Queda por contrastar la duración de una primera partida con personas.

## Siguiente paso exacto

Fusionar esta entrega para jugarla en Render y detener el desarrollo. Esperar las impresiones de quien juega antes de plantear cambios. No iniciar la Fábrica.
