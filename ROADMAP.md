# ROADMAP.md — Career Dashboard

## E0 — Diseño y arquitectura — CERRADA

Reconocimiento (E0.1/E0.2), validación Amplify Gen 3 en `us-east-2` con plan Basic $0 (E0.3), diseño funcional y modelo (E0.4), ajustes de integridad/alcance/backups (E0.5) y cierres idempotencia/coherencia/recuperación auth (E0.6).

## E1 — Scaffold y frontend — PUBLICADA (`ca5107f` + lote E1.2–E1.4)

- E1.1: Vite + React + TS + Tailwind v4 + Router, layout responsive, componentes base, `BackendClient` stub.
- E1.1-G: repo público creado.
- E1.2: Playwright + Chromium, 55 pruebas (11 rutas × 5 viewports).
- E1.3: auditoría visual/funcional (H1–H5).
- E1.4: nav móvil completa, CTAs deshabilitados, skip-link. Suite 60/60.

## E2 — Backend, base de datos y autenticación — EN CURSO

| Entrega | Alcance | Estado |
|---|---|---|
| E2.1 | Reconocimiento entorno + docs Gen 3 | Hecho (Docker presente, AWS CLI ausente entonces) |
| E2.2 | AWS CLI v2 + Docker daemon operativos | Hecho |
| E2.3 | `local init --type fullstack` (archivos, sin commit) | Hecho, pendiente publicar |
| E2.4 | `local run` + verificación servicios (PG 17.12, healthy) | Hecho, runtime arriba |
| E2.5 | Docs permanentes + diseño SQL MVP | Hecho |
| E2.6.1 | Preparación y auditoría de migración (diseño + plan, sin ejecutar) | Hecho |
| E2.6.2 | Aplicar migración 001 + usuarios locales + 18 casos Data API | Completada (18/18, solo local) |
| E2.7 | Frontend conectado al backend local: adaptador real, login/sesión + sync cross-tab, rutas protegidas, objetivos + tareas (CRUD) + tiempo con RLS, E2E 125/125 | Completada (E2.7.3 adaptador · E2.7.4 login/sesión/RequireAuth · E2.7.5 auditoría · E2.7.6 tareas lectura/creación · E2.7.7 tareas edición/eliminación · E2.7.8 tiempo · E2.7.9 auditoría integral, pendiente publicar) |

No se marca etapa como completada solo por existir diseño: E2 cierra cuando el MVP laboral lea/escriba contra el backend local con RLS verde. Migración 001 existe en `migrations/` y está aplicada (`amplify.migrations` la registra como `applied`).

## E3 — MVP laboral (según §7 MASTER_PLAN)

Tareas + tiempo, postulaciones + historial + entrevistas laborales, dashboard conectado.

## E4 — Inglés + entrevistas técnicas

Sesiones, vocabulario, temas, simulacros (migración aditiva).

## E5 — Marketplace Engineering

Proyecto, hitos, tareas, aprendizajes (migración aditiva).

## E6+ — Endurecimiento y producción

Checklist prod, backups verificados, deploy `preview`/`production`, monitoreo de uso Basic, historial/estadísticas avanzadas.
