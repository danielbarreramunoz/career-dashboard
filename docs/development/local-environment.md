# Local environment

## Requisitos verificados (2026-12-15)

Windows 11 Pro x64 · Docker Desktop 4.102 + daemon 29.10.1 · WSL2 v2 · AWS CLI 2.44.0 con `amplifygen3` · Node 26.15.0 / pnpm 12.21.0.

## Arranque

```powershell
# 1. Arrancar Docker Desktop (engine Linux) y esperar daemon
docker info
# 2. Desde C:\dev\personal\career-dashboard, sin credenciales AWS:
aws amplifygen3 local run
```

Levanta: gateway `localhost:3001`, PG `localhost:5432`, consola `localhost:54323`, Mailpit `localhost:8025` y el dev server `:5173` con `AMPLIFY_BACKEND_URL` / `AMPLIFY_BACKEND_PUBLISHABLE_KEY` inyectadas. Puertos registrados en `amplify.local.json` (git-ignorado); si están ocupados, el backend usa los siguientes libres.

## Comandos

- Solo lectura local: `local status`, `local db query "select …"` (lecturas), `local db lint/inspect/report`, `local logs`.
- Escritura local (autorización por tanda): `local migration …`, `local backend seed/user …`, `local reset/destroy`, `local stop`.
- Escritura cloud (`create/deploy/env/edit/var/backend resume/db --env`): prohibidos sin autorización expresa; requieren credenciales.

## Notas

- `local init`/`backend add` solo escriben archivos; `run` necesita daemon + red la primera vez (imagen ECR Public, luego offline ≤7 días).
- `psql`/`pg_dump` corren dentro de la imagen; no instalar Postgres nativo.
- No commitear `.secrets/`, `amplify.local.json`, `.env`, `test-results/`, `playwright-report/`, `e2e/screenshots/`.
- El dev server escucha en IPv6 `::1`: usar `http://localhost:5173` (no `127.0.0.1`, que rechaza la conexión) en `baseURL` y `webServer.url` de Playwright para que `reuseExistingServer` reutilice el servidor del runner en vez de chocar con el lock de Vite.
- Los tests E2E que requieren sesión leen `E2E_TEST_EMAIL/PASSWORD` (+`_B_` para el usuario B) del entorno: nunca viven en el repo. Sin ellas, esos tests se omiten con motivo explícito.
