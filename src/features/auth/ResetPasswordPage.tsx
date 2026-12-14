import { Link } from "react-router-dom";
import { Card } from "../../shared/components/Card";
import { Input } from "../../shared/components/Input";
import { Button } from "../../shared/components/Button";

export function ResetPasswordPage() {
  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-4 py-12">
      <Card title="Nueva contraseña" description="Define tu nueva contraseña.">
        <form className="grid gap-3" onSubmit={(e) => e.preventDefault()}>
          <Input label="Nueva contraseña" name="newPassword" type="password" placeholder="••••••••" />
          <Button type="submit" disabled title="La autenticación real se conecta en E2">
            Guardar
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
