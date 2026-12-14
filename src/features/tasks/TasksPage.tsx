import { Card } from "../../shared/components/Card";
import { EmptyState } from "../../shared/components/States";
import { Button } from "../../shared/components/Button";

export function TasksPage() {
  return (
    <Card
      title="Tareas"
      description="Organiza tu rutina diaria y semanal."
      action={<Button size="sm">Nueva tarea</Button>}
    >
      <EmptyState
        title="No hay tareas todavía"
        description="Crea la primera tarea para empezar a medir tu avance."
        action={<Button size="sm">Crear tarea</Button>}
      />
    </Card>
  );
}
