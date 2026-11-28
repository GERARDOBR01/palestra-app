# 0003. Lo crudo es inmutable; lo derivado se recalcula

**Fecha:** 2026-11-08. **Estado:** aceptada.

**Contexto.** El parser va a mejorar: mejores modelos, mejor catálogo, alias aprendidos. Si solo guardáramos el resultado, los registros viejos se quedarían con los errores del parser viejo para siempre.

**Decisión.**
- **Crudo e inmutable:** el audio (Storage) y la fila de `recordings`.
- **Cada procesamiento:** una fila en `parses`, con `parser_name`, `parser_version`, `catalog_version` y el JSON crudo.
- **Derivado:** `gym_sessions`, `gym_exercises` y `gym_sets` apuntan al `parse_id` del que salieron. La carga, la fatiga y el mapa se calculan a partir de ahí.

**Consecuencias.**
- Podemos reprocesar toda la historia con un parser nuevo, sin perder lo que el usuario confirmó.
- Ocupa más espacio. Con audios de menos de un minuto, cabe de sobra en el plan gratis para uno o pocos usuarios.
