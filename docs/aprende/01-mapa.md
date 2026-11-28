# 1. El mapa: qué hay en cada carpeta

Palestra es un **monorepo**: varios paquetes en un solo repositorio, unidos con *npm workspaces* (`package.json` de la
raíz). Cada paquete tiene un trabajo y solo depende de los de abajo:

```
apps/mobile        la app (lo que ves): pantallas, base del teléfono, buzón
   │ usa
   ▼
packages/core      la lógica pura: qué toca hoy, cuánto subir, qué duele, sincronizar
   │ usa
   ▼
packages/catalog   los datos: más de 150 ejercicios con cómo se hacen y qué cargan

packages/parser    entender lo que dices (lo usan las funciones de la nube)
supabase/          la base en la nube (migraciones) y las funciones (Edge Functions)
evals/             medir la voz con audios de prueba
```

**La regla más importante de la arquitectura:** la lógica de dominio (decidir qué entrenar, cuánto subir, qué
duele) vive en `packages/core` como **funciones puras**, sin pantallas ni red. Una función pura recibe datos y regresa
datos: con lo mismo, siempre da lo mismo. Por eso se puede probar con miles de casos en segundos, y la pantalla solo
pinta lo que la función decidió.

## Las tecnologías, cada una con su trabajo

| Tecnología | Para qué | Dónde la ves |
|---|---|---|
| **TypeScript** | JavaScript con tipos: el editor te avisa antes de correr si algo no cuadra | Todos los `.ts` y `.tsx` |
| **React** | La interfaz como componentes: funciones que regresan lo que se ve | `apps/mobile/src/components/` |
| **React Native + Expo** | Esos componentes se vuelven una app de Android (y iPhone) | `apps/mobile/` |
| **expo-router** | Cada archivo en `src/app/` es una pantalla; la carpeta es la ruta | `src/app/rutinas/[id].tsx` es «una rutina» |
| **SQLite** (expo-sqlite) | Base de datos dentro del teléfono | `src/lib/db.ts` |
| **Supabase** | PostgreSQL en la nube, cuentas (Auth), seguridad por filas (RLS) y funciones | `supabase/` |
| **Edge Functions** (Deno) | Código que corre en la nube: la voz, el entrenador, borrar la cuenta | `supabase/functions/` |
| **Vitest** | Las pruebas automáticas | Los `*.test.ts` |
| **GitHub Actions** | Revisa cada cambio, compila el APK y recorre la app en un emulador | `.github/workflows/` |

## Cómo se ve una pantalla por dentro

Una pantalla de React es una **función que regresa lo que se ve**. Ejemplo recortado de `src/app/permiso.tsx`:

```tsx
export default function Permiso() {
  const [checked, setChecked] = useState(false);   // estado: lo que cambia y vuelve a pintar
  async function accept() {                         // lo que pasa al tocar «Seguir»
    const { error } = await supabase.auth.updateUser({ data: consentData() });
    ...
  }
  return (
    <SafeAreaView>
      <Check checked={checked} onChange={setChecked}>...</Check>
      <Button label="Seguir" onPress={accept} disabled={!checked} />
    </SafeAreaView>
  );
}
```

- `useState` guarda un valor que, al cambiar, **vuelve a pintar** la pantalla. Es el corazón de React.
- `async`/`await`: esperar algo que tarda (la red) sin congelar la app.
- `disabled={!checked}`: la interfaz es una **función del estado**. No «apagas el botón»: dices cuándo está apagado.

## Dónde buscar cada cosa

- **Qué toca hoy:** `packages/core/src/recommend.ts` (las reglas) y `src/app/(tabs)/index.tsx` (la pantalla Hoy).
- **La rutina del día:** `packages/core/src/routine.ts` y `templates.ts`.
- **Cuánto subir:** `packages/core/src/training.ts`.
- **Lo que te duele:** `packages/core/src/health.ts`, `src/lib/pains.ts`, `src/app/dolores.tsx`.
- **Trabajar sin señal:** `src/lib/outbox.tsx` y `outbox-steps.ts`.
- **Los colores y las letras:** `src/theme.ts` (nada de colores sueltos en las pantallas).
