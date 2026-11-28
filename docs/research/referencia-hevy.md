# Hevy como referencia: qué hace para que la abras y no la borres

27-nov-2026. Lo que se aprendió de Hevy 3.3.0 (Android). Se miró el paquete sin ejecutarlo: la configuración que trae, los
nombres de sus pantallas y los textos de su interfaz. **Solo comportamientos; nada de su código ni de su arte entra a
Palestra.** Las cifras de usuarios y calificación vienen de sus fichas en las tiendas.

## Por qué Hevy
- Es el registro de gym mejor calificado: 4.9 en App Store y más de 5 millones de descargas en Android. Lo básico es gratis.
- Está hecho con React Native y **Expo** (SDK 54), como Palestra: su estructura se compara directo con la nuestra.
- Sus rivales en lo de pelear (Juggernaut BJJ, Bulletproof for BJJ, Budo Strength, Combat Essence) son de pago, en
  inglés, y su valor está en sus programas, no en cómo se usan.

## Lo que hace para volver a abrirla
1. **Widgets en la pantalla de inicio:** el del día («Hoy: Sentadilla, Press… y +3»), las últimas rutinas, la semana,
   la racha y una gráfica. Sabes qué toca sin abrir la app.
2. **Recordatorios de entreno**, opcionales y a la hora que eliges («Mantén el ritmo con los recordatorios»).
3. **Racha por semanas, no por días:** «cuántas semanas seguidas, incluida esta, has registrado al menos un entreno».
   Faltar un día no la rompe.
4. **Felicitación al cerrar la semana** («Congrats on a week full of effort») y un reporte de avance.
5. **Su entrenador tiene lesiones:** «agregar una lesión ayuda a marcar o esconder los ejercicios que la pueden
   empeorar», y en el ejercicio avisa «puede cargar una zona afectada; cámbialo si sientes dolor». No los cambia solo
   ni sabe cuándo peleas: ahí Palestra va más lejos.
6. **Permiso expreso para datos de salud** («Acepto que Hevy procese los datos de salud… como lesiones»), y sin él no
   se sigue. Palestra no lo tenía: ver la decisión 0020.

## Lo que no conviene copiar
Unas 200 pantallas: feed social, entrenos en vivo con chat, fotos de progreso, reloj, importar entrenos y suscripción.
Palestra quiere ser muy buena en lo básico, no hacerlo todo.

## Para qué sirve en Palestra
En orden, para lo práctico: el permiso de salud (hecho), el recordatorio opcional del día de gym y el widget «Hoy toca» en
Android. Lo que retiene, según la investigación (70% deja las apps de salud antes de 100 días): ver tu avance, sentirte
acompañado y no sentir culpa por fallar.

**La racha y la felicitación de Hevy no entran:** `docs/ESENCIA.md` dice «sin rachas, medallas, puntos ni confeti» y
«sin culpa». El avance se muestra como hechos («Cuarta sesión de la semana», «subiste 10 kg en sentadilla este mes»),
no como premios.
