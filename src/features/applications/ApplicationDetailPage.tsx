import { useParams } from "react-router-dom";
import { Card } from "../../shared/components/Card";

export function ApplicationDetailPage() {
  const { id } = useParams();
  return (
    <div className="grid gap-4">
      <Card title={`Postulación ${id ?? ""}`} description="Detalle, historial y entrevistas.">
        <p className="text-sm text-slate-500">El historial de eventos aparecerá aquí en E2.</p>
      </Card>
    </div>
  );
}
