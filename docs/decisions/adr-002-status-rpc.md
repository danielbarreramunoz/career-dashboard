# ADR-002: historial append-only + RPC idempotente

## Contexto

Cambiar `applications.status` e insertar `application_events` en dos llamadas Data API puede dejar estado sin evento o viceversa.

## Decisión

- `application_events` sin `UPDATE/DELETE` para la app; borrado solo por `CASCADE` del padre.
- Sin `UPDATE(status)` directo; vía RPC `SECURITY DEFINER change_application_status(...)` que en una transacción valida propiedad (`SELECT … FOR UPDATE`), transición, inserta evento y actualiza estado.
- Idempotencia persistente: `request_id uuid` + índice parcial `UNIQUE(owner_id, request_id)`; revalidación tras el bloqueo; una key nunca devuelve datos de otra application.

## Alternativas

- Trigger auto-historial: descartado como principal (ruido/duplicados, no transporta nota del usuario).
- Doble llamada cliente: descartada (no atómica).

## Consecuencias

Lógica de transición versionada en una función; tests de reintento y carrera requeridos.

## Estado

Aceptada (E0.6). Pendiente de implementar en E2.6.
