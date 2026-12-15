/// <reference types="node" />
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  sortObjectives,
  validateNewObjective,
  type ObjectiveRow,
} from "./objectives.ts";

/**
 * Lógica pura de objetivos (sin red ni React).
 * Se ejecuta con: `node --test src/lib/objectives.test.ts`
 */

function row(overrides: Partial<ObjectiveRow> & { id: number }): ObjectiveRow {
  return {
    owner_id: "owner-1",
    key: `k${overrides.id}`,
    title: `T${overrides.id}`,
    description: null,
    sort_order: 0,
    is_active: true,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

void describe("validateNewObjective", () => {
  void it("acepta clave y título recortando espacios", () => {
    const result = validateNewObjective({ key: "  empleo  ", title: "  Empleo  " });
    assert.deepEqual(result.errors, {});
    assert.deepEqual(result.values, { key: "empleo", title: "Empleo" });
  });

  void it("exige clave y título no vacíos", () => {
    const result = validateNewObjective({ key: "   ", title: "" });
    assert.equal(result.values, undefined);
    assert.deepEqual(result.errors, {
      key: "La clave es obligatoria.",
      title: "El título es obligatorio.",
    });
  });

  void it("acepta descripción y orden opcionales válidos", () => {
    const result = validateNewObjective({
      key: "rus",
      title: "Rutina",
      description: "  Diaria  ",
      sort_order: "3",
    });
    assert.deepEqual(result.errors, {});
    assert.deepEqual(result.values, {
      key: "rus",
      title: "Rutina",
      description: "Diaria",
      sort_order: 3,
    });
  });

  void it("rechaza orden no entero o negativo", () => {
    for (const bad of ["-1", "2.5", "abc"]) {
      const result = validateNewObjective({ key: "k", title: "t", sort_order: bad });
      assert.equal(result.values, undefined, bad);
      assert.equal(
        result.errors.sort_order,
        "El orden debe ser un entero mayor o igual a 0.",
        bad,
      );
    }
  });

  void it("omite opcionales vacíos", () => {
    const result = validateNewObjective({ key: "k", title: "t", description: "  ", sort_order: "" });
    assert.deepEqual(result.errors, {});
    assert.deepEqual(result.values, { key: "k", title: "t" });
  });
});

void describe("sortObjectives", () => {
  void it("ordena por sort_order y desempata por id sin mutar", () => {
    const input = [row({ id: 3, sort_order: 0 }), row({ id: 1, sort_order: 1 }), row({ id: 2, sort_order: 0 })];
    const sorted = sortObjectives(input);
    assert.deepEqual(sorted.map((r) => r.id), [2, 3, 1]);
    assert.deepEqual(input.map((r) => r.id), [3, 1, 2]);
  });
});
