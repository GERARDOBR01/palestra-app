# Aprende con Palestra

Estas guías son para **leer el código y entenderlo**, no solo usarlo. Cada una toma algo real de la app y lo sigue
por los archivos, con el porqué de cada decisión. Sirven para estudiar ingeniería de software con un proyecto que
conoces por dentro.

| Guía | Qué aprendes |
|---|---|
| [1. El mapa](01-mapa.md) | Qué hay en cada carpeta, qué tecnología hace qué y cómo se conectan |
| [2. «Me duele», de punta a punta](02-me-duele-de-punta-a-punta.md) | Un toque recorrido archivo por archivo: pantalla, buzón, base del teléfono, nube y reglas |
| [3. Bases de datos](03-bases-de-datos.md) | El modelo relacional, restricciones, índices, RLS, transacciones, migraciones y sincronizar |
| [4. Las pruebas](04-pruebas.md) | Cómo se prueba la lógica y cómo leer una prueba para entender una función |
| [5. Glosario](05-glosario.md) | Las palabras que vas a ver en el código, en una frase cada una |
| [6. Recompensas y «Para la próxima»](06-recompensas-y-tapete.md) | Datos derivados, uniones discriminadas, guardar en un campo que ya existe y buscar hacia atrás |

## Cómo estudiar con esto

1. Lee una guía con el código abierto al lado (en VS Code: `Ctrl+P` y el nombre del archivo).
2. Cuando una guía cite una función, búscala (`Ctrl+Shift+F`) y lee su comentario: casi todas dicen el porqué.
3. Corre las pruebas (`npm test`) y cambia algo a propósito para ver cuál se rompe. Es la forma más rápida de entender
   qué hace una función.
4. Las decisiones grandes y sus razones están en [`docs/decisions/`](../decisions/): léelas como «por qué está así».

También hay una versión más larga de bases de datos en Notion: «Bases de datos con Palestra: guía de estudio».
