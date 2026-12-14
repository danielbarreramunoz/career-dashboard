import { Card } from "../../shared/components/Card";
import { EmptyState } from "../../shared/components/States";

export function MarketplacePage() {
  return (
    <div className="grid gap-4">
      <Card title="Proyecto Marketplace" description="Hitos, tareas y aprendizajes.">
        <EmptyState title="Sin hitos" description="Define el primer hito del proyecto." />
      </Card>
    </div>
  );
}
