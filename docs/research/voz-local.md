# Oído local: Whisper en la máquina (laboratorio)

Fecha: 2026-11-09. Cómo se corre: [`evals/lab-stt/README.md`](../../evals/lab-stt/README.md).
Esto es investigación, no una decisión. Producción no cambia.

## Contexto

Un dictado tipo Wispr Flow tiene tres capas:

| Capa | Qué hace |
|---|---|
| **Oído** | audio a palabras |
| **Limpieza** | quita muletillas, arregla números y formato |
| **Diccionario personal** | tus términos y alias |

Aquí se midió solo **el oído**: faster-whisper corriendo local, en CPU y sin red, para saber cuánto vale antes de decidir nada.

**Máquina:** contenedor de 4 núcleos x86_64, sin GPU, int8, `beam_size=5`, `vad_filter=true` y `language=es`. Las versiones están en `evals/lab-stt/requirements.txt`.

**WER:** `evals/src/wer.ts` (el mismo del banco de audio), reportado como WER del corpus: ediciones totales entre palabras de referencia totales.

## Experimento 1: ¿la regla de medir es confiable? (FLEURS)

Son 100 frases distintas de FLEURS `es_419` (split test, 20.9 min de audio, semilla 0, revisión fijada).

| Modelo | WER | RTF |
|---|---|---|
| tiny | 15.5 % | 0.16 |
| base | 9.9 % | 0.20 |
| small | 5.2 % | 0.24 |
| large-v3-turbo | 3.4 % | 0.41 |

RTF es el tiempo de proceso entre la duración del audio. 0.41 = 10 s de audio se transcriben en ~4 s.

**Hechos:**
- **El orden es el esperado** (tiny > base > small > turbo), y turbo queda en el rango publicado para español en audio leído y limpio.
- **Reproducible:** al repetir `small`, las 100 transcripciones salieron idénticas, carácter por carácter.
- **Lo que queda de error en turbo son casi solo nombres propios raros** ("Lakkha Singh", "chhappan bhog bhajan") y diferencias de formato.
  - Un ejemplo de formato: la referencia dice "2.4Ghz" y Whisper escribe "2.4 GHz". Eso cuenta como error sin serlo.
  - Es un límite conocido de la normalización: el WER real es un poco menor que el medido.

**Conclusión:** la medición es confiable para comparar entre sí modelos y variantes.

## Experimento 2: ¿el vocabulario en `initial_prompt` ayuda? (audio sintético)

Son los 38 casos de `evals/gym/cases.json` leídos por Piper TTS con 2 voces de México (`ald`, `claude`): 76 clips.

| Variante | Qué es |
|---|---|
| A | sin vocabulario |
| B | lo que manda hoy producción: `gymVocabulary()` cortado a 900 caracteres |
| C | 40 términos que aparecen en los casos (**techo optimista**: sale de los mismos casos que se evalúan) |

| Modelo | Variante | WER | Términos bien escritos |
|---|---|---|---|
| small | A | 25.2 % | 52 % (93/178) |
| small | B | 21.1 % | 67 % (120/178) |
| small | C | 17.0 % | 79 % (141/178) |
| large-v3-turbo | A | 18.3 % | 64 % (113/178) |
| large-v3-turbo | B | 15.5 % | 73 % (130/178) |
| large-v3-turbo | C | 11.7 % | 82 % (146/178) |

**Hechos:**
- **El vocabulario ayuda, y mucho.** Con turbo, pasar de A a B sube los términos bien escritos de 64 % a 73 %. C llega a 82 %.
- **Pasa lo mismo con las dos voces** por separado, con `ald` de 52 % a 69 % a 74 %, y con `claude` de 75 % a 78 % a 90 %. La tendencia no depende de una voz.
- **Una lista corta y certera (C) gana a una larga y cortada (B).** Coincide con lo que dice Murmur.
- **`small` con buen vocabulario (C) se acerca a turbo sin vocabulario (A).** Con buen vocabulario, un modelo chico rinde casi como uno grande sin él.

**Límites (importantes):**
- **Los números absolutos no valen para tu voz.** La voz sintética en español pronuncia mal el inglés y las siglas.
  - Ejemplos: "tricep pushdowns to failure" salió como "set positions to feignore", "RIR 2" salió como "RGV2" y "hip thrust" como "y trust".
  - Muchos "errores" son de la voz sintética, no de Whisper. Ese es el piso de este experimento: compara variantes, no predice tu WER real.
- **C hace trampa a propósito** (conoce los casos). Una lista C real tendría que salir de tus ejercicios más usados o de tus alias, y daría algo entre B y C.
- **Hay 7 de 456 transcripciones con la forma "4x, 10".** La normalización no la une con "4x10", y cuenta 1–2 errores de más. Es menor y afecta igual a todas las variantes.

## Hallazgo técnico: el vocabulario de producción se corta por el lado equivocado

- **`gymVocabulary().join(', ').slice(0, 900)` mide 297 tokens.** Whisper solo acepta ~223 tokens de prompt.
- **faster-whisper se queda con los últimos 223** (`previous_tokens[-(max_length // 2 - 1):]` en `faster_whisper/transcribe.py`). Se pierde el **principio** de la lista, que es justo donde `gymVocabulary()` pone los alias personales y los términos de gym ("series", "RIR", "al fallo").
- **No sé con certeza qué hace Cloudflare.** Sus parámetros (`initial_prompt`, `vad_filter`, `prefix`) son los de faster-whisper, así que **probablemente** hace lo mismo, pero no está verificado.
- **Implicación:** si añadimos alias personales, hoy serían lo primero en perderse.

## Qué sigue (propuesta, no decidido)

1. **Grabar tus audios** (paso 1 de `NEXT.md`) y correr el experimento 3:
   - `real.py` arma el manifiesto;
   - `transcribe.py` con `--vocab` compara A/B/C con tu voz real.

   Es lo único que da números reales.
2. **Con tus errores reales, armar la lista corta** de la forma correcta:
   - alias personales + términos de gym + tus ejercicios frecuentes;
   - medida en **tokens**, no en caracteres, y con lo más importante al final (o cortando por la cola).

   Hay que confirmarlo antes con una variante de prueba.
3. **Probar `hotwords`** de faster-whisper. Es otro mecanismo de sesgo que corta por el principio y no por el final; puede convivir con `initial_prompt`. Está sin probar.
4. **Evaluar el costo de correr local.** Turbo en 4 núcleos va a ~0.4–0.8× tiempo real; small, a ~0.25–0.5×.
   - En una PC sirve. En un celular sin GPU, turbo es pesado: haría falta medirlo allí.
5. **Capa 2 (limpieza) y ajuste fino (LoRA):** solo cuando los audios reales muestren qué errores quedan después de un buen vocabulario.
