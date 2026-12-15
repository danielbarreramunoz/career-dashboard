import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Card } from "../../shared/components/Card";
import { Input } from "../../shared/components/Input";
import { Button } from "../../shared/components/Button";
import { useAuth } from "../../lib/authContext.tsx";
import type { BackendError } from "../../lib/backend.ts";

function toSpanishMessage(error: BackendError): string {
  if (error.code === "BACKEND_NOT_CONFIGURED" || error.code === "AUTH_UNAVAILABLE") {
    return "Autenticación no disponible: falta configuración del backend.";
  }
  if (error.code === "AUTH_NO_SESSION") {
    return "Inicio de sesión incompleto: se requiere un paso adicional de verificación.";
  }
  if (/invalid|credential|password|incorrect|not found|no existe/i.test(`${error.code} ${error.message}`)) {
    return "Email o contraseña incorrectos.";
  }
  return error.message || "No se pudo iniciar sesión. Reintenta.";
}

export function LoginPage() {
  const { status, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (status === "authenticated") {
    return <Navigate to={from} replace />;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setFormError(null);
    const result = await signIn(email.trim(), password);
    setPending(false);
    if (result.error) {
      setFormError(toSpanishMessage(result.error));
    } else {
      navigate(from, { replace: true });
    }
  }

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-4 py-12">
      <Card title="Career Dashboard" description="Inicia sesión para continuar.">
        <form className="grid gap-3" onSubmit={(event) => void handleSubmit(event)}>
          <Input
            label="Email"
            name="email"
            type="email"
            placeholder="tu@email.com"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <Input
            label="Contraseña"
            name="password"
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {formError ? (
            <p role="alert" className="text-sm text-red-600">
              {formError}
            </p>
          ) : null}
          <Button type="submit" disabled={pending || status === "loading"}>
            {pending ? "Entrando…" : "Entrar"}
          </Button>
        </form>
        <div className="mt-4 flex justify-between text-sm">
          <Link className="text-indigo-600 hover:underline" to="/forgot-password">
            ¿Olvidaste tu contraseña?
          </Link>
          <Link className="text-slate-500 hover:underline" to="/">
            Volver
          </Link>
        </div>
      </Card>
    </div>
  );
}
