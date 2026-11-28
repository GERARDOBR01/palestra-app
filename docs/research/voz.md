# Investigación: voz a texto y "cerebro" (noviembre 2026)

Las cifras de los planes gratis vienen casi todas de sitios de terceros y cambian seguido. **Verifícalas antes de depender de ellas.**

## Oídos (voz a texto)

| Opción | Gratis | Estado para nosotros | Notas |
|---|---|---|---|
| **Gemini** (AI Studio) | Plan gratis por cuota diaria | ✅ Cuenta creada y funcionando | Hace oído y cerebro en un paso. En el plan gratis Google puede usar los datos para entrenar. Gemini 2.5 ya no está para cuentas nuevas; usamos la serie 3.x |
| **Whisper large-v3-turbo** (Cloudflare Workers AI) | 10,000 neurons/día ≈ 3.5 h de audio | ✅ Cuenta creada y funcionando | Acepta `initial_prompt` con vocabulario y `vad_filter` |
| **Reconocedor de Android** (`expo-speech-recognition`) | Gratis e ilimitado, en el teléfono | ⏳ Sin probar | Funciona sin internet. Necesita una compilación de desarrollo, no Expo Go. Calidad variable con ruido y spanglish |
| **ElevenLabs Scribe v2** | ~4.5 h vía API (dato de una sola fuente) | ⏳ Sin cuenta | El más citado para español y mezcla de idiomas. Uso comercial no permitido en plan gratis; los keyterms se pagan |
| **Groq** (Whisper) | ~8 h/día | ❌ Registro bloqueado (`signup_blocked`) | México no está en su lista de países restringidos; parece su filtro antifraude |
| **Whisper local** (faster-whisper, CPU) | Gratis, sin red, sin límites | 🧪 Medido en laboratorio | turbo: 3.4 % WER en FLEURS, ~0.4× tiempo real en 4 núcleos. Resultados en [`voz-local.md`](voz-local.md) |
| **NVIDIA Parakeet** (local) | Gratis, open source | 🔭 Futuro | Lo usan Handy y OpenWhispr. Opción para transcribir en el teléfono más adelante |

## Cerebros (texto a `GymLog`)

Prueba de humo con 2 casos (2026-11-08). La comparación completa con 38 casos va en `npm run eval:text`.

| Modelo | Resultado |
|---|---|
| Gemini 3.8 Flash | ✅ Correcto, pero el plan gratis es muy lento (pausas largas por límite de uso) |
| Gemini 3.5 Flash Lite | ✅ Correcto, ~1 s |
| GPT-OSS 120B (Cloudflare) | ✅ Correcto, ~3 s |
| Llama 3.3 70B, Qwen3 30B (Cloudflare) | ❌ Confunden los campos (reps vs. RIR, una sola serie) |
| Gemma 4 31B | ❌ Devuelve texto extra además del JSON |

## Parser gym-5 con el catálogo 5 (2026-11-27)

Texto (38 casos, GPT-OSS 120B en Workers AI, razonamiento bajo, una vez): **92% útil**, 34 perfectos, 1 lo pregunta,
**3 silenciosos**, 0 rotos; sin anclaje, 27 perfectos. Mediana 4.2 s, máximo 8.6 s.
- gym-016: las elevaciones laterales en descendente salieron «15 reps» en la serie que no dijo reps.
- gym-024: «por lado» de más en las elevaciones laterales.
- gym-031: «caminadora» no quedó como no reconocida (se perdió).

No había medición guardada de gym-4 con qué comparar y repetirla agota la cuota del día: **gym-5 no se despliega
hasta compararlo con gym-4** (`git switch` a la versión anterior de `packages/catalog` y `packages/parser`, mismo comando).
Resultado en `evals/results/text-2026-11-27T17-59-19-cloudflare_openai_gpt-oss-120b_low.json`.

## Línea base con tu voz (2026-11-11)

Son los primeros audios reales: 10 casos leídos y 3 libres, grabados en el Lab y guardados en `evals/audio/gym/`. Producción en ese momento: Whisper turbo y GPT-OSS 120B por chat, con el parser `gym-2`.

**Oído** (precisión por palabra en los 10 leídos):

| Vocabulario | Precisión |
|---|---|
| Sin vocabulario (A) | 88% |
| Lista de producción (B) | 90% |
| Lista corta general (D) | 92% |
| D sin filtro de silencios | 89% |
| Frase con términos de gym, escrita viendo los casos (techo) | 97% |

Errores típicos: «jalón» → «calón», «curl alterno» → «concurso externo», «con 200 en RIR 0» → «3,200 en RIR».

**Cerebro** con texto perfecto, 38 casos (55 llamadas):
- 78% perfecto y 13% mal;
- 9% roto: se queda repitiendo «!!!!» o una palabra, o falla el servidor;
- tarda 8 s de mediana y hasta 30 s.

El mismo texto puede salir perfecto en una llamada y roto en la siguiente.

**Camino completo** en los 10 audios leídos: 2 perfectos y 3 rotos.

**Fallos del cerebro que se guardarían como seguros:**
- «60 por 10»: 60 kg con RPE 10 y sin repeticiones.
- «4 de 10 con 26 en cada mano» acabó dentro de `tempo`.
- «hombro» y «piernas» solas se volvieron press militar y prensa.

**Cuota:** Whisper y GPT-OSS comparten los 10 000 neurons diarios del plan gratis de Workers AI.
- GPT-OSS 120B razonando cuesta unos 150 por llamada; con eso caben unas 60 interpretaciones al día.
- Medir los 38 casos dos veces y los audios agotó la cuota del día.
- Medir cuesta: hay que repartir las corridas entre días o usar un segundo proveedor.

## Proyectos de referencia

- **Apps de gym por voz:** GymWhisper (open source, Web Speech API + Gemini), RepTalk, Copper, Elevus, EchoLift. Todas siguen el patrón voz → LLM → series, reps y peso. Ninguna valida contra un catálogo.
- **Dictado open source:**
  - Handy (MIT, el más popular, Whisper o Parakeet locales).
  - OpenWhispr (MIT, con pasada de LLM).
  - VoiceInk (GPL, solo Mac).

## Fuentes

- [Groq: regiones atendidas](https://community.groq.com/t/what-geographic-regions-does-groqcloud-serve/833)
- [Gemini API: regiones disponibles](https://ai.google.dev/gemini-api/docs/available-regions.md.txt)
- [Cloudflare Workers AI: precios](https://developers.cloudflare.com/workers-ai/platform/pricing/)
- [ElevenLabs API: precios (puter.com)](https://developer.puter.com/tutorials/elevenlabs-api-pricing/)
- [ElevenLabs Scribe: plan gratis (costbench)](https://costbench.com/software/ai-transcription-apis/elevenlabs-scribe/free-plan/)
- [Alternativas open source a Wispr Flow (openalternative)](https://openalternative.co/alternatives/wisprflow)
- [Handy: alternativas (openalternative)](https://openalternative.co/alternatives/handy)
- [OpenWhispr vs Wispr Flow](https://openwhispr.com/de/compare/wisprflow)
- [GymWhisper](https://florykhan.github.io/projects/gym-whisper.html)
- [Groq: precios y límites (eesel)](https://eesel.ai/blog/groq-pricing)
