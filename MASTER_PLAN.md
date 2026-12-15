# MASTER_PLAN.md — Career Dashboard

> Documento de visión y decisiones. No es un registro cronológico (ver `PROGRESS.md` para el estado).

## 1. Propósito y visión

Aplicación web personal para organizar la búsqueda laboral, el aprendizaje y los proyectos de desarrollo en un solo lugar, con un dashboard diario/semanal que muestra progreso real y pendientes.

## 2. Usuarios y alcance

- Uso inicial monousuario (el autor), con aislamiento por usuario desde el diseño para permitir multiusuario futuro.
- Sin organizaciones, equipos, suscripciones ni funciones comerciales. No tomar decisiones que impidan esa evolución.

## 3. Módulos previstos

Dashboard · Rutina y tareas (+registro de tiempo) · Búsqueda laboral y postulaciones (+entrevistas laborales e historial) · Inglés (sesiones + vocabulario) · Entrevistas técnicas (temas + simulacros) · Marketplace Engineering (proyecto, hitos, tareas, aprendizajes) · Objetivos y prioridades configurables · Historial y estadísticas básicas.

## 4. MVP y entregas

- **MVP laboral:** auth cerrada + 1 usuario, objetivos, tareas + tiempo, empresas + postulaciones + eventos + entrevistas laborales, dashboard básico.
- **Segunda entrega:** inglés + entrevistas técnicas.
- **Tercera entrega:** Marketplace Engineering.
- **Posterior:** búsqueda global, gráficos, exports, recordatorios, PWA/offline. Ver `ROADMAP.md`.

## 5. Stack

React + Vite + TypeScript · Tailwind CSS v4 · React Router · pnpm · Pruebas unitarias Node (`node --test`) + Playwright E2E · AWS Amplify Gen 3 + PostgreSQL 17 gestionado + Better Auth + Data API PostgREST. Sin Next.js, sin Amplify Gen 2, sin NestJS inicial.

## 6. Arquitectura

SPA estática que llama a la Data API como usuario firmado (`anon`/`authenticated`); el servidor solo firma cuando necesita `service_role`. Un backend por app con ramas por entorno (`preview`/`production`) y por rama Git. Detalle en `docs/architecture/system-overview.md`.

Frontend desacoplado tras la interfaz `BackendClient` (`src/lib/backend.ts`); los componentes nunca importan el SDK directamente.

## 7. Autenticación y seguridad

Better Auth gestionado, email+password, **registro cerrado** (`disableSignUp`) + 1 cuenta creada por admin. Enforce real en PostgreSQL: RLS por `owner_id`, grants mínimos, `service_role` solo server. Detalle en `docs/architecture/security-model.md`.

## 8. Modelo de datos (conceptual)

Todas las tablas privadas llevan `owner_id text → auth."user"(id) cascade` y FKs compuestas `(owner_id, padre_id)` contra `UNIQUE(owner_id, id)` del padre. Historial de postulaciones append-only + cambio de estado vía RPC transaccional idempotente. Diseño completo en `docs/database/mvp-schema.md`; migración 001 aplicada y validada localmente 18/18 (ver `docs/database/migration-001-design.md` §7 y `migration-001-test-plan.md`).

## 9. Backups (política inicial E2.5.1)

Plan Basic sin PITR fiable: dumps `db dump` + export JSON antes de migraciones riesgosas y semanal. Los dumps se guardan **fuera del repositorio, en carpeta local dedicada excluida de Git**, cifrados antes de salir de la carpeta temporal de trabajo. La passphrase **no** vive en scripts, configuración, `.env` ni repo: la gestiona el usuario en su gestor de contraseñas. Mantener al menos una copia cifrada en medio externo independiente; prohibido subir backups a cloud o habilitar almacenamiento pago sin autorización. Restauración probada periódicamente en entorno local aislado, con re-mapeo de `owner_id` (los dumps no incluyen credenciales ni sesiones Better Auth: la recuperación de cuentas es un procedimiento separado). Detalle en `docs/database/migrations.md` y ADR-006.

## 10. Restricciones de costo y AWS

Costo USD 0 mientras sea posible: plan Basic (pausa en vez de facturar), sin RDS propio, sin overages, sin recursos de pago sin autorización. Región `us-east-2`.

## 11. Decisiones aceptadas

- ADR-001: FKs compuestas por propietario (`docs/decisions/adr-001-composite-fks.md`).
- ADR-002: historial append-only + RPC de cambio de estado idempotente (`docs/decisions/adr-002-status-rpc.md`).
- ADR-003: Postgres gestionado Gen 3 plan Basic, sin RDS propio (`docs/decisions/adr-003-managed-postgres.md`).
- ADR-004: sin NestJS inicial; `BackendClient` como frontera (`docs/decisions/adr-004-no-nestjs.md`).
- ADR-005: borrado de empresas con `RESTRICT`; sin borrado en cascada de postulaciones (`docs/decisions/adr-005-company-delete.md`).
- ADR-006: política inicial de backups (E2.5.1) (`docs/decisions/adr-006-backup-policy.md`).
- Prohibido `ON DELETE SET NULL` declarativo sobre FKs compuestas; relaciones opcionales con `RESTRICT` + disociación transaccional (E0.6).

## 12. Decisiones pendientes

- `appName` visible en emails auth.
- Coherencia `project_tasks.project_id` vs hito: resuelta por diseño (triple UNIQUE, E0.6) pendiente de implementar.
