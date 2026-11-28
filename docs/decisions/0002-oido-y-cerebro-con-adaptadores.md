# 0002. Oído y cerebro detrás de adaptadores, elegidos con datos

**Fecha:** 2026-11-08. **Estado:** aceptada. Falta elegir los proveedores ganadores.

**Contexto.** Hay muchos proveedores de voz a texto (Whisper, Gemini, ElevenLabs, Deepgram, AssemblyAI) y de LLM. Sus planes gratis, sus modelos y su disponibilidad cambian cada pocos meses:
- Groq bloqueó el registro.
- Gemini 2.5 ya no está disponible para cuentas nuevas.

Los benchmarks públicos son casi todos de los propios proveedores.

**Decisión.**
- Separamos **oído** (`SpeechToText`: audio a texto) y **cerebro** (`GymParser`: texto a `GymLog`). También aceptamos el camino directo (`GymAudioParser`: audio a `GymLog`).
- Cada proveedor es un archivo en `packages/parser/src/`. Solo usa `fetch`, para que corra igual en Node y en Deno (Edge Functions).
- El proveedor ganador se elige **con nuestro banco de pruebas** (`npm run eval:text`, `npm run eval:audio`), usando la voz real del usuario y el ruido del gym, no por reputación.
- Todo resultado del modelo pasa por `validateGymLog`, que revisa el esquema y que los ids existan en el catálogo, antes de usarse.

**Consecuencias.**
- Cambiar de proveedor es cambiar un archivo y volver a correr el banco.
- Cada registro guarda qué oído, qué cerebro y qué versión lo procesó, para poder reprocesarlo.
