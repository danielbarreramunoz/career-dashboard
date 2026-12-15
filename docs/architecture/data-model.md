# Data model (conceptual)

Diseño detallado y ejecutable conceptualmente en `docs/database/mvp-schema.md`. Aquí el resumen vigente.

## Convenciones de todas las tablas privadas

- `id bigint generated always as identity primary key`.
- `owner_id text not null default auth.uid() references auth."user"(id) on delete cascade`.
- Padres exponen `UNIQUE(owner_id, id)`; hijos referencian con FK compuesta `(owner_id, padre_id)`.
- RLS activa + policies por operación/rol; grants mínimos (ver `security-model.md`).
- Índice en `owner_id` y en cada columna de filtro/join.

## Tablas MVP laboral

`profiles` (1:1 con usuario auth) · `objectives` · `task_categories` · `tasks` · `time_entries` · `companies` · `applications` · `application_events` (append-only) · `job_interviews`.

Borrado de empresas: `ON DELETE RESTRICT` cuando existen postulaciones (ADR-005); nunca en cascada automática. Desvincular una empresa requiere operación explícita transaccional preservando `owner_id`.

## Tablas futuras (diseñadas, no migradas)

`english_sessions`, `vocabulary`, `tech_topics`, `tech_drills`, `projects`, `milestones`, `project_tasks`, `project_learnings`. Se añaden por migraciones aditivas en E4/E5 sin tocar las existentes.
