# 0007. Análisis estático de apps de referencia, con límites

**Fecha:** 2026-11-10. **Estado:** aceptada. Reemplaza en parte a la [0005](0005-sin-ingenieria-inversa.md).

**Contexto.**
- La 0005 descartó la ingeniería inversa: lo valioso de Wispr vive en sus servidores y los términos de esas apps casi seguro la prohíben.
- El dueño del proyecto decidió analizar igual Strong y Wispr Flow, para ver cómo resuelven el modelo de datos, el guardado sin conexión y el aprendizaje del diccionario.
- Asume el riesgo de los términos de esas apps.

**Decisión.** Se permite el **análisis estático** de APK de apps comerciales, solo con estos límites:
- **Origen:** el APK lo saca el usuario de su propio teléfono o de la fuente oficial. Nunca se usan sitios de terceros.
- **Nada se ejecuta:**
  - no se instala ni se corre el APK;
  - no se llama a sus servidores ni se captura su tráfico;
  - no se usan sus cuentas.
- **No se salta nada:** ni licencias, ni protecciones, ni funciones de pago.
- **No se copia nada:** ni código, ni textos, ni imágenes, ni sonidos, ni el contenido de su catálogo. Interesa la forma (qué campos y piezas tiene), no los datos.
- **Nada de esas apps entra al repositorio.** Los APK y lo extraído viven en una carpeta temporal fuera del repo. Al repo solo va un informe con nuestras palabras; los nombres de clases o campos aparecen únicamente como evidencia.

**Consecuencias.**
- Primer informe: [`docs/research/apps-de-referencia.md`](../research/apps-de-referencia.md).
- Sigue valiendo lo de la 0005: nuestra ventaja está en el cerebro especializado (catálogo, validación, aprendizaje y confirmación), no en imitar a otras apps.
- Antes de publicar Palestra conviene revisar esta decisión: si su riesgo legal pesa más que lo que aporta, se vuelve a la 0005 sin perder nada, porque no se copió nada.
