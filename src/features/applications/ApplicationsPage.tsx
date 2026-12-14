import { Link } from "react-router-dom";
import { Card } from "../../shared/components/Card";
import { EmptyState } from "../../shared/components/States";
import { Button } from "../../shared/components/Button";

export function ApplicationsPage() {
  return (
    <Card
      title="Postulaciones"
      description="Empresas, cargos y seguimiento por estado."
      action={
        <Button size="sm" disabled title="Disponible en una próxima entrega (E2)">
          Nueva postulación
        </Button>
      }
    >
      <EmptyState
        title="Sin postulaciones"
        description="Registra tu primera postulación para llevar su historial."
        action={
          <Button size="sm">
            <Link to="/postulaciones/ejemplo">Ver ejemplo de detalle</Link>
          </Button>
        }
      />
      <p className="mt-3 text-xs text-slate-400">El registro de postulaciones estará disponible en E2.</p>
    </Card>
  );
}
