/// <reference types="node" />
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  buildTaskUpdate,
  sortTasks,
  validateNewTask,
  type TaskRow,
} from "./tasks.ts";
import { backendErrorMessage } from "./backendMessages.ts";

/**
 * Lógica pura de tareas (sin red ni React).
 * Se ejecuta con: `node --test src/lib/tasks.test.ts`
 */

function row(overrides: Partial<TaskRow> & { id: number }): TaskRow {
  return {
    owner_id: "owner-1",
    objective_id: null,
    category_id: null,
    title: `T${overrides.id}`,
    notes: null,
    status: "todo",
    priority: "med",
    due_on: null,
    completed_at: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

void describe("validateNewTask", () => {
  void it("acepta título recortado y omite opcionales vacíos", () => {
    const result = validateNewTask({ title: "  Llamar  ", notes: "  ", priority: "", due_on: "" });
    assert.deepEqual(result.errors, {});
    assert.deepEqual(result.values, { title: "Llamar" });
  });

  void it("exige título no vacío", () => {
    const result = validateNewTask({ title: "   " });
    assert.equal(result.values, undefined);
    assert.deepEqual(result.errors, { title: "El título es obligatorio." });
  });

  void it("acepta prioridad y fecha válidas", () => {
    const result = validateNewTask({ title: "t", priority: "high", due_on: "2026-12-31" });
    assert.deepEqual(result.errors, {});
    assert.deepEqual(result.values, { title: "t", priority: "high", due_on: "2026-12-31" });
  });

  void it("rechaza prioridad fuera del CHECK", () => {
    const result = validateNewTask({ title: "t", priority: "urgent" });
    assert.equal(result.values, undefined);
    assert.equal(result.errors.priority, "Prioridad no válida.");
  });

  void it("rechaza fechas inválidas", () => {
    for (const bad of ["31/12/2026", "2026-13-01", "ayer", "2026-12-32"]) {
      const result = validateNewTask({ title: "t", due_on: bad });
      assert.equal(result.values, undefined, bad);
      assert.equal(result.errors.due_on, "Fecha no válida (AAAA-MM-DD).", bad);
    }
  });
});

void describe("validateNewTask con estado (edición)", () => {
  void it("acepta estado válido y lo refleja en values", () => {
    const result = validateNewTask({ title: "t", status: "doing" });
    assert.deepEqual(result.errors, {});
    assert.equal(result.values?.status, "doing");
  });

  void it("omite el estado ausente (creación)", () => {
    const result = validateNewTask({ title: "t" });
    assert.deepEqual(result.errors, {});
    assert.equal("status" in (result.values ?? {}), false);
  });

  void it("rechaza estado fuera del CHECK", () => {
    const result = validateNewTask({ title: "t", status: "archived" });
    assert.equal(result.values, undefined);
    assert.equal(result.errors.status, "Estado no válido.");
  });
});

void describe("buildTaskUpdate", () => {
  void it("todo→done fija completed_at sin tocar identidad", () => {
    const payload = buildTaskUpdate(
      { title: "t", notes: "n", priority: "high", due_on: "2026-12-31", status: "done" },
      { status: "todo", completed_at: null },
    );
    assert.equal(payload.title, "t");
    assert.equal(payload.notes, "n");
    assert.equal(payload.priority, "high");
    assert.equal(payload.due_on, "2026-12-31");
    assert.equal(payload.status, "done");
    assert.equal(typeof payload.completed_at, "string");
    assert.ok(!Number.isNaN(Date.parse(payload.completed_at as string)));
    assert.equal("owner_id" in payload, false);
  });

  void it("done→todo anula completed_at y limpiar notas envía null", () => {
    const payload = buildTaskUpdate(
      { title: "t", status: "todo" },
      { status: "done", completed_at: "2026-01-01T00:00:00Z" },
    );
    assert.equal(payload.completed_at, null);
    assert.equal(payload.notes, null);
    assert.equal(payload.due_on, null);
  });

  void it("seguir en done conserva completed_at y respeta valores parciales", () => {
    const payload = buildTaskUpdate({ title: "t" }, { status: "doing", completed_at: null });
    assert.equal(payload.status, "doing");
    assert.equal(payload.priority, "med");
    assert.equal(payload.completed_at, null);
    const kept = buildTaskUpdate({ title: "t", status: "done" }, { status: "done", completed_at: "2026-01-01T00:00:00Z" });
    assert.equal(kept.completed_at, "2026-01-01T00:00:00Z");
  });
});

void describe("sortTasks", () => {
  void it("una tarea editada a hecha se reordena al grupo correspondiente", () => {
    const edited = row({ id: 1, status: "done" });
    const sorted = sortTasks([edited, row({ id: 2, status: "todo" })]);
    assert.deepEqual(sorted.map((r) => r.id), [2, 1]);
  });

  void it("activas primero, vencimiento con nulas al final, desempate por id", () => {
    const input = [
      row({ id: 1, status: "done", due_on: "2026-01-01" }),
      row({ id: 2, status: "todo", due_on: null }),
      row({ id: 3, status: "todo", due_on: "2026-12-31" }),
      row({ id: 4, status: "doing", due_on: "2026-01-02" }),
      row({ id: 5, status: "todo", due_on: "2026-01-02" }),
      row({ id: 6, status: "cancelled", due_on: null }),
    ];
    const sorted = sortTasks(input);
    assert.deepEqual(sorted.map((r) => r.id), [5, 3, 2, 4, 1, 6]);
    assert.deepEqual(input.map((r) => r.id), [1, 2, 3, 4, 5, 6]);
  });
});

void describe("backendErrorMessage", () => {
  void it("traduce sin configuración, conflicto y genérico", () => {
    assert.match(backendErrorMessage({ code: "BACKEND_NOT_CONFIGURED", message: "x" }), /no configurado/);
    assert.equal(
      backendErrorMessage({ code: "23505", message: "dup", status: 409 }, "Duplicado."),
      "Duplicado.",
    );
    assert.equal(backendErrorMessage({ code: "23505", message: "dup", status: 409 }), "Conflicto: el registro ya existe.");
    assert.equal(backendErrorMessage({ code: "UNKNOWN", message: "boom" }), "boom");
    assert.equal(backendErrorMessage({ code: "UNKNOWN", message: "" }), "No se pudo completar la operación. Reintenta.");
  });
});

void describe("etiquetas", () => {
  void it("cubren todos los estados y prioridades del esquema", () => {
    assert.deepEqual(Object.keys(TASK_STATUS_LABELS).sort(), ["cancelled", "doing", "done", "todo"]);
    assert.deepEqual(Object.keys(TASK_PRIORITY_LABELS).sort(), ["high", "low", "med"]);
  });
});
