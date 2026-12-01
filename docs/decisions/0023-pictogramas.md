# 0023. Pictogramas en dos estilos: atardecer y emblema

**Fecha:** 2026-11-28. **Estado:** aceptada; las personas pasaron a la [decisión 0029](0029-lugares-y-monitos.md) (los sellos siguen aquí). Reemplaza a las personas de la decisión 0015.

**Contexto.**
- Las personas salían de un cuerpo 3D (MakeHuman) puesto en pose y trazado. El dueño: «los dibujos de color se ven un
  poquito raritos»; «la anatomía ya de por sí se veía rara».
- Se probaron, con los mismos trazos, cuatro maneras de pintarlos (como estaban, tinta, dos tonos y emblema). Ninguna
  arreglaba la forma: la banca sin barra, la sentadilla encorvada.
- Bocetos en el lienzo «Personas de Palestra: bocetos»: pictogramas sobre el disco (emblema) y siluetas contra un
  atardecer (atardecer). El dueño: «el atardecer es el que mejor se ve de todos»; «los monitos se ven mucho mejor,
  básicamente porque no intentan ser humanos»; que la persona elija el estilo y que la app tenga textura.

**Decisión.**
- **Pictogramas como datos** (`apps/mobile/src/figures/pictos.ts`): cada pose son trazos `[x1, y1, x2, y2, grosor]` en
  una caja de 200 con el disco al centro. Grosores fijos (tronco 24, muslo 17, pierna 14, brazo 12, antebrazo 11, pie 10),
  lo de atrás más tenue, la barra vista de lado como un disco con aro. Empuje = banca, jalón = dominada, pierna =
  sentadilla, descanso sentado en la banca, jiu jitsu dos agarrados con cinta.
- **Dos estilos** (`Persona.tsx`), en Tú > Al entrenar > Estilo de los dibujos (`prefs.art`, `useArt`):
  - **Atardecer** (el de siempre): cielo, sol con franjas, grano, horizonte y siluetas tinta con luz de borde.
  - **Emblema:** la figura en blanco sobre el disco con el color de la cercanía al tapete, con aro interior y grano.
- **Textura:** grano en los discos y medallas, y un halo detrás del disco grande.
- **Sellos de la semana y el mes:** el mismo pictograma en blanco sobre el color de la cercanía, en los dos estilos (en
  40 puntos el atardecer completo sería ruido y el color debe seguir diciendo qué tan cerca estaba el tapete).
- **Insignias:** medallas de atardecer con aro dorado. **Hecho:** la persona del día en el estilo elegido.
- Se borran los trazos viejos de las personas y los sellos; el cuerpo de Tu cuerpo (`body.json`) sigue igual.

**Consecuencias.**
- Una pose nueva son unos puntos: el camino a «una pose por ejercicio» queda abierto.
- Los colores de los pictogramas viven en `theme.ts` (`pictoColors`).
