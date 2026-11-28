# Laboratorio de oído local

Mide qué tan bien transcribe **Whisper corriendo en tu máquina** (faster-whisper, gratis, sin red), con la misma regla de medir que el banco de audio (`evals/src/wer.ts`).

Es investigación, no producción: la app y las Edge Functions no dependen de nada de aquí.
Los resultados y las conclusiones van en [`docs/research/voz-local.md`](../../docs/research/voz-local.md).

## Por qué existe

Un dictado tipo Wispr Flow tiene tres capas: **oído** (audio a palabras), **limpieza** (quitar muletillas, dar formato) y **diccionario personal**.
Este laboratorio trabaja solo la primera capa. Antes de mejorar algo hay que saber medirlo, así que cada experimento valida al anterior:

| # | Pregunta | Datos | Qué NO dice |
|---|---|---|---|
| 1 | ¿Nuestra medición da números creíbles? ¿Qué tamaño de modelo conviene? | 100 clips de FLEURS (español latinoamericano, CC-BY-4.0) | Nada del vocabulario de gym |
| 2 | ¿El vocabulario en `initial_prompt` ayuda con términos de gym? | Los 38 casos de `evals/gym/cases.json` leídos por Piper TTS (2 voces de México) | Cuánto acierta con tu voz en el gym |
| 3 | ¿Cuánto acierta con tu voz real? | Tus audios en `evals/audio/gym/` | — |

## Cómo correrlo

Requisitos: Python 3.11+ y `ffmpeg`. Todo lo pesado se baja una vez y queda en `data/` (ignorado por git) o en la caché de Hugging Face.

```bash
cd evals/lab-stt
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt   # en Windows: .venv\Scripts\pip

# Experimento 1
.venv/bin/python fleurs.py                                          # baja los 100 clips (semilla fija)
.venv/bin/python transcribe.py data/fleurs/manifest.json --models tiny,base,small,large-v3-turbo --name fleurs

# Experimento 2
npm run lab:vocab -w @palestra/evals                               # variantes A/B/C de vocabulario
.venv/bin/python synth.py                                           # audio sintético de los casos
.venv/bin/python transcribe.py data/synth/manifest.json --models small,large-v3-turbo --vocab data/synth/vocab.json --name synth

# Experimento 3 (tus audios en evals/audio/gym)
.venv/bin/python real.py
.venv/bin/python transcribe.py ../audio/gym/manifest.lab.json --models small,large-v3-turbo --vocab data/synth/vocab.json --name real

# Tabla de resultados (desde la raíz del repo)
npm run lab:score -w @palestra/evals -- results/lab-fleurs-<fecha>.json --errors 5
```

## La app del laboratorio

Una página para probar el oído a mano: grabas (o subes un audio), eliges oído y vocabulario, y ves la transcripción, el WER, los términos que fallaron y los tiempos. También puedes comparar las variantes A, B y C, o todos los oídos, con el mismo audio.
Cada intento se anota en `evals/results/lab-app-runs.jsonl`. Lo que sirva se guarda en `evals/audio/gym/` con el nombre que pide `NEXT.md`, como Ogg/Opus y con su `.txt` si es libre: así la misma app sirve para grabar el paso 1.

```bash
# desde la raíz del repo, con el entorno de Python ya creado
npm run lab:app                      # http://127.0.0.1:5174
npm run lab:app -- --host 0.0.0.0    # visible en tu wifi (el micrófono del celular pide HTTPS: ahí, sube el audio)
```

Piezas:
- `evals/src/lab-app/server.ts`: la API. Orquesta en TypeScript y mide con `wer.ts` y `lab.ts`.
- `evals/src/lab-app/ears.ts`: la lista de oídos. **Para agregar uno, se suma aquí.**
- `evals/src/lab-app/whisper.ts` ↔ `evals/lab-stt/worker.py`: Whisper en un proceso aparte que mantiene los modelos cargados.
- `evals/src/lab-app/index.html`: la página, en un solo archivo y sin dependencias.

### El cerebro y el registro correcto

El oído solo es la mitad: un "setenta" por "sesenta" es una palabra mal entre veinte, pero arruina el registro. Por eso la app también **interpreta**:

- Al transcribir, pasa lo que oyó por el **cerebro** elegido y muestra el registro (ejercicios, series, lo dudoso y lo no reconocido).
- Lo compara y dice en qué difiere. Contra qué compara, por orden:
  1. el registro del caso, si el audio lee un `gym-XXX`;
  2. tu **registro correcto**, si ya lo armaste (sección 5 de la página);
  3. lo que el mismo cerebro entiende del texto correcto. Aquí lo que difiera es culpa del oído, no del cerebro.
- En un audio libre, «Corregir a partir de este» copia el registro al editor; arreglas lo que esté mal y al guardar queda junto al audio (`libre-XXX.json`). `npm run eval:audio` ya cuenta esos audios en los caminos completos: son los primeros casos reales.

Cerebros: en la versión local, los que tengan claves en `evals/.env.local`. En la de Cloudflare, GPT-OSS 120B por el binding de Workers AI (sin claves) y Gemini si existe el secreto `GEMINI_API_KEY`.

### En el celular y en la PC (Cloudflare)

La misma página, publicada como Worker con HTTPS (el micrófono del celular lo exige). Funciona igual en el navegador del celular y de la PC, y se puede instalar como app desde el menú del navegador. Usa el Whisper de producción, el cerebro GPT-OSS y guarda los audios en KV. Plan gratis.

**Cómo se usa.** La página es guiada: muestra el siguiente audio que falta, con el texto que hay que leer. Grabas, se transcribe e interpreta solo, revisas lo que entendió y tocas **Guardar y seguir**. En los audios libres corriges el texto y el registro, que se edita por filas de «series × reps × peso». Elegir oído, vocabulario o cerebro, las comparaciones, el WER palabra por palabra, subir un archivo y el JSON crudo están en **Avanzado**. Lo que elijas ahí también lo usa la grabación guiada.

**Día a día.** El botón **Registrar mi entrenamiento de hoy** crea un audio libre nuevo (`libre-006`, `libre-007`…).
- Cuentas lo que entrenaste de verdad, corriges lo que salió mal y guardas.
- `npm run lab:pull` lo baja al repo como un caso real más.
- El cerebro pasa por lo mismo que producción, reintento, respaldo y anclaje al texto: lo dudoso sale como pregunta («¿Es Sentadilla con barra?»), con el porqué.

Ya está publicada en `https://palestra-lab.<tu-subdominio>.workers.dev`. La página, el manifiesto y los iconos viajan **dentro del Worker** (`worker.ts`), sin la subida de assets de wrangler: esa subida usa un token temporal propio que un proxy puede reemplazar, y falla con 401.

```bash
# desde la PC, la primera vez
npm run lab:deploy                                                      # entra a Cloudflare, crea el KV y publica
cd evals && npx wrangler secret put LAB_KEY -c lab-web/wrangler.jsonc   # la clave que pedirá la página
npx wrangler secret put GEMINI_API_KEY -c lab-web/wrangler.jsonc        # opcional: suma Gemini como cerebro

# cada vez que cambie la página o el Worker
npm run lab:deploy

# para traer al repo lo que grabaste (LAB_URL y LAB_KEY en evals/.env.local)
npm run lab:pull
```

Piezas: `evals/lab-web/src/handler.ts` (la API, con tests), `worker.ts` (entrada, página y cerebros), `wrangler.jsonc` (configuración).
Todo consume la cuota diaria gratis de Workers AI (10,000 neurons): si se agota, la página muestra el error del proveedor.

**Token de Cloudflare** (para desplegar sin PC): permisos mínimos **Workers Scripts: Edit**, **Workers KV Storage: Edit**, **Workers AI: Edit** y **Account Settings: Read**, limitado a tu cuenta y con expiración. Nada de DNS ni Zero Trust.

## Cómo está armado

- **Python solo transcribe.** `transcribe.py` escribe `evals/results/lab-*.json` con referencia, hipótesis y tiempos.
- **TypeScript mide.** `evals/src/lab.ts` (con tests) calcula:
  - **WER del corpus:** ediciones totales entre palabras de referencia totales;
  - **RTF:** segundos de proceso por segundo de audio;
  - **acierto de términos:** de los términos de `gymVocabulary()` que aparecen en la referencia, cuántos salen igual en la hipótesis.

  Así hay una sola normalización de texto y no dos que puedan diferir.
- **Variantes de vocabulario** (`evals/src/lab-vocab.ts`):
  - **A:** sin vocabulario.
  - **B:** lo mismo que manda hoy `cloudflare-whisper.ts`, cortado a 900 caracteres.
  - **C:** hasta 40 términos que aparecen en los casos. Es un **techo optimista**, porque sale de los mismos casos que se evalúan.
  - **D:** candidata honesta para producción. No mira los casos: un nombre por ejercicio y al final los términos de gym, en 600 caracteres para que quepa entera. Está sin medir.
- **Reproducible:** las versiones están fijadas en `requirements.txt`, y FLEURS y las voces de Piper se bajan de un commit fijo. Los clips se eligen con semilla fija.

## Trampas conocidas

- `av` 16 o superior rompe faster-whisper 1.2.1 (`unexpected keyword argument 'metadata_errors'`): por eso está fijado a 15.1.0.
- faster-whisper usa como `initial_prompt` solo los **últimos** ~224 tokens del texto. Si la lista es larga, se pierde el **principio**. Cloudflare corta al revés: los 900 caracteres que se quedan son los primeros.
