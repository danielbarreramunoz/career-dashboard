# System overview

SPA React + Vite (estática, sin SSR) + backend Amplify Gen 3 (PostgreSQL 17 + Better Auth + Data API PostgREST) bajo un solo endpoint por rama.

## Piezas

- **Frontend**: Vite + React + TS + Tailwind, `react-router-dom`. Lee `VITE_AMPLIFY_BACKEND_URL` / `VITE_AMPLIFY_BACKEND_PUBLISHABLE_KEY` (mapeo pendiente E2.6) y usa el SDK `@aws-amplifygen3/backend-client-js` tras la interfaz `BackendClient` (`src/lib/backend.ts`).
- **Backend (gestionado)**: un backend por app; ramas aisladas por entorno (`preview`/`production`) y por rama Git. Cada rama: su base de datos, sus usuarios, su publishable key y su URL. Los deploys aplican migraciones antes de construir el front.
- **Data API**: HTTPS PostgREST. Navegador con publishable key → rol `anon` o `authenticated` (RLS aplica). Servidor con SigV4 + `amplifygen3:Connect` → `service_role` (bypassa RLS, solo server).

## Entornos

| Entorno | Uso |
|---|---|
| Local (`local run`) | Docker en la máquina: gateway `:3001`, PG `:5432`, consola `:54323`, Mailpit `:8025`, dev server `:5173`. Sin cuenta AWS. Datos y usuarios solo locales |
| `preview` | Integración y pruebas con backend propio |
| `production` | Uso real, backups con retención según plan |

Ver `docs/development/local-environment.md` para el entorno local.
