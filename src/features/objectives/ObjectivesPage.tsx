import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Card } from "../../shared/components/Card";
import { EmptyState, ErrorState, LoadingState } from "../../shared/components/States";
import { Input } from "../../shared/components/Input";
import { Button } from "../../shared/components/Button";
import { useBackendClient } from "../../lib/backendContext.tsx";
import {
  sortObjectives,
  validateNewObjective,
  type NewObjectiveErrors,
  type ObjectiveRow,
} from "../../lib/objectives";
import { backendErrorMessage } from "../../lib/backendMessages.ts";
import type { BackendError } from "../../lib/backend.ts";

type LoadState =
  | { status: "loading" }
  | { status: "error"; error: BackendError }
  | { status: "ready" };

function toSpanishMessage(error: BackendError): string {
  return backendErrorMessage(error, "Ya existe un objetivo con esa clave.");
}

const EMPTY_FORM = { key: "", title: "", description: "", sort_order: "" };

export function ObjectivesPage() {
  const client = useBackendClient();
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
  const [rows, setRows] = useState<ObjectiveRow[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<NewObjectiveErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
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
      const result = await client.list<ObjectiveRow>("objectives", {
        orderBy: "sort_order",
        ascending: true,
      });
      if (!mountedRef.current) return;
      if (result.error) {
        setLoadState({ status: "error", error: result.error });
      } else {
        setRows(result.data ?? []);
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

  function setField(name: "key" | "title" | "description" | "sort_order", value: string) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (creating) return;
    const { values, errors } = validateNewObjective(form);
    setFieldErrors(errors);
    if (!values) return;
    setCreating(true);
    setSubmitError(null);
    // Sin `owner_id`: PostgreSQL lo fija con `default auth.uid()` + RLS.
    const result = await client.insert<ObjectiveRow>("objectives", { ...values });
    if (!mountedRef.current) return;
    setCreating(false);
    if (result.error) {
      setSubmitError(toSpanishMessage(result.error));
      return;
    }
    const created = result.data;
    if (created) {
      setRows((prev) => sortObjectives([...prev, created]));
      setLoadState({ status: "ready" });
    }
    setForm(EMPTY_FORM);
    setFieldErrors({});
  }

  return (
    <div className="grid gap-4">
      <Card title="Objetivos y prioridades" description="El orden define el enfoque semanal.">
        {loadState.status === "loading" ? (
          <LoadingState label="Cargando objetivos…" />
        ) : loadState.status === "error" ? (
          <ErrorState
            title="No se pudieron cargar los objetivos"
            description={toSpanishMessage(loadState.error)}
            onRetry={() => {
              setLoadState({ status: "loading" });
              void load();
            }}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            title="No hay objetivos todavía"
            description="Crea el primero con el formulario de abajo."
          />
        ) : (
          <ul className="divide-y divide-slate-200">
            {rows.map((o, i) => (
              <li key={o.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900">
                    {i + 1}. {o.title}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    Clave: {o.key}
                    {o.description ? ` · ${o.description}` : ""}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                  {o.is_active ? "Activo" : "Inactivo"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Nuevo objetivo" description="La propiedad se asigna automáticamente a tu usuario.">
        <form className="grid gap-3" onSubmit={(event) => void handleSubmit(event)}>
          <Input
            label="Clave"
            name="key"
            type="text"
            placeholder="p. ej. empleo"
            autoComplete="off"
            required
            value={form.key}
            onChange={(event) => setField("key", event.target.value)}
            error={fieldErrors.key}
          />
          <Input
            label="Título"
            name="title"
            type="text"
            placeholder="p. ej. Empleo"
            autoComplete="off"
            required
            value={form.title}
            onChange={(event) => setField("title", event.target.value)}
            error={fieldErrors.title}
          />
          <Input
            label="Descripción (opcional)"
            name="description"
            type="text"
            placeholder="p. ej. Foco semanal"
            autoComplete="off"
            value={form.description}
            onChange={(event) => setField("description", event.target.value)}
          />
          <Input
            label="Orden (opcional)"
            name="sort_order"
            type="text"
            inputMode="numeric"
            placeholder="0"
            autoComplete="off"
            value={form.sort_order}
            onChange={(event) => setField("sort_order", event.target.value)}
            error={fieldErrors.sort_order}
          />
          {submitError ? (
            <p role="alert" className="text-sm text-red-600">
              {submitError}
            </p>
          ) : null}
          <Button type="submit" disabled={creating}>
            {creating ? "Creando…" : "Crear objetivo"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
