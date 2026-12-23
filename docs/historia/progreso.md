# Último reparto · estado de trabajo

Rama [codex/historia-bosque](https://github.com/paulayalejandro/pobre-conejo/tree/codex/historia-bosque). Base `eae3e0e`. El alcance actual termina al entregar **el Bosque**, con su nivel secreto, para jugarlo y recibir comentarios. No fusionar en `main` ni empezar la Fábrica.

## Punto de recuperación · 23 de diciembre

- Leídos los módulos y la guía de trabajo. Pasaron la sintaxis, 63 pruebas de Node y las diez suites de navegador de partida. Se completaron los 7 mapas antiguos en Chromium con eventos de teclado.
- [Investigación](investigacion.md) y [diseño](diseno.md) en `5bfe01a`. Hay 36 fichas y 10 jefes documentados por lectura. Los juegos en Poki y los vídeos en YouTube no cargaron en el navegador de Cloud. La configuración publicada del entorno impidió abrir esos dominios. Quedan sin comprobar los detalles indicados en las fichas.
- Recuperados después del corte el lector nuevo, el registro de entidades, la simulación de 60 pasos por segundo y cinco pruebas de movimiento. El prototipo se mantiene separado de la campaña que sirve la web mientras se completa. El primer boceto del arte permanece en el espacio de trabajo.
- Tres pruebas del prototipo pasan. Hay que investigar el redondeo de 48,875 px en el salto y la prueba de salto anticipado. La prueba de madriguera ya cruza dos giros y sale con impulso. El reinicio tras dos golpes tarda 12 pasos.

## Siguiente paso exacto

Reproducir `node --test tests/story-movement.test.js`, trazar los controles y ajustar las dos pruebas o la física según la causa. Después ensayar los giros de la madriguera en el navegador.

## Pendiente antes de pedir la revisión del Bosque

- Completar los mecanismos, enemigos, puntos de control, serialización, reintentos, herramientas de rutas y validación. Integrar controles, cámaras, progresión, diálogos, mapa, arte y WebAudio.
- Diseñar y recorrer 1-1 a 1-8 y 1-S. Conservar a los siete conejos, a Cascarroca y el progreso antiguo. Registrar una ruta normal y otra de semilla por nivel.
- Probar los robots negativos, márgenes y repeticiones, el límite de red, móvil y escritorio, dos mandos y dos navegadores. Inspeccionar todas las láminas y capturas. Revisión externa de niveles y nueva pasada de los que lo necesiten.
- Actualizar las guías, pasar `npm run check`, `npm test`, `CHROMIUM_PATH=/usr/bin/chromium npm run test:e2e` y `npm run build:single`. Probar la copia independiente. Abrir el PR con evidencias y dejarlo abierto.
