/// <reference types="node" />
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  formatMinutes,
  sortTimeEntries,
  validateNewTimeEntry,
  type TimeEntryRow,
} from "./timeEntries.ts";

/**
 * Lógica pura de registro de tiempo (sin red ni React).
 * Se ejecuta con: `node --test src/lib/timeEntries.test.ts`
 */

function row(overrides: Partial<TimeEntryRow> & { id: number }): TimeEntryRow {
  return {
    owner_id: "owner-1",
    task_id: 7,
    objective_id: null,
    entry_on: "2026-01-10",
    minutes: 30,
    note: null,
    created_at: "2026-01-10T00:00:00Z",
    ...overrides,
  };
}

void describe("validateNewTimeEntry", () => {
  void it("acepta un registro válido y recorta la nota", () => {
    const result = validateNewTimeEntry({
      task_id: "7",
      entry_on: "2026-12-15",
      minutes: "90",
      note: "  Enfoque  ",
    });
    assert.deepEqual(result.errors, {});
    assert.deepEqual(result.values, {
      task_id: 7,
      entry_on: "2026-12-15",
      minutes: 90,
      note: "Enfoque",
    });
  });

  void it("exige tarea, fecha y minutos", () => {
    const result = validateNewTimeEntry({ task_id: "", entry_on: "", minutes: "" });
    assert.equal(result.values, undefined);
    assert.deepEqual(result.errors, {
      task_id: "Selecciona una tarea.",
      entry_on: "La fecha es obligatoria.",
      minutes: "Minutos debe ser un entero mayor a 0.",
    });
  });

  void it("rechaza minutos no enteros o no positivos", () => {
    for (const bad of ["0", "-30", "2.5", "abc"]) {
      const result = validateNewTimeEntry({ task_id: "7", entry_on: "2026-12-15", minutes: bad });
      assert.equal(result.values, undefined, bad);
      assert.equal(result.errors.minutes, "Minutos debe ser un entero mayor a 0.", bad);
    }
  });

  void it("rechaza fechas inválidas y tarea no numérica", () => {
    const badDate = validateNewTimeEntry({ task_id: "7", entry_on: "15/12/2026", minutes: "30" });
    assert.equal(badDate.values, undefined);
    assert.equal(badDate.errors.entry_on, "Fecha no válida (AAAA-MM-DD).");
    const badTask = validateNewTimeEntry({ task_id: "x", entry_on: "2026-12-15", minutes: "30" });
    assert.equal(badTask.values, undefined);
    assert.equal(badTask.errors.task_id, "Selecciona una tarea.");
  });

  void it("omite la nota vacía", () => {
    const result = validateNewTimeEntry({ task_id: "7", entry_on: "2026-12-15", minutes: "30", note: "  " });
    assert.deepEqual(result.errors, {});
    assert.deepEqual(result.values, { task_id: 7, entry_on: "2026-12-15", minutes: 30 });
  });
});

void describe("sortTimeEntries", () => {
  void it("ordena por fecha descendente y desempata por id", () => {
    const input = [
      row({ id: 1, entry_on: "2026-01-01" }),
      row({ id: 3, entry_on: "2026-01-03" }),
      row({ id: 2, entry_on: "2026-01-03" }),
    ];
    const sorted = sortTimeEntries(input);
    assert.deepEqual(sorted.map((r) => r.id), [3, 2, 1]);
    assert.deepEqual(input.map((r) => r.id), [1, 3, 2]);
  });
});

void describe("formatMinutes", () => {
  void it("formatea duraciones en español", () => {
    assert.equal(formatMinutes(45), "45 min");
    assert.equal(formatMinutes(60), "1 h");
    assert.equal(formatMinutes(90), "1 h 30 min");
    assert.equal(formatMinutes(1), "1 min");
    assert.equal(formatMinutes(0), "0 min");
    assert.equal(formatMinutes(-5), "0 min");
  });
});
