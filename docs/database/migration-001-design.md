# Migration 001 — diseño (APLICADA y VALIDADA en E2.6.2)

> Diseño aplicado tal cual tras auditoría B.1. El SQL vive en `migrations/20261215002051_*.sql`; este documento es la especificación.

## 1. Mecánica confirmada (Amplify Gen 3 vigente)

- Archivo: `migrations/<14 dígitos UTC>_<descripcion>.sql`, creado con `aws amplifygen3 local migration create --description` (descripción requerida; el comando pone timestamp + comentario).
- Aplicación local: `local migration apply` (o `local run` aplica pendientes al arrancar); en deploy: en orden de nombre, **cada archivo en su propia transacción, sin `COMMIT` dentro**.
- Registro: `amplify.migrations` (nombre + checksum). Editar un aplicado → `checksum_mismatch`; nuevo anterior a un aplicado → `out of order`; renombrar/borrar aplicado → error. Reversiones solo con nueva migración.
- Patrón oficial verificado: `owner_id text not null default auth.uid() references auth."user"(id) on delete cascade` + índice + `enable row level security` + policies por operación + `grant`. Prohibido tocar schemas `amplify`/`auth` (incluye triggers en `auth."user"` → `permission denied`).

## 2. Contenido de migration-001 (9 tablas MVP, orden de creación)

Orden (padres antes que hijos): `profiles`, `objectives`, `task_categories`, `companies`, `tasks`, `time_entries`, `applications`, `application_events`, `job_interviews` + función RPC `change_application_status` al final del mismo archivo.

Por tabla (propuesta):

- **profiles**: `id text primary key` (= id auth, sin `owner_id` propio) + FK `profiles_user_fk → auth."user"(id) on delete cascade`, `display_name text`, `created_at timestamptz default now()`. RLS + policies `id = (select auth.uid())`; grants propios.
- **objectives**: `id` identity PK, `owner_id` FK auth cascade, `key text`, `title text`, `description text?`, `sort_order int default 0`, `is_active bool default true`, timestamps. `UNIQUE(owner_id,id)` (para FKs hijas), `UNIQUE(owner_id,key)`, `CHECK(sort_order>=0)`. Índice `(owner_id,is_active,sort_order)`.
- **task_categories**: `id`, `owner_id`, `name text`, `color text?`. `UNIQUE(owner_id,id)` + índice único funcional `(owner_id, lower(name))` (UNIQUE-DDL no admite expresiones).
- **companies**: `id`, `owner_id`, `name text`, `website text?`, `notes?`, timestamps. `UNIQUE(owner_id,id)` + índice único funcional `(owner_id, lower(name))`.
- **tasks**: `id`, `owner_id`, `objective_id bigint?` + `category_id bigint?`, `title`, `notes?`, `status`, `priority`, `due_on date?`, `completed_at?`, timestamps. FKs compuestas `(owner_id,objective_id)→objectives` y `(owner_id,category_id)→categories`, ambas `ON DELETE RESTRICT`. `UNIQUE(owner_id,id)`. CHECKs estado/prioridad y coherencia `completed_at`.
- **time_entries**: `id`, `owner_id`, `task_id?`, `objective_id?`, `entry_on date`, `minutes int`, `note?`. FKs compuestas `RESTRICT`; `CHECK(minutes>0)` + al menos un padre no nulo.
- **applications**: `id`, `owner_id`, `company_id bigint not null`, `job_title`, `job_url?`, `source?`, `location?`, `work_mode?`, `status`, `applied_on?`, `next_action?`, `next_action_due?`, `notes?`, timestamps. FK compuesta `(owner_id,company_id)→companies` **`ON DELETE RESTRICT`** (ADR-005). `UNIQUE(owner_id,id)`. Índices `(owner_id,status)`, `(owner_id,next_action_due)`.
- **application_events**: `id`, `owner_id`, `application_id not null`, `request_id uuid?`, `event_type`, `from_status?`, `to_status?`, `occurred_on timestamptz default now()`, `summary`, `details?`. FK compuesta `ON DELETE CASCADE`. UNIQUE parcial `(owner_id,request_id) WHERE request_id IS NOT NULL`. Índice `(application_id,occurred_on desc)`.
- **job_interviews**: `id`, `owner_id`, `application_id not null`, `scheduled_at`, `kind`, `interviewer?`, `link_or_place?`, `result?`, `notes?`. FK compuesta `ON DELETE CASCADE`.

## 3. RLS + GRANT (resumen aplicable)

RLS activa en las 9; policies `owner_id = (select auth.uid())` por operación/rol (`profiles`: `id = …`). Grants a `authenticated`: todo en dominio excepto `UPDATE(applications.status)` y excepto `UPDATE/DELETE` en events; nada a `anon`. Ver matriz completa en `docs/database/mvp-schema.md` §4–§5.

## 4. RPC `change_application_status` (misma migración, al final)

`public`, `SECURITY DEFINER`, `SET search_path=''`, `EXECUTE` solo a `authenticated` (revocado a `public`). Guarda NULL (`22004`) para `p_request_id/p_to_status/p_summary`; `p_details` opcional. Flujo: revalidar `request_id` (deduplicación, verificando misma application) → `SELECT … FOR UPDATE` con `owner_id` → validar transición → revalidar `request_id` tras el lock → `UPDATE + INSERT` atómicos. Policy INSERT de events exige `event_type <> 'status_change'`: solo la RPC (definer, bypassa RLS como propietaria) puede crearlos. Auditoría y dependencias por verificar en §5.

## 6. Correcciones B.1 (incluidas en el SQL aplicado)

- **H1**: UNIQUE-DDL con expresiones → índices únicos funcionales, misma semántica.
- **H2**: guardas NULL `22004`; idempotencia intacta (índice parcial solo indexa no-NULL).
- **H3**: `status_change` exclusivo de la RPC vía policy; `UPDATE/DELETE` en events siguen sin otorgarse.
- **profiles.id**: añadida FK a `auth."user"` según modelo aprobado (faltaba en el borrador).

## 7. Validación E2.6.2 (sin duplicar el test-plan)

Migración aplicada (`applied:1`, checksum verificado byte a byte contra el SQL auditado); 9 tablas + 42 constraints + 33 índices + 34 policies + RPC (`SECURITY DEFINER`, `search_path=''`, `EXECUTE` solo a `authenticated`) verificados por catálogo; D1 (2 usuarios, sesiones independientes, `auth.uid()` por sesión) y D2 (18/18) aprobados; `auth`/`amplify` intactos salvo el registro propio en `amplify.migrations`. Sin despliegue AWS.

## 8. Dependencias Better Auth (verificadas en checkpoint A, solo lectura)

1. `auth.uid()` existe, devuelve `text` (verificado en catálogo).
2. `auth."user"` con `id,name,email,emailVerified,createdAt` legibles (verificado en catálogo).
3. `auth.jwt()` existe, devuelve `jsonb` (claims sin inspeccionar: sin sesión de prueba en checkpoint A).
4. Migraciones corren como `amplify_admin` (no superuser), `search_path = "public, extensions"` (policies califican `auth.uid()`).
5. Timeout por rol Data API no medible sin sesión firmada (documentado 3s/8s/120s); RPC válida medida en 37 ms en D2.
