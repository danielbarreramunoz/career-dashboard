export type ActiveObjective = {
  id: string;
  key: string;
  title: string;
};

export const DEFAULT_OBJECTIVES: ActiveObjective[] = [
  { id: "empleo", key: "empleo", title: "Empleo" },
  { id: "ingles", key: "ingles", title: "Inglés" },
  { id: "entrevistas", key: "entrevistas", title: "Entrevistas" },
  { id: "marketplace", key: "marketplace", title: "Marketplace" },
  { id: "rutina", key: "rutina", title: "Rutina" },
];

/**
 * Fila real de `public.objectives` (ver migración 001):
 * `id` identidad, `owner_id` con default `auth.uid()`, `key`/`title`
 * obligatorios, `description` opcional, `sort_order >= 0`, `is_active`.
 */
export type ObjectiveRow = {
  id: number;
  owner_id: string;
  key: string;
  title: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

/** Valores que el frontend puede enviar al crear (nunca `owner_id`). */
export type NewObjectiveInput = {
  key: string;
  title: string;
  description?: string;
  sort_order?: number;
};

export type NewObjectiveErrors = {
  key?: string;
  title?: string;
  sort_order?: string;
};

/**
 * Valida el formulario contra el esquema real (todo recortado):
 * `key`/`title` obligatorios, `sort_order` entero >= 0 si se indica.
 */
export function validateNewObjective(input: {
  key: string;
  title: string;
  description?: string;
  sort_order?: string;
}): { values?: NewObjectiveInput; errors: NewObjectiveErrors } {
  const errors: NewObjectiveErrors = {};
  const key = input.key.trim();
  const title = input.title.trim();
  if (!key) errors.key = "La clave es obligatoria.";
  if (!title) errors.title = "El título es obligatorio.";

  let sortOrder: number | undefined;
  const rawSort = (input.sort_order ?? "").trim();
  if (rawSort !== "") {
    const parsed = Number(rawSort);
    if (!Number.isInteger(parsed) || parsed < 0) {
      errors.sort_order = "El orden debe ser un entero mayor o igual a 0.";
    } else {
      sortOrder = parsed;
    }
  }

  if (Object.keys(errors).length > 0) return { errors };
  const values: NewObjectiveInput = { key, title };
  const description = (input.description ?? "").trim();
  if (description) values.description = description;
  if (sortOrder !== undefined) values.sort_order = sortOrder;
  return { values, errors };
}

export function sortObjectives(rows: ObjectiveRow[]): ObjectiveRow[] {
  return [...rows].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
}
