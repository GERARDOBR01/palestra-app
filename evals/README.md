# Evals del parser

Transcripciones de sesiones, cada una con el resultado que esperamos del parser. Se corren en cada cambio de prompt,
de modelo o de catálogo, para saber si mejoró o empeoró.

- `gym/cases.json`: casos de gym. El formato de `expected` es `GymLog` (`packages/catalog/src/gym-log.ts`).
- `source`: `synthetic` si es un caso inventado para arrancar, `real` si salió de un registro tuyo corregido.
  Con el tiempo, los reales reemplazan a los inventados.
- `tags`: para ver en qué tipo de caso falla el parser (`correccion`, `superserie`, `trampa-alias`...).

Reglas de `expected`:
- Solo lo que se dijo. Si no se dijo el peso, no hay `weight`. Si se dijo sin unidad, es `kg`.
- `4 de 8` / `4x8` se escribe como 4 series iguales.
- Lo que no está en el catálogo va en `unknown`. Nunca se inventa un id.

`npm test -w @palestra/evals` valida que todos los casos tengan el formato correcto y usen ids del catálogo.

## Correr el banco de pruebas (texto)

Necesita las claves en `evals/.env.local` (ver `.env.example`). Gemini es opcional: sin su clave, se salta.

```bash
npm run eval:text                                        # los candidatos que tengan clave, 1 vez cada caso
npm run eval:text -- cf-gpt-oss-120b-low --reps 3        # uno solo, 3 veces cada caso (el mismo texto puede salir distinto)
npm run eval:text -- cf-gemma-4-26b --fallback cf-gpt-oss-120b-low   # con cerebro de respaldo
npm run eval:text -- cf-gpt-oss-120b-low --only gym-009  # un caso
npm run eval:text -- cf-gpt-oss-120b-low --heard         # lo que oyó Whisper de tus audios (audio/gym/heard.json)
```

Cada corrida pasa por lo mismo que producción: reintento, respaldo (`parseWithFallback`) y anclaje al texto (`groundLog`). Guarda en `results/` lo que respondió cada modelo. Por cada caso:
- **Perfecto** (`.`): todo coincide.
- **Lo pregunta** (`?`): algo está mal o falta, pero quedó marcado como dudoso o desconocido, así que la app lo pregunta.
- **Silencioso** (`x`): algo mal se guardaría como seguro. Es lo que hay que llevar a cero.
- **Roto** (`!`): ningún cerebro dio un registro válido.

**Útil** = perfectos + lo pregunta, y la meta es 85% o más. La tabla también muestra:
- los perfectos sin anclaje, o sea el cerebro solo;
- cuántas veces se usó el respaldo;
- las preguntas de más: dudosos en un resultado que estaba bien.

**Cuota:** todo lo de Cloudflare sale de los mismos 10 000 neurons diarios que usa el Lab. GPT-OSS 120B gasta unos 150 por llamada, así que 38 casos son más de la mitad del día.

Ojo: los casos `synthetic` y las reglas del prompt los escribió la misma persona, así que el resultado sale optimista.
La prueba honesta son los audios reales.
