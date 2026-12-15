# MVP laboral — diseño SQL auditado (E2.5)

> **Propuesta de diseño NO ejecutada.** Sin migraciones, sin tablas, sin usuarios. Los bloques SQL son ilustrativos del diseño aprobado en E0.5/E0.6.

## 1. Diagrama ER (Mermaid)

```mermaid
erDiagram
    AUTH_USER ||--o{ PROFILES : "1:1 (id = user id)"
    AUTH_USER ||--o{ OBJECTIVES : owns
    AUTH_USER ||--o{ TASK_CATEGORIES : owns
    AUTH_USER ||--o{ COMPANIES : owns
    OBJECTIVES ||--o{ TASKS : "optional (SET NULL vía disociación)"
    TASK_CATEGORIES ||--o{ TASKS : "optional (SET NULL vía disociación)"
    TASKS ||--o{ TIME_ENTRIES : "optional"
    OBJECTIVES ||--o{ TIME_ENTRIES : "optional"
    COMPANIES ||--o{ APPLICATIONS : "RESTRICT"
    APPLICATIONS ||--o{ APPLICATION_EVENTS : "CASCADE append-only"
    APPLICATIONS ||--o{ JOB_INTERVIEWS : "CASCADE"
    OBJECTIVES {
        bigint id PK
        text owner_id FK
        text key
        text title
        int sort_order
        bool is_active
    }
    TASKS {
        bigint id PK
        text owner_id FK
        bigint objective_id FKopt
        bigint category_id FKopt
        text status
        text priority
        date due_on
    }
    TIME_ENTRIES {
        bigint id PK
        text owner_id FK
        bigint task_id FKopt
        bigint objective_id FKopt
        date entry_on
        int minutes
    }
    COMPANIES {
        bigint id PK
        text owner_id FK
        text name
    }
    APPLICATIONS {
        bigint id PK
        text owner_id FK
        bigint company_id FK
        text job_title
        text status
        date next_action_due
    }
    APPLICATION_EVENTS {
        bigint id PK
        text owner_id FK
        bigint application_id FK
        uuid request_id
        text event_type
    }
```

## 2. Tablas (conceptual)

| Tabla | Propósito | Claves / UNIQUE | CHECK principales |
|---|---|---|---|
| `profiles` | Perfil 1:1 (`id` = id auth) | `id PK = auth id` | — |
| `objectives` | Prioridades configurables | `UNIQUE(owner_id,id)`, `UNIQUE(owner_id,key)` | `sort_order>=0` |
| `task_categories` | Categorías libres | `UNIQUE(owner_id,id)`, `UNIQUE(owner_id,lower(name))` | — |
| `tasks` | Rutina | `UNIQUE(owner_id,id)` | `status∈{todo,doing,done,cancelled}`, `priority∈{low,med,high}`, `completed_at` solo si `done` |
| `time_entries` | Tiempo manual | — | `minutes>0`, task u objective no nulo |
| `companies` | Empresas | `UNIQUE(owner_id,id)`, `UNIQUE(owner_id,lower(name))` | — |
| `applications` | Postulaciones | `UNIQUE(owner_id,id)` | `status∈{wishlist,applied,screening,interview,offer,rejected,withdrawn,accepted}` |
| `application_events` | Historial inmutable | `UNIQUE(owner_id,id)`, parcial `UNIQUE(owner_id,request_id) WHERE request_id IS NOT NULL` | `event_type∈{status_change,note,contact,interview,followup,other}` |
| `job_interviews` | Entrevistas por postulación | — | — |

Todas las privadas: `owner_id text not null default auth.uid() references auth."user"(id) on delete cascade` (+índice).

## 3. Matriz de relaciones (FKs compuestas)

| Hijo → Padre | Columnas | ON DELETE | Notas |
|---|---|---|---|
| `tasks → objectives` | `(owner_id,objective_id)→(owner_id,id)` | `RESTRICT` | disociación transaccional previa |
| `tasks → task_categories` | `(owner_id,category_id)→(…)` | `RESTRICT` | idem |
| `time_entries → tasks` / `→ objectives` | compuestas | `RESTRICT` / `SET NULL` solo vía disociación | nunca declarativo sobre compuesta |
| `applications → companies` | `(owner_id,company_id)→(…)` | `RESTRICT` | decidido ADR-005: sin cascada; desvinculación explícita transaccional |
| `application_events → applications` | compuesta | `CASCADE` | base del append-only |
| `job_interviews → applications` | compuesta | `CASCADE` | — |
| `profiles → auth."user"` | `id` | `CASCADE` | coherencia auth↔perfil |

## 4. Matriz RLS (`to authenticated`, `o = owner_id`, `u = (select auth.uid())`)

| Tabla | SELECT USING | INSERT WITH CHECK | UPDATE USING + WITH CHECK | DELETE USING |
|---|---|---|---|---|
| `objectives/categories/tasks`/`companies`/`applications`/`job_interviews`/`time_entries` | `o = u` | `o = u` | `o = u` / `o = u` | `o = u` |
| `application_events` | `o = u` | `o = u` | — (sin grant) | — (solo CASCADE) |
| `profiles` | `id = u` | `id = u` | `id = u` | `id = u` |

## 5. Matriz GRANT (`to authenticated`; `anon` sin grants)

| Tabla | SELECT | INSERT | UPDATE | DELETE | Notas |
|---|---|---|---|---|---|
| Dominio general | ✓ | ✓ | ✓ excepto `applications.status` | ✓ | status solo vía RPC |
| `application_events` | ✓ | ✓ | — | — | append-only |
| `profiles` | ✓ propio | ✓ propio | ✓ propio | ✓ propio |  |

## 6. Índices y consultas esperadas

`owner_id` en todas; `(owner_id,status)` y `(owner_id,next_action_due)` en applications; `(owner_id,due_on)` en tasks; `(application_id,occurred_on desc)` en events; `(owner_id,entry_on desc)` en time_entries; `request_id` parcial. Consultas: Hoy (tasks + next_action_due), por estado, tiempo 7d por objetivo — todas acotadas (<8s Data API, <1000 filas).

## 7. Operaciones transaccionales (propuesta, no ejecutada)

- **RPC `change_application_status(p_application_id, p_to_status, p_summary, p_details, p_request_id)`** (`SECURITY DEFINER`, `search_path=''`, `EXECUTE` solo `authenticated`): 1) si existe evento `(owner,request_id)` → devolver estado actual (`deduplicated`, verificando que pertenece a la misma application); 2) `SELECT … FOR UPDATE` con `owner_id=u` (inexistente → error genérico); 3) validar transición; 4) revalidar `request_id` tras el bloqueo (carrera); 5) `UPDATE + INSERT` en una transacción.
- **Borrado postulación**: `DELETE` directo con RLS + `CASCADE` (atómico, una sentencia).
- **Disociación + borrado de padre opcional**: transacción `UPDATE hijos SET fk=NULL WHERE owner=u AND fk=Y` + `DELETE padre`; `RESTRICT` bloquea olvidos.
- **Directo por Data API**: todo el CRUD salvo cambio de estado (y disociaciones, que usan RPC/patrón anterior).

## 8. Casos de prueba multiusuario (E2.6)

1. Owner CRUD propio OK. 2) Segundo usuario: `[]`/0 filas, insert con `owner_id` ajeno → `409`. 3) Anon: denegado. 4) FK cruzada (`objective_id` de B con `owner_id` de A) → viola FK. 5) Transición ilegal → rollback sin evento. 6) Reintento misma `request_id` → un solo evento, `deduplicated`. 7) Key de otra application → no devuelve ni toca esa application. 8) `UPDATE(status)` directo → `permission denied`. 9) `UPDATE/DELETE` en events → denegado; `DELETE application` arrastra historial. 10) `db lint --fail-on error` verde.

## 9. Riesgos y pendientes de confirmación

- R1: `CASCADE` + RLS en hijo: verificar en E2.6 que el borrado padre no exige policy en hijo (diseño lo asume).
- R2: PG `MATCH SIMPLE`: columnas NULL eximen la FK — correcto para opcionales, auditar que ningún `owner_id` quede NULL (es `NOT NULL`).
- R3: key conflicts (`409`) y nombres en errores revelan existencia — mitigado con `gen_random_uuid` y sin grants en PK (verificar en PG real).
- P1: cerrada en E2.5.1 → ADR-005 (`RESTRICT`, MASTER_PLAN §11).
- P2: cerrada en E2.5.1 → ADR-006 (política inicial, MASTER_PLAN §9).
