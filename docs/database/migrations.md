# Migrations

## Cómo funcionan en Gen 3

Tablas y políticas se definen como SQL en `migrations/*.sql`. Cada deploy y cada `local run` aplican las pendientes en orden. **Una migración aplicada jamás se edita**: los cambios van en una nueva migración.

## Procedimiento obligatorio

1. `aws amplifygen3 db dump` + conteos por tabla **antes** de migraciones riesgosas (política ADR-006: carpeta local dedicada fuera del repo y excluida de Git, cifrado antes de salir de la carpeta temporal, passphrase solo en gestor del usuario, copia externa independiente, sin cloud de pago).
2. Escribir la migración (una preocupación por archivo; tablas + grants + policies + índices juntos).
3. `local run` la aplica; verificar con `local db lint --fail-on error`.
4. Tests: owner ve lo suyo, segundo usuario no ve nada, anon denegado; caso FK cruzada por `owner_id` debe fallar.
5. `test:e2e` + `tsc/lint/build` verdes antes de publicar.

## Convenciones

- Nombres `YYYYMMDDHHMMSS_descripcion.sql` (los genera `local migration create`).
- Todo objeto en `public` salvo helpers `SECURITY DEFINER` (en schema propio, `search_path=''`).
- `owner_id text not null default auth.uid()`, FKs compuestas, `RESTRICT` en opcionales, `CASCADE` en dependientes, eventos sin `UPDATE/DELETE`.
- Este documento y `docs/database/mvp-schema.md` contienen **diseño y ejemplos**, no migraciones ejecutables.
