# 0018. Tus rutinas (crear, editar, pegar la de tu entrenador o tomar un programa) y el historial de tus dolores

**Fecha:** 2026-11-26. **Estado:** aceptada.

**Contexto.**
- El dueño del proyecto quiere que cada quien sea dueño de sus rutinas: crearlas, editarlas y pasar las de su entrenador a la
  app, «para que no estén dependiendo de lo que nosotros tengamos». Y que la app lleve el historial de cómo está tu cuerpo.
- Hasta ahora solo se podía «Guardar como rutina» al terminar un entreno; las rutinas no se editaban, no tenían orden ni
  plan, y al empezar una **no se cambiaba lo que cargaba algo que duele** (solo lo que no te gusta).
- Los dolores se guardaban con su inicio y su fin, pero la app solo leía los abiertos.

**Decisión.**
- **Tus rutinas** (`app/rutinas/`): las de tu plan en su orden (subir y bajar), las solo guardadas, y tres formas de agregar:
  - **Desde cero**, en un editor como el de una sesión (series con ±, cambiar, quitar, subir y bajar). Lo nuevo llega con las
    series de partida de tu meta. Nada se guarda hasta «Guardar»; salir con cambios pregunta.
  - **La de tu entrenador:** la pegas como texto y se lee **sin IA**, con reglas que se pueden probar (`core/routine-text.ts`):
    días («Día 1», «Pierna:»), «4x8-10», «3 series de 12», «3 x 30 s», «3 x al fallo», kilos o libras. Antes de guardar ves lo
    que entendió; lo que no reconoció lo eliges o lo quitas, y lo que solo se parece lo dice («escribiste…»).
  - **Un programa del libro:** los que van con tu meta y con donde entrenas salen primero. Usarlo saca del plan los de antes,
    sin borrarlos.
- **Tu plan en Hoy** (`nextInPlan`, `withPlan`): la rutina que sigue a la última que hiciste toma el lugar del gym, con la
  intensidad que las reglas dan a su día. Si lo que duele deja menos de la mitad de la que sigue, salta a la siguiente.
  La rutina cuenta como hecha al guardar el entreno (o al contarlo con la voz), no al abrirla.
- **En una rutina tuya mandan sus series y repeticiones**; de tu última vez sale solo el peso.
- **Lo que carga algo que duele se cambia por un parecido** también en tus rutinas, y Hoy lo dice una vez.
- **«Guardar como rutina»** al terminar un entreno sigue igual (reemplaza la idéntica). El editor nunca borra otra rutina,
  aunque tenga los mismos ejercicios.
- **El historial de tus dolores** en Diario > Tu cuerpo (`core/pains.ts`): los abiertos primero, cada uno con sus fechas y
  cuántos días duró; arriba, lo que se repite («La rodilla, 3 veces en 90 días»). Tocar uno abierto lo quita.
- Lo que sube a la nube de un dolor son solo las columnas de su tabla (`putPain`): lo calculado se queda en el teléfono.

**Consecuencias.**
- Las rutinas siguen en el teléfono, por cuenta (hasta 40). Si cambias de teléfono no se pasan; llevarlas a la nube necesita
  una tabla nueva con RLS y se hará cuando haga falta.
- Sin migraciones: el historial de dolores usa la tabla `pains` de siempre.
