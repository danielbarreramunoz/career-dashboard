import { Card } from "../../shared/components/Card";
import { EmptyState } from "../../shared/components/States";

export function EnglishPage() {
  return (
    <div className="grid gap-4">
      <Card title="Sesiones de inglés" description="Fecha, minutos, tipo y puntaje.">
        <EmptyState title="Sin sesiones" description="Registra tu primera sesión de estudio." />
      </Card>
      <Card title="Vocabulario" description="Términos y repaso.">
        <EmptyState title="Sin vocabulario" description="Agrega tus primeros términos." />
      </Card>
    </div>
  );
}
