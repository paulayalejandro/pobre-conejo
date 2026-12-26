# Bosque · recorridos medidos

Regenera este documento con `node tools/story-report.cjs`. Los tiempos en segundos corresponden a mandos ensayados. Queda por medir el objetivo de uno a tres minutos con personas que jueguen por primera vez.

## Forma de la ruta directa

En 8 de los 9 planos los pies del conejo recorren más de dos pantallas de desnivel. En 9 rutas hay cambios de sentido horizontal. Cada casilla mide 16 px. El desnivel es la diferencia entre los extremos verticales. La subida y la bajada son acumuladas e incluyen todos los saltos.

| Lámina | Casillas | Desnivel (px) | Sube (px) | Baja (px) | Giros | Tipos de elementos |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [1-1 · Otro martes](laminas/1-1.png) | 63 × 32 | 417 | 1417 | 1116 | 1 | 10 |
| [1-2 · Correo aéreo](laminas/1-2.png) | 32 × 92 | 1313 | 1939 | 659 | 6 | 12 |
| [1-3 · Los de abajo](laminas/1-3.png) | 85 × 46 | 510 | 1092 | 756 | 1 | 13 |
| [1-4 · Este lado arriba](laminas/1-4.png) | 49 × 54 | 625 | 881 | 1266 | 2 | 15 |
| [1-5 · El llavero](laminas/1-5.png) | 88 × 55 | 513 | 1800 | 2024 | 3 | 16 |
| [1-6 · A la deriva](laminas/1-6.png) | 91 × 50 | 608 | 1952 | 2304 | 5 | 13 |
| [1-7 · Franqueo urgente](laminas/1-7.png) | 183 × 45 | 481 | 2293 | 1845 | 3 | 15 |
| [1-8 · El casco de Cascarroca](laminas/1-8.png) | 57 × 30 | 174 | 729 | 596 | 10 | 13 |
| [1-S · Sin remite](laminas/1-S.png) | 69 × 58 | 753 | 1860 | 1825 | 7 | 19 |

## Tiempos y dificultad

Los enlaces de tiempo llevan a las capturas de escritorio y móvil. En las dos columnas con pares de valores se indica primero la ruta directa y después el desvío de la semilla. El tramo mide la distancia máxima desde el último punto de interés. El margen indica qué porcentaje del salto más exigente queda en reserva. [Método de medición y límites](medicion.md).

| Mandos | Directa (s) | Semilla (s) | Pareja (s) | Tramo (px) | Margen (%) | Robots que llegan |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [1-1](../../tests/routes/1-1.json) | [17,10](capturas/1-1.png) | [21,70](capturas/1-1-movil.png) | 17,15 | 123 / 135 | 23,72 / 18,15 | 0 de 2 |
| [1-2](../../tests/routes/1-2.json) | [18,73](capturas/1-2.png) | [21,70](capturas/1-2-movil.png) | 18,75 | 122 / 122 | 22,19 / 18,15 | 0 de 2 |
| [1-3](../../tests/routes/1-3.json) | [19,25](capturas/1-3.png) | [21,92](capturas/1-3-movil.png) | 19,18 | 129 / 129 | 18,15 / 18,15 | 0 de 2 |
| [1-4](../../tests/routes/1-4.json) | [21,58](capturas/1-4.png) | [23,90](capturas/1-4-movil.png) | 21,57 | 128 / 128 | 18,15 / 18,15 | 0 de 2 |
| [1-5](../../tests/routes/1-5.json) | [31,97](capturas/1-5.png) | [36,07](capturas/1-5-movil.png) | 31,97 | 143 / 154 | 22,19 / 18,15 | 0 de 2 |
| [1-6](../../tests/routes/1-6.json) | [30,15](capturas/1-6.png) | [34,42](capturas/1-6-movil.png) | 30,08 | 122 / 122 | 18,15 / 18,15 | 0 de 2 |
| [1-7](../../tests/routes/1-7.json) | [28,75](capturas/1-7.png) | [30,08](capturas/1-7-movil.png) | 28,68 | 142 / 127 | 22,19 / 22,19 | 0 de 2 |
| [1-8](../../tests/routes/1-8.json) | [66,88](capturas/1-8.png) | [71,23](capturas/1-8-movil.png) | 66,85 | 89 / 140 | 28,43 / 28,43 | 0 de 2 |
| [1-S](../../tests/routes/1-S.json) | [32,40](capturas/1-S.png) | [35,67](capturas/1-S-movil.png) | 32,38 | 142 / 142 | 28,43 / 28,43 | 0 de 2 |

Se verifican reservas mínimas de 15 % y 5 %, y tramos de hasta 160 px. Los robots tienen 14 400 pasos cada uno. Ambos corren a la derecha y el segundo encadena los saltos en cuanto puede. La pareja debe llegar junta y sin muertes.

## Pruebas visuales

[Mapa](capturas/mapa.png) · [Mapa en móvil](capturas/mapa-movil.png) · [Dos mandos táctiles](capturas/pareja-movil.png) · [Nuez](capturas/1-1-rescate.png) · [Cascarroca](capturas/1-8-rescate.png) · [Sello](capturas/1-S-rescate.png)

- Fase 1 de Cascarroca en [escritorio](capturas/1-8-fase-1.png) y [móvil](capturas/1-8-fase-1-movil.png).
- Fase 2 de Cascarroca en [escritorio](capturas/1-8-fase-2.png) y [móvil](capturas/1-8-fase-2-movil.png).
- Fase 3 de Cascarroca en [escritorio](capturas/1-8-fase-3.png) y [móvil](capturas/1-8-fase-3-movil.png).
