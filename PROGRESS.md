# PROGRESS.md — Estado real

> Actualizado: 2026-12-14 (E2.6.3: E2.6.2 completada y documentada). Distingue implementado / diseñado / probado / publicado.

## Última etapa cerrada

**E1** (scaffold + frontend + pruebas + pulido H1–H5). Publicada en `ca5107f` + lote E1.2–E1.4 pendiente de publicar.

## Último commit publicado

`ca5107f` — `test: add Playwright coverage and polish responsive navigation` (remoto sincronizado a esa altura).

## Estado de Git conocido

- Rama `main`, HEAD `ca5107f`, árbol con cambios E2.3 sin publicar: `M .gitignore, package.json, pnpm-lock.yaml` + `?? amplify.jsonc`.
- Ignorados correctamente: `.secrets/`, `amplify.local.json`, `.env`, `dist/`, `node_modules/`, artefactos Playwright.

## Pruebas verificadas

- `tsc -b`, `lint`, `build`: OK con SDK Gen 3 instalado.
- `pnpm test:e2e`: **60/60** (11 rutas × 5 viewports + navegación/a11y H1–H5).

## Infraestructura local

- Docker Desktop 4.102 + daemon `29.10.1` operativo; WSL2 v2.
- AWS CLI `2.44.0` con `amplifygen3` (incluye `local`: offline, sin credenciales).
- Backend local **en marcha**: gateway/db/auth healthy en `localhost:3001`, PG **17.12**, schema `public` vacío, consola `:54323`, Mailpit `:8025`, dev server `:5173`.

## Archivos pendientes de publicar

Lote E2.3 (init) + E2.5 (docs permanentes) + E2.5.1 + E2.6.1 + E2.6.2 (migración 001 aplicada localmente y validada 18/18; este lote solo toca documentación) + E2.6.3 (este lote). Sin commit/push realizados. Datos de prueba A/B permanecen en la base local; runtime local sigue activo.

## Bloqueos y siguiente tarea

Sin bloqueos. E2.6.2 completada (migración 001 aplicada, D1+D2 aprobados 18/18, documentado en E2.6.3). Siguiente tarea concreta **E2.7** (requiere autorización): cableado Data API de lectura en el frontend (`VITE_*` + `BackendClient` real) contra el backend local.
