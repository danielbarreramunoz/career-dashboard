import { useState } from "react";
import type { FormEvent } from "react";
import { Input } from "../../shared/components/Input";
import { Select } from "../../shared/components/Select";
import { Button } from "../../shared/components/Button";
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  validateNewTask,
  type NewTaskErrors,
  type TaskPriority,
  type TaskStatus,
} from "../../lib/tasks";

export type TaskFormValues = {
  title: string;
  notes: string;
  priority: TaskPriority;
  due_on: string;
  status: TaskStatus;
};

export type TaskFormSubmit = {
  title: string;
  notes?: string;
  priority?: TaskPriority;
  due_on?: string;
  status?: TaskStatus;
};

/**
 * Formulario compartido de creación y edición. Sin `owner_id`: la propiedad
 * la fija PostgreSQL. Con `showStatus` incluye el selector de estado
 * (solo edición); en creación la tarea siempre empieza en `todo`.
 */
export function TaskForm({
  initial,
  showStatus,
  pending,
  submitLabel,
  serverError,
  onSubmit,
  onCancel,
}: {
  initial: TaskFormValues;
  showStatus: boolean;
  pending: boolean;
  submitLabel: string;
  serverError: string | null;
  onSubmit: (values: TaskFormSubmit) => void;
  onCancel?: () => void;
}) {
  const [form, setForm] = useState(initial);
  const [fieldErrors, setFieldErrors] = useState<NewTaskErrors>({});

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    const { values, errors } = validateNewTask({
      title: form.title,
      notes: form.notes,
      priority: form.priority,
      due_on: form.due_on,
      status: showStatus ? form.status : undefined,
    });
    setFieldErrors(errors);
    if (!values) return;
    onSubmit(values);
  }

  return (
    <form className="grid gap-3" onSubmit={(event) => void handleSubmit(event)}>
      <Input
        label="Título"
        name="title"
        type="text"
        placeholder="p. ej. Preparar entrevista"
        autoComplete="off"
        required
        value={form.title}
        onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
        error={fieldErrors.title}
      />
      <Input
        label="Notas (opcional)"
        name="notes"
        type="text"
        placeholder="p. ej. Repasar portfolio"
        autoComplete="off"
        value={form.notes}
        onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          label="Prioridad"
          name="priority"
          aria-label="Prioridad"
          value={form.priority}
          onChange={(event) => setForm((prev) => ({ ...prev, priority: event.target.value as TaskPriority }))}
        >
          <option value="low">{TASK_PRIORITY_LABELS.low}</option>
          <option value="med">{TASK_PRIORITY_LABELS.med}</option>
          <option value="high">{TASK_PRIORITY_LABELS.high}</option>
        </Select>
        {showStatus ? (
          <Select
            label="Estado"
            name="status"
            aria-label="Estado"
            value={form.status}
            onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value as TaskStatus }))}
          >
            <option value="todo">{TASK_STATUS_LABELS.todo}</option>
            <option value="doing">{TASK_STATUS_LABELS.doing}</option>
            <option value="done">{TASK_STATUS_LABELS.done}</option>
            <option value="cancelled">{TASK_STATUS_LABELS.cancelled}</option>
          </Select>
        ) : null}
      </div>
      {fieldErrors.priority ? <p className="text-sm text-red-600">{fieldErrors.priority}</p> : null}
      {fieldErrors.status ? <p className="text-sm text-red-600">{fieldErrors.status}</p> : null}
      <Input
        label="Vence el (opcional)"
        name="due_on"
        type="date"
        value={form.due_on}
        onChange={(event) => setForm((prev) => ({ ...prev, due_on: event.target.value }))}
        error={fieldErrors.due_on}
      />
      {serverError ? (
        <p role="alert" className="text-sm text-red-600">
          {serverError}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : submitLabel}
        </Button>
        {onCancel ? (
          <Button type="button" variant="secondary" disabled={pending} onClick={onCancel}>
            Cancelar
          </Button>
        ) : null}
      </div>
    </form>
  );
}
