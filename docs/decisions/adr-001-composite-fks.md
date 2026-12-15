# ADR-001: FKs compuestas por propietario

## Contexto

FKs simples (`hijo.padre_id → padre.id`) permiten referenciar filas de otro usuario aunque RLS filtre lecturas.

## Decisión

Todo padre privado expone `UNIQUE(owner_id, id)` y todo hijo referencia `(owner_id, padre_id)`. Postgres impide referencias cruzadas incluso para roles que bypasan RLS.

## Alternativas

- Solo RLS: descartada, no es integridad referencial.
- Checks en aplicación: descartada como única barrera (condiciones de carrera, múltiples clientes).

## Consecuencias

Un índice UNIQUE extra por padre. Relaciones opcionales usan `RESTRICT` + disociación transaccional (prohibido `ON DELETE SET NULL` declarativo sobre compuestas: anularía también `owner_id`).

## Estado

Aceptada (E0.5). Pendiente de implementar en E2.6.
