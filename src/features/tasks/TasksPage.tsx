import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Card } from "../../shared/components/Card";
import { EmptyState, ErrorState, LoadingState } from "../../shared/components/States";
import { Input } from "../../shared/components/Input";
import { Button } from "../../shared/components/Button";
import { Select } from "../../shared/components/Select";
import { useBackendClient } from "../../lib/backendContext.tsx";
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  buildTaskUpdate,
  sortTasks,
  taskToFormValues,
  type TaskCategoryRow,
  type TaskRow,
} from "../../lib/tasks";
import {
  formatMinutes,
  sortTimeEntries,
  validateNewTimeEntry,
  type NewTimeEntryErrors,
  type TimeEntryRow,
} from "../../lib/timeEntries";
import { TaskForm, type TaskFormSubmit } from "./TaskForm";
import { backendErrorMessage } from "../../lib/backendMessages.ts";
import type { BackendError } from "../../lib/backend.ts";

type LoadState =
  | { status: "loading" }
  | { status: "error"; error: BackendError }
  | { status: "ready" };

const EMPTY_FORM = { title: "", notes: "", priority: "med" as const, due_on: "", status: "todo" as const };

function todayISODate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function TasksPage() {
  const client = useBackendClient();
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
  const [rows, setRows] = useState<TaskRow[]>([]);
  const [categories, setCategories] = useState<Map<number, string>>(new Map());
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [entries, setEntries] = useState<TimeEntryRow[]>([]);
  const [timeForm, setTimeForm] = useState({ task_id: "", entry_on: todayISODate(), minutes: "", note: "" });
  const [timeFieldErrors, setTimeFieldErrors] = useState<NewTimeEntryErrors>({});
  const [timeSubmitError, setTimeSubmitError] = useState<string | null>(null);
  const [loggingTime, setLoggingTime] = useState(false);
  const mountedRef = useRef(true);
  const inflightRef = useRef<Promise<void> | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    if (inflightRef.current) {
      await inflightRef.current;
      return;
    }
    const task = (async () => {
      const [tasksResult, categoriesResult, entriesResult] = await Promise.all([
        client.list<TaskRow>("tasks", { orderBy: "id", ascending: true }),
        client.list<TaskCategoryRow>("task_categories", { orderBy: "id", ascending: true }),
        client.list<TimeEntryRow>("time_entries", { orderBy: "entry_on", ascending: false }),
      ]);
      if (!mountedRef.current) return;
      const error = tasksResult.error ?? categoriesResult.error ?? entriesResult.error;
      if (error) {
        setLoadState({ status: "error", error });
      } else {
        setRows(sortTasks(tasksResult.data ?? []));
        setCategories(new Map((categoriesResult.data ?? []).map((c) => [c.id, c.name])));
        setEntries(sortTimeEntries(entriesResult.data ?? []));
        setLoadState({ status: "ready" });
      }
    })();
    inflightRef.current = task;
    try {
      await task;
    } finally {
      inflightRef.current = null;
    }
  }, [client]);

  useEffect(() => {
    void load();
  }, [load]);

  function categoryName(id: number | null): string {
    if (id === null) return "Sin categoría";
    return categories.get(id) ?? "Sin categoría";
  }

  function taskTitle(id: number | null): string {
    if (id === null) return "—";
    return rows.find((r) => r.id === id)?.title ?? "—";
  }

  // Tarea efectiva: la elegida si sigue existiendo, si no la primera.
  // Se deriva durante el render (sin efectos) para no pelear con StrictMode.
  const effectiveTaskId =
    rows.some((r) => String(r.id) === timeForm.task_id) ? timeForm.task_id
    : rows.length > 0 ? String(rows[0].id)
    : "";

  async function handleCreate(values: TaskFormSubmit) {
    if (creating) return;
    setCreating(true);
    setSubmitError(null);
    // Sin `owner_id` (lo fija PostgreSQL), sin estado ni referencias:
    // el formulario de creación nunca los incluye y empiezan en `todo`.
    const result = await client.insert<TaskRow>("tasks", { ...values });
    if (!mountedRef.current) return;
    setCreating(false);
    if (result.error) {
      setSubmitError(backendErrorMessage(result.error));
      return;
    }
    const created = result.data;
    if (created) {
      setRows((prev) => sortTasks([...prev, created]));
      setLoadState({ status: "ready" });
    }
  }

  async function handleUpdate(id: number, values: TaskFormSubmit, original: TaskRow) {
    if (savingId !== null) return;
    setSavingId(id);
    setEditError(null);
    const result = await client.update<TaskRow>("tasks", id, buildTaskUpdate(values, original));
    if (!mountedRef.current) return;
    setSavingId(null);
    if (result.error) {
      setEditError(backendErrorMessage(result.error));
      return;
    }
    if (result.data) {
      const updated = result.data;
      setRows((prev) => sortTasks(prev.map((r) => (r.id === id ? updated : r))));
    }
    setEditingId(null);
  }

  async function handleLogTime(event: FormEvent) {
    event.preventDefault();
    if (loggingTime) return;
    const { values, errors } = validateNewTimeEntry({
      task_id: effectiveTaskId,
      entry_on: timeForm.entry_on,
      minutes: timeForm.minutes,
      note: timeForm.note,
    });
    setTimeFieldErrors(errors);
    if (!values) return;
    setLoggingTime(true);
    setTimeSubmitError(null);
    // Sin `owner_id` (lo fija PostgreSQL) y siempre con tarea propia:
    // el selector solo ofrece tareas del usuario y RLS+FK lo garantizan.
    const result = await client.insert<TimeEntryRow>("time_entries", { ...values });
    if (!mountedRef.current) return;
    setLoggingTime(false);
    if (result.error) {
      setTimeSubmitError(backendErrorMessage(result.error));
      return;
    }
    if (result.data) {
      const created = result.data;
      setEntries((prev) => sortTimeEntries([...prev, created]));
      setLoadState({ status: "ready" });
    }
    setTimeForm((prev) => ({ task_id: prev.task_id, entry_on: todayISODate(), minutes: "", note: "" }));
    setTimeFieldErrors({});
  }

  async function handleRemove(id: number) {
    if (deletingId !== null) return;
    setDeletingId(id);
    setDeleteError(null);
    const result = await client.remove("tasks", id);
    if (!mountedRef.current) return;
    setDeletingId(null);
    if (result.error) {
      // 409 aquí es típicamente RESTRICT por registros asociados (p. ej. tiempo).
      setDeleteError(
        backendErrorMessage(result.error, "No se puede eliminar: tiene registros asociados."),
      );
      return;
    }
    setRows((prev) => prev.filter((r) => r.id !== id));
    setConfirmingId(null);
  }

  return (
    <div className="grid gap-4">
      <Card title="Tareas" description="Organiza tu rutina diaria y semanal.">
        {loadState.status === "loading" ? (
          <LoadingState label="Cargando tareas…" />
        ) : loadState.status === "error" ? (
          <ErrorState
            title="No se pudieron cargar las tareas"
            description={backendErrorMessage(loadState.error)}
            onRetry={() => {
              setLoadState({ status: "loading" });
              void load();
            }}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            title="No hay tareas todavía"
            description="Crea la primera tarea para empezar a medir tu avance."
          />
        ) : (
          <ul className="divide-y divide-slate-200">
            {rows.map((t) => (
              <li key={t.id} className="flex flex-col gap-3 py-3">
                {editingId === t.id ? (
                  <TaskForm
                    initial={taskToFormValues(t)}
                    showStatus
                    pending={savingId === t.id}
                    submitLabel="Guardar"
                    serverError={editError}
                    onSubmit={(values) => void handleUpdate(t.id, values, t)}
                    onCancel={() => {
                      setEditingId(null);
                      setEditError(null);
                    }}
                  />
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900">{t.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {TASK_STATUS_LABELS[t.status]} · {categoryName(t.category_id)}
                        {t.due_on ? ` · Vence: ${t.due_on}` : ""}
                      </p>
                      {t.notes ? <p className="mt-0.5 truncate text-xs text-slate-500">{t.notes}</p> : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                        {TASK_PRIORITY_LABELS[t.priority]}
                      </span>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={deletingId === t.id}
                        onClick={() => {
                          setEditingId(t.id);
                          setEditError(null);
                        }}
                      >
                        Editar
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={deletingId === t.id}
                        onClick={() => {
                          setConfirmingId(t.id);
                          setDeleteError(null);
                        }}
                      >
                        Eliminar
                      </Button>
                    </div>
                  </div>
                )}
                {confirmingId === t.id && editingId !== t.id ? (
                  <div className="rounded-lg bg-slate-50 px-3 py-2 ring-1 ring-slate-200">
                    <p className="text-sm font-medium text-slate-900">¿Eliminar esta tarea?</p>
                    {deleteError ? (
                      <p role="alert" className="mt-1 text-sm text-red-600">
                        {deleteError}
                      </p>
                    ) : null}
                    <div className="mt-2 flex gap-2">
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={deletingId === t.id}
                        onClick={() => void handleRemove(t.id)}
                      >
                        {deletingId === t.id ? "Eliminando…" : "Confirmar"}
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={deletingId === t.id}
                        onClick={() => {
                          setConfirmingId(null);
                          setDeleteError(null);
                        }}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Nueva tarea" description="Empiezan como «Por hacer» con prioridad Media.">
        <TaskForm
          initial={EMPTY_FORM}
          showStatus={false}
          pending={creating}
          submitLabel="Crear tarea"
          serverError={submitError}
          onSubmit={(values) => void handleCreate(values)}
        />
      </Card>

      <Card title="Tiempo registrado" description="Minutos dedicados por tarea.">
        {loadState.status === "loading" ? (
          <LoadingState label="Cargando registros…" />
        ) : loadState.status === "error" ? (
          <ErrorState
            title="No se pudo cargar el tiempo registrado"
            description={backendErrorMessage(loadState.error)}
            onRetry={() => {
              setLoadState({ status: "loading" });
              void load();
            }}
          />
        ) : entries.length === 0 ? (
          <EmptyState
            title="Sin registros de tiempo"
            description="Registra minutos en una tarea para empezar a medir tu avance."
          />
        ) : (
          <ul className="divide-y divide-slate-200">
            {entries.map((e) => (
              <li key={e.id} className="flex items-start justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900">{taskTitle(e.task_id)}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {formatMinutes(e.minutes)} · {e.entry_on}
                  </p>
                  {e.note ? <p className="mt-0.5 truncate text-xs text-slate-500">{e.note}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Registrar tiempo" description="Asocia minutos a una de tus tareas.">
        {loadState.status === "loading" ? (
          <LoadingState label="Cargando tareas…" />
        ) : rows.length === 0 ? (
          <EmptyState
            title="Primero crea una tarea"
            description="El tiempo siempre se registra sobre una tarea propia."
          />
        ) : (
          <form className="grid gap-3" onSubmit={(event) => void handleLogTime(event)}>
            <Select
              label="Tarea"
              name="task_id"
              aria-label="Tarea"
              value={effectiveTaskId}
              onChange={(event) => setTimeForm((prev) => ({ ...prev, task_id: event.target.value }))}
            >
              {rows.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </Select>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Fecha"
                name="entry_on"
                type="date"
                value={timeForm.entry_on}
                onChange={(event) => setTimeForm((prev) => ({ ...prev, entry_on: event.target.value }))}
                error={timeFieldErrors.entry_on}
              />
              <Input
                label="Minutos"
                name="minutes"
                type="number"
                placeholder="30"
                value={timeForm.minutes}
                onChange={(event) => setTimeForm((prev) => ({ ...prev, minutes: event.target.value }))}
                error={timeFieldErrors.minutes}
              />
            </div>
            <Input
              label="Nota (opcional)"
              name="note"
              type="text"
              placeholder="p. ej. Enfoque profundo"
              autoComplete="off"
              value={timeForm.note}
              onChange={(event) => setTimeForm((prev) => ({ ...prev, note: event.target.value }))}
            />
            {timeSubmitError ? (
              <p role="alert" className="text-sm text-red-600">
                {timeSubmitError}
              </p>
            ) : null}
            <Button type="submit" disabled={loggingTime}>
              {loggingTime ? "Registrando…" : "Registrar tiempo"}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
