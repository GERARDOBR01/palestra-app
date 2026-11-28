# 0004. Catálogo como datos, con capas de alias

**Fecha:** 2026-11-08. **Estado:** aceptada. Las tablas de alias están pendientes.

**Contexto.**
- Cada persona habla distinto: regiones, principiantes, avanzados, jerga nueva.
- Un catálogo cerrado no alcanza.
- Pero si el parser inventa ids, los datos se corrompen.

**Decisión.**
- Los ids del catálogo (`snake_case`) son **permanentes**. Los registros guardan ids, nunca nombres.
- Un alias **no puede apuntar a dos ejercicios**: si pasa, fallan los tests. Las palabras ambiguas ("remo" a secas) se quedan sin alias y el parser las marca como dudosas.
- Las capas, de la más general a la más personal:
  1. catálogo global;
  2. sugerencias comunitarias revisadas;
  3. alias personales;
  4. ejercicios propios (`u_*`).
- Lo que no está en ninguna capa va en `unknown` y se le pregunta al usuario. Nunca se inventa.

**Consecuencias.**
- La pantalla de confirmación es parte del sistema de aprendizaje, no un extra.
- Cuando cambia el contenido del catálogo, sube `CATALOG_VERSION`.
