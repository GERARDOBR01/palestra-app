# 0015. Cómo se ve: personas, un disco con color y formas de iOS

**Fecha:** 2026-11-24. **Estado:** aceptada. Sustituye lo visual de la [0010](0010-criterio-y-ambiente.md) y de la
[0011](0011-apk-y-uso-diario.md), y la barra de la [0014](0014-el-gym-de-quien-pelea.md).

**Contexto.**
- El bronce con Cormorant sobre una escultura no convenció: tan oscura y borrosa que casi no se veía, y obligaba a poner tarjetas
  translúcidas encima de todo. El dueño del proyecto quiere algo minimalista, bonito y «muy Apple, tipo aplicación de iOS».
- Se hicieron cuatro rondas de bocetos (23 y 24 de noviembre). De ahí salió:
  - gustaron el **disco**, el **diario en sellos** y la **cinta**;
  - los vasos griegos se veían «raros, demasiado artísticos», y los figurines de cápsulas, poco humanos;
  - el color era el de la cinta, y con **cinta blanca** la app se quedaba en blanco y negro.

**Decisión.**
- **Personas planas.** Siluetas con proporciones reales, con ropa y una sola sombra, en vector. Salen del cuerpo base de MakeHuman
  (recursos CC0), vestido y puesto en pose por nosotros; no se usa su código (AGPL). Cómo se hacen: [`tools/personas`](../../tools/personas/README.md).
  - Quietas: enseñan el día sin leer. (Hacían dos repeticiones; el 26-nov se quitó el movimiento porque se veía falso.
    El dibujo final se decide en otra ronda: estilizado, bonito y quieto.)
  - Empuje, jalón, pierna, descanso, y en jiu jitsu dos personas en kimono. Una lleva tu cinta.
  - Los **sellos** de la semana y del mes son su silueta.
- **El disco es lo único con color.** Es el disco de pesas, el círculo del tapete, el botón que marca la serie, el aro del descanso
  y el sello del día. También es el ícono.
- **El color es la cercanía al tapete** (`packages/core/src/mat.ts`): azul lejos, índigo a uno o dos días, morado el día de jiu jitsu.
  Es la misma cercanía con la que las reglas cuidan pierna y agarre. La figura también lo dice: nadie depende de ver bien el color.
  La cinta se queda puesta en la persona y en Tú.
- **Claro y oscuro, según el teléfono.** Inter en los dos. Escala de letra, listas agrupadas, cápsulas y hojas como en iOS.
- **Tres pestañas: Hoy · Diario · Tú**, en una barra que flota. Diario une Historial y Progreso (Sesiones, Tu cuerpo, Ejercicios).
  El «+» anota jiu jitsu, una sesión escrita o con la voz. Un entreno empezado queda arriba de la barra con «Seguir».
- **La hoja** abre a pantalla completa; al tocar un ejercicio, su menú sale junto a la fila. «Cambió algo» y la voz son botones redondos.
- **En foco**, lo que se usa poco (esfuerzo, tipo de serie, por lado, cambiar) pasa a «más».
- **En día de jiu jitsu**, Hoy dice «Jiu jitsu» y no «Descanso».
- **Sin vidrio desenfocado:** en Android sale caro y no todos los teléfonos pueden. Lo que flota va sólido, con sombra.
- **Un solo movimiento:** resorte suave, sin rebote (`SPRING` en `theme.ts`).

**Consecuencias.**
- Se van `Backdrop`, las fotos del Met, Cormorant y `Statue` (la reemplaza `BodyMap`, el mismo cuerpo por zonas). `SteleView` y `ShareCard`
  siguen escondidas, como dice la 0014.
- `useTheme` y `makeStyles` ya dependen del modo del teléfono: ningún estilo se arma fuera de ellos.
- La app pesa unos 700 KB más por los dibujos; se leen al usarse, no al abrir.
- Cambia la pantalla de inicio, el ícono y `userInterfaceStyle`: hace falta un APK nuevo.
- La decisión del libro (rama `libro`) pasa a ser la 0016.
- Falta: la letra del sistema en iPhone, probar el menú y las hojas con TalkBack, y más poses (cada ejercicio podría tener la suya).
