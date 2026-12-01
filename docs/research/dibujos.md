# Los dibujos: qué usan las apps

30-nov-2026. Qué hacen las apps que se ven bien para tener dibujos y personajes con estilo, y qué le sirve a Rolar.
Punto de partida: los pictogramas de la [decisión 0023](../decisions/0023-pictogramas.md). Lo que salió de aquí está en
la [decisión 0029](../decisions/0029-lugares-y-monitos.md); los bocetos, en `docs/diseno/` y `tools/monito/bocetos/`.

## Las cinco maneras

| Manera | Quién | Costo | Para Rolar |
|---|---|---|---|
| Un sistema propio de formas, con reglas | Duolingo, Headspace, Gentler Streak, los pictogramas olímpicos | Tiempo | **Sí: es lo que ya empezamos** |
| Bibliotecas gratis de personas | Open Peeps, unDraw, Humaaans | $0 | No: genéricas y sin poses de gym ni de jiu jitsu |
| Bibliotecas de ejercicios con licencia | GymVisual, WorkoutLabs, RepDB, MoveKit | $5 a $3,500 | No: cuestan, se ven como cualquier app de gym y no se pueden poner en un repo público |
| Video o 3D por ejercicio | Fitbod, Hevy | Mucho | No: es lo contrario de la esencia |
| IA que genera vectores | Recraft | De pago | No: el plan gratis no da derechos comerciales |

### 1. Un sistema propio de formas (lo que hacen las que se ven increíble)

- **Duolingo** publica sus reglas: todo se arma con tres formas (rectángulo redondeado, círculo y triángulo redondeado),
  nada puntiagudo, las menos formas posibles, y cabeza y cuerpo de una o dos formas cada uno. Repetir las mismas formas
  es lo que hace que todo se vea de la misma familia. La forma también dice el carácter: brazos de bloque se leen
  fuertes pero rígidos.
- **Headspace:** la ilustración es la marca. Los personajes se reconocen más que el logo; los hace un equipo de la casa con
  reglas estrictas para que miles de dibujos se vean iguales. Luego ampliaron el estilo para mostrar más emociones que una
  sonrisa (estrés, tristeza).
- **Gentler Streak** (app de fitness, finalista del Apple Design Award en Visuales y Gráficos 2023): una mascota, Yorhart,
  hecha con un ilustrador, y transiciones y animaciones pensadas para que te sientas bienvenido.
- **Pictogramas olímpicos:** Tokio 1964 los inventó; Múnich 1972 (Otl Aicher) los volvió un sistema con estructura
  formal; Tokio 2020 (Masaaki Hiromura) los animó. Es lo más cercano a lo que ya tiene Rolar.

**Lo que nos falta, según estos ejemplos:** reglas de construcción, no solo grosores. Hoy cada pose se dibuja con ángulos
y largos libres, y por eso la sentadilla se encorva y la banca no se entiende. Un sistema a la Aicher fija el largo de cada
hueso, los ángulos permitidos y cómo se unen las piezas; una pose nueva sale de esas reglas y siempre se ve de la familia.

### 2. Bibliotecas gratis de personas

- **Open Peeps:** CC0, se puede usar y modificar sin pedir permiso. Por piezas: cabeza, cuerpo y pose.
- **unDraw:** gratis y sin crédito, pero su licencia pide no usar los dibujos como centro de un producto, y una app lo sería.
- **Humaaans:** las fuentes no se ponen de acuerdo sobre la licencia; habría que leer la suya.
- Sirven como referencia de estilo, no como dibujos de Rolar: se ven en miles de sitios y no traen nadie en una banca ni en kimono.

### 3. Bibliotecas de ejercicios

- **GymVisual** vende animaciones «libres de regalías», pero un dataset que las usa aclara que copiarlas no da licencia.
- **WorkoutLabs:** desde $1,200 al año (679 ejercicios) o $3,500 para siempre. **RepDB:** $499 con 551 animaciones.
  **MoveKit:** de $5 a $99, según su propia página.
- Rompen el presupuesto de $0 y, con el repo público, no se podrían subir.

### 4. Video o 3D

- **Fitbod** presume videos de cada ejercicio desde varios ángulos; **Hevy**, videos y animaciones. Sirven para aprender
  la técnica, pero no tienen carácter y son lo que la esencia evita.

### 5. IA

- **Recraft** genera SVG por capas, que se pueden editar. Lo hecho en el plan gratis es de Recraft y no tiene licencia
  comercial; hay que pagar.

## Lo que no sirve aunque parezca

- **SF Symbols** (los monitos de Apple Fitness): su licencia los limita a software para las plataformas de Apple, y Rolar
  es primero Android.

## Cómo se les da vida

- **Rive o Lottie** para el movimiento. Rive sirve para un personaje que reacciona (máquina de estados) y, según Rive,
  sus archivos pesan de 10 a 15 veces menos. Lottie, para animaciones de principio a fin (cargas, íconos). En una prueba de
  Callstack en React Native, Rive gastó más memoria gráfica (276 MB contra 246 MB). Los dos tienen paquete para React Native.
- **Grano de verdad con Skia** (`@shopify/react-native-skia`, viene en Expo): trae ruido fractal y turbulencia, que se
  pueden repetir sin costuras. El grano de hoy es un patrón SVG de puntos y en grande se ve como una rejilla, no como grano.
- **Tendencia 2026:** lo plano sigue de base, pero con textura (grano, papel) y siluetas fuertes. Es la dirección del
  atardecer.

## Recomendación

1. **Seguir con un sistema propio, ahora con reglas:** un esqueleto fijo (largos de hueso, articulaciones redondas, ángulos
   permitidos) y formas a la Duolingo (pocas, redondeadas, repetidas). Las poses siguen siendo datos.
2. **Redibujar las cinco poses con esas reglas** y luego ir a «una pose por ejercicio».
3. **El grano con Skia** en el atardecer, los sellos y las medallas.
4. **El movimiento al final:** con Rive, solo en el momento de «Hecho» y si hace falta.

## Fuentes

- Duolingo: [guía de personajes](https://design.duolingo.com/illustration/characters),
  [el lenguaje de formas](https://blog.duolingo.com/shape-language-duolingos-art-style/),
  [rediseño de Vikram](https://blog.duolingo.com/vikram-redesign/)
- Headspace: [guía de diseño](https://blakecrosley.com/guides/design/headspace),
  [Italic Studio](https://www.itsnicethat.com/articles/italic-studio-headspace-graphic-design-project-250424),
  [Figma](https://www.figma.com/customers/building-a-design-system-that-breathes-with-headspace/)
- Gentler Streak: [Behind the Design](https://developer.apple.com/news/?id=3m0ht22s),
  [Apple Design Awards](https://developer.apple.com/design/awards/2024)
- Pictogramas olímpicos: [Print](https://www.printmag.com/branding-identity-design/olympics-pictograms),
  [París 2024](https://www.olympics.com/ioc/news/paris-2024-reveals-look-of-games-62-pictograms)
- Bibliotecas: [Open Peeps](https://openpeeps.com), [licencia de unDraw](https://undraw.co/license),
  [WorkoutLabs](https://workoutlabs.com/exercise-illustrations-licensing/), [GymVisual](https://gymvisual.com),
  [dataset con GymVisual](https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/NOTICE.md)
- Recraft: [derechos comerciales](https://www.recraft.ai/docs/plans-and-billing/commercial-rights-ownership-and-copyright)
- SF Symbols: [foro de Apple](https://developer.apple.com/forums/thread/757407)
- Movimiento: [Rive contra Lottie](https://rive.app/blog/rive-as-a-lottie-alternative),
  [Callstack](https://callstack.com/blog/lottie-vs-rive-optimizing-mobile-app-animation),
  [Skia, ruido](https://shopify.github.io/react-native-skia/docs/shaders/perlin-noise),
  [Skia en Expo](https://docs.expo.dev/versions/latest/sdk/skia)
- Tendencias: [Creative Bloq](https://www.creativebloq.com/art/illustration/messy-meaningful-and-made-by-humans-the-biggest-illustration-trends-for-2026)
