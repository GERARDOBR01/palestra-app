# 0005. Sin ingeniería inversa; proyectos abiertos como referencia

**Fecha:** 2026-11-08. **Estado:** reemplazada en parte por la [0007](0007-analisis-de-apps-de-referencia.md) (análisis estático con límites).

**Contexto.** Se consideró hacer ingeniería inversa de Wispr Flow.

**Decisión.** No la hacemos, por tres razones:
- Lo valioso de Wispr Flow vive en sus servidores, así que desarmar la app daría muy poco.
- Sus términos casi seguro lo prohíben, y eso pondría en riesgo publicar Palestra.
- Su patrón ya es público y conocido: oído + pasada de LLM + diccionario personal.

Como referencia de arquitectura usamos proyectos abiertos, sin copiar código, salvo que su licencia lo permita y se cite:
- **Handy** y **OpenWhispr** (MIT): dictado con Whisper o Parakeet locales y limpieza con LLM.
- **GymWhisper**: voz → Gemini → series, reps y peso. Es el mismo patrón que el nuestro.

**Consecuencias.** Nuestra ventaja no está en el oído, que es una mercancía. Está en el cerebro especializado: catálogo, validación, aprendizaje de alias y confirmación. Ninguna de las apps de gym por voz que encontramos valida contra un catálogo ni aprende de las correcciones.
