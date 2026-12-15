# ADR-004: sin NestJS inicial

## Contexto

La Data API + RLS ya resuelve el CRUD del MVP; un backend propio añadiría hosting, latencia y duplicación de auth.

## Decisión

Sin NestJS. Frontera en la interfaz `BackendClient`; la UI nunca importa el SDK. Servidor firmado solo si un caso lo exige (jobs, reportes >8s, orquestación S3/Bedrock).

## Alternativas

- NestJS desde el inicio: descartado (costo/complejidad injustificados).

## Consecuencias

Menor superficie; reevaluar si aparecen agregados pesados o programados.

## Estado

Aceptada (E0.4).
