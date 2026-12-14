import { Card } from "../../shared/components/Card";
import { EmptyState } from "../../shared/components/States";

export function DashboardPage() {
  return (
    <div className="grid gap-4">
      <Card title="Hoy" description="Tareas y próximas acciones. Se conectará a datos en E2.">
        <EmptyState
          title="Sin actividad por hoy"
          description="Cuando existan tareas y postulaciones, aquí verás el resumen diario."
        />
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Postulaciones por estado" description="Conteo por estado.">
          <p className="text-sm text-slate-500">Pendiente de backend.</p>
        </Card>
        <Card title="Tiempo por objetivo · 7 días" description="Minutos registrados.">
          <p className="text-sm text-slate-500">Pendiente de backend.</p>
        </Card>
      </div>
    </div>
  );
}
