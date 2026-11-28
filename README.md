# Palestra

**El gym de quien pelea.** Tu gym, acomodado a tu jiu jitsu: cada día te dice qué toca según tu semana, cómo llegas y
cuándo ruedas, y si algo te duele, cambia la rutina sola.

- Qué entrenar hoy y por qué, en una frase. La hoja del día o serie por serie, con el descanso.
- Tus rutinas: créalas, pega la de tu entrenador o toma un programa del libro (más de 150 ejercicios con cómo se hacen).
- Tu jiu jitsu: qué hiciste y qué te falta mejorar; Palestra te lo recuerda antes de tu siguiente clase.
- Tu racha de semanas, tus récords, tu perfil y tu año.
- Health Connect (opcional): con tu sueño y tu pulso en reposo sabe cómo llegas. Esos datos no salen del teléfono.
- Funciona sin internet: lo que anotas se sube cuando vuelve la señal.

Palestra no diagnostica. Si algo duele fuerte o dura más de una semana, que lo vea un profesional.

## Licencia

Código visible, no código libre: [PolyForm Strict 1.0.0](LICENSE). Puedes leerlo y estudiarlo; no puedes usarlo con
fines comerciales, publicar copias ni versiones modificadas, ni usar el nombre o el arte. Detalle en
[LICENCIA.md](LICENCIA.md). Copyright (c) 2026 Gerardo Barrera.

## Cómo está hecho

| Carpeta | Qué hay |
|---|---|
| `apps/mobile` | La app: Expo (React Native + TypeScript, Expo Router) |
| `packages/core` | La lógica pura y probada: qué toca hoy, dolores, progresión, racha, recompensas |
| `packages/catalog` | El catálogo de ejercicios y el libro, como datos validados con Zod |
| `supabase` | Migraciones SQL (con RLS en cada tabla) y Edge Functions |
| `evals` | Casos de prueba del parser de voz |

Cómo encaja todo: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). El carácter de la app: [`docs/ESENCIA.md`](docs/ESENCIA.md).
Las decisiones y sus razones: [`docs/decisions/`](docs/decisions/).

## Desarrollo

Solo hace falta Node 20 o más y Git.

```bash
git clone https://github.com/GERARDOBR01/palestra-app.git
cd palestra-app
npm install
npm run typecheck
npm test
```

Para la app, copia `.env.example` a `apps/mobile/.env.local` y rellénalo. Después, `npm run mobile`.

### Base de datos

Supabase en la nube (plan gratis), sin base local. Los cambios de esquema solo con migraciones, y nunca se edita una
migración ya aplicada:

```bash
npm run db:new -- nombre_del_cambio   # crea supabase/migrations/<fecha>_nombre_del_cambio.sql
npm run db:push                       # aplica las migraciones pendientes en la nube
npm run db:status                     # qué migraciones están aplicadas
```

### El APK

Lo compila GitHub Actions en cada push a main (`.github/workflows/apk.yml`) y queda como borrador de release, visible
solo para el dueño. El paquete para Google Play sale de `play.yml`.
