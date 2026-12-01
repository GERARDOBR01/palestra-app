# 4. Las pruebas: cómo se sabe que algo funciona

Palestra tiene unas 650 pruebas automáticas. Corren con `npm test` en segundos, y GitHub las corre en cada cambio.
Leerlas es la forma más rápida de entender qué hace una función, porque cada prueba es un ejemplo con su resultado.

## Leer una prueba

`packages/core/src/routines-sync.test.ts`:

```ts
it('teléfono nuevo o reinstalado: toma las de la nube', () => {
  expect(syncRoutines({ templates: [], updated_at: null }, { templates: [t('a')], updated_at: '2026-11-27T10:00:00+00:00' }, false))
    .toEqual({ kind: 'adopt', templates: [t('a')], push: false });
});
```

Se lee así:
- **Dado** un teléfono sin rutinas y una nube con la rutina `a`,
- **cuando** se sincroniza sin nada pendiente en el buzón,
- **entonces** el teléfono toma (`adopt`) la de la nube y no sube nada (`push: false`).

El nombre de la prueba (`'teléfono nuevo o reinstalado...'`) es la regla en español. Si lees solo los nombres de un
archivo de pruebas, tienes la especificación de la función.

## Qué se prueba y qué no

| Se prueba con Vitest | Se prueba en el emulador (GitHub Actions) |
|---|---|
| La lógica pura de `packages/core`: qué toca hoy, cuánto subir, sincronizar | Que las pantallas abren, se tocan y no se cierran |
| El catálogo: que cada ejercicio tenga lo que necesita | Que un recorrido completo funcione de principio a fin |
| El parser de la voz | Capturas de cada pantalla para revisarlas a ojo |

Las funciones puras son fáciles de probar porque no necesitan red, pantalla ni base: datos entran, datos salen. Por
eso la regla del proyecto es poner la lógica en `core`.

## El recorrido en el emulador

`tools/prueba/recorrido.sh` abre la app en un Android de verdad (el workflow «Recorrido», en cada pull request que toque
la app), cambia la fecha del teléfono para pasar por días de jiu jitsu, gym y descanso, toca como lo harías tú
(`toca "Ver la hoja"`), revisa que aparezca lo que debe (`hay "Hecho."`) y saca fotos. Usa una Supabase **de mentira**
(`apps/mobile/dobles/supabase.ts`, solo con `ROLAR_DOBLES=1`) para no tocar datos reales; la misma sirve para ver la
app en el navegador.

Con la nube de verdad hay dos más, que no escriben nada (`tools/prueba/README.md`): el **contrato** (`nube.mjs`) revisa,
sin sesión, que existan las tablas, columnas y funciones que usa la app, y el **humo** abre la compilación real e intenta
entrar con un correo inventado: si la nube contesta «El correo o la contraseña no coinciden.», la app habla con ella. El
APK real no se publica si trae los dobles o si la nube no tiene lo que usa. Lección que nos dejó: esos datos viven en memoria y se
borran si Android reinicia la pantalla (al cambiar el tamaño de letra), y eso pareció un error de la app que no lo era.
**Un falso positivo también es un error: el de la prueba.**

## Ejercicio

1. Abre `packages/core/src/training.test.ts` y lee solo los nombres de las pruebas (`it('...')`).
2. Sin leer `training.ts`, escribe en papel qué crees que hace `progressionFor`.
3. Ahora lee la función y compara.
4. Cambia `if (reps <= 8) return [6, 8];` por `[6, 10]` en `repRange` y corre `npx vitest run packages/core/src/training.test.ts`.
   ¿Qué prueba falla y qué te dice? Regresa el cambio.
