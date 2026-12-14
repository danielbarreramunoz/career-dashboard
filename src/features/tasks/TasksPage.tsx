import { Card } from "../../shared/components/Card";
import { EmptyState } from "../../shared/components/States";
import { Button } from "../../shared/components/Button";

export function TasksPage() {
  return (
    <Card
      title="Tareas"
      description="Organiza tu rutina diaria y semanal."
      action={
        <Button size="sm" disabled title="Disponible en una próxima entrega (E2)">
          Nueva tarea
        </Button>
      }
    >
      <EmptyState
        title="No hay tareas todavía"
        description="Crea la primera tarea para empezar a medir tu avance."
        action={
          <Button size="sm" disabled title="Disponible en una próxima entrega (E2)">
            Crear tarea
          </Button>
        }
      />
      <p className="mt-3 text-xs text-slate-400">La creación de tareas estará disponible en E2.</p>
    </Card>
  );
}
