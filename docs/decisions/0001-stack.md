# 0001. Expo + Supabase, todo en la nube y en plan gratis

**Fecha:** 2026-11-08. **Estado:** aceptada.

**Contexto.** El proyecto es personal, se trabaja desde la PC y el celular, y empieza en Android. Por ahora el presupuesto es $0.

**Decisión.**
- **App:** Expo (React Native + TypeScript + Expo Router). Se compila en la nube con EAS, así que no hace falta Android Studio.
- **Backend:** Supabase en la nube, plan Free. Postgres con RLS, Auth, Storage y Edge Functions. No usamos Docker local.
- **Código:** monorepo con npm workspaces y la lógica de dominio en paquetes con tests. GitHub es el centro para trabajar desde cualquier dispositivo.

**Consecuencias.**
- Supabase pausa el proyecto tras una semana sin uso. Se reactiva desde su panel.
- Las compilaciones de EAS gratis son pocas al mes. Para el día a día usamos `eas update` y Expo Go.
