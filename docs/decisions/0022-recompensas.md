# 0022. Recompensas: racha de semanas, insignias y el momento al terminar

**Fecha:** 2026-11-27. **Estado:** aceptada. Cambia `docs/ESENCIA.md`, que decía «sin rachas, medallas ni puntos».

**Contexto.**
- El dueño, al ver que la racha de Hevy se había dejado fuera por ESENCIA: «yo sí veo buena idea meter insignias,
  rachas, gratificaciones… que dé gusto entrar, que sea un poco adictiva, pero no al nivel de Instagram».
- La investigación de abandono (`docs/research/referencia-hevy.md`): 70% deja las apps de salud antes de 100 días;
  retiene sentir que avanzas; la culpa por fallar hace que la borren.
- El riesgo propio de Palestra: una racha diaria empuja a entrenar lastimado o sin descansar, justo lo contrario de lo que
  la app recomienda.

**Decisión.**
- **Todo se calcula del historial** (`packages/core/src/rewards.ts`): nada se guarda aparte, como los récords. Si borras
  una sesión, lo que dependía de ella se recalcula.
- **Racha de semanas** (`weekStreak`): una semana cuenta con `WEEK_DAYS` = 2 días distintos de entreno (gym o jiu
  jitsu). La de esta semana no se rompe hasta el domingo. Se guarda la mejor.
- **Récords** (`weightRecords`): más peso que nunca en un ejercicio que ya hacías (sin calentamientos, en la cuenta del
  ejercicio). La primera vez no es récord.
- **Insignias** (`badges`): entrenos (1, 10, 25, 50, 100, 200), récords (1, 10, 25), semanas seguidas (4, 8, 12, 26,
  52), sesiones de jiu jitsu (10, 50, 100), gym y tapete en la misma semana, competiste y «De vuelta» (gym en las tres
  semanas después de que se quitó un dolor). Cada una con la fecha en que se ganó.
- **El momento al terminar** (`momentFor`): el número de tu entreno, los récords de esa sesión, las insignias nuevas y
  la racha.
- **Cómo habla:** igual que siempre, sin admiración ni emojis («Récord: 105 kg en sentadilla.»). Sin castigo.

**Consecuencias.**
- ESENCIA cambia: nueva sección «Lo que te da gusto»; «Lo que no hace» queda en puntos, confeti y rankings.
- Las insignias se ven en Diario y el momento sale al guardar un entreno.
