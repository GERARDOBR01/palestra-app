# Las personas de Palestra

> **Desde la decisión 0023 la app usa pictogramas** (`apps/mobile/src/figures/pictos.ts`): esto ya solo hace el cuerpo de
> Tu cuerpo (`body.json`). Se queda como historia de cómo se hicieron las personas de antes.

De un cuerpo 3D a los trazos que usa la app (`apps/mobile/src/figures/*.json`, los sellos y los íconos).
No hace falta correr esto para compilar la app: los trazos ya están en el repo.

## De dónde salen

- **Cuerpo, esqueleto, pesos y targets:** [MakeHuman](https://github.com/makehumancommunity/makehuman), recursos **CC0 1.0**
  (`LICENSE.md`, secciones C y D: lo que se hace con ellos es tuyo). Se bajan `base.obj`, `default.mhskel`, `default_weights.mhw`
  y los targets `*-male-young` de `macrodetails`.
- **No se usa el código de MakeHuman** (AGPL). La pose, la ropa y el render son de este repo.
- three.js (MIT) para pintar, potrace (GPL, solo como herramienta: no va en la app) para trazar, sharp y playwright-core.

## Cómo se hacen

Todo en una carpeta de trabajo con estos archivos y `npm i three playwright-core potrace sharp`:

1. `python prep.py <carpeta de MakeHuman> body.json 0.6` arma un cuerpo atlético y lo deja compacto.
2. `poses.js` dice cada pose: dónde van cadera, manos y pies; `rig.js` resuelve el esqueleto y `cloth.js` hace la ropa
   (playera, short, tenis, kimono y cinta) con las mismas caras del cuerpo.
3. `python flat-jobs.py` y `node render.mjs jf.json meta.json` pintan cada cuadro dos veces: qué parte es cada píxel y dónde hay sombra.
   Usa Chrome sin ventana.
4. `node flat.mjs out` vuelve cada cuadro trazos, con las partes encimadas para que no queden rendijas.
   La app usa un solo cuadro por pose (el de reposo), como `{ r, disc, parts }`: las personas ya no se mueven.
5. `node stamps.mjs out <carpeta de imágenes>` hace los sellos y los íconos.

Los colores no van en los trazos: los pone `figureColors` en `apps/mobile/src/theme.ts`, en claro y en oscuro.
