import type { BackendError } from "./backend.ts";

/**
 * Mensaje legible para un error del backend. El texto de duplicado lo
 * aporta cada módulo (solo las tablas con UNIQUE lo producen).
 */
export function backendErrorMessage(error: BackendError, duplicateText?: string): string {
  if (error.code === "BACKEND_NOT_CONFIGURED") {
    return "Backend no configurado: faltan las variables del backend.";
  }
  if (typeof error.status === "number" && error.status === 409) {
    return duplicateText ?? "Conflicto: el registro ya existe.";
  }
  return error.message || "No se pudo completar la operación. Reintenta.";
}
