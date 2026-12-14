import { Link } from "react-router-dom";
import { Card } from "../../shared/components/Card";
import { Input } from "../../shared/components/Input";
import { Button } from "../../shared/components/Button";

export function ForgotPasswordPage() {
  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-4 py-12">
      <Card title="Recuperar contraseña" description="Te enviaremos un enlace de recuperación en E2.">
        <form className="grid gap-3" onSubmit={(e) => e.preventDefault()}>
          <Input label="Email" name="email" type="email" placeholder="tu@email.com" />
          <Button type="submit" disabled title="La autenticación real se conecta en E2">
            Enviar enlace
          </Button>
        </form>
        <div className="mt-4 text-sm">
          <Link className="text-slate-500 hover:underline" to="/login">
            Volver a entrar
          </Link>
        </div>
      </Card>
    </div>
  );
}
