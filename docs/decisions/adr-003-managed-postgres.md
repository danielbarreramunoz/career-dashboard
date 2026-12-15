# ADR-003: Postgres gestionado Gen 3, plan Basic

## Contexto

Se necesita PostgreSQL real con costo USD 0 y aislamiento multiusuario futuro.

## Decisión

Backend Amplify Gen 3 (Postgres 17 + Better Auth + Data API) en plan Basic, región `us-east-2`. Sin RDS propio, sin DynamoDB como store principal.

## Alternativas

- RDS propio (~$14/mes siempre encendido): descartado por costo.
- DynamoDB Gen 2: descartado (fricción en joins/historial, garantía fuera de la tabla).

## Consecuencias

Límites Basic: 100 BCU-h/backend, 1 GiB/rama, pausa tras 7 días sin uso o al agotar BCU, sin PITR fiable. Backups propios obligatorios.

## Estado

Aceptada (E0.3), disponibilidad `us-east-2` verificada en docs oficiales.
