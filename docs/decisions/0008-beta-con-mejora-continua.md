# 0008. La app sale con la voz en beta y el Lab aprende de su uso

**Fecha:** 2026-11-11. **Estado:** aceptada.

**Contexto.**
- El plan era afinar la voz en el Lab hasta llegar al 85% de registros útiles y solo entonces construir la app.
- Con 13 audios de prueba, 3 de ellos libres, el Lab no puede decir si el 85% es real. Eso solo lo dice el uso diario.
- La arquitectura ya protege los datos: nada se guarda sin que el usuario lo confirme, el audio es inmutable y cada procesamiento lleva su versión ([0003](0003-crudo-inmutable-derivado-recalculable.md)).

**Decisión.**
- Se construye la app ya, con la voz marcada como beta y los proveedores que usa el Lab hoy.
- Cada registro confirmado en la app baja al Lab como caso real. Ahí se buscan los errores específicos y se corrigen.
- La elección final de proveedores (0006) se hace con esos datos reales.

**Condiciones.**
- La pantalla Confirmar muestra el registro completo y deja editar o capturar todo a mano. Si la voz falla, el registro no se pierde.
- `parses` guarda el registro anclado y lo que el usuario confirmó, para poder comparar.
- La cuota gratis de Workers AI la comparten la app, el Lab y las mediciones. Las mediciones no pueden dejar la app sin voz.

**Consecuencias.**
- Los errores de la voz cuestan correcciones al usuario mientras dure la beta.
- Cada corrección ayuda dos veces: como alias personal en el momento y como caso real en el Lab.
- La página del Lab para grabar deja de hacer falta cuando la app grabe; el Lab queda como banco de pruebas.
- Con más usuarios, usar sus audios en el Lab requiere su permiso.
