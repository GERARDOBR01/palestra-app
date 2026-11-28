# La marca: campaña y página

Generadores de las piezas de la campaña «Tu gym no sabe que peleas» y de la página de Pankra
([gerardobr01.github.io/pankra](https://gerardobr01.github.io/pankra/), repo `GERARDOBR01/pankra`). El arte es el
mismo atardecer de la app: los trazos salen de `apps/mobile/src/figures/pictos.ts`.

```bash
cd tools/marca
npx esbuild ../../apps/mobile/src/figures/pictos.ts --bundle --format=esm --platform=node --outfile=pictos.mjs
node -e "import('./pictos.mjs').then(m=>require('fs').writeFileSync('pictos.json',JSON.stringify({PICTOS:m.PICTOS,FLOOR:m.FLOOR})))"
node campana.mjs Pankra        # png/: perfil, 9 publicaciones, destacadas e historia
node vista.mjs Pankra pankra.app  # png/vista-perfil.png: cómo se ve el perfil
node sitio.mjs ../../../pankra-sitio  # la página, en el clon del repo pankra
```

Necesita Chrome (variable `CHROME` si no está en la ruta de Windows) y las fuentes Inter de `node_modules`.
`hoy.png` y `pantalla.jpg` son capturas del emulador con datos de prueba.
