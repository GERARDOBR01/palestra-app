# 0010. Bitácora con criterio: las reglas deciden qué entrenar hoy, la IA ayuda; vidrio sobre mármol en un solo modo oscuro

**Fecha:** 2026-11-12. **Estado:** aceptada.

**Contexto.**
- El dueño del proyecto probó la app en su teléfono: no se ve mal, pero solo anota lo que ya hiciste. Para usarla todos los días tiene que ser **necesaria**.
- Su semana: gym un día sí y uno no, tres de gym y uno de jiu jitsu. El día de jiu jitsu cambia con el trabajo.
- Lo difícil es decidir qué entrenar: el jiu jitsu carga agarre, espalda, abdomen y cuello. Pierna o agarre al fallo un día antes de rolar deja muy cansado.
- Quiere que la app recomiende según el contexto (dolores, cansancio del trabajo, jiu jitsu cerca) y que dé avisos mínimos de salud.
- En lo visual quiere un lugar que inspire disciplina y enfoque sin cansar la vista: vidrio sobre una imagen, barra de abajo, la voz como botón flotante.
- Presupuesto $0: la IA solo puede ser de planes gratuitos, con cuota limitada que ya usa la voz.

**Decisión.**
- **Las reglas deciden, la IA ayuda.** Qué entrenar hoy y los avisos de salud salen de funciones puras con tests en `packages/core`:
  - `fatigue.ts`: carga por zona (pierna, empuje, espalda, agarre, abdomen y cuello) que se recupera con las horas.
    El jiu jitsu tiene un perfil propio por tipo (técnica, rolas, mixta, competencia).
  - `recommend.ts`: ordena los tres días de gym (empuje, jalón y pierna) y el descanso, con un puntaje formado por:
    - la fatiga que queda;
    - los días desde la última vez de ese grupo;
    - la cercanía del próximo jiu jitsu;
    - lo que queda del día si se apartan las articulaciones que duelen.
    Cada opción dice por qué, en dos frases como máximo.
  - `routine.ts`: la rutina del día con tus ejercicios y tus pesos de la última vez. Sin lo que carga una articulación que duele.
  - `health.ts`: un aviso a la vez. Dolor fuerte, el mismo dolor una semana o más, una semana mucho más cargada que las anteriores, dos sesiones seguidas al 9 o más, o seis días seguidos.
    Cuando algo dura o duele fuerte, sugiere que lo vea un profesional. Palestra no diagnostica.
- **Por qué no la IA primero:**
  - las reglas funcionan sin señal (en el gym suele faltar);
  - no gastan la cuota que necesita la voz;
  - se pueden explicar («ayer fue espalda, esfuerzo 8»);
  - se prueban con los casos reales del dueño del proyecto.
  La IA entra después (etapa 4) para entender el contexto dicho con tus palabras. Solo puede elegir entre lo que las reglas permiten.
- **Datos nuevos** (migración `*_contexto_y_jiu_jitsu.sql`):
  - `bjj_sessions`;
  - `checkins` (energía por día);
  - `pains`: un dolor queda abierto hasta que lo quitas, así se sabe desde cuándo dura;
  - `profiles.next_bjj_on/kind`;
  - `gym_sessions.source`;
  - `save_gym_session()` para guardar una sesión sin grabación.
  Se mandan desde el buzón de salida del teléfono con ids del teléfono: repetir reemplaza, no duplica.
- **El catálogo dice** el grupo principal (`muscle`) y las articulaciones (`joints`) de cada ejercicio. Son datos, no código. `CATALOG_VERSION = 2`.
- **«Empezar entreno» abre una rutina guiada** que se va marcando en el gym. La nota de voz al terminar sigue siendo el camino de quien no quiere tocar el teléfono.
- **Un solo modo oscuro**, con vidrio sobre una escultura clásica de dominio público, oscurecida y desenfocada. Sustituye a mármol/noche.

**Consecuencias.**
- «Una cosa por pantalla» se mantiene: en Hoy, esa cosa es qué toca hoy.
- Los números de la fatiga nunca se muestran: solo fresca, recuperándose o cargada, y las razones en palabras. Son una estimación, no una medida.
- Los ejercicios propios (`u_*`) todavía no suman a la fatiga: no se sabe qué zonas cargan.
- El modelo de fatiga (cargas del jiu jitsu, vidas medias, umbrales) es un primer cálculo. Se ajusta con el uso real: si una recomendación no tiene sentido, se agrega como caso de prueba.
