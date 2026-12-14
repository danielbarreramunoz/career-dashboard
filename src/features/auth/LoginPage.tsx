import { Link } from "react-router-dom";
import { Card } from "../../shared/components/Card";
import { Input } from "../../shared/components/Input";
import { Button } from "../../shared/components/Button";

export function LoginPage() {
  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-4 py-12">
      <Card title="Career Dashboard" description="La autenticación real se conecta en E2.">
        <form className="grid gap-3" onSubmit={(e) => e.preventDefault()}>
          <Input label="Email" name="email" type="email" placeholder="tu@email.com" autoComplete="email" />
          <Input label="Contraseña" name="password" type="password" placeholder="••••••••" autoComplete="current-password" />
          <Button type="submit" disabled title="La autenticación real se conecta en E2">
            Entrar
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
