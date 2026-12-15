import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "../lib/authContext.tsx";
import { resolveAuthGate } from "../lib/authGate.ts";
import { ErrorState, LoadingState } from "../shared/components/States.tsx";

/**
 * Protege rutas privadas. Durante `loading` no renderiza contenido
 * privado; en anónimo o sesión muerta redirige a `/login` conservando
 * la ruta original (`state.from`); ante un error recuperable (red)
 * ofrece reintentar sin perder la ruta.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status, error, refresh } = useAuth();
  const location = useLocation();
  const gate = resolveAuthGate(status, error);

  if (gate === "loading") {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <LoadingState label="Verificando sesión…" />
      </div>
    );
  }

  if (gate === "allow") {
    return <>{children}</>;
  }

  if (gate === "retry") {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <ErrorState
          title="No se pudo verificar la sesión"
          description={error?.message ?? "Error de red. Reintenta la operación."}
          onRetry={() => void refresh()}
        />
      </div>
    );
  }

  return <Navigate to="/login" replace state={{ from: location }} />;
}
