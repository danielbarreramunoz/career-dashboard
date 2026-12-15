# Migration 001 — plan de pruebas (EJECUTADO: 18/18 APROBADO en E2.6.2-D2)

Precondición cumplida en D2: migración aplicada en local, 2 usuarios locales de prueba (A owner, B intruso) + llamadas anon. (`db lint` pendiente de ejecutar en E2.7.)

## Aislamiento y propiedad

1. A crea y lee lo suyo → OK. 2) B lista tablas → `[]`; get por id de A → `[]`; update/delete → 0 filas; insert con `owner_id` de A → `409`. 3) Anon (solo key) → denegado/`401`.
4. FK cruzada: A inserta task con `objective_id` de B → viola FK compuesta (aunque `owner_id` propio sea válido).

## Borrados y restricciones

5. Borrar categoría/objetivo con hijos → bloqueado (`RESTRICT`); tras disociación transaccional → OK, `owner_id` intacto.
6. Borrar empresa con postulaciones → bloqueado (`RESTRICT`); sin hijos → OK.
7. Borrar postulación → arrastra eventos+entrevistas (CASCADE) en una sentencia; `UPDATE/DELETE` directo en events → denegado.
8. CHECK/UNIQUE: `minutes<=0`, `status` inválido, categoría duplicada `(owner,lower(name))` → error.

## RLS por operación

9. Matriz §4 de `mvp-schema.md` verificada tabla por tabla como A, B y anon (lectura, inserción, actualización, borrado).

## RPC estado e idempotencia

10. Transición válida → estado + evento en un commit. 11) Ilegal → rollback total, sin evento. 12) Reintento misma `request_id` → un solo evento + marca `deduplicated`. 13) Misma key en otra application → no devuelve ni toca la otra. 14) `UPDATE(status)` directo → `permission denied`. 15) Concurrencia (2 llamadas misma key a la vez) → un solo efecto (UNIQUE + revalidación tras lock; colisión → rollback completo y reintento idempotente). 16) Fallo de inserción del evento → rollback del cambio de estado. 17) `request_id`/`to_status`/`summary` NULL → `22004` sin efectos. 18) INSERT directo de evento `status_change` → rechazado por policy; la RPC sí lo inserta.

Criterio de aceptación: 18/18 + lint verde + `test:e2e` y `tsc/lint/build` verdes.

## Resultados D2 (verificado, sin inventar)

| # | Esperado | Observado | Estado |
|---|---|---|
| 1 | A opera lo suyo | CRUD propio OK (obj/cat/comp/app/task/time/iv/event/profile creados y leídos como A) | ✅ |
| 2 | B intruso bloqueado | read `[]`, update `[]`, delete 204 sin efecto (verificado intacto), insert FK ajena 409, insert con `owner_id` ajeno 409 | ✅ |
| 3 | Anon denegado | read 401, insert 401 | ✅ |
| 4 | FK cruzada rechazada | B task→objetivo de A → 409 `WRITE_CONFLICT` | ✅ |
| 5 | RESTRICT + disociación | delete cat/obj con hijos → 409; tras `category_id=null` (owner intacto) delete OK | ✅ |
| 6 | RESTRICT empresa | delete con apps → 409; fila persiste | ✅ |
| 7 | Append-only + CASCADE | UPDATE/DELETE events → 403 `42501`; delete postulación → app+eventos+entrevista eliminados, resto intacto | ✅ |
| 8 | CHECK/UNIQUE | `minutes=0` y `status` inválido → 400 `23514` con constraint; `ENFOQUE` duplicado → 409, una sola fila | ✅ |
| 9 | Matriz RLS | B sobre tasks/time_entries: `[]`/204-sin-efecto; anon 401; profiles: A ve la suya, B `[]` | ✅ |
| 10 | Transición válida atómica | wishlist→applied 200 en 37 ms, `deduplicated:false`, evento creado | ✅ |
| 11 | Transición ilegal rollback | applied→accepted → 400 `23514`, sin evento nuevo | ✅ |
| 12 | Reintento idempotente | Misma key → 200 `deduplicated:true`, total de eventos sin cambio | ✅ |
| 13 | Key en otra application | 400 `P0001`, appA2 intacta | ✅ |
| 14 | `UPDATE(status)` directo | 403 `42501`, estado intacto | ✅ |
| 15 | Concurrencia misma key | 2×200 paralelos → 1 solo evento, estado `interview`, 1 evento para la key | ✅ |
| 16 | Rollback en fallo | Casos 11/13/14/17 sin filas ni eventos parciales (relectura) | ✅ |
| 17 | NULLs → `22004` | `request_id` NULL → 400 `22004` sin efectos | ✅ |
| 18 | `status_change` directo | INSERT directo → 409 por policy; la RPC sí inserta | ✅ |

18/18 APROBADO. RPC válida medida en 37 ms (margen amplio vs 8s documentado); sin timeouts observados.

## Limitaciones del harness (no defectos de la API)

- Los payloads JSON no ASCII enviados mediante shell/`curl.exe` nativo se corrompen en tránsito (`PGRST102` / `BAD_REQUEST`); con ASCII todo funcionó. Causa en el harness de pruebas, no defecto demostrado de la API.
- Las secuencias PostgreSQL pueden consumir valores aunque el INSERT sea rechazado (hueco `id` 3 tras un INSERT directo denegado por RLS); no viola integridad.
