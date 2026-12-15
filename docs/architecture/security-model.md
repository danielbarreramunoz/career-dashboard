# Security model

La URL del backend y la publishable key son públicas por diseño. Toda la seguridad de filas vive en PostgreSQL.

## Autenticación

- Better Auth gestionado, email+password, `disableSignUp: true` (registro cerrado) + 1 cuenta creada por admin.
- Sesión del SDK adjunta el token; la Data API ejecuta como `authenticated` y `auth.uid()` devuelve el id.

## Roles

| Credencial | Rol PG | RLS | Uso |
|---|---|---|---|
| Publishable key | `anon` | aplica | visitantes (sin grants en MVP) |
| Key + token usuario | `authenticated` | aplica | app |
| SigV4 + `amplifygen3:Connect` | `service_role` | **bypassa** | solo servidor |
| Conexión PG directa (`amplify_admin`) | owner | **bypassa** | solo máquina propia |

## Reglas RLS (patrón por tabla privada)

- `select/insert/update/delete … to authenticated using ((select auth.uid()) = owner_id)` (insert con `with check`, update con ambas).
- Sin grants a `anon` en MVP. Sin `USING(true)`, sin desactivar RLS.
- `application_events`: solo `SELECT,INSERT` (append-only; el borrado llega solo por `CASCADE` del padre).
- `applications.status`: sin `UPDATE` directo; solo vía RPC `change_application_status`.
- `profiles`: policies con `id = (select auth.uid())`, creado por upsert de la app al primer login.

## Riesgos principales

Ver `docs/database/mvp-schema.md` (idempotencia, condiciones de carrera, tokens `service_role`, key conflicts, nombres en errores) y checklist prod en la guía IAM de Amplify (`db lint --fail-on error`, test anon/segundo usuario, `trustedOrigins` mínimo).
