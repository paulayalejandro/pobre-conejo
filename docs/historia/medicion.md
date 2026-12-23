### Cómo leer las medidas

`tools/story-measure.cjs` recibe un mapa y una grabación individual y reproduce sus mandos desde el inicio. La medición se interrumpe si hay una muerte o si no se alcanza la burbuja. La duración es la de una ruta aprendida a 60 pasos por segundo. La exploración, la lectura y los intentos fallidos no entran en ese tiempo.

- **Tamaño y recorrido**. Las medidas espaciales están en píxeles lógicos. El lienzo del juego mide 320 × 180. La subida y la bajada acumulan los desplazamientos verticales de los pies, incluidos los saltos y las galerías. El desnivel efectivo es la diferencia entre las cotas extremas de los pies, sin premiar un mapa con filas vacías. Cada cambio horizontal debe retroceder al menos una casilla respecto del último extremo. Se cuentan los tipos de entidades y de terreno distintos presentes en el mapa.
- **Tramo sin actividad**. Se mide el mayor alejamiento en línea recta del último punto de interés. Cuentan el despegue, el segundo impulso y el aterrizaje al cambiar de apoyo o alcanzar un objetivo, las bifurcaciones y giros bajo tierra, las interacciones, Remigia, los avisos y la cercanía a enemigos, mecanismos, pistas y peligros a dos casillas o menos. Saltar sin necesidad sobre el mismo suelo y llenar un pasillo de zanahorias no recorta la separación. Se redondea hacia arriba. Un valor mayor de 160 pide revisión. Es una heurística de ritmo que se contrasta con las láminas y la partida.
- **Margen**. Se mide el hueco horizontal entre bordes pisables y la diferencia de altura de cada apoyo. Se usa el estado del apoyo al despegar y al llegar, sin regalar los píxeles de los pies que sobresalen ni los pasos de gracia. Para llaves, semillas y la burbuja en vuelo se considera el círculo de contacto. Se calibra cada tipo de impulso con el mismo motor en una pista despejada y con carrera previa. Si se pulsó el salto aéreo se ensayan los instantes posibles del segundo impulso. En cada trayectoria se toma el mayor de dos cocientes, subida exigida entre altura máxima y hueco entre alcance al descender a la altura de destino. Se elige el vuelo de menor exigencia conjunta. Así se evita combinar el alto de una parábola con el ancho de otra. El margen es el porcentaje de capacidad restante, truncado a dos decimales. Se publica la menor reserva de la ruta. Los umbrales son el 15 % para el rescate directo y el 5 % para el desvío de semilla.

El margen describe la geometría del salto en vuelo libre. No cuantifica la facilidad de acertar un momento, los techos bajos ni el tiempo para esquivar una patrulla. La grabación jugable comprueba el cruce real con colisiones, mecanismos y enemigos. El informe detallado identifica cada salto por paso, coordenadas y tipo de impulso para poder revisar el tramo sobre la lámina.

Para localizar un punto concreto desde la raíz del proyecto se puede ejecutar este ejemplo.

```bash
node - <<'JS'
const { levels, routes } = require('./tools/story-replay.cjs');
const measure = require('./tools/story-measure.cjs');
const level = levels.find(l => l.id === '1-3');
const diagnostic = {};
const { jumps, ...metrics } = measure(level, routes(level).direct, diagnostic);
console.log(metrics, diagnostic.quiet);
console.table(jumps);
JS
```
