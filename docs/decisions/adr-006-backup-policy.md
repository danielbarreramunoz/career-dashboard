# ADR-006: política inicial de backups

## Contexto

Plan Basic sin PITR fiable; los dumps no incluyen credenciales ni sesiones Better Auth (decisión P2, E2.5.1).

## Decisión

Dumps en carpeta local dedicada fuera del repo y excluida de Git; cifrado antes de salir de la carpeta temporal; passphrase solo en el gestor del usuario (nunca en scripts, config, `.env` ni repo); al menos una copia cifrada en medio externo independiente; prohibido cloud o almacenamiento pago sin autorización; restauración probada periódicamente en entorno local aislado con re-mapeo de `owner_id`; recuperación de cuentas auth por procedimiento separado (recreación + password reset).

## Alternativas

- Confiar en pausas/retención Basic: descartado (no es backup).
- Scripts automáticos ahora: diferido (no crear scripts en E2.5.1).

## Consecuencias

RPO = desde el último dump; procedimiento manual hasta automatizar.

## Estado

Aceptada (E2.5.1).
