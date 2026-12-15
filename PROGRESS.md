# PROGRESS.md — Estado real

> Actualizado: 2026-12-15 (E2.7.9: auditoría integral y cierre de E2.7.3–E2.7.8). Distingue implementado / diseñado / probado / publicado.

## Última etapa cerrada

**E2.7** (integración frontend↔backend local): adaptador real `BackendClient`, auth email+password con recuperación y sync cross-tab, rutas protegidas con `RequireAuth`, objetivos + tareas (CRUD) + registros de tiempo conectados a PostgreSQL con RLS. Validado: 64 unit + 125 E2E (incl. aislamiento RLS A/B, POST/PATCH sin `owner_id`, FK cruzada rechazada, sesión expirada fail-closed), `tsc`/`lint`/`build` verdes, `db lint` sin errores (8 avisos).

## Último commit publicado

`ca5107f` — `test: add Playwright coverage and polish responsive navigation` (remoto sincronizado a esa altura).

## Estado de Git conocido

- Rama `main`, HEAD `21582c3` (`feat(db): add migration 001 with MVP labor schema and RLS`), árbol con lotes sin publicar: E2.3 (init) + E2.5/E2.5.1 (docs + backups) + E2.6.1/E2.6.2 (diseño + migración 001 aplicada 18/18) + E2.7.3 (adaptador) + E2.7.4.1 (login/sesión) + E2.7.4.2 (RequireAuth/sync) + E2.7.4.2.1 (E2E auth) + E2.7.4.3 (objetivos) + E2.7.5 (auditoría E2.7.3–E2.7.4.3) + E2.7.6 (tareas: listado/creación) + E2.7.7 (tareas: edición/eliminación) + E2.7.8 (registro de tiempo) + E2.7.9 (esta auditoría).
- Ignorados correctamente: `.secrets/`, `amplify.local.json`, `.env`, `dist/`, `node_modules/`, artefactos Playwright.

## Pruebas verificadas

- `tsc -b`, `oxlint` (exit 0; 2 avisos cosméticos `only-export-components` preexistentes), `vite build`: OK.
- Unitarias `node --test` (sin red, con mocks): **64/64** (`amplifyBackendClient` 29, `authGate` 7, `objectives` 6, `tasks` 15, `timeEntries` 7; incl. signIn/suscripción/paginación/config, validaciones, orden, `buildTaskUpdate`, formateo de duración).
- `pnpm test:e2e`: **125/125** (navegación 8 + H4 login real + skip-link + sesión expirada fail-closed; rutas 95; objetivos 6; tareas 10 incl. edición/eliminación con PATCH/DELETE sin `owner_id`; tiempo 5). Sin `pageerror` en ningún test.
- `local db lint --fail-on error`: sin errores; 8 avisos `unindexed_foreign_keys` aceptados (ver Limitaciones).
- Data API 18/18 (E2.6.2) + login/sesión/logout + FK cruzada rechazada (`WRITE_CONFLICT`) verificados contra gateway local con usuarios A/B.

## Infraestructura local

- Docker Desktop 4.102 + daemon `29.10.1` operativo; WSL2 v2.
- AWS CLI `2.44.0` con `amplifygen3` (incluye `local`: offline, sin credenciales).
- Backend local **en marcha**: gateway/db/auth healthy en `localhost:3001`, PG **17.12**, migración 001 aplicada (`amplify.migrations` = 1 fila `applied`, sin error), consola `:54323`, Mailpit `:8025`, dev server `:5173` (escucha en `::1`: usar `http://localhost:5173`, no `127.0.0.1`).
- Usuarios locales A/B intactos; iniciales E2.6.2 intactos (2 objetivos, 1 tarea, 1 registro de tiempo, 1 categoría); filas `E2E T…`/`E2E TE…`/`e2e-*` de E2E limpiadas por ids explícitos tras validar alcance y ausencia de referencias (E2.7.5, E2.7.7, E2.7.8, E2.7.9).

## Limitaciones aceptadas (E2.7.5)

- M1: el cast `as unknown as SdkClientShape` es necesario (el SDK distingue etapas del builder; asignación directa no compila). Cubierto por mocks + E2E reales.
- M2: `remove` informa éxito con 0 filas (204 PostgREST); documentado en código; re-leer si se necesita certeza.
- B1: `offset` sin `limit` → `range(offset, offset+999)`; sin validación (PostgREST responde el error, mapeado). Comportamiento fijado con tests.
- B2: `details`/`hint` de PostgREST no se propagan (contrato sin campo); pospuesto sin necesidad demostrada.
- B3: sin `timeout` explícito (default del SDK; envelope medido <8 s; revisar en cloud).
- B5: warnings `only-export-components` (cosmético).
- DB: 8 FK sin índice cobertor del par; accesos siempre por `owner_id` (con índice) y borrados en cascada por `application_id` (con índice líder). Sin índices nuevos: sin justificación a esta escala.
- Migración 001: su cabecera dice “NO aplicada” pero el registro `amplify.migrations` y este archivo prueban lo contrario; **no se toca el `.sql`** para no divergir del checksum aplicado.
- E1 suite 60/60 original obsoleta por diseño (ahora 125 con auth); `e2e/screenshots` y `test-results` git-ignorados.
- Tareas comparte un único estado de carga entre tareas/categorías/tiempo (fallo parcial = error global + reintento; fail-closed, aceptado: mismo transporte y auth).
- LoginPage conserva su propio mapeo de errores (mensajes auth en español) separado de `backendErrorMessage` (errores de datos): divergencia intencional por contexto, no duplicación accidental.

## Bloqueos y siguiente tarea

Sin bloqueos. Siguiente tarea concreta **E3** (requiere autorización): MVP laboral (tareas + tiempo, empresas + postulaciones + historial + entrevistas laborales, dashboard conectado) contra el backend local con RLS verde.
