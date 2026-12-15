# ADR-005: borrado de empresas con RESTRICT

## Contexto

`applications.company_id` referencia a `companies`. Borrar una empresa con `CASCADE` eliminaría postulaciones y su historial automáticamente (decisión P1, E2.5.1).

## Decisión

`ON DELETE RESTRICT` en la FK compuesta `(owner_id, company_id)`. Con postulaciones relacionadas, el borrado se rechaza; no hay borrado automático de historial. Desvincular una empresa en el futuro será una operación explícita y transaccional que preserve `owner_id` e integridad referencial.

## Alternativas

- `CASCADE`: descartado (pérdida silenciosa de historial).

## Consecuencias

Borrar empresas exige cerrar o mover postulaciones primero; la app debe guiar ese flujo.

## Estado

Aceptada (E2.5.1). Pendiente de implementar en E2.6.
