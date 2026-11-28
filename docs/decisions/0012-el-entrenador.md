# 0012. El entrenador: la IA lee, las reglas deciden; la nube se despliega desde GitHub; dictar series sin nube

**Fecha:** 2026-11-17. **Estado:** aceptada.

**Contexto.**
- La 0010 dejó pendiente la etapa 4: «cuéntame cómo llegas» con tus palabras, con IA gratis y siempre dentro de lo que las reglas permiten.
- El dueño del proyecto trabaja sin la PC: cualquier cosa que toque Supabase (migraciones, funciones) se quedaba esperando.
- En el gym, con las manos ocupadas, marcar cada serie tocando el teléfono estorba.
- Faltaba la vista larga: Palestra decidía día por día, pero no sabía cuándo conviene una semana suave ni resumía la semana.

**Decisión.**
- **La IA solo lee.** Lo que cuentas se convierte en un `CoachRead` (`packages/catalog/src/coach-read.ts`): energía, dolores, el jiu jitsu que viene
  o que ya pasó, los minutos que tienes, lo que pides y una nota de una línea. El modelo no puede decir nada que no quepa ahí.
  - `packages/core/src/coach.ts` (`coachPlan`) aplica esa lectura al día y llama a `recommend`. **Qué entrenar lo siguen decidiendo las reglas.**
    Lo que pides va primero solo si las reglas lo ofrecen, y con la intensidad que ellas dan.
  - **Guardas:** fechas fuera de rango, dolores que no existen o un jiu jitsu ya anotado se ignoran. La nota se limpia (sin signos de
    admiración ni emojis) y se tira si trae números: los números salen de tus sesiones, nunca del modelo.
  - **Preguntas al historial** («¿cuándo hice 100 en banca?»): el modelo solo dice qué ejercicio y qué se pregunta; la respuesta la arma
    `answerQuestion` con tus sesiones.
  - **Sin señal o sin cuota** lee `readByRules`, con palabras clave. Entiende menos, pero no deja sin respuesta. La pantalla lo dice.
  - **Antes de guardar se ve lo que entendió.** Nada se aplica sin que toques «Guardar».
- **La función `coach`** (`packages/parser/src/coach.ts`, `supabase/functions/coach/`): recibe el texto y la fecha local.
  - El prompt lleva el calendario ya resuelto (el modelo copia fechas, no las calcula) y el catálogo solo si parece pregunta, que es lo que más gasta.
  - Gemini va primero (cuota propia) y Workers AI de respaldo: la cuota de Workers AI queda para la voz.
  - Cada turno se guarda en `coach_turns` (lo dicho, lo entendido y lo que devolvió el modelo), inmutable como los parses.
  - Los adaptadores ganan una forma general (`JsonBrain`): cambiar de proveedor sigue siendo cambiar un archivo.
- **La nube sin PC** (`.github/workflows/nube.yml`): aplica migraciones y despliega funciones con tres secretos de GitHub.
  - En `main` corre solo cuando cambia una migración o el entrenador. `parse-recording` solo a mano: su prompt cambia con el catálogo y conviene medir antes.
- **Dictar series** (`packages/core/src/spoken.ts`, `apps/mobile/src/lib/dictation.ts`): «ocho con ochenta» marca la próxima serie y arranca el descanso.
  - El oído es el reconocimiento de voz del teléfono (`expo-speech-recognition`): gratis, sin pasar por la nube de Palestra y sin gastar cuota.
  - Lo oído pasa por una gramática, no por IA: «reps CON peso», «peso POR reps», unidades, tiempo, «al fallo», «igual», «saltar», «deshacer».
    Lo que no se entiende con seguridad no toca nada.
  - **Excepción a «el audio es inmutable»:** de un dictado no se guarda audio. Es una forma de tocar botones con la voz, no un registro contado;
    la nota larga del final sigue yendo por Grabar, que sí lo guarda.
- **La vista larga** (`packages/core/src/week.ts`):
  - **Descarga:** después de cinco semanas fuertes seguidas (dos sesiones o más y al menos 75% de tu carga normal), la recomendación baja a suave y dice por qué.
  - **La carta de la semana:** lo hecho, los récords, qué zonas cargaron, qué no tocó y si viene descarga. Sale de reglas: funciona sin señal y no inventa.

**Consecuencias.**
- Hace falta una vez: los tres secretos de Supabase en GitHub, y correr «Nube» para aplicar `coach_turns` y desplegar `coach`.
  Hasta entonces el entrenador funciona con las reglas del teléfono.
- El dictado necesita el APK propio (no viene en Expo Go) y, en muchos teléfonos, señal: depende del servicio de voz del sistema.
- Con `coach_turns` se podrá medir la lectura como se mide la voz: lo dicho contra lo que al final se guardó.
- La carta podrá pasar por la IA para sonar menos a plantilla, pero solo como redacción: los hechos seguirán saliendo de `weekLetter`.
