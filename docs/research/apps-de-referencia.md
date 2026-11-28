# Apps de referencia: Strong y Wispr Flow

**Fecha:** 2026-11-10. **Cómo se hizo:** ver la [decisión 0007](../decisions/0007-analisis-de-apps-de-referencia.md).

Se analizaron dos APK que el usuario sacó de su propio teléfono:
- **Strong** v6.2.8: registro de gym.
- **Wispr Flow** 2.8.5: dictado por voz con IA.

Solo hubo análisis estático: el manifiesto, los nombres de clases y de archivos fuente, y las cadenas de texto de los `.dex`. Nada se ejecutó, no se llamó a sus servidores y no se copió código, textos ni datos. Este documento describe ideas con nuestras palabras. Los nombres de clases y campos aparecen solo como evidencia de dónde sale cada idea.

Cada afirmación lleva su evidencia. Lo marcado como **(inferido)** se deduce de nombres, no de código leído.

## Strong: cómo registra el gym

### Tecnología
- Android nativo en Kotlin, con vistas clásicas y algo de Compose.
- **Datos locales:** base de datos Realm (`RealmExerciseDB`, `RealmLogWorkoutDB`, `RealmSyncableDB`, …) y Room solo para preferencias.
- **Trabajo en segundo plano:** WorkManager (`SyncWorker`, `PRWorker`, `HealthConnectSyncWorker`, `ScheduledWorkoutWorker`).
- **Errores:** Sentry, en un servidor propio.
- **Pagos:** Google Play Billing.
- **Integraciones:** Health Connect (escribe sesiones de ejercicio, lee y escribe peso y grasa corporal) y Wear OS (`PhoneSignInListenerService`).
- **Permisos destacables:** alarmas exactas y servicio en primer plano «reproducción de medios» para el temporizador de descanso (`RestTimerService`); widget de entrenamientos por semana.

### Modelo de datos
- **Ejercicio → grupo de series → serie → celdas.**
  - Archivos `Exercise.kt`, `SetGroup.kt`, `CellSet.kt`, `Cell.kt`, `CellType.kt`, `CellTypeConfig.kt`.
  - Cada serie es una fila de **celdas tipadas**: peso, reps, distancia, duración, RPE.
  - El usuario puede reordenar las columnas (`CellTypeDraggableView`, `UPDATE_CELL_TYPES`).
- **El tipo de ejercicio decide qué columnas tiene.** Valores vistos:
  - con peso: `BARBELL`, `DUMBBELL`, `MACHINE_OTHER`;
  - corporales: `WEIGHTED_BODYWEIGHT`, `ASSISTED_BODYWEIGHT`;
  - otros: `REPS_ONLY`, `DURATION` y cardio con distancia.

  *Asistido* (la máquina quita peso) y *lastrado* (se suma peso al cuerpo) son tipos distintos.
- **Etiquetas por serie** (`cellSetTag`): `WARM_UP`, `DROP_SET` y `FAILURE`, con temporizadores de descanso distintos por tipo (`WARMUP_REST_TIMER`, `DROP_SET_REST_TIMER`, `SUPERSET_REST_TIMER`).
- **RPE por serie** (`RPEView`, `RpeFormatter`), y estimación de 1RM ajustada por RPE (`RM_ADJUST_WITH_RPE`).
- **Unidades por ejercicio**, no solo globales: `exerciseWeightUnitValues`, `exerciseDistanceUnitValues`. También el tipo de barra (`BarType`, `BARBELL_WEIGHT`) y las placas disponibles (calculadora de placas).
- **Récords personales calculados aparte** (`PRWorker`, `PRUseCase`, `PersonalRecordType`). Tipos vistos:
  - mejor 1RM estimado, máximo peso, máximas reps y máximo volumen;
  - mejor serie por distancia y por duración.

  Se recalculan en segundo plano a partir de los entrenamientos.
- **Notas fijas por ejercicio** (`StickyNotes`, `PersistentNote`), que reaparecen la próxima vez.
- **Ejercicios propios que se fusionan con los globales.** `ExerciseAutomergeDuplicatesUseCase`, `ExerciseDuplicatesRepository` y `MERGE_EXERCISES_FROM_GLOBAL` muestran que, cuando un ejercicio creado por el usuario duplica uno del catálogo, se fusionan y su historial pasa al global.
- **Otros elementos:** plantillas (rutinas), carpetas, medidas corporales y calentamiento por fórmula (`WarmUpFormula`).

### Sincronización y sin conexión
- **Primero el teléfono, después el servidor.**
  - Cada registro sincronizable lleva un estado: `DIRTY`, `DELETED` o `SYNCHRONIZED` (`Syncable.kt`, `RealmSyncableDB`).
  - `SyncWorker` sube lo sucio cuando hay red. Después corren pasos posteriores (`ExerciseCachePostSyncHook`, `PrefetchThumbnailsPostSyncHook`).
- **API REST por recurso y por usuario**, en `back.strong.app`:
  - `/api/users/{id}/logs`, `/templates`, `/measurements`, `/tags`, `/folders` y `/widgets`;
  - login propio con refresh de token y enlaces para compartir.
  - Usa estructura de enlaces e inclusiones (`?include=measurement`, `…Links.kt`, `…Embeds.kt`), al estilo JSON:API **(inferido)**.
- Registra de dónde vino cada cambio (`WorkoutUpdateOrigin`), por el reloj y el teléfono.

### Experiencia al registrar
- **Teclado numérico propio** para meter series rápido (`StrongNumberKeyboard`, `StrongKeyboardButton`), en vez del teclado del sistema.
- Temporizador de descanso con notificación, sonidos y vibración. Sonidos distintos al terminar un entrenamiento normal y uno con récord (`finish_pr`, `finish_normal` en recursos).
- Qué hacer con las series sin marcar al terminar (`finishIncompleteSetsBehavior`).

## Wispr Flow: cómo convierte voz en texto

### Tecnología
- Android nativo en Kotlin con Jetpack Compose.
- **Datos locales:** Room. **Inyección de dependencias:** generada en compilación (clases `*_Factory`, al estilo Dagger) **(inferido)**.
- **Backend: Supabase** (`io.github.jan.supabase`, el cliente Kotlin) para la sesión y los datos del usuario, igual que Palestra.
- **Transcripción por gRPC con streaming bidireccional** (`flow_api.transcribe.v1.TranscribeService`, `BIDI_STREAMING`), y un servicio aparte para dar formato (`flow_api.format.v1`).
- **Mucha telemetría y marketing:** Sentry, AppsFlyer, Segment, PostHog, Customer.io y RevenueCat para suscripciones.
- **Licencia:** protección de Google Play (`com.pairip.licensecheck`). No se tocó.

### Cómo graba sin perder nada
- **Permisos:** micrófono como servicio en primer plano (`FOREGROUND_SERVICE_MICROPHONE`), ventana flotante (`SYSTEM_ALERT_WINDOW`) y servicio de accesibilidad (`FlowAccessibilityService`) para escribir el texto en cualquier app.
- **Defensas contra que Android mate el proceso:**
  - vigilante del servicio (`MainServiceWatchdog`);
  - trabajo de recuperación (`FlowRecoveryJobService`, `RecoveryJobPolicy`);
  - reinicio al encender y al desbloquear (`BootCompletedReceiver`, `ScreenUnlockReceiver`);
  - consulta de los gestores de batería de cada fabricante (`com.miui.powerkeeper`, `com.coloros.safecenter`, …) para guiar al usuario a excluir la app.
- **Arranque instantáneo** (`InstantStartGate`, `android_dictation_instant_start`): empieza a grabar al tocar, antes de que la conexión esté lista, y manda el audio acumulado después **(inferido)**.
- **El audio se guarda en el teléfono** (`AudioStorageManager`, `audioFileName` en el historial). Si el streaming se atasca (`StreamStallReason`, `HeartbeatMonitor`), **se transcribe el archivo entero** como respaldo (`FileTranscribeOutcome`, `fallbackReason`, `METRIC_FILE_TRANSCRIBE`).
- **Detección de silencio** (`HeadSilenceTracker`, `AUDIO_SILENCE_DETECTED`): sabe cuándo no se dijo nada, o cuánto tardó la persona en empezar a hablar.
- **Estados visibles sin conexión:** la burbuja tiene vistas de «sin conexión», «error» y «reintentando» (`Bubble…OfflinePreview`).

### Qué guarda de cada dictado
Tabla local `transcription_history`, con una columna para cada etapa:
- **Etapas del texto:**
  - `asrText`, lo que oyó el oído;
  - `llmText`, lo que dejó el LLM;
  - `transcriptionText`, lo que se insertó;
  - `serverFinalizedText`, la versión final del servidor.
- **Contexto:** idioma detectado, app donde se dictó, duración y nombre del archivo de audio.
- **Fallos:** estado, error, motivo y error del respaldo (`fallbackReason`, `fallbackErrorMessage`), si se llamó a un oído externo (`calledExternalAsr`) y de dónde salió el texto final (`transcriptOrigin`).
- **Cola de subida:** `needsUploading`, `uploadAttempts` y un máximo de intentos (`MAX_UPLOAD_ATTEMPTS`).
- **Métricas de aprendizaje:** `numWordsCorrected` y `numDictionaryReplacements`.
- **Privacidad:** una puerta separada decide si el texto del historial puede subirse (`HistoryTextUploadGate`, `HistoryUploadBudget`).

### Diccionario personal y aprendizaje
- Tabla local `dictionary_words`. Cada palabra tiene:
  - **Uso:** una `replacement` opcional (sin ella es solo vocabulario para el oído; con ella es una regla «esto → aquello»).
  - **Origen:** `isManual` frente a una fuente (`source`); hay entradas **aprendidas solas** (`autoLearned`, `auto_learned`).
  - **Dueño:** el diccionario personal o el de un equipo (`teamDictionaryId`).
  - **Uso real:** `frequencyUsed` y `lastUsed`.
  - **Para sincronizar:** borrado lógico (`isDeleted`), `createdAt` y `modifiedAt`.
- **Cada petición viaja con su contexto** (`flow_api … v1`):
  - vocabulario estático y dinámico, el diccionario personal y el del equipo, por separado, con favoritos (`dictionaryPersonalStarred`, `dictionaryTeamStarred`);
  - reemplazos y fragmentos personales y del equipo;
  - el texto que ya había antes y después del cursor, lo seleccionado y la app.
- **La respuesta trae candidatos** (`candidateBeams`, `candidateTexts`), alineación por palabra con puntuación (`wordAlignments`, `alignmentScore`), probabilidades de idioma (`languageProbs`) y la calidad del audio (`audioSnr`, `audioVolume`).
- **Las correcciones se miden por palabra** (`wordSubstitutions`, `wordDeletions`, `transcript_corrections`). Así aprende entradas nuevas del diccionario **(inferido: el código que decide qué aprender no se leyó)**.

## Qué tomamos para Palestra

Ordenado por cuánto ayuda ahora. Ninguna propuesta copia nada: son patrones conocidos que estas apps confirman en la práctica.

1. **Grabar: primero en el teléfono, después la nube** (NEXT, paso 5).
   - El audio se guarda en el teléfono en cuanto se detiene la grabación, y se sube desde una cola con intentos y espera creciente.
   - Si falla la red o el procesamiento, el audio no se pierde. Eso refuerza la regla de que el audio original es inmutable.
   - Grabar empieza al tocar, sin esperar a la red.
2. **Detectar silencio antes de gastar cuota.** Si casi todo el audio es silencio, la app dice «no te oí» y no llama al oído. Ahorra la cuota gratis de Workers AI.
3. **Plan B en la Edge Function** (NEXT, paso 4).
   - Si el camino principal falla, se intenta otro: otro oído, o audio directo al cerebro.
   - En `parses` queda **por qué** se usó el respaldo y cuánto tardó cada etapa (oído y cerebro), igual que Wispr guarda `fallbackReason` y los tiempos.
   - Requiere una migración nueva que agregue columnas a `parses`; no se edita la existente.
4. **Vocabulario del oído por persona, ordenado por uso.**
   - Wispr manda primero los favoritos y separa lo personal de lo del equipo. Nosotros tenemos el mismo límite de espacio (Whisper solo usa los últimos ~223 tokens).
   - El `initial_prompt` de cada usuario (variante D del Lab) debería llevar al **final** sus ejercicios y alias más usados, que es la parte que Whisper conserva.
   - Para eso, `user_aliases` necesita contar los usos: `use_count` y `last_used_at`.
5. **El aprendizaje sale de comparar lo que entendió con lo que confirmó.**
   - La diferencia entre el registro del cerebro y el confirmado (ejercicio cambiado, series corregidas) es la señal para proponer alias, como `wordSubstitutions` en Wispr.
   - Guardar si un alias lo escribió la persona o se aprendió solo (`source: manual | aprendido`). Así se puede deshacer lo aprendido sin tocar lo manual.
6. **El tipo de ejercicio decide los campos.**
   - Strong separa con peso, lastrado, **asistido**, solo reps, duración y distancia. A nuestro esquema le falta el **asistido**, donde el peso se resta.
   - Propuesta: un campo de forma de medir por ejercicio en el catálogo. La pantalla de confirmar sabría qué preguntar y `packages/core` calcularía bien el volumen.
   - Es un cambio de catálogo: sube `CATALOG_VERSION`.
7. **Récords personales como dato derivado.** Strong los recalcula en segundo plano; encaja con nuestra regla de que lo derivado se puede recalcular. Tipos útiles: 1RM estimado, máximo peso, máximas reps, máximo volumen. Va en `packages/core`, con tests.
8. **Fusionar ejercicios propios con el catálogo.** Cuando una sugerencia comunitaria convierta un `u_*` en ejercicio del catálogo, el historial se recalcula con el id nuevo desde `parses`. Nuestro diseño ya lo permite; falta escribir el paso.
9. **Pantalla de confirmar rápida.** Teclado numérico propio con ± para reps y peso, como Strong. El editor por filas del Lab es el primer borrador.
10. **Para después:** temporizador de descanso, notas fijas por ejercicio, unidades por ejercicio, Health Connect, widget.

**Lo que no tomamos:**
- La pila de telemetría y marketing de Wispr: el presupuesto es $0 y no hace falta.
- Su servicio de accesibilidad: Palestra no escribe en otras apps.
- Sincronizar todo el modelo con marcas `DIRTY` como Strong: en Palestra la nube es la fuente de verdad, y lo único que necesita cola sin conexión es el audio.

## ¿Sirvió REA?

Poco, en este entorno:
- **Lo que sí aportó:** la verificación de firmas. Confirmó que el APK de Strong está firmado por «Strong Fitness», o sea que es genuino. El de Wispr está firmado con un certificado del formato que genera Google Play App Signing.
- **Lo que no se pudo usar:** sus herramientas de APK (manifiesto, clases, decompilar métodos, referencias) necesitan JADX. Bajarlo y ejecutarlo quedó bloqueado por la política de seguridad de la sesión.
- **De dónde salió el resto:** todo lo de arriba viene de una lectura propia y simple (manifiesto binario y tablas de cadenas y tipos de los `.dex`).

Veredicto: REA vale la pena en una máquina propia con JADX instalado, cuando haga falta leer el código de un método concreto. Para preguntas de arquitectura como estas, alcanzó con nombres de clases y cadenas.

**Cómo repetirlo:** el lector propio y los comandos de REA están en [`tools/apk-read/`](../../tools/apk-read/README.md).

## Límites

- El código de Strong y de Wispr está parcialmente ofuscado y no se decompiló. Las conclusiones marcadas **(inferido)** salen de nombres, no de leer la lógica.
- Los APK eran el archivo base, sin las partes por arquitectura (`com.android.vending.splits.required`). Por eso no hubo librerías nativas que revisar.
- No se observó el tráfico de red ni el comportamiento en ejecución.
