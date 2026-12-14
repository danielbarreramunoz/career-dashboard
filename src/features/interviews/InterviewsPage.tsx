import { Card } from "../../shared/components/Card";
import { EmptyState } from "../../shared/components/States";

export function InterviewsPage() {
  return (
    <div className="grid gap-4">
      <Card title="Temas de estudio" description="Área, tema y nivel de confianza.">
        <EmptyState title="Sin temas" description="Define los temas a reforzar." />
      </Card>
      <Card title="Simulacros" description="Qué salió bien y qué mejorar.">
        <EmptyState title="Sin simulacros" description="Registra tu primera simulación." />
      </Card>
    </div>
  );
}
