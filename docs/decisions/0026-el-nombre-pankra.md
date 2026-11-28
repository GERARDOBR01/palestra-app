# 0026. El nombre: Pankra

**Fecha:** 2026-11-28. **Estado:** aceptada. Reemplaza el nombre de la [decisión 0015](0015-personas-y-cercania.md).

**Contexto.**
- Antes de abrir cuentas en redes y hacer campaña, se revisó el nombre en MARCia (IMPI):
  - «PALESTRA INT» está registrada en la clase 41 para gimnasios, clubes deportivos y entrenamiento físico (mayo de
    2026). Su titular tiene también «Palestra Padel Fest» y otras marcas: es un negocio deportivo activo.
  - «PALESTRA BOX & FITNESS» está en trámite en la clase 41.
  - Las demás «PALESTRA» no chocan: grifos (clase 11), ropa (25) y un periódico digital (41).
- Además, en las tiendas hay apps de gimnasios llamadas Palestra: la de la cadena «Gimnasios Palestra» en la App Store
  y «Complejo Palestra» en Google Play.
- Se descartaron «Palestra Gym» y «Palestra Belt», porque lo distintivo sigue siendo «Palestra». También «Round»: es
  genérico y 9Round, una franquicia de kickboxing, tiene registros con «ROUND».

**Decisión.**
- La marca es **Pankra**, por el pancracio: la lucha total de la Grecia antigua, lo más parecido al MMA. No apareció
  «PANKRA» registrada; la más parecida es «PANKRALL».
- Cambian los textos que ve la persona (unos 25), el nombre bajo el ícono, las páginas legales y la documentación de
  cara afuera.
- No cambian:
  - El paquete `com.gerardobr01.palestra`, el esquema `palestra://` y el `slug`: cambiarlos rompería la
    instalación encima y los enlaces de los correos de la cuenta.
  - Los repos (`palestra-app`, `palestra-legal`), los comentarios del código y el prompt del parser de voz, que
    cambiar obliga a medirlo en el Lab.
  - El consentimiento conserva su versión: el cambio de nombre no cambia qué se guarda, para qué ni quién lo guarda.

**Consecuencias.**
- Antes de invertir en la marca, conviene registrar «PANKRA» en el IMPI (clases 9 y 41) y revisar en Google Play que
  el nombre esté libre.
- El correo de contacto sigue siendo palestra.dev@gmail.com hasta que haya uno de Pankra.
- La campaña «Tu gym no sabe que peleas. Pankra sí.» y la página https://gerardobr01.github.io/pankra/ ya usan el
  nombre nuevo.
