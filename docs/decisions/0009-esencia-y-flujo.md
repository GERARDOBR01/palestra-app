# 0009. La esencia: palestra clásica, una nota al terminar y solo lo dudoso se pregunta

**Fecha:** 2026-11-11. **Estado:** aceptada.

**Contexto.**
- La app ya graba, procesa y confirma, pero no tenía un carácter definido: el estilo era genérico (oscuro con naranja) y la pantalla de inicio lo mostraba todo junto.
- El dueño del proyecto quiere que se use **todos los días** y que sea **útil y necesaria sin ser pesada ni saturar de información**.
- Se compararon cuatro direcciones: bitácora sobria, coach que habla, instrumento de datos y «palestra clásica». Se eligió la última: disciplina, estética y buen gusto.
- Se compararon tres momentos para hablar: una nota al terminar, en vivo entre series, o los dos. Se eligió la nota al terminar.

**Decisión.**
- **Esencia:** la palestra griega, la escuela de lucha. Materiales de mármol, tinta y bronce; serif clásica para títulos. Detalle en [`docs/ESENCIA.md`](../ESENCIA.md).
- **Momento:** una sola nota de voz al terminar la sesión.
- **Flujo:** Hoy → Grabar → Revisar → una línea de cierre. Revisar muestra la sesión como bitácora: lo que se entendió bien solo se muestra, lo dudoso se pregunta.
- **Tema en un solo archivo** (`apps/mobile/src/theme.ts`), con modo claro y oscuro que siguen al teléfono.

**Consecuencias.**
- El registro en vivo entre series queda fuera por ahora. Si el uso lo pide, se agrega después como opción, sin cambiar el camino principal.
- Cada pantalla nueva se revisa contra los principios de `ESENCIA.md`: una acción principal, sin gamificación, textos cortos.
- Faltan las referencias visuales del dueño del proyecto. Cuando lleguen, se ajusta `theme.ts`; las pantallas no cambian.
- El número 0006 sigue reservado para la elección de proveedores con datos reales.
