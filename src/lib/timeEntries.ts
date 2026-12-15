/** Dominio de registro de tiempo (`public.time_entries`, solo vía tareas). */

export type TimeEntryRow = {
  id: number;
  owner_id: string;
  task_id: number | null;
  objective_id: number | null;
  entry_on: string;
  minutes: number;
  note: string | null;
  created_at: string;
};

export type NewTimeEntryInput = {
  task_id: number;
  entry_on: string;
  minutes: number;
  note?: string;
};

export type NewTimeEntryErrors = {
  task_id?: string;
  entry_on?: string;
  minutes?: string;
};

function parseTaskId(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (trimmed === "") return undefined;
  const parsed = Number(trimmed);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

function parseMinutes(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (trimmed === "") return undefined;
  const parsed = Number(trimmed);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

/**
 * Valida contra el esquema real: tarea requerida (la propiedad la
 * garantiza RLS+FK, aquí solo presencia), `entry_on` fecha válida
 * obligatoria y `minutes` entero > 0 (`minutes > 0` en CHECK).
 */
export function validateNewTimeEntry(input: {
  task_id: string;
  entry_on: string;
  minutes: string;
  note?: string;
}): { values?: NewTimeEntryInput; errors: NewTimeEntryErrors } {
  const errors: NewTimeEntryErrors = {};
  const taskId = parseTaskId(input.task_id ?? "");
  if (taskId === undefined) errors.task_id = "Selecciona una tarea.";
  const rawDate = (input.entry_on ?? "").trim();
  let entryOn: string | undefined;
  if (rawDate === "") {
    errors.entry_on = "La fecha es obligatoria.";
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate) || Number.isNaN(Date.parse(rawDate))) {
    errors.entry_on = "Fecha no válida (AAAA-MM-DD).";
  } else {
    entryOn = rawDate;
  }
  const minutes = parseMinutes(input.minutes ?? "");
  if (minutes === undefined) errors.minutes = "Minutos debe ser un entero mayor a 0.";

  if (Object.keys(errors).length > 0 || taskId === undefined || entryOn === undefined || minutes === undefined) {
    return { errors };
  }
  const values: NewTimeEntryInput = { task_id: taskId, entry_on: entryOn, minutes };
  const note = (input.note ?? "").trim();
  if (note) values.note = note;
  return { values, errors };
}

/** Más recientes primero; desempate por id descendente. */
export function sortTimeEntries(rows: TimeEntryRow[]): TimeEntryRow[] {
  return [...rows].sort(
    (a, b) => b.entry_on.localeCompare(a.entry_on) || b.id - a.id,
  );
}

/** 90 -> "1 h 30 min"; 60 -> "1 h"; 45 -> "45 min". */
export function formatMinutes(total: number): string {
  if (!Number.isFinite(total) || total <= 0) return "0 min";
  const whole = Math.floor(total);
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;
  if (hours === 0) return `${rest} min`;
  if (rest === 0) return `${hours} h`;
  return `${hours} h ${rest} min`;
}
