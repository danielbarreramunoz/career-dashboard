/** Dominio de tareas: refleja `public.tasks` y `public.task_categories`. */

export type TaskStatus = "todo" | "doing" | "done" | "cancelled";
export type TaskPriority = "low" | "med" | "high";

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "Por hacer",
  doing: "En curso",
  done: "Hecha",
  cancelled: "Cancelada",
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Baja",
  med: "Media",
  high: "Alta",
};

export type TaskRow = {
  id: number;
  owner_id: string;
  objective_id: number | null;
  category_id: number | null;
  title: string;
  notes: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_on: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type TaskCategoryRow = {
  id: number;
  name: string;
};

/**
 * Valores que el frontend puede enviar al crear. Sin `owner_id` (lo fija
 * PostgreSQL), sin `status` (empieza en `todo`) y sin referencias: las
 * categorías y objetivos se vincularán cuando tengan su propio flujo.
 */
export type NewTaskInput = {
  title: string;
  notes?: string;
  priority?: TaskPriority;
  due_on?: string;
};

export type NewTaskErrors = {
  title?: string;
  priority?: string;
  due_on?: string;
  status?: string;
};

function isTaskStatus(value: string): value is TaskStatus {
  return value === "todo" || value === "doing" || value === "done" || value === "cancelled";
}

function isTaskPriority(value: string): value is TaskPriority {
  return value === "low" || value === "med" || value === "high";
}

/**
 * Valida contra el esquema real: `title` obligatorio, `priority` dentro
 * del CHECK, `due_on` fecha AAAA-MM-DD válida si se indica y `status`
 * dentro del CHECK cuando se proporciona (edición; en creación se omite
 * y la fila empieza en `todo`).
 */
export function validateNewTask(input: {
  title: string;
  notes?: string;
  priority?: string;
  due_on?: string;
  status?: string;
}): { values?: NewTaskInput & { status?: TaskStatus }; errors: NewTaskErrors } {
  const errors: NewTaskErrors = {};
  const title = input.title.trim();
  if (!title) errors.title = "El título es obligatorio.";

  let priority: TaskPriority | undefined;
  const rawPriority = (input.priority ?? "").trim();
  if (rawPriority !== "") {
    if (isTaskPriority(rawPriority)) priority = rawPriority;
    else errors.priority = "Prioridad no válida.";
  }

  let dueOn: string | undefined;
  const rawDue = (input.due_on ?? "").trim();
  if (rawDue !== "") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDue) || Number.isNaN(Date.parse(rawDue))) {
      dueOn = undefined;
      errors.due_on = "Fecha no válida (AAAA-MM-DD).";
    } else {
      dueOn = rawDue;
    }
  }

  let status: TaskStatus | undefined;
  const rawStatus = (input.status ?? "").trim();
  if (rawStatus !== "") {
    if (isTaskStatus(rawStatus)) status = rawStatus;
    else errors.status = "Estado no válido.";
  }

  if (Object.keys(errors).length > 0) return { errors };
  const values: NewTaskInput & { status?: TaskStatus } = { title };
  const notes = (input.notes ?? "").trim();
  if (notes) values.notes = notes;
  if (priority) values.priority = priority;
  if (dueOn) values.due_on = dueOn;
  if (status) values.status = status;
  return { values, errors };
}

/** Valores editables (nunca `owner_id`: la propiedad la fija PostgreSQL). */
export type EditableTaskValues = {
  title: string;
  notes?: string;
  priority?: TaskPriority;
  due_on?: string;
  status?: TaskStatus;
};

/**
 * Prepara el payload de `update` cumpliendo el CHECK de coherencia:
 * pasar a `done` fija `completed_at`, salir de `done` lo anula y
 * seguir en `done` conserva el existente. Todo lo demás se envía tal cual
 * (sin `owner_id`).
 */
export function buildTaskUpdate(
  values: EditableTaskValues,
  original: Pick<TaskRow, "status" | "completed_at">,
): Record<string, unknown> {
  const nextStatus = values.status ?? original.status;
  let completedAt: string | null;
  if (nextStatus === "done" && original.status !== "done") {
    completedAt = new Date().toISOString();
  } else if (nextStatus !== "done") {
    completedAt = null;
  } else {
    completedAt = original.completed_at;
  }
  return {
    title: values.title,
    notes: values.notes ?? null,
    priority: values.priority ?? "med",
    due_on: values.due_on ?? null,
    status: nextStatus,
    completed_at: completedAt,
  };
}

const STATUS_RANK: Record<TaskStatus, number> = {
  todo: 0,
  doing: 1,
  done: 2,
  cancelled: 3,
};

export function taskToFormValues(row: TaskRow): {
  title: string;
  notes: string;
  priority: TaskPriority;
  due_on: string;
  status: TaskStatus;
} {
  return {
    title: row.title,
    notes: row.notes ?? "",
    priority: row.priority,
    due_on: row.due_on ?? "",
    status: row.status,
  };
}

/** Activas primero, luego vencimiento (nulas al final) y desempate por id. */
export function sortTasks(rows: TaskRow[]): TaskRow[] {
  return [...rows].sort(
    (a, b) =>
      STATUS_RANK[a.status] - STATUS_RANK[b.status] ||
      (a.due_on === null ? 1 : 0) - (b.due_on === null ? 1 : 0) ||
      (a.due_on ?? "").localeCompare(b.due_on ?? "") ||
      a.id - b.id,
  );
}
