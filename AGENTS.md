# AGENTS.md — Instrucciones permanentes para agentes

Antes de trabajar en este repositorio:

1. Lee `MASTER_PLAN.md`, `ROADMAP.md` y `PROGRESS.md`.
2. Revisa los documentos técnicos relevantes al encargo (`docs/`).
3. Verifica el estado real con `git status` y leyendo archivos; no asumas que una decisión conversada ya está implementada.

## Reglas de trabajo

- Trabaja en lotes pequeños y enfocados; detente al completar el alcance autorizado.
- Verifica antes de modificar; revisa diffs antes de entregar.
- No inventes requisitos ni decisiones. Si falta información, regístrala como pendiente de confirmación.
- No modifiques otros repositorios (`arnes-agentico`, `marketplace-engineering` u otros).
- No instales dependencias sin necesidad justificada y autorización.
- No ejecutes comandos AWS que creen o modifiquen recursos sin autorización expresa.
- No ejecutes migraciones de forma improvisada; siguen el procedimiento de `docs/database/migrations.md`.
- Ejecuta pruebas y revisa diffs antes de entregar.
- No hagas commit ni push sin autorización expresa.

## Seguridad

- No expongas secretos ni copies sus valores a informes (ni `.secrets/*`, ni tokens, ni claves).
- Asume que `AMPLIFY_BACKEND_URL` y la publishable key son públicos por diseño; la seguridad vive en RLS.
- Nunca pongas credenciales AWS ni `amplifygen3:Connect` al alcance de código cliente.

## Informes

Al terminar cada tanda informa: archivos modificados, comandos ejecutados, resultados de validaciones, pendientes y bloqueos. Propone el siguiente paso mínimo sin iniciarlo.
